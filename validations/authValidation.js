import { z } from "zod";

const optionalTrimmedString = z
  .string()
  .trim()
  .min(1)
  .optional();

export const registerSchema = z.object({
  userName: z.string().trim().min(2, "userName must be at least 2 characters"),
  emailId: z.email("emailId must be a valid email address"),
  mobile: optionalTrimmedString,
  password: z.string().min(6, "password must be at least 6 characters"),
  photo: optionalTrimmedString,
  bio: optionalTrimmedString,
});

export const loginSchema = z.object({
  emailId: z.email("emailId must be a valid email address"),
  password: z.string().min(1, "password is required"),
});

export const forgotPasswordSchema = z.object({
  emailId: z.email("emailId must be a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "token is required"),
  password: z.string().min(6, "password must be at least 6 characters"),
});

export const updateUserSchema = z
  .object({
    userName: z
      .string()
      .trim()
      .min(2, "userName must be at least 2 characters")
      .optional(),
    emailId: z.email("emailId must be a valid email address").optional(),
    mobile: optionalTrimmedString,
    photo: optionalTrimmedString,
    bio: optionalTrimmedString,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update",
  });
