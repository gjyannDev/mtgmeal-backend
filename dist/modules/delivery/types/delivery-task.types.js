"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryType = exports.DeliveryTaskStatus = void 0;
// ============ Delivery Task Status Enum ============
var DeliveryTaskStatus;
(function (DeliveryTaskStatus) {
    DeliveryTaskStatus["Pending"] = "pending";
    DeliveryTaskStatus["Assigned"] = "assigned";
    DeliveryTaskStatus["OutForDelivery"] = "out_for_delivery";
    DeliveryTaskStatus["Completed"] = "completed";
    DeliveryTaskStatus["Cancelled"] = "cancelled";
    DeliveryTaskStatus["OnHold"] = "on_hold";
})(DeliveryTaskStatus || (exports.DeliveryTaskStatus = DeliveryTaskStatus = {}));
// ============ Delivery Type Enum ============
var DeliveryType;
(function (DeliveryType) {
    DeliveryType["Delivery"] = "delivery";
    DeliveryType["Pickup"] = "pickup";
})(DeliveryType || (exports.DeliveryType = DeliveryType = {}));
