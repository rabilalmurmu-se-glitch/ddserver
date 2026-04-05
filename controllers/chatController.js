import {
  createChat,
  getChatDetails,
  listChats,
  updateChat,
} from "../services/chatService.js";

function getStatusCode(errorMessage) {
  if (errorMessage.includes("must be") || errorMessage.includes("required")) {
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

  if (errorMessage === "Chat not found") {
    return 404;
  }

  if (errorMessage === "You cannot remove yourself from this chat") {
    return 400;
  }

  return 500;
}

function handleError(res, error) {
  const message = error.message || "Something went wrong";
  res.status(getStatusCode(message)).json({ message });
}

export async function createChatHandler(req, res) {
  try {
    const chat = await createChat(req.user.userId, req.body);
    res.status(201).json({ chat });
  } catch (error) {
    handleError(res, error);
  }
}

export async function listChatsHandler(req, res) {
  try {
    const chats = await listChats(req.user.userId);
    res.status(200).json({ chats });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getChatHandler(req, res) {
  try {
    const chat = await getChatDetails(req.params.chatId, req.user.userId);
    res.status(200).json({ chat });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateChatHandler(req, res) {
  try {
    const chat = await updateChat(
      req.params.chatId,
      req.user.userId,
      req.body
    );
    res.status(200).json({ chat });
  } catch (error) {
    handleError(res, error);
  }
}
