import {
  DateSchema,
  PaginationQuerySchema,
} from "@/shared/schema/common.schema";
import { z } from "zod";
import { DeliveryTaskStatus } from "./types/delivery-task.types";

// ============ Common Schemas ============
const ObjectIdStringSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const DeliveryWindowSchema = z.enum(["AM", "PM"]);

// ============ Filter Schemas ============
const DeliveryBoardFilterSchema = z.object({
  deliveryDate: DateSchema,
  deliveryArea: z.string().optional(),
  deliveryWindow: DeliveryWindowSchema.optional(),
});

const PickUpFilterSchema = z.object({
  deliveryDate: DateSchema,
  deliveryArea: z.string().optional(),
  deliveryWindow: DeliveryWindowSchema.optional(),
});

const DeliveryTaskFilterSchema = z.object({
  deliveryDate: DateSchema,
  deliveryArea: z.string().optional(),
  deliveryWindow: DeliveryWindowSchema.optional(),
  taskStatus: z
    .enum([
      DeliveryTaskStatus.Pending,
      DeliveryTaskStatus.Assigned,
      DeliveryTaskStatus.OutForDelivery,
      DeliveryTaskStatus.Completed,
      DeliveryTaskStatus.Cancelled,
      DeliveryTaskStatus.OnHold,
    ])
    .optional(),
  assignedRiderId: ObjectIdStringSchema.optional(),
});

// ============ Query Schemas ============
export const GetUnassignedOrdersQuerySchema = PaginationQuerySchema.and(
  DeliveryBoardFilterSchema,
).transform((query) => {
  const { pageIndex, pageSize, ...filters } = query;
  return {
    pageIndex,
    pageSize,
    filter: filters,
  };
});

export const GetPickUpOrdersQuerySchema = PaginationQuerySchema.and(
  PickUpFilterSchema,
).transform((query) => {
  const { pageIndex, pageSize, ...filters } = query;
  return {
    pageIndex,
    pageSize,
    filter: filters,
  };
});

export const GetDeliveryTasksQuerySchema = PaginationQuerySchema.and(
  DeliveryTaskFilterSchema,
).transform((query) => {
  const { pageIndex, pageSize, ...filters } = query;
  return {
    pageIndex,
    pageSize,
    filter: filters,
  };
});

export const GetRidersQuerySchema = z.object({
  deliveryArea: z.string().optional(),
  deliveryWindow: DeliveryWindowSchema.optional(),
  isActive: z
    .string()
    .transform((val) => val === "true")
    .optional(),
});

export const GetRiderTasksQuerySchema = PaginationQuerySchema.and(
  z.object({
    riderId: ObjectIdStringSchema,
    deliveryDate: DateSchema.optional(),
  }),
).transform((query) => {
  const { pageIndex, pageSize, riderId, deliveryDate } = query;
  return {
    pageIndex,
    pageSize,
    riderId,
    deliveryDate,
  };
});

// ============ Body Schemas ============
export const CreateDeliveryTaskBodySchema = z.object({
  orderIds: z.array(ObjectIdStringSchema).min(1, "At least one order required"),
});

export const CreateDeliveryTasksFromGroupingBodySchema = z.object({
  deliveryDate: DateSchema,
  deliveryArea: z.string().min(1, "Delivery area is required"),
  deliveryWindow: DeliveryWindowSchema,
});

export const AssignRiderBodySchema = z.object({
  riderId: ObjectIdStringSchema,
});

export const CreateAssignedMultipleTaskSchema =
  CreateDeliveryTasksFromGroupingBodySchema.and(AssignRiderBodySchema);

export const UpdateTaskStatusBodySchema = z.object({
  status: z.nativeEnum(DeliveryTaskStatus),
});

// Route Optimizer Schemas
export const UpdateTaskSequencesBodySchema = z.object({
  sequences: z.array(
    z.object({
      taskId: ObjectIdStringSchema,
      routeSequence: z.number().min(1),
    }),
  ),
});

