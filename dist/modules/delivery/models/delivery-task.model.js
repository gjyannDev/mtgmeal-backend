"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const delivery_task_types_1 = require("../types/delivery-task.types");
const DeliveryTaskSchema = new mongoose_1.default.Schema({
    orderIds: [
        {
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: "Orders",
            required: true,
        },
    ],
    addressId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Address",
        required: true,
    },
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    assignedRiderId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "RiderProfile",
        default: null,
    },
    deliveryArea: { type: String, required: true },
    deliveryWindow: { type: String, required: true },
    deliveryDate: { type: String, required: true },
    taskStatus: {
        type: String,
        enum: Object.values(delivery_task_types_1.DeliveryTaskStatus),
        default: delivery_task_types_1.DeliveryTaskStatus.Pending,
    },
    notes: { type: String, default: "" },
    mealPlanName: { type: String, default: "" },
    mealsPerDay: { type: Number, default: 0 },
    calories: { type: Number, default: 0 },
    completedAt: { type: Date, default: null },
    proofOfDeliveryUrl: { type: String, default: null },
    coordinates: {
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
        accuracy: {
            type: String,
            enum: ["rooftop", "street", "city", "none", "manual"],
            default: "none",
        },
    },
    routeSequence: { type: Number, default: null },
    holdReason: { type: String, default: "" },
    originalDeliveryDate: { type: String, default: null },
}, { timestamps: true });
// Compound index for efficient querying
DeliveryTaskSchema.index({ userId: 1, deliveryArea: 1, deliveryWindow: 1, deliveryDate: 1 }, {
    unique: true,
    partialFilterExpression: {
        taskStatus: { $nin: ["completed", "cancelled", "on_hold"] },
    },
});
DeliveryTaskSchema.index({ assignedRiderId: 1, taskStatus: 1 });
DeliveryTaskSchema.index({ userId: 1, addressId: 1, deliveryDate: 1 });
const DeliveryTask = mongoose_1.default.model("DeliveryTask", DeliveryTaskSchema);
exports.default = DeliveryTask;
