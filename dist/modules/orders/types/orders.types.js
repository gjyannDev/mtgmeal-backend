"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderStatus = exports.SubscriptionStatus = void 0;
var SubscriptionStatus;
(function (SubscriptionStatus) {
    SubscriptionStatus["Active"] = "active";
    SubscriptionStatus["Cancelled"] = "cancelled";
    SubscriptionStatus["Completed"] = "completed";
})(SubscriptionStatus || (exports.SubscriptionStatus = SubscriptionStatus = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["Scheduled"] = "scheduled";
    OrderStatus["InKitchen"] = "in_kitchen";
    OrderStatus["Prepared"] = "prepared";
    OrderStatus["Assigned"] = "assigned";
    OrderStatus["OutForDelivery"] = "out_for_delivery";
    OrderStatus["Delivered"] = "delivered";
    OrderStatus["PickedUp"] = "picked_up";
    OrderStatus["Cancelled"] = "cancelled";
    OrderStatus["OnHold"] = "on_hold";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
