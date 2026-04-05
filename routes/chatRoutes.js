import express from "express";
import {
  createChatHandler,
  getChatHandler,
  listChatsHandler,
  updateChatHandler,
} from "../controllers/chatController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createChatSchema,
  updateChatSchema,
} from "../validations/chatValidation.js";

const router = express.Router();

router.use(authenticate);

router.post("/", validateRequest(createChatSchema), createChatHandler);
router.get("/", listChatsHandler);
router.get("/:chatId", getChatHandler);
router.patch("/:chatId", validateRequest(updateChatSchema), updateChatHandler);

export default router;
