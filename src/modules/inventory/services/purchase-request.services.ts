import { DateTime } from "luxon";
import mongoose from "mongoose";
import BaseService from "@/shared/BaseService";
import {
  IPurchaseRequestDocument,
  PurchaseRequestStatus,
} from "../types/purchase-request.types";
import TwoWeekForecastService from "./two-week.forecast.services";
import PurchaseRequestRepository from "../repository/purchase-request.repository";
import ItemRepository from "../repository/item.repository";
import { TwoWeekForecastParams } from "../types/inventory.types";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import { logger } from "@/utils/logs.utils";
import { NotificationPriority } from "@/modules/notifications/types/notification.types";

export default class PurchaseRequestService {
  private readonly purchaseRequestCrud: BaseService<IPurchaseRequestDocument>;

  constructor(
    private readonly purchaseRequestRepository: PurchaseRequestRepository,
    private readonly twoWeekForecastService: TwoWeekForecastService,
    private readonly itemRepository: ItemRepository,
  ) {
    this.purchaseRequestCrud = new BaseService<IPurchaseRequestDocument>(
      purchaseRequestRepository,
    );
  }

  /**
   * Generate a purchase request from current stock alert data.
   * Pulls all items that need reordering and creates a PR document.
   */
  async generateFromStockAlerts(
    userId: mongoose.Types.ObjectId,
    params: TwoWeekForecastParams = {},
    notes?: string,
    sourceReportRef?: string,
  ) {
    const generatedBy = userId;
    const allForecasts =
      await this.twoWeekForecastService.calculateAllItemsForecasts(params);

    const INCLUDED_PRIORITIES = new Set([
      NotificationPriority.Critical,
      NotificationPriority.High,
      NotificationPriority.Medium,
      NotificationPriority.Low,
    ]);

    const forecasts = allForecasts.filter((f) =>
      INCLUDED_PRIORITIES.has(f.priority as NotificationPriority),
    );

    appAssert(
      forecasts.length > 0,
      BAD_REQUEST,
      "No items currently need reordering.",
    );

    // Fetch unit costs for all items
    const itemIds = forecasts.map((f) => String(f.itemId));
    const items = await this.itemRepository.findAllDataInCollection({
      filter: { _id: { $in: itemIds } } as any,
      options: { lean: true, select: "_id unitCost" } as any,
    });

    const unitCostMap = new Map<string, number | null>();
    for (const item of items) {
      unitCostMap.set(String(item._id), item.unitCost ?? null);
    }

    const referenceNumber = this.generateReferenceNumber();

    const purchaseItems = forecasts.map((forecast) => {
      const unitCost = unitCostMap.get(String(forecast.itemId)) ?? null;
      const totalCost =
        unitCost != null ? unitCost * forecast.recommendedOrder : null;

      return {
        itemId: forecast.itemId,
        itemName: forecast.itemName,
        unit: forecast.unit,
        orderQty: forecast.recommendedOrder,
        unitCost,
        totalCost,
        currentStock: forecast.currentStock,
        priority: forecast.priority,
      };
    });

    // Sort by priority: critical first, then high, medium, low
    const priorityOrder: Record<string, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
      good: 4,
    };
    purchaseItems.sort(
      (a, b) =>
        (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99),
    );

    const totalEstimatedCost = purchaseItems.reduce((sum, item) => {
      return item.totalCost != null ? sum + item.totalCost : sum;
    }, 0);

    const hasAnyCost = purchaseItems.some((item) => item.totalCost != null);

    const purchaseRequest = await this.purchaseRequestCrud.create({
      referenceNumber,
      items: purchaseItems,
      status: PurchaseRequestStatus.Draft,
      notes: notes ?? null,
      totalItems: purchaseItems.length,
      totalEstimatedCost: hasAnyCost ? totalEstimatedCost : null,
      generatedBy,
      approvedBy: null,
      approvedAt: null,
      sourceReportRef: sourceReportRef ?? null,
    } as any);

    logger.info(
      "Purchase request generated ref=%s items=%d by=%s",
      referenceNumber,
      purchaseItems.length,
      generatedBy,
    );

    return purchaseRequest;
  }

  /**
   * Get paginated purchase requests
   */
  async getPaginatedPurchaseRequests({
    pageIndex = 0,
    pageSize = 10,
    status,
  }: {
    pageIndex?: number;
    pageSize?: number;
    status?: PurchaseRequestStatus;
  }) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    return this.purchaseRequestCrud.findPaginatedData({
      filter: filter as any,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: {
        lean: true,
        populate: [
          { path: "generatedByProfile", select: "fullName" },
          { path: "approvedByProfile", select: "fullName" },
        ],
      },
    });
  }

  /**
   * Get a single purchase request by ID
   */
  async getPurchaseRequestById(id: string) {
    const pr = await this.purchaseRequestCrud.findById({
      id,
      options: {
        lean: true,
        populate: [
          { path: "generatedByProfile", select: "fullName" },
          { path: "approvedByProfile", select: "fullName" },
        ],
      },
    });
    appAssert(pr, NOT_FOUND, "Purchase request not found.");

    return pr;
  }

  /**
   * Update purchase request status
   */
  async updateStatus(
    id: string,
    status: PurchaseRequestStatus,
    userId?: mongoose.Types.ObjectId,
  ) {
    const pr = await this.purchaseRequestCrud.findById({ id });
    appAssert(pr, NOT_FOUND, "Purchase request not found.");

    const update: Record<string, unknown> = { status };

    if (status === PurchaseRequestStatus.Approved && userId) {
      update.approvedBy = userId;
      update.approvedAt = new Date();
    }

    const updated = await this.purchaseRequestRepository.updateById({
      id,
      update: update as any,
    });

    logger.info("Purchase request %s status updated to %s", id, status);
    return updated;
  }

  /**
   * Update items in a draft purchase request (edit order quantities)
   */
  async updateDraftItems(
    id: string,
    items: Array<{ itemId: string; orderQty: number }>,
  ) {
    const pr = await this.purchaseRequestCrud.findById({
      id,
      options: { lean: true },
    });
    appAssert(pr, NOT_FOUND, "Purchase request not found.");
    appAssert(
      pr.status === PurchaseRequestStatus.Draft,
      BAD_REQUEST,
      "Only draft purchase requests can be edited.",
    );

    const updatedItems = (pr as IPurchaseRequestDocument).items.map((item) => {
      const override = items.find((i) => i.itemId === String(item.itemId));
      if (override) {
        const newQty = override.orderQty;
        const totalCost = item.unitCost != null ? item.unitCost * newQty : null;
        return { ...item, orderQty: newQty, totalCost };
      }
      return item;
    });

    const totalEstimatedCost = updatedItems.reduce((sum, item) => {
      return item.totalCost != null ? sum + item.totalCost : sum;
    }, 0);
    const hasAnyCost = updatedItems.some((i) => i.totalCost != null);

    return this.purchaseRequestRepository.updateById({
      id,
      update: {
        items: updatedItems,
        totalEstimatedCost: hasAnyCost ? totalEstimatedCost : null,
      } as any,
    });
  }

  private generateReferenceNumber(): string {
    const now = DateTime.now().setZone("Asia/Manila");
    const datePart = now.toFormat("yyyyMMdd");
    const timePart = now.toFormat("HHmmss");
    return `PR-${datePart}-${timePart}`;
  }
}
