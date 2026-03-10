import { EventEmitter } from "events";
import { Response } from "express";
import NotificationModel from "../models/notification.model";
import {
  INotificationDocument,
  NotificationCategory,
  NotificationRecipientType,
} from "../types/notification.types";
import mongoose from "mongoose";

interface SSEClient {
  userId: string | mongoose.Types.ObjectId;
  userRole: string;
  response: Response;
}

interface DeliveryTaskChangeData {
  _id: mongoose.Types.ObjectId;
  taskStatus: string;
  assignedRiderId: mongoose.Types.ObjectId | null;
  deliveryArea: string;
  deliveryWindow: string;
  deliveryDate: string;
  orderCount?: number;
}

interface RiderLocationChangeData {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  riderName: string;
  isOnline: boolean;
  currentLocation: {
    latitude: number;
    longitude: number;
    timestamp: Date;
    accuracy?: number;
    speed?: number;
    heading?: number;
  } | null;
  lastLocationUpdate: Date | null;
  trackingStartedAt: Date | null;
  deliveryAreas: string[];
}

export default class NotificationSSEService {
  private eventEmitter = new EventEmitter();
  private changeStream: any;
  private deliveryTaskChangeStream: any;
  private riderLocationChangeStream: any;
  private clients: Map<string, SSEClient[]> = new Map(); // userId -> clients[]
  private isInitialized = false;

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
      this.changeStream = NotificationModel.watch([
        {
          $match: {
            operationType: { $in: ["insert", "update"] },
          },
        },
      ]);

      this.changeStream.on("change", (change: any) => {
        try {
          const notification = change.fullDocument as INotificationDocument;

          if (!notification) return;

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
          if (
            notification.recipientType === NotificationRecipientType.AllAdmins
          ) {
            this.sendToAllAdmins(notification);

            // Also send stock alerts to kitchen staff
            if (notification.category === NotificationCategory.Stock) {
              this.sendStockAlertToKitchen(notification);
            }
          }
        } catch (error) {
          console.error("Error processing notification change:", error);
        }
      });

      this.changeStream.on("error", (error: any) => {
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
    } catch (error) {
      console.error("Failed to initialize change stream:", error);
      this.isInitialized = false;
    }
  }

