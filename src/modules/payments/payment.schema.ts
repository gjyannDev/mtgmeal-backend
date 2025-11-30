import { string, success, z } from "zod";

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
    }
  );

export const PaymentMethodTypeEnum = z.enum(["gcash", "paymaya", "card"]);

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

export const CreateSessionSchema = z.object({
  billing: PaymentBillingSchema,
  lineItems: z
    .array(PaymentLineItemsSchema)
    .nonempty("At least one line item is required"),
});

export const CreateSessionParamsSchema = z.object({
  billing: PaymentBillingSchema,
  line_items: z
    .array(PaymentLineItemsSchema)
    .nonempty("At least one line item is required"),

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

  })
})

export type CreateSessionValueTypes = z.infer<typeof CreateSessionSchema>;

export type PaymongoCreateSessionAttributes = z.infer<
  typeof PaymongoCreateSessionAttributesSchema
>;