export const AssignRiderWithSequencesBodySchema = z.object({
  taskIds: z.array(ObjectIdStringSchema).min(1, "At least one task required"),
  riderId: ObjectIdStringSchema,
  sequences: z
    .array(
      z.object({
        taskId: ObjectIdStringSchema,
        routeSequence: z.number().min(1),
      }),
    )
    .optional(),
});

export const GetTasksForRouteOptimizerQuerySchema = z.object({
  deliveryDate: DateSchema,
  deliveryArea: z.string().min(1, "Delivery area is required"),
  deliveryWindow: DeliveryWindowSchema,
  assignedRiderId: ObjectIdStringSchema.optional(),
});

export const MarkOrderPickedUpBodySchema = z.object({
  orderId: ObjectIdStringSchema,
});

// ============ Params Schemas ============
export const TaskIdParamsSchema = z.object({
  taskId: ObjectIdStringSchema,
});

export const OrderIdParamsSchema = z.object({
  orderId: ObjectIdStringSchema,
});

export const OrderIdsParamsSchema = z.object({
  orderIds: z.array(ObjectIdStringSchema),
});

// ============ Rider Profile Schemas ============
export const CreateRiderProfileBodySchema = z.object({
  userId: ObjectIdStringSchema,
  deliveryAreas: z
    .array(z.string())
    .min(1, "At least one delivery area required"),
  availableWindows: z
    .array(DeliveryWindowSchema)
    .min(1, "At least one window required"),
  vehicleType: z.string().optional(),
  vehiclePlateNumber: z.string().optional(),
  phoneNumber: z.string().optional(),
  riderName: z.string(),
});

export const UpdateRiderProfileBodySchema = z.object({
  deliveryAreas: z.array(z.string()).optional(),
  availableWindows: z.array(DeliveryWindowSchema).optional(),
  vehicleType: z.string().optional(),
  vehiclePlateNumber: z.string().optional(),
  phoneNumber: z.string().optional(),
  isActive: z.boolean().optional(),
});

// ============ GPS Tracking Schemas ============
export const UpdateRiderLocationBodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
  speed: z.number().optional(),
  heading: z.number().min(0).max(360).optional(),
});

export const StartShiftBodySchema = z.object({});

export const EndShiftBodySchema = z.object({});

export const GetOnlineRidersQuerySchema = z.object({
  deliveryArea: z.string().optional(),
});

export const GetRiderTaskStatsQuerySchema = z.object({
  riderId: ObjectIdStringSchema,
  deliveryDate: DateSchema.optional(),
});

// ============ Type Exports ============
export type GetUnassignedOrdersQuery = z.infer<
  typeof GetUnassignedOrdersQuerySchema
>;
export type GetDeliveryTasksQuery = z.infer<typeof GetDeliveryTasksQuerySchema>;
export type GetRidersQuery = z.infer<typeof GetRidersQuerySchema>;
export type GetRiderTasksQuery = z.infer<typeof GetRiderTasksQuerySchema>;
export type CreateDeliveryTaskBody = z.infer<
  typeof CreateDeliveryTaskBodySchema
>;
export type CreateDeliveryTasksFromGroupingBody = z.infer<
  typeof CreateDeliveryTasksFromGroupingBodySchema
>;
export type AssignRiderBody = z.infer<typeof AssignRiderBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof UpdateTaskStatusBodySchema>;
export type CreateRiderProfileBody = z.infer<
  typeof CreateRiderProfileBodySchema
>;
export type UpdateRiderProfileBody = z.infer<
  typeof UpdateRiderProfileBodySchema
>;
export type UpdateTaskSequencesBody = z.infer<
  typeof UpdateTaskSequencesBodySchema
>;
export type AssignRiderWithSequencesBody = z.infer<
  typeof AssignRiderWithSequencesBodySchema
>;
export type GetTasksForRouteOptimizerQuery = z.infer<
  typeof GetTasksForRouteOptimizerQuerySchema
>;

// GPS Tracking Types
export type UpdateRiderLocationBody = z.infer<
  typeof UpdateRiderLocationBodySchema
>;
export type GetOnlineRidersQuery = z.infer<typeof GetOnlineRidersQuerySchema>;
export type GetRiderTaskStatsQuery = z.infer<
  typeof GetRiderTaskStatsQuerySchema
>;
