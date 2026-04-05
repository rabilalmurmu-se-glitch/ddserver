import { z } from "zod";

const messageTypeEnum = z.enum(["text", "image", "file", "video"]);
const messageStatusEnum = z.enum(["sent", "deleveret", "seen"]);

export const createMessageSchema = z.object({
  chatId: z.string().trim().min(1, "chatId is required"),
  messageType: messageTypeEnum,
  messageContent: z.string().trim().min(1, "messageContent is required"),
  status: messageStatusEnum.optional(),
});

export const updateMessageStatusSchema = z.object({
  status: messageStatusEnum,
});
