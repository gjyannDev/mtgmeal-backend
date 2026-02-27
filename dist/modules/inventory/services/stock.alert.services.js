"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const mongoose_1 = __importDefault(require("mongoose"));
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const notification_types_1 = require("../../../modules/notifications/types/notification.types");
const inventory_utils_1 = require("../../../modules/inventory/utils/inventory.utils");
/**
 * Stock Alert Service
 *
 * Purpose: Check inventory levels and create/update notifications
 *
 * Main Flow:
 * 1. Get two-week forecasts for all items
 * 2. For items needing reorder, create/update notifications
 * 3. For items with sufficient stock, dismiss old notifications
 * 4. Provide CRUD operations for notifications
 *
 * This service is the "brain" that decides when to alert admins
 */
class StockAlertService {
    constructor(notificationRepository, twoWeekForecastService, stockNotificationHandler) {
        this.notificationRepository = notificationRepository;
        this.twoWeekForecastService = twoWeekForecastService;
        this.stockNotificationHandler = stockNotificationHandler;
        this.notificationCrud = new BaseService_1.default(notificationRepository);
    }
    async checkAndCreateStockAlerts(params = {}) {
        console.log("Starting stock alert check...");
        const forecasts = await this.twoWeekForecastService.calculateAllItemsForecasts(params);
        let alertsCreated = 0;
        let alertsDismissed = 0;
        const newNotifications = [];
        for (const forecast of forecasts) {
            const existingNotification = await this.notificationRepository.findActiveNotificationForItem(forecast.itemId);
            // Create/update alerts for any priority except "good"
            const shouldAlert = forecast.priority !== "good";
            if (shouldAlert) {
                const message = (0, inventory_utils_1.generateStockAlertMessage)(forecast);
                const notificationType = forecast.priority === "critical"
                    ? notification_types_1.NotificationType.Critical
                    : notification_types_1.NotificationType.TwoWeekForecast;
                if (existingNotification) {
                    // Dismiss the old notification silently first,
                    // then create a fresh one so the MongoDB change stream
                    // fires an "insert" event — SSE only delivers on inserts.
                    await this.notificationCrud.updateOne({
                        filter: { _id: existingNotification._id },
                        update: {
                            $set: {
                                status: notification_types_1.NotificationStatus.Dismissed,
                                dismissedAt: new Date(),
                            },
                        },
                    });
                    const notification = await this.stockNotificationHandler.createStockAlert({
                        itemId: forecast.itemId,
                        itemName: forecast.itemName,
                        notificationType,
                        status: notification_types_1.NotificationStatus.Unread,
                        priority: forecast.priority,
                        currentStock: forecast.currentStock,
                        twoWeekDemand: forecast.twoWeekDemand,
                        safetyBuffer: forecast.safetyBuffer,
                        totalNeeded: forecast.totalNeeded,
                        shortage: forecast.shortage,
                        recommendedOrder: forecast.recommendedOrder,
                        unit: forecast.unit,
                        daysUntilStockout: forecast.daysUntilStockout,
                        ordersAffected: forecast.ordersAffected,
                        message,
                        previousPriority: existingNotification.priority,
                    });
                    newNotifications.push(notification);
                    alertsCreated++;
                }
                else {
                    const notification = await this.stockNotificationHandler.createStockAlert({
                        itemId: forecast.itemId,
                        itemName: forecast.itemName,
                        notificationType,
                        status: notification_types_1.NotificationStatus.Unread,
                        priority: forecast.priority,
                        currentStock: forecast.currentStock,
                        twoWeekDemand: forecast.twoWeekDemand,
                        safetyBuffer: forecast.safetyBuffer,
                        totalNeeded: forecast.totalNeeded,
                        shortage: forecast.shortage,
                        recommendedOrder: forecast.recommendedOrder,
                        unit: forecast.unit,
                        daysUntilStockout: forecast.daysUntilStockout,
                        ordersAffected: forecast.ordersAffected,
                        message,
                    });
                    newNotifications.push(notification);
                    alertsCreated++;
                }
            }
            else if (existingNotification &&
                existingNotification.status !== notification_types_1.NotificationStatus.Dismissed) {
                await this.notificationCrud.updateOne({
                    filter: { _id: existingNotification._id },
                    update: {
                        $set: {
                            status: notification_types_1.NotificationStatus.Dismissed,
                            dismissedAt: new Date(),
                        },
                    },
                });
                alertsDismissed++;
            }
        }
        console.log(`Stock alert check complete: ${forecasts.length} items checked, ${alertsCreated} created, ${alertsDismissed} dismissed`);
        return {
            checked: forecasts.length,
            alertsCreated,
            alertsDismissed,
            notifications: newNotifications,
        };
    }
    /**
     * Get all unread notifications
     * For displaying badge count on admin dashboard
     */
    async getUnreadNotifications() {
        return this.notificationCrud.findAllDataInCollection({
            filter: { status: notification_types_1.NotificationStatus.Unread },
            options: {
                lean: true,
                sort: { priority: -1, createdAt: -1 }, // Critical first, then newest
            },
        });
    }
    /**
     * Get all active notifications (unread + read, but not dismissed)
     * For main notifications panel
     */
    async getActiveNotifications() {
        return this.notificationCrud.findAllDataInCollection({
            filter: {
                status: { $in: [notification_types_1.NotificationStatus.Unread, notification_types_1.NotificationStatus.Read] },
            },
            options: {
                lean: true,
                sort: { priority: -1, createdAt: -1 },
            },
        });
    }
    /**
     * Mark notification as read
     * Admin has viewed the notification
     */
    async markAsRead(notificationId) {
        const notification = await this.notificationCrud.findById({
            id: notificationId,
        });
        (0, appAssert_utils_1.default)(notification, httpStatusCode_1.NOT_FOUND, "Notification not found");
        return this.notificationCrud.updateOne({
            filter: { _id: notificationId },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Read,
                    readAt: luxon_1.DateTime.now().setZone("Asia/Manila").toJSDate(),
                },
            },
        });
    }
    /**
     * Dismiss notification
     * Admin has taken action (ordered stock)
     */
    async dismissNotification(notificationId) {
        const notification = await this.notificationCrud.findById({
            id: notificationId,
        });
        (0, appAssert_utils_1.default)(notification, httpStatusCode_1.NOT_FOUND, "Notification not found");
        return this.notificationCrud.updateOne({
            filter: { _id: notificationId },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Dismissed,
                    dismissedAt: luxon_1.DateTime.now().setZone("Asia/Manila").toJSDate(),
                },
            },
        });
    }
    /**
     * Dismiss all notifications for a specific item
     * Useful when admin manually restocks an item
     */
    async dismissAllForItem(itemId) {
        return this.notificationCrud.updateMany({
            filter: {
                "metadata.itemId": new mongoose_1.default.Types.ObjectId(itemId),
                category: notification_types_1.NotificationCategory.Stock,
                status: { $ne: notification_types_1.NotificationStatus.Dismissed },
            },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Dismissed,
                    dismissedAt: luxon_1.DateTime.now().setZone("Asia/Manila").toJSDate(),
                },
            },
        });
    }
}
exports.default = StockAlertService;
