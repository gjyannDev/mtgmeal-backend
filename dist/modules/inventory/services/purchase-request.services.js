"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const purchase_request_types_1 = require("../types/purchase-request.types");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const logs_utils_1 = require("../../../utils/logs.utils");
const notification_types_1 = require("../../../modules/notifications/types/notification.types");
class PurchaseRequestService {
    constructor(purchaseRequestRepository, twoWeekForecastService, itemRepository) {
        this.purchaseRequestRepository = purchaseRequestRepository;
        this.twoWeekForecastService = twoWeekForecastService;
        this.itemRepository = itemRepository;
        this.purchaseRequestCrud = new BaseService_1.default(purchaseRequestRepository);
    }
    /**
     * Generate a purchase request from current stock alert data.
     * Pulls all items that need reordering and creates a PR document.
     */
    async generateFromStockAlerts(userId, params = {}, notes, sourceReportRef) {
        const generatedBy = userId;
        const allForecasts = await this.twoWeekForecastService.calculateAllItemsForecasts(params);
        const INCLUDED_PRIORITIES = new Set([
            notification_types_1.NotificationPriority.Critical,
            notification_types_1.NotificationPriority.High,
            notification_types_1.NotificationPriority.Medium,
            notification_types_1.NotificationPriority.Low,
        ]);
        const forecasts = allForecasts.filter((f) => INCLUDED_PRIORITIES.has(f.priority));
        (0, appAssert_utils_1.default)(forecasts.length > 0, httpStatusCode_1.BAD_REQUEST, "No items currently need reordering.");
        // Fetch unit costs for all items
        const itemIds = forecasts.map((f) => String(f.itemId));
        const items = await this.itemRepository.findAllDataInCollection({
            filter: { _id: { $in: itemIds } },
            options: { lean: true, select: "_id unitCost" },
        });
        const unitCostMap = new Map();
        for (const item of items) {
            unitCostMap.set(String(item._id), item.unitCost ?? null);
        }
        const referenceNumber = this.generateReferenceNumber();
        const purchaseItems = forecasts.map((forecast) => {
            const unitCost = unitCostMap.get(String(forecast.itemId)) ?? null;
            const totalCost = unitCost != null ? unitCost * forecast.recommendedOrder : null;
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
        const priorityOrder = {
            critical: 0,
            high: 1,
            medium: 2,
            low: 3,
            good: 4,
        };
        purchaseItems.sort((a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99));
        const totalEstimatedCost = purchaseItems.reduce((sum, item) => {
            return item.totalCost != null ? sum + item.totalCost : sum;
        }, 0);
        const hasAnyCost = purchaseItems.some((item) => item.totalCost != null);
        const purchaseRequest = await this.purchaseRequestCrud.create({
            referenceNumber,
            items: purchaseItems,
            status: purchase_request_types_1.PurchaseRequestStatus.Draft,
            notes: notes ?? null,
            totalItems: purchaseItems.length,
            totalEstimatedCost: hasAnyCost ? totalEstimatedCost : null,
            generatedBy,
            approvedBy: null,
            approvedAt: null,
            sourceReportRef: sourceReportRef ?? null,
        });
        logs_utils_1.logger.info("Purchase request generated ref=%s items=%d by=%s", referenceNumber, purchaseItems.length, generatedBy);
        return purchaseRequest;
    }
    /**
     * Get paginated purchase requests
     */
    async getPaginatedPurchaseRequests({ pageIndex = 0, pageSize = 10, status, }) {
        const filter = {};
        if (status)
            filter.status = status;
        return this.purchaseRequestCrud.findPaginatedData({
            filter: filter,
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
    async getPurchaseRequestById(id) {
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
        (0, appAssert_utils_1.default)(pr, httpStatusCode_1.NOT_FOUND, "Purchase request not found.");
        return pr;
    }
    /**
     * Update purchase request status
     */
    async updateStatus(id, status, userId) {
        const pr = await this.purchaseRequestCrud.findById({ id });
        (0, appAssert_utils_1.default)(pr, httpStatusCode_1.NOT_FOUND, "Purchase request not found.");
        const update = { status };
        if (status === purchase_request_types_1.PurchaseRequestStatus.Approved && userId) {
            update.approvedBy = userId;
            update.approvedAt = new Date();
        }
        const updated = await this.purchaseRequestRepository.updateById({
            id,
            update: update,
        });
        logs_utils_1.logger.info("Purchase request %s status updated to %s", id, status);
        return updated;
    }
    /**
     * Update items in a draft purchase request (edit order quantities)
     */
    async updateDraftItems(id, items) {
        const pr = await this.purchaseRequestCrud.findById({
            id,
            options: { lean: true },
        });
        (0, appAssert_utils_1.default)(pr, httpStatusCode_1.NOT_FOUND, "Purchase request not found.");
        (0, appAssert_utils_1.default)(pr.status === purchase_request_types_1.PurchaseRequestStatus.Draft, httpStatusCode_1.BAD_REQUEST, "Only draft purchase requests can be edited.");
        const updatedItems = pr.items.map((item) => {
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
            },
        });
    }
    generateReferenceNumber() {
        const now = luxon_1.DateTime.now().setZone("Asia/Manila");
        const datePart = now.toFormat("yyyyMMdd");
        const timePart = now.toFormat("HHmmss");
        return `PR-${datePart}-${timePart}`;
    }
}
exports.default = PurchaseRequestService;
