import z from "zod";
import {
  FeedbackCategory,
  FeedbackStatus,
} from "./types/customer-feedback.types";

export const CreateCustomerFeedbackSchema = z.object({
  userId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID")
    .optional(),
  customerName: z.string().min(1, "Customer name is required"),
  email: z.string().email("Invalid email address"),
  category: z.nativeEnum(FeedbackCategory),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

export const UpdateCustomerFeedbackSchema = z.object({
  status: z.nativeEnum(FeedbackStatus),
});

export const GetAllCustomerFeedbackQuerySchema = z.object({
  status: z.nativeEnum(FeedbackStatus).optional(),
  category: z.nativeEnum(FeedbackCategory).optional(),
  pageIndex: z.coerce.number().min(0).default(0),
  pageSize: z.coerce.number().min(1).max(100).default(10),
});
