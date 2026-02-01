import { Router } from "express";
import AppSettingsController from "../controllers/app-settings.controller";
import AppSettingsService from "../services/app-settings.services";
import AppSettingsRepository from "../repository/app-settings.repository";
import DeliveryAreaRepository from "../repository/delivery-area.repository";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "../types/user.types";

const appSettingsRouter = Router();

// Initialize dependencies
const appSettingsRepository = new AppSettingsRepository();
const deliveryAreaRepository = new DeliveryAreaRepository();
const appSettingsService = new AppSettingsService(
  appSettingsRepository,
  deliveryAreaRepository,
);
const appSettingsController = new AppSettingsController(appSettingsService);

// ==================== APP SETTINGS ROUTES ====================

// Get all settings (public - for checking business hours etc.)
appSettingsRouter.get("/", appSettingsController.getSettingsController);

// Update all settings (admin only)
appSettingsRouter.patch(
  "/",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.updateSettingsController,
);

// Update subscription settings only (admin only)
appSettingsRouter.patch(
  "/subscription",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.updateSubscriptionSettingsController,
);

// Update business hours only (admin only)
appSettingsRouter.patch(
  "/business-hours",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.updateBusinessHoursController,
);

// Update business info only (admin only)
appSettingsRouter.patch(
  "/business-info",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.updateBusinessInfoController,
);

// ==================== DELIVERY AREA ROUTES ====================

// Get all delivery areas (public)
appSettingsRouter.get(
  "/delivery-areas",
  appSettingsController.getAllDeliveryAreasController,
);

// Get delivery area by ID (public)
appSettingsRouter.get(
  "/delivery-areas/:areaId",
  appSettingsController.getDeliveryAreaByIdController,
);

// Create delivery area (admin only)
appSettingsRouter.post(
  "/delivery-areas",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.createDeliveryAreaController,
);

// Update delivery area (admin only)
appSettingsRouter.patch(
  "/delivery-areas/:areaId",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.updateDeliveryAreaController,
);

// Delete delivery area (admin only)
appSettingsRouter.delete(
  "/delivery-areas/:areaId",
  authenticate,
  requireRole(UserRole.Admin),
  appSettingsController.deleteDeliveryAreaController,
);

export default appSettingsRouter;
