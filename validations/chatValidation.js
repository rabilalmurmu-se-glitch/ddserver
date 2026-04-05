import { z } from "zod";

const userIdSchema = z.string().trim().min(1, "participant userId is required");

const optionalNonEmptyString = z.string().trim().min(1).optional();

export const createChatSchema = z.object({
  lastMessageId: optionalNonEmptyString,
  lastMessageContent: optionalNonEmptyString,
  lastMessageAt: z.string().optional(),
  createdBy: z.string().trim().min(1).optional(),
  groupName: optionalNonEmptyString,
  admins: z.array(userIdSchema).optional(),
  participants: z
    .array(userIdSchema)
    .min(1, "participants must contain at least one userId"),
});

export const updateChatSchema = z
  .object({
    lastMessageId: optionalNonEmptyString,
    lastMessageContent: optionalNonEmptyString,
    lastMessageAt: z.string().optional(),
    groupName: optionalNonEmptyString,
    admins: z.array(userIdSchema).optional(),
    participants: z
      .array(userIdSchema)
      .min(1, "participants must contain at least one userId")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update",
  });
