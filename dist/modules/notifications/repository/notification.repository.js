"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const notification_model_1 = __importDefault(require("../../../modules/notifications/models/notification.model"));
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
class NotificationRepository extends BaseRepository_1.default {
    constructor() {
        super(notification_model_1.default);
        this.createNotificationRepository = async (data, session) => {
            return this.create(data, session);
        };
        this.findActiveNotificationForItem = async (itemId) => {
            return this.findOne({
                filter: {
                    "metadata.itemId": itemId,
                    status: { $in: ["unread", "read"] }, // Not dismissed
                },
            });
        };
    }
}
exports.default = NotificationRepository;
