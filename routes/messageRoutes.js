import express from "express";
import {
  createMessageHandler,
  listMessagesHandler,
  updateMessageStatusHandler,
} from "../controllers/messageController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createMessageSchema,
  updateMessageStatusSchema,
} from "../validations/messageValidation.js";

const router = express.Router();

router.use(authenticate);

router.post("/", validateRequest(createMessageSchema), createMessageHandler);
router.get("/chat/:chatId", listMessagesHandler);
router.patch(
  "/:chatId/:timestamp/status",
  validateRequest(updateMessageStatusSchema),
  updateMessageStatusHandler
);

export default router;
