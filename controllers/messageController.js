import {
  createMessage,
  listMessages,
  updateMessageStatus,
} from "../services/messageService.js";

function getStatusCode(errorMessage) {
  if (
    errorMessage.includes("must be") ||
    errorMessage.includes("required") ||
    errorMessage === "Invalid message timestamp"
  ) {
    return 400;
  }

  if (
    errorMessage === "Missing authorization token" ||
    errorMessage === "Invalid token signature" ||
    errorMessage === "Token has expired" ||
    errorMessage === "You are not allowed to access this chat"
  ) {
    return 401;
  }

  if (errorMessage === "Chat not found" || errorMessage === "Message not found") {
    return 404;
  }

  return 500;
}

function handleError(res, error) {
  const message = error.message || "Something went wrong";
  res.status(getStatusCode(message)).json({ message });
}

export async function createMessageHandler(req, res) {
  try {
    const message = await createMessage(req.user.userId, req.body);
    res.status(201).json({ message });
  } catch (error) {
    handleError(res, error);
  }
}

export async function listMessagesHandler(req, res) {
  try {
    const messages = await listMessages(req.params.chatId, req.user.userId);
    res.status(200).json({ messages });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateMessageStatusHandler(req, res) {
  try {
    const message = await updateMessageStatus(
      req.params.chatId,
      req.params.timestamp,
      req.user.userId,
      req.body.status
    );
    res.status(200).json({ message });
  } catch (error) {
    handleError(res, error);
  }
}
