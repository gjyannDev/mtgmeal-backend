import { z } from "zod";

const RedirectUrlSchema = z
  .string()
  .url("Invalid URL format")
  .refine(
    (value) => {
      if (value.includes("localhost")) return true; // allow http locally
      return value.startsWith("https://");
    },
    {
      message: "Production URLs must start with https://",
    },
  );

export const PaymentMethodTypeEnum = z.enum([
  "gcash",
  "paymaya",
  "card",
  "qrph",
]);

export const PaymentLineItemsSchema = z.object({
  currency: z.string(),
  amount: z.number(),
  name: z.string(),
  quantity: z.number().int(),
  description: z.string(),
});

export const PaymentAddressSchema = z.object({
  city: z.string(),
  country: z.string(),
  line1: z.string(),
  line2: z.string(),
  postal_code: z.string(),
  state: z.string(),
});

export const PaymentBillingSchema = z.object({
  address: PaymentAddressSchema,
  email: z.string().email("Invalid email address"),
  name: z.string(),
  phone: z.string().optional(),
});

export const MetaDataSchema = z.object({
  userId: z.string().min(1, "User id Required"),
  mealPlanId: z.string().min(1, "Meal plan id Required"),
  mealPlanName: z.string().nonempty("Meal plan name required"),
  unitPrice: z.number(),
  mealsPerDay: z.number(),
  calories: z.number(),
  quantity: z.number(),
  days: z.number().int().min(1, "Days is required"),
  deliveryWindow: z.string().min(1, "Deliveyr window is required"),
  deliveryType: z.string().min(1, "Deliveyr type is required"),
  label: z.string().nonempty("Label is required"),
  startDate: z.string().nonempty("Start date is required"),
  address: PaymentAddressSchema,
  deliveryArea: z.string().min(1, "Delivery area name is required"),
  addressId: z.string().min(1, "Address id is required"),
  customerNotes: z.string().optional().default(""),
});

export const CreateSessionSchema = z.object({
  billing: PaymentBillingSchema,
  lineItems: z
    .array(PaymentLineItemsSchema)
    .nonempty("At least one line item is required"),
  metaData: MetaDataSchema,
});

export const CreateSessionParamsSchema = z.object({
  billing: PaymentBillingSchema,
  line_items: z
    .array(PaymentLineItemsSchema)
    .nonempty("At least one line item is required"),
  metadata: MetaDataSchema,
  payment_method_types: z
    .array(PaymentMethodTypeEnum)
    .nonempty("At least one payment method is required"),
  send_email_receipt: z.boolean().default(false),
  show_description: z.boolean().default(true),
  show_line_items: z.boolean().default(true),
  description: z.string().nullable().optional(),
  cancel_url: RedirectUrlSchema,
  success_url: RedirectUrlSchema,
});

export const PaymongoCreateSessionAttributesSchema = z.object({
  data: z.object({
    attributes: CreateSessionParamsSchema,
  }),
});

//TODO: Extends this because it does not mathc on the returned data
export const PaymongoCreateSessionPayload = z.object({
  data: z.object({
    id: z.string(),
    type: z.string(),
    attributes: CreateSessionParamsSchema,
  }),
});

export type CreateSessionValueTypes = z.infer<typeof CreateSessionSchema>;

export type PaymongoCreateSessionAttributes = z.infer<
  typeof PaymongoCreateSessionAttributesSchema
>;

export type MetaDataValueTypes = z.infer<typeof MetaDataSchema>;
