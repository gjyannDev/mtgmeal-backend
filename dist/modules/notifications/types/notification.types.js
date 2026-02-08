"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationType = exports.NotificationRecipientType = exports.NotificationStatus = exports.NotificationPriority = exports.NotificationCategory = void 0;
var NotificationCategory;
(function (NotificationCategory) {
    NotificationCategory["Stock"] = "stock";
    NotificationCategory["Subscription"] = "subscription";
    NotificationCategory["Order"] = "order";
    NotificationCategory["Payment"] = "payment";
    NotificationCategory["System"] = "system";
    NotificationCategory["Delivery"] = "delivery";
})(NotificationCategory || (exports.NotificationCategory = NotificationCategory = {}));
var NotificationPriority;
(function (NotificationPriority) {
    NotificationPriority["Critical"] = "critical";
    NotificationPriority["High"] = "high";
    NotificationPriority["Medium"] = "medium";
    NotificationPriority["Low"] = "low";
    NotificationPriority["Good"] = "good";
})(NotificationPriority || (exports.NotificationPriority = NotificationPriority = {}));
var NotificationStatus;
(function (NotificationStatus) {
    NotificationStatus["Unread"] = "unread";
    NotificationStatus["Read"] = "read";
    NotificationStatus["Dismissed"] = "dismissed";
})(NotificationStatus || (exports.NotificationStatus = NotificationStatus = {}));
var NotificationRecipientType;
(function (NotificationRecipientType) {
    NotificationRecipientType["Admin"] = "admin";
    NotificationRecipientType["Rider"] = "rider";
    NotificationRecipientType["Customer"] = "customer";
    NotificationRecipientType["AllAdmins"] = "all_admins";
})(NotificationRecipientType || (exports.NotificationRecipientType = NotificationRecipientType = {}));
var NotificationType;
(function (NotificationType) {
    NotificationType["TwoWeekForecast"] = "two_week_forecast";
    NotificationType["Critical"] = "critical";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
