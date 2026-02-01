import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import AppSettingsService from "../services/app-settings.services";
import {
  CreateDeliveryAreaSchema,
  ParamsDeliveryAreaIdSchema,
  UpdateAppSettingsSchema,
  UpdateBusinessHoursSchema,
  UpdateBusinessInfoSchema,
  UpdateDeliveryAreaSchema,
  UpdateSubscriptionSettingsSchema,
} from "../app-settings.schema";

export default class AppSettingsController {
  constructor(private readonly appSettingsService: AppSettingsService) {}

  // ==================== APP SETTINGS ====================

  getSettingsController = catchErrors(async (_req, res) => {
    const settings = await this.appSettingsService.getSettings();
    return response.ok(res, settings);
  });

  updateSettingsController = catchErrors(async (req, res) => {
    const data = UpdateAppSettingsSchema.parse(req.body);
    const updated = await this.appSettingsService.updateSettings(data);
    return response.ok(res, updated);
  });

  // ==================== SUBSCRIPTION SETTINGS ====================

  updateSubscriptionSettingsController = catchErrors(async (req, res) => {
    const data = UpdateSubscriptionSettingsSchema.parse(req.body);
    const updated =
      await this.appSettingsService.updateSubscriptionSettings(data);
    return response.ok(res, updated);
  });

  // ==================== BUSINESS HOURS ====================

  updateBusinessHoursController = catchErrors(async (req, res) => {
    const data = UpdateBusinessHoursSchema.parse(req.body);
    const updated = await this.appSettingsService.updateBusinessHours(data);
    return response.ok(res, updated);
  });

  // ==================== BUSINESS INFO ====================

  updateBusinessInfoController = catchErrors(async (req, res) => {
    const data = UpdateBusinessInfoSchema.parse(req.body);
    const updated = await this.appSettingsService.updateBusinessInfo(data);
    return response.ok(res, updated);
  });

  // ==================== DELIVERY AREAS ====================

  getAllDeliveryAreasController = catchErrors(async (_req, res) => {
    const areas = await this.appSettingsService.getAllDeliveryAreas();
    return response.ok(res, areas);
  });

  getDeliveryAreaByIdController = catchErrors(async (req, res) => {
    const { areaId } = ParamsDeliveryAreaIdSchema.parse(req.params);
    const area = await this.appSettingsService.getDeliveryAreaById(areaId);
    return response.ok(res, area);
  });

  createDeliveryAreaController = catchErrors(async (req, res) => {
    const data = CreateDeliveryAreaSchema.parse(req.body);
    const area = await this.appSettingsService.createDeliveryArea(data);
    return response.created(res, area);
  });

  updateDeliveryAreaController = catchErrors(async (req, res) => {
    const { areaId } = ParamsDeliveryAreaIdSchema.parse(req.params);
    const data = UpdateDeliveryAreaSchema.parse(req.body);
    const updated = await this.appSettingsService.updateDeliveryArea(
      areaId,
      data,
    );
    return response.ok(res, updated);
  });

  deleteDeliveryAreaController = catchErrors(async (req, res) => {
    const { areaId } = ParamsDeliveryAreaIdSchema.parse(req.params);
    const deleted = await this.appSettingsService.deleteDeliveryArea(areaId);
    return response.ok(res, deleted);
  });
}
