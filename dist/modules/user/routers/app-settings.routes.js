"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const app_settings_controller_1 = __importDefault(require("../controllers/app-settings.controller"));
const app_settings_services_1 = __importDefault(require("../services/app-settings.services"));
const app_settings_repository_1 = __importDefault(require("../repository/app-settings.repository"));
const delivery_area_repository_1 = __importDefault(require("../repository/delivery-area.repository"));
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../types/user.types");
const appSettingsRouter = (0, express_1.Router)();
// Initialize dependencies
const appSettingsRepository = new app_settings_repository_1.default();
const deliveryAreaRepository = new delivery_area_repository_1.default();
const appSettingsService = new app_settings_services_1.default(appSettingsRepository, deliveryAreaRepository);
const appSettingsController = new app_settings_controller_1.default(appSettingsService);
// ==================== APP SETTINGS ROUTES ====================
// Get all settings (public - for checking business hours etc.)
appSettingsRouter.get("/", appSettingsController.getSettingsController);
// Update all settings (admin only)
appSettingsRouter.patch("/", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.updateSettingsController);
// Update subscription settings only (admin only)
appSettingsRouter.patch("/subscription", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.updateSubscriptionSettingsController);
// Update business hours only (admin only)
appSettingsRouter.patch("/business-hours", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.updateBusinessHoursController);
// Update business info only (admin only)
appSettingsRouter.patch("/business-info", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.updateBusinessInfoController);
// ==================== DELIVERY AREA ROUTES ====================
// Get all delivery areas (public)
appSettingsRouter.get("/delivery-areas", appSettingsController.getAllDeliveryAreasController);
// Get delivery area by ID (public)
appSettingsRouter.get("/delivery-areas/:areaId", appSettingsController.getDeliveryAreaByIdController);
// Create delivery area (admin only)
appSettingsRouter.post("/delivery-areas", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.createDeliveryAreaController);
// Update delivery area (admin only)
appSettingsRouter.patch("/delivery-areas/:areaId", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.updateDeliveryAreaController);
// Delete delivery area (admin only)
appSettingsRouter.delete("/delivery-areas/:areaId", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), appSettingsController.deleteDeliveryAreaController);
exports.default = appSettingsRouter;
