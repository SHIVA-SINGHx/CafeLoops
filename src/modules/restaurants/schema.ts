import { z } from "zod";

export const createRestaurantSchema = z.object({
  restaurantName: z.string().trim().min(2).max(120),
  businessType: z.enum(["CAFE", "RESTAURANT", "BAKERY", "OTHER"]),
  contactPhone: z.string().trim().max(32).optional().or(z.literal("")),
  branchName: z.string().trim().min(2).max(120),
  addressLine1: z.string().trim().min(3).max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(16),
  timezone: z.string().trim().min(3).max(100).default("Asia/Kolkata"),
});

export type CreateRestaurantInput = z.infer<typeof createRestaurantSchema>;
