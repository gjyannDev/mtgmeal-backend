"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetRiderTaskStatsQuerySchema = exports.GetOnlineRidersQuerySchema = exports.EndShiftBodySchema = exports.StartShiftBodySchema = exports.UpdateRiderLocationBodySchema = exports.UpdateRiderProfileBodySchema = exports.CreateRiderProfileBodySchema = exports.OrderIdsParamsSchema = exports.OrderIdParamsSchema = exports.TaskIdParamsSchema = exports.MarkOrderPickedUpBodySchema = exports.GetTasksForRouteOptimizerQuerySchema = exports.AssignRiderWithSequencesBodySchema = exports.UpdateTaskSequencesBodySchema = exports.UpdateTaskStatusBodySchema = exports.CreateAssignedMultipleTaskSchema = exports.AssignRiderBodySchema = exports.CreateDeliveryTasksFromGroupingBodySchema = exports.CreateDeliveryTaskBodySchema = exports.GetRiderTasksQuerySchema = exports.GetRidersQuerySchema = exports.GetDeliveryTasksQuerySchema = exports.GetPickUpOrdersQuerySchema = exports.GetUnassignedOrdersQuerySchema = void 0;
const common_schema_1 = require("../../shared/schema/common.schema");
const zod_1 = require("zod");
const delivery_task_types_1 = require("./types/delivery-task.types");
// ============ Common Schemas ============
const ObjectIdStringSchema = zod_1.z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");
const DeliveryWindowSchema = zod_1.z.enum(["AM", "PM"]);
// ============ Filter Schemas ============
const DeliveryBoardFilterSchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryArea: zod_1.z.string().optional(),
    deliveryWindow: DeliveryWindowSchema.optional(),
});
const PickUpFilterSchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryArea: zod_1.z.string().optional(),
    deliveryWindow: DeliveryWindowSchema.optional(),
});
const DeliveryTaskFilterSchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryArea: zod_1.z.string().optional(),
    deliveryWindow: DeliveryWindowSchema.optional(),
    taskStatus: zod_1.z
        .enum([
        delivery_task_types_1.DeliveryTaskStatus.Pending,
        delivery_task_types_1.DeliveryTaskStatus.Assigned,
        delivery_task_types_1.DeliveryTaskStatus.OutForDelivery,
        delivery_task_types_1.DeliveryTaskStatus.Completed,
        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
        delivery_task_types_1.DeliveryTaskStatus.OnHold,
    ])
        .optional(),
    assignedRiderId: ObjectIdStringSchema.optional(),
});
// ============ Query Schemas ============
exports.GetUnassignedOrdersQuerySchema = common_schema_1.PaginationQuerySchema.and(DeliveryBoardFilterSchema).transform((query) => {
    const { pageIndex, pageSize, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: filters,
    };
});
exports.GetPickUpOrdersQuerySchema = common_schema_1.PaginationQuerySchema.and(PickUpFilterSchema).transform((query) => {
    const { pageIndex, pageSize, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: filters,
    };
});
exports.GetDeliveryTasksQuerySchema = common_schema_1.PaginationQuerySchema.and(DeliveryTaskFilterSchema).transform((query) => {
    const { pageIndex, pageSize, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: filters,
    };
});
exports.GetRidersQuerySchema = zod_1.z.object({
    deliveryArea: zod_1.z.string().optional(),
    deliveryWindow: DeliveryWindowSchema.optional(),
    isActive: zod_1.z
        .string()
        .transform((val) => val === "true")
        .optional(),
});
exports.GetRiderTasksQuerySchema = common_schema_1.PaginationQuerySchema.and(zod_1.z.object({
    riderId: ObjectIdStringSchema,
    deliveryDate: common_schema_1.DateSchema.optional(),
})).transform((query) => {
    const { pageIndex, pageSize, riderId, deliveryDate } = query;
    return {
        pageIndex,
        pageSize,
        riderId,
        deliveryDate,
    };
});
// ============ Body Schemas ============
exports.CreateDeliveryTaskBodySchema = zod_1.z.object({
    orderIds: zod_1.z.array(ObjectIdStringSchema).min(1, "At least one order required"),
});
exports.CreateDeliveryTasksFromGroupingBodySchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryArea: zod_1.z.string().optional(),
    deliveryWindow: zod_1.z.string().optional(),
});
exports.AssignRiderBodySchema = zod_1.z.object({
    riderId: ObjectIdStringSchema,
});
exports.CreateAssignedMultipleTaskSchema = exports.CreateDeliveryTasksFromGroupingBodySchema.and(exports.AssignRiderBodySchema);
exports.UpdateTaskStatusBodySchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(delivery_task_types_1.DeliveryTaskStatus),
});
// Route Optimizer Schemas
exports.UpdateTaskSequencesBodySchema = zod_1.z.object({
    sequences: zod_1.z.array(zod_1.z.object({
        taskId: ObjectIdStringSchema,
        routeSequence: zod_1.z.number().min(1),
    })),
});
exports.AssignRiderWithSequencesBodySchema = zod_1.z.object({
    taskIds: zod_1.z.array(ObjectIdStringSchema).min(1, "At least one task required"),
    riderId: ObjectIdStringSchema,
    sequences: zod_1.z
        .array(zod_1.z.object({
        taskId: ObjectIdStringSchema,
        routeSequence: zod_1.z.number().min(1),
    }))
        .optional(),
});
exports.GetTasksForRouteOptimizerQuerySchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryArea: zod_1.z.string().min(1, "Delivery area is required"),
    deliveryWindow: DeliveryWindowSchema,
    assignedRiderId: ObjectIdStringSchema.optional(),
});
exports.MarkOrderPickedUpBodySchema = zod_1.z.object({
    orderId: ObjectIdStringSchema,
});
// ============ Params Schemas ============
exports.TaskIdParamsSchema = zod_1.z.object({
    taskId: ObjectIdStringSchema,
});
exports.OrderIdParamsSchema = zod_1.z.object({
    orderId: ObjectIdStringSchema,
});
exports.OrderIdsParamsSchema = zod_1.z.object({
    orderIds: zod_1.z.array(ObjectIdStringSchema),
});
// ============ Rider Profile Schemas ============
exports.CreateRiderProfileBodySchema = zod_1.z.object({
    userId: ObjectIdStringSchema,
    deliveryAreas: zod_1.z
        .array(zod_1.z.string())
        .min(1, "At least one delivery area required"),
    availableWindows: zod_1.z
        .array(DeliveryWindowSchema)
        .min(1, "At least one window required"),
    vehicleType: zod_1.z.string().optional(),
    vehiclePlateNumber: zod_1.z.string().optional(),
    phoneNumber: zod_1.z.string().optional(),
    riderName: zod_1.z.string(),
});
exports.UpdateRiderProfileBodySchema = zod_1.z.object({
    deliveryAreas: zod_1.z.array(zod_1.z.string()).optional(),
    availableWindows: zod_1.z.array(DeliveryWindowSchema).optional(),
    vehicleType: zod_1.z.string().optional(),
    vehiclePlateNumber: zod_1.z.string().optional(),
    phoneNumber: zod_1.z.string().optional(),
    isActive: zod_1.z.boolean().optional(),
});
// ============ GPS Tracking Schemas ============
exports.UpdateRiderLocationBodySchema = zod_1.z.object({
    latitude: zod_1.z.number().min(-90).max(90),
    longitude: zod_1.z.number().min(-180).max(180),
    accuracy: zod_1.z.number().optional(),
    speed: zod_1.z.number().optional(),
    heading: zod_1.z.number().min(0).max(360).optional(),
});
exports.StartShiftBodySchema = zod_1.z.object({});
exports.EndShiftBodySchema = zod_1.z.object({});
exports.GetOnlineRidersQuerySchema = zod_1.z.object({
    deliveryArea: zod_1.z.string().optional(),
});
exports.GetRiderTaskStatsQuerySchema = zod_1.z.object({
    riderId: ObjectIdStringSchema,
    deliveryDate: common_schema_1.DateSchema.optional(),
});
