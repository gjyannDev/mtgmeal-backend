"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
class AppSettingsService {
    constructor(appSettingsRepository, deliveryAreaRepository) {
        this.appSettingsRepository = appSettingsRepository;
        this.deliveryAreaRepository = deliveryAreaRepository;
        // ==================== APP SETTINGS ====================
        this.getSettings = async () => {
            const settings = await this.appSettingsRepository.getOrCreateSettings();
            (0, appAssert_utils_1.default)(settings, httpStatusCode_1.NOT_FOUND, "Failed to retrieve app settings");
            return settings;
        };
        this.updateSettings = async (data) => {
            const updated = await this.appSettingsRepository.updateSettings(data);
            (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update app settings");
            return updated;
        };
        // ==================== SUBSCRIPTION SETTINGS ====================
        this.updateSubscriptionSettings = async (data) => {
            const updated = await this.appSettingsRepository.updateSubscriptionSettings(data);
            (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update subscription settings");
            return updated;
        };
        // ==================== BUSINESS HOURS ====================
        this.updateBusinessHours = async (data) => {
            const updated = await this.appSettingsRepository.updateBusinessHours(data);
            (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update business hours");
            return updated;
        };
        // ==================== BUSINESS INFO ====================
        this.updateBusinessInfo = async (data) => {
            const updated = await this.appSettingsRepository.updateBusinessInfo(data);
            (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update business info");
            return updated;
        };
        // ==================== DELIVERY AREAS ====================
        this.getAllDeliveryAreas = async () => {
            const areas = await this.deliveryAreaRepository.findAllDataInCollection({
                filter: {},
                options: { sort: { areaName: 1 } },
            });
            return areas;
        };
        this.getDeliveryAreaById = async (id) => {
            const area = await this.deliveryAreaRepository.findById({
                id,
                options: { lean: true },
            });
            (0, appAssert_utils_1.default)(area, httpStatusCode_1.NOT_FOUND, "Delivery area not found");
            return area;
        };
        this.createDeliveryArea = async (data) => {
            // Check if area name already exists
            const existing = await this.deliveryAreaRepository.findOne({
                filter: { areaName: data.areaName },
                options: { lean: true },
            });
            (0, appAssert_utils_1.default)(!existing, httpStatusCode_1.BAD_REQUEST, "Delivery area with this name already exists");
            const area = await this.deliveryAreaRepository.create(data);
            (0, appAssert_utils_1.default)(area, httpStatusCode_1.BAD_REQUEST, "Failed to create delivery area");
            return area;
        };
        this.updateDeliveryArea = async (id, data) => {
            // Verify area exists
            const existing = await this.deliveryAreaRepository.findById({
                id,
                options: { lean: true },
            });
            (0, appAssert_utils_1.default)(existing, httpStatusCode_1.NOT_FOUND, "Delivery area not found");
            // Check if new area name already exists (excluding current)
            if (data.areaName) {
                const nameExists = await this.deliveryAreaRepository.findOne({
                    filter: { areaName: data.areaName, _id: { $ne: id } },
                    options: { lean: true },
                });
                (0, appAssert_utils_1.default)(!nameExists, httpStatusCode_1.BAD_REQUEST, "Delivery area with this name already exists");
            }
            const updated = await this.deliveryAreaRepository.findByIdAndUpdate({
                id,
                update: data,
                options: { new: true },
            });
            (0, appAssert_utils_1.default)(updated, httpStatusCode_1.BAD_REQUEST, "Failed to update delivery area");
            return updated;
        };
        this.deleteDeliveryArea = async (id) => {
            // Verify area exists
            const existing = await this.deliveryAreaRepository.findById({
                id,
                options: { lean: true },
            });
            (0, appAssert_utils_1.default)(existing, httpStatusCode_1.NOT_FOUND, "Delivery area not found");
            const deleted = await this.deliveryAreaRepository.deleteById({ id });
            (0, appAssert_utils_1.default)(deleted, httpStatusCode_1.BAD_REQUEST, "Failed to delete delivery area");
            return deleted;
        };
    }
}
exports.default = AppSettingsService;
