import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import AppSettingsRepository from "../repository/app-settings.repository";
import DeliveryAreaRepository from "../repository/delivery-area.repository";
import {
  CreateDeliveryAreaValue,
  UpdateBusinessHoursValue,
  UpdateBusinessInfoValue,
  UpdateDeliveryAreaValue,
  UpdateSubscriptionSettingsValue,
} from "../app-settings.schema";

export default class AppSettingsService {
  constructor(
    private readonly appSettingsRepository: AppSettingsRepository,
    private readonly deliveryAreaRepository: DeliveryAreaRepository,
  ) {}

  // ==================== APP SETTINGS ====================

  getSettings = async () => {
    const settings = await this.appSettingsRepository.getOrCreateSettings();
    appAssert(settings, NOT_FOUND, "Failed to retrieve app settings");
    return settings;
  };

  updateSettings = async (data: Record<string, unknown>) => {
    const updated = await this.appSettingsRepository.updateSettings(data);
    appAssert(updated, BAD_REQUEST, "Failed to update app settings");
    return updated;
  };

  // ==================== SUBSCRIPTION SETTINGS ====================

  updateSubscriptionSettings = async (
    data: UpdateSubscriptionSettingsValue,
  ) => {
    const updated =
      await this.appSettingsRepository.updateSubscriptionSettings(data);
    appAssert(updated, BAD_REQUEST, "Failed to update subscription settings");
    return updated;
  };

  // ==================== BUSINESS HOURS ====================

  updateBusinessHours = async (data: UpdateBusinessHoursValue) => {
    const updated = await this.appSettingsRepository.updateBusinessHours(data);
    appAssert(updated, BAD_REQUEST, "Failed to update business hours");
    return updated;
  };

  // ==================== BUSINESS INFO ====================

  updateBusinessInfo = async (data: UpdateBusinessInfoValue) => {
    const updated = await this.appSettingsRepository.updateBusinessInfo(data);
    appAssert(updated, BAD_REQUEST, "Failed to update business info");
    return updated;
  };

  // ==================== DELIVERY AREAS ====================

  getAllDeliveryAreas = async () => {
    const areas = await this.deliveryAreaRepository.findAllDataInCollection({
      filter: {},
      options: { sort: { areaName: 1 } },
    });
    return areas;
  };

  getDeliveryAreaById = async (id: string) => {
    const area = await this.deliveryAreaRepository.findById({
      id,
      options: { lean: true },
    });
    appAssert(area, NOT_FOUND, "Delivery area not found");
    return area;
  };

  createDeliveryArea = async (data: CreateDeliveryAreaValue) => {
    // Check if area name already exists
    const existing = await this.deliveryAreaRepository.findOne({
      filter: { areaName: data.areaName },
      options: { lean: true },
    });
    appAssert(
      !existing,
      BAD_REQUEST,
      "Delivery area with this name already exists",
    );

    const area = await this.deliveryAreaRepository.create(data);
    appAssert(area, BAD_REQUEST, "Failed to create delivery area");
    return area;
  };

  updateDeliveryArea = async (id: string, data: UpdateDeliveryAreaValue) => {
    // Verify area exists
    const existing = await this.deliveryAreaRepository.findById({
      id,
      options: { lean: true },
    });
    appAssert(existing, NOT_FOUND, "Delivery area not found");

    // Check if new area name already exists (excluding current)
    if (data.areaName) {
      const nameExists = await this.deliveryAreaRepository.findOne({
        filter: { areaName: data.areaName, _id: { $ne: id } },
        options: { lean: true },
      });
      appAssert(
        !nameExists,
        BAD_REQUEST,
        "Delivery area with this name already exists",
      );
    }

    const updated = await this.deliveryAreaRepository.findByIdAndUpdate({
      id,
      update: data,
      options: { new: true },
    });
    appAssert(updated, BAD_REQUEST, "Failed to update delivery area");
    return updated;
  };

  deleteDeliveryArea = async (id: string) => {
    // Verify area exists
    const existing = await this.deliveryAreaRepository.findById({
      id,
      options: { lean: true },
    });
    appAssert(existing, NOT_FOUND, "Delivery area not found");

    const deleted = await this.deliveryAreaRepository.deleteById({ id });
    appAssert(deleted, BAD_REQUEST, "Failed to delete delivery area");
    return deleted;
  };
}