  /**
   * Initialize MongoDB Change Stream to watch for delivery task changes
   */
  private initializeDeliveryTaskChangeStream() {
    try {
      const DeliveryTaskModel = mongoose.model("DeliveryTask");

      this.deliveryTaskChangeStream = DeliveryTaskModel.watch([
        {
          $match: {
            operationType: { $in: ["insert", "update"] },
          },
        },
      ]);

      this.deliveryTaskChangeStream.on("change", (change: any) => {
        try {
          const task = change.fullDocument as DeliveryTaskChangeData;

          if (!task) return;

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
            this.sendDeliveryTaskUpdateToRider(
              task.assignedRiderId.toString(),
              task,
              change.operationType,
            );
          }
        } catch (error) {
          console.error("Error processing delivery task change:", error);
        }
      });

      this.deliveryTaskChangeStream.on("error", (error: any) => {
        console.error("Delivery task change stream error:", error);
        // Attempt to reinitialize after delay
        setTimeout(() => this.initializeDeliveryTaskChangeStream(), 5000);
      });

      this.deliveryTaskChangeStream.on("close", () => {
        console.log("Delivery task change stream closed");
      });

      console.log("Delivery task change stream initialized successfully");
    } catch (error) {
      console.error("Failed to initialize delivery task change stream:", error);
    }
  }

  /**
   * Initialize MongoDB Change Stream to watch for rider location changes
   */
  private initializeRiderLocationChangeStream() {
    try {
      const RiderProfileModel = mongoose.model("RiderProfile");

      this.riderLocationChangeStream = RiderProfileModel.watch(
        [
          {
            $match: {
              operationType: "update",
              "updateDescription.updatedFields": {
                $exists: true,
              },
            },
          },
        ],
        { fullDocument: "updateLookup" },
      );

      this.riderLocationChangeStream.on("change", (change: any) => {
        try {
          const rider = change.fullDocument as RiderLocationChangeData;
          const updatedFields = change.updateDescription?.updatedFields || {};

          if (!rider) return;

          // Only broadcast if location or online status changed
          const locationUpdated =
            updatedFields.currentLocation !== undefined ||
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
        } catch (error) {
          console.error("Error processing rider location change:", error);
        }
      });

      this.riderLocationChangeStream.on("error", (error: any) => {
        console.error("Rider location change stream error:", error);
        // Attempt to reinitialize after delay
        setTimeout(() => this.initializeRiderLocationChangeStream(), 5000);
      });

      this.riderLocationChangeStream.on("close", () => {
        console.log("Rider location change stream closed");
      });

      console.log("Rider location change stream initialized successfully");
    } catch (error) {
      console.error(
        "Failed to initialize rider location change stream:",
        error,
      );
    }
  }

  /**
   * Register a new SSE client
   */
  addClient(
    userId: string | mongoose.Types.ObjectId,
    userRole: string,
    response: Response,
  ) {
    const userIdStr = userId.toString();
    const client: SSEClient = { userId, userRole, response };

    // Get or create client list for this user
    if (!this.clients.has(userIdStr)) {
      this.clients.set(userIdStr, []);
    }

    this.clients.get(userIdStr)!.push(client);

    console.log(
      `SSE client added for user ${userIdStr}. Total clients: ${this.getTotalClients()}`,
    );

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
  private removeClient(userId: string, response: Response) {
    const userClients = this.clients.get(userId);
    if (userClients) {
      const filtered = userClients.filter((c) => c.response !== response);

      if (filtered.length === 0) {
        this.clients.delete(userId);
      } else {
        this.clients.set(userId, filtered);
      }
    }

    console.log(
      `SSE client removed for user ${userId}. Total clients: ${this.getTotalClients()}`,
    );
  }

  /**
   * Send notification to a specific user (all their connected clients)
   */
  private sendToUser(userId: string, notification: INotificationDocument) {
    const userClients = this.clients.get(userId);

    if (!userClients || userClients.length === 0) {
      console.log(`No SSE clients connected for user ${userId}`);
      return;
    }

    console.log(
      `Sending notification to ${userClients.length} client(s) for user ${userId}`,
    );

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
  private sendToAllAdmins(notification: INotificationDocument) {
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
  private sendStockAlertToKitchen(notification: INotificationDocument) {
    let kitchenCount = 0;

    this.clients.forEach((userClients) => {
      const kitchenClients = userClients.filter(
        (c) => c.userRole === "kitchen",
      );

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
  private sendDeliveryTaskUpdateToAdmins(
    task: DeliveryTaskChangeData,
    operationType: string,
  ) {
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
  private sendDeliveryTaskUpdateToRider(
    riderId: string,
    task: DeliveryTaskChangeData,
    operationType: string,
  ) {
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

    console.log(
      `Delivery task update sent to ${riderClients.length} rider client(s)`,
    );
  }

  /**
   * Send rider location update to all admin clients
   */
  private sendRiderLocationUpdateToAdmins(rider: RiderLocationChangeData) {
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
  private sendToClient(response: Response, data: any) {
    try {
      response.write(`data: ${JSON.stringify(data)}\n\n`);
      // Flush immediately to prevent buffering from delaying SSE delivery
      if (typeof (response as any).flush === "function") {
        (response as any).flush();
      }
    } catch (error) {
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
        } catch (error) {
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
  private serializeNotification(notification: INotificationDocument) {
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
  getTotalClients(): number {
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
        } catch (error) {
          // Ignore errors on cleanup
        }
      });
    });

    this.clients.clear();
    this.isInitialized = false;
  }
}
