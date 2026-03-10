"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const events_1 = require("events");
const notification_model_1 = __importDefault(require("../models/notification.model"));
const notification_types_1 = require("../types/notification.types");
const mongoose_1 = __importDefault(require("mongoose"));
class NotificationSSEService {
    constructor() {
        this.eventEmitter = new events_1.EventEmitter();
        this.clients = new Map(); // userId -> clients[]
        this.isInitialized = false;
    }
    /**
     * Initialize MongoDB Change Stream to watch for new notifications
     */
    initializeChangeStream() {
        if (this.isInitialized) {
            console.log("Change stream already initialized");
            return;
        }
        console.log("Initializing notification change stream...");
        try {
            this.changeStream = notification_model_1.default.watch([
                {
                    $match: {
                        operationType: { $in: ["insert", "update"] },
                    },
                },
            ]);
            this.changeStream.on("change", (change) => {
                try {
                    const notification = change.fullDocument;
                    if (!notification)
                        return;
                    console.log("Notification change detected:", {
                        type: change.operationType,
                        notificationId: notification._id,
                        recipientType: notification.recipientType,
                        recipientId: notification.recipientId,
                    });
                    // Send to specific user
                    if (notification.recipientId) {
                        this.sendToUser(notification.recipientId.toString(), notification);
                    }
                    // Send to all admins
                    if (notification.recipientType === notification_types_1.NotificationRecipientType.AllAdmins) {
                        this.sendToAllAdmins(notification);
                        // Also send stock alerts to kitchen staff
                        if (notification.category === notification_types_1.NotificationCategory.Stock) {
                            this.sendStockAlertToKitchen(notification);
                        }
                    }
                }
                catch (error) {
                    console.error("Error processing notification change:", error);
                }
            });
            this.changeStream.on("error", (error) => {
                console.error("Change stream error:", error);
                this.isInitialized = false;
                // Attempt to reinitialize after delay
                setTimeout(() => this.initializeChangeStream(), 5000);
            });
            this.changeStream.on("close", () => {
                console.log("Change stream closed");
                this.isInitialized = false;
            });
            // Initialize delivery task change stream
            this.initializeDeliveryTaskChangeStream();
            // Initialize rider location change stream
            this.initializeRiderLocationChangeStream();
            this.isInitialized = true;
            console.log("Notification change stream initialized successfully");
        }
        catch (error) {
            console.error("Failed to initialize change stream:", error);
            this.isInitialized = false;
        }
    }
    /**
     * Initialize MongoDB Change Stream to watch for delivery task changes
     */
    initializeDeliveryTaskChangeStream() {
        try {
            const DeliveryTaskModel = mongoose_1.default.model("DeliveryTask");
            this.deliveryTaskChangeStream = DeliveryTaskModel.watch([
                {
                    $match: {
                        operationType: { $in: ["insert", "update"] },
                    },
                },
            ]);
            this.deliveryTaskChangeStream.on("change", (change) => {
                try {
                    const task = change.fullDocument;
                    if (!task)
                        return;
                    console.log("Delivery task change detected:", {
                        type: change.operationType,
                        taskId: task._id,
                        status: task.taskStatus,
                        riderId: task.assignedRiderId,
                    });
                    // Send delivery task update to all admins
                    this.sendDeliveryTaskUpdateToAdmins(task, change.operationType);
                    // Send to assigned rider if applicable
                    if (task.assignedRiderId) {
                        this.sendDeliveryTaskUpdateToRider(task.assignedRiderId.toString(), task, change.operationType);
                    }
                }
                catch (error) {
                    console.error("Error processing delivery task change:", error);
                }
            });
            this.deliveryTaskChangeStream.on("error", (error) => {
                console.error("Delivery task change stream error:", error);
                // Attempt to reinitialize after delay
                setTimeout(() => this.initializeDeliveryTaskChangeStream(), 5000);
            });
            this.deliveryTaskChangeStream.on("close", () => {
                console.log("Delivery task change stream closed");
            });
            console.log("Delivery task change stream initialized successfully");
        }
        catch (error) {
            console.error("Failed to initialize delivery task change stream:", error);
        }
    }
    /**
     * Initialize MongoDB Change Stream to watch for rider location changes
     */
    initializeRiderLocationChangeStream() {
        try {
            const RiderProfileModel = mongoose_1.default.model("RiderProfile");
            this.riderLocationChangeStream = RiderProfileModel.watch([
                {
                    $match: {
                        operationType: "update",
                        "updateDescription.updatedFields": {
                            $exists: true,
                        },
                    },
                },
            ], { fullDocument: "updateLookup" });
            this.riderLocationChangeStream.on("change", (change) => {
                try {
                    const rider = change.fullDocument;
                    const updatedFields = change.updateDescription?.updatedFields || {};
                    if (!rider)
                        return;
                    // Only broadcast if location or online status changed
                    const locationUpdated = updatedFields.currentLocation !== undefined ||
                        updatedFields["currentLocation.latitude"] !== undefined ||
                        updatedFields["currentLocation.longitude"] !== undefined;
                    const onlineStatusUpdated = updatedFields.isOnline !== undefined;
                    if (locationUpdated || onlineStatusUpdated) {
                        console.log("Rider location/status change detected:", {
                            riderId: rider._id,
                            isOnline: rider.isOnline,
                            hasLocation: !!rider.currentLocation,
                        });
                        // Send rider location update to all admins
                        this.sendRiderLocationUpdateToAdmins(rider);
                    }
                }
                catch (error) {
                    console.error("Error processing rider location change:", error);
                }
            });
            this.riderLocationChangeStream.on("error", (error) => {
                console.error("Rider location change stream error:", error);
                // Attempt to reinitialize after delay
                setTimeout(() => this.initializeRiderLocationChangeStream(), 5000);
            });
            this.riderLocationChangeStream.on("close", () => {
                console.log("Rider location change stream closed");
            });
            console.log("Rider location change stream initialized successfully");
        }
        catch (error) {
            console.error("Failed to initialize rider location change stream:", error);
        }
    }
    /**
     * Register a new SSE client
     */
    addClient(userId, userRole, response) {
        const userIdStr = userId.toString();
        const client = { userId, userRole, response };
        // Get or create client list for this user
        if (!this.clients.has(userIdStr)) {
            this.clients.set(userIdStr, []);
        }
        this.clients.get(userIdStr).push(client);
        console.log(`SSE client added for user ${userIdStr}. Total clients: ${this.getTotalClients()}`);
        // Setup headers
        response.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no", // Disable nginx buffering
        });
        // Send initial connection confirmation
        this.sendToClient(response, {
            type: "connected",
            message: "SSE connection established",
            timestamp: new Date().toISOString(),
        });
        // Handle client disconnect
        response.on("close", () => {
            this.removeClient(userIdStr, response);
        });
    }
    /**
     * Remove a disconnected client
     */
    removeClient(userId, response) {
        const userClients = this.clients.get(userId);
        if (userClients) {
            const filtered = userClients.filter((c) => c.response !== response);
            if (filtered.length === 0) {
                this.clients.delete(userId);
            }
            else {
                this.clients.set(userId, filtered);
            }
        }
        console.log(`SSE client removed for user ${userId}. Total clients: ${this.getTotalClients()}`);
    }
    /**
     * Send notification to a specific user (all their connected clients)
     */
    sendToUser(userId, notification) {
        const userClients = this.clients.get(userId);
        if (!userClients || userClients.length === 0) {
            console.log(`No SSE clients connected for user ${userId}`);
            return;
        }
        console.log(`Sending notification to ${userClients.length} client(s) for user ${userId}`);
        const data = {
            type: "notification",
            data: this.serializeNotification(notification),
        };
        userClients.forEach((client) => {
            this.sendToClient(client.response, data);
        });
    }
    /**
     * Send notification to all admin clients
     */
    sendToAllAdmins(notification) {
        let adminCount = 0;
        this.clients.forEach((userClients, userId) => {
            const adminClients = userClients.filter((c) => c.userRole === "admin");
            if (adminClients.length > 0) {
                adminCount += adminClients.length;
                const data = {
                    type: "notification",
                    data: this.serializeNotification(notification),
                };
                adminClients.forEach((client) => {
                    this.sendToClient(client.response, data);
                });
            }
        });
        console.log(`Notification sent to ${adminCount} admin client(s)`);
    }
    /**
     * Send stock alert notification to all kitchen clients
     */
    sendStockAlertToKitchen(notification) {
        let kitchenCount = 0;
        this.clients.forEach((userClients) => {
            const kitchenClients = userClients.filter((c) => c.userRole === "kitchen");
            if (kitchenClients.length > 0) {
                kitchenCount += kitchenClients.length;
                const data = {
                    type: "notification",
                    data: this.serializeNotification(notification),
                };
                kitchenClients.forEach((client) => {
                    this.sendToClient(client.response, data);
                });
            }
        });
        console.log(`Stock alert sent to ${kitchenCount} kitchen client(s)`);
    }
    /**
     * Send delivery task update to all admin clients
     */
    sendDeliveryTaskUpdateToAdmins(task, operationType) {
        let adminCount = 0;
        this.clients.forEach((userClients) => {
            const adminClients = userClients.filter((c) => c.userRole === "admin");
            if (adminClients.length > 0) {
                adminCount += adminClients.length;
                const data = {
                    type: "delivery_task_update",
                    operationType,
                    data: {
                        _id: task._id.toString(),
                        taskStatus: task.taskStatus,
                        assignedRiderId: task.assignedRiderId?.toString() ?? null,
                        deliveryArea: task.deliveryArea,
                        deliveryWindow: task.deliveryWindow,
                        deliveryDate: task.deliveryDate,
                    },
                };
                adminClients.forEach((client) => {
                    this.sendToClient(client.response, data);
                });
            }
        });
        console.log(`Delivery task update sent to ${adminCount} admin client(s)`);
    }
    /**
     * Send delivery task update to assigned rider
     */
    sendDeliveryTaskUpdateToRider(riderId, task, operationType) {
        const riderClients = this.clients.get(riderId);
        if (!riderClients || riderClients.length === 0) {
            console.log(`No SSE clients connected for rider ${riderId}`);
            return;
        }
        const data = {
            type: "delivery_task_update",
            operationType,
            data: {
                _id: task._id.toString(),
                taskStatus: task.taskStatus,
                assignedRiderId: task.assignedRiderId?.toString() ?? null,
                deliveryArea: task.deliveryArea,
                deliveryWindow: task.deliveryWindow,
                deliveryDate: task.deliveryDate,
            },
        };
        riderClients.forEach((client) => {
            this.sendToClient(client.response, data);
        });
        console.log(`Delivery task update sent to ${riderClients.length} rider client(s)`);
    }
    /**
     * Send rider location update to all admin clients
     */
    sendRiderLocationUpdateToAdmins(rider) {
        let adminCount = 0;
        this.clients.forEach((userClients) => {
            const adminClients = userClients.filter((c) => c.userRole === "admin");
            if (adminClients.length > 0) {
                adminCount += adminClients.length;
                const data = {
                    type: "rider_location_update",
                    data: {
                        _id: rider._id.toString(),
                        riderId: rider._id.toString(),
                        userId: rider.userId?.toString() ?? null,
                        riderName: rider.riderName,
                        isOnline: rider.isOnline,
                        currentLocation: rider.currentLocation
                            ? {
                                latitude: rider.currentLocation.latitude,
                                longitude: rider.currentLocation.longitude,
                                timestamp: rider.currentLocation.timestamp,
                                accuracy: rider.currentLocation.accuracy,
                                speed: rider.currentLocation.speed,
                                heading: rider.currentLocation.heading,
                            }
                            : null,
                        lastLocationUpdate: rider.lastLocationUpdate,
                        trackingStartedAt: rider.trackingStartedAt,
                        deliveryAreas: rider.deliveryAreas,
                    },
                };
                adminClients.forEach((client) => {
                    this.sendToClient(client.response, data);
                });
            }
        });
        console.log(`Rider location update sent to ${adminCount} admin client(s)`);
    }
    /**
     * Send data to a single client
     */
    sendToClient(response, data) {
        try {
            response.write(`data: ${JSON.stringify(data)}\n\n`);
            // Flush immediately to prevent buffering from delaying SSE delivery
            if (typeof response.flush === "function") {
                response.flush();
            }
        }
        catch (error) {
            console.error("Error sending to client:", error);
        }
    }
    /**
     * Send heartbeat to keep connections alive
     */
    sendHeartbeat() {
        let totalSent = 0;
        this.clients.forEach((userClients) => {
            userClients.forEach((client) => {
                try {
                    client.response.write(": heartbeat\n\n");
                    totalSent++;
                }
                catch (error) {
                    console.error("Error sending heartbeat:", error);
                }
            });
        });
        if (totalSent > 0) {
            console.log(`Heartbeat sent to ${totalSent} client(s)`);
        }
    }
    /**
     * Serialize notification for SSE
     */
    serializeNotification(notification) {
        return {
            _id: notification._id.toString(),
            category: notification.category,
            type: notification.type,
            priority: notification.priority,
            status: notification.status,
            recipientType: notification.recipientType,
            recipientId: notification.recipientId?.toString(),
            title: notification.title,
            message: notification.message,
            metadata: notification.metadata,
            actionUrl: notification.actionUrl,
            actionLabel: notification.actionLabel,
            readAt: notification.readAt,
            dismissedAt: notification.dismissedAt,
            createdAt: notification.createdAt,
            updatedAt: notification.updatedAt,
        };
    }
    /**
     * Get total number of connected clients
     */
    getTotalClients() {
        let total = 0;
        this.clients.forEach((userClients) => {
            total += userClients.length;
        });
        return total;
    }
    /**
     * Cleanup on service shutdown
     */
    cleanup() {
        console.log("Cleaning up SSE service...");
        if (this.changeStream) {
            this.changeStream.close();
        }
        if (this.deliveryTaskChangeStream) {
            this.deliveryTaskChangeStream.close();
        }
        if (this.riderLocationChangeStream) {
            this.riderLocationChangeStream.close();
        }
        // Close all client connections
        this.clients.forEach((userClients) => {
            userClients.forEach((client) => {
                try {
                    client.response.end();
                }
                catch (error) {
                    // Ignore errors on cleanup
                }
            });
        });
        this.clients.clear();
        this.isInitialized = false;
    }
}
exports.default = NotificationSSEService;
