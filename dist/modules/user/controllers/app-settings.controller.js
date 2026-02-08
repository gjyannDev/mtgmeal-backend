"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const app_settings_schema_1 = require("../app-settings.schema");
class AppSettingsController {
    constructor(appSettingsService) {
        this.appSettingsService = appSettingsService;
        // ==================== APP SETTINGS ====================
        this.getSettingsController = (0, catchError_utils_1.default)(async (_req, res) => {
            const settings = await this.appSettingsService.getSettings();
            return response_utils_1.default.ok(res, settings);
        });
        this.updateSettingsController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = app_settings_schema_1.UpdateAppSettingsSchema.parse(req.body);
            const updated = await this.appSettingsService.updateSettings(data);
            return response_utils_1.default.ok(res, updated);
        });
        // ==================== SUBSCRIPTION SETTINGS ====================
        this.updateSubscriptionSettingsController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = app_settings_schema_1.UpdateSubscriptionSettingsSchema.parse(req.body);
            const updated = await this.appSettingsService.updateSubscriptionSettings(data);
            return response_utils_1.default.ok(res, updated);
        });
        // ==================== BUSINESS HOURS ====================
        this.updateBusinessHoursController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = app_settings_schema_1.UpdateBusinessHoursSchema.parse(req.body);
            const updated = await this.appSettingsService.updateBusinessHours(data);
            return response_utils_1.default.ok(res, updated);
        });
        // ==================== BUSINESS INFO ====================
        this.updateBusinessInfoController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = app_settings_schema_1.UpdateBusinessInfoSchema.parse(req.body);
            const updated = await this.appSettingsService.updateBusinessInfo(data);
            return response_utils_1.default.ok(res, updated);
        });
        // ==================== DELIVERY AREAS ====================
        this.getAllDeliveryAreasController = (0, catchError_utils_1.default)(async (_req, res) => {
            const areas = await this.appSettingsService.getAllDeliveryAreas();
            return response_utils_1.default.ok(res, areas);
        });
        this.getDeliveryAreaByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { areaId } = app_settings_schema_1.ParamsDeliveryAreaIdSchema.parse(req.params);
            const area = await this.appSettingsService.getDeliveryAreaById(areaId);
            return response_utils_1.default.ok(res, area);
        });
        this.createDeliveryAreaController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = app_settings_schema_1.CreateDeliveryAreaSchema.parse(req.body);
            const area = await this.appSettingsService.createDeliveryArea(data);
            return response_utils_1.default.created(res, area);
        });
        this.updateDeliveryAreaController = (0, catchError_utils_1.default)(async (req, res) => {
            const { areaId } = app_settings_schema_1.ParamsDeliveryAreaIdSchema.parse(req.params);
            const data = app_settings_schema_1.UpdateDeliveryAreaSchema.parse(req.body);
            const updated = await this.appSettingsService.updateDeliveryArea(areaId, data);
            return response_utils_1.default.ok(res, updated);
        });
        this.deleteDeliveryAreaController = (0, catchError_utils_1.default)(async (req, res) => {
            const { areaId } = app_settings_schema_1.ParamsDeliveryAreaIdSchema.parse(req.params);
            const deleted = await this.appSettingsService.deleteDeliveryArea(areaId);
            return response_utils_1.default.ok(res, deleted);
        });
    }
}
exports.default = AppSettingsController;
