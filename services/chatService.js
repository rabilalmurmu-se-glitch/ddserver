import {
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";
import { docClient } from "../config/db.js";

const CHATS_TABLE = "Chats";

function sanitizeUniqueStrings(values = []) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function normalizeChat(chat, currentUserId) {
  const participants = sanitizeUniqueStrings(chat.participants || []);
  const admins = sanitizeUniqueStrings(chat.admins || []);

  return {
    ...chat,
    participants,
    admins,
    isParticipant: participants.includes(currentUserId),
  };
}

async function getChatById(chatId) {
  const result = await docClient.send(
    new GetCommand({
      TableName: CHATS_TABLE,
      Key: { chatId },
    })
  );

  return result.Item || null;
}

function ensureParticipant(chat, userId) {
  if (!chat.participants?.includes(userId)) {
    throw new Error("You are not allowed to access this chat");
  }
}

export async function createChat(currentUserId, payload) {
  const participants = sanitizeUniqueStrings([
    ...payload.participants,
    currentUserId,
  ]);

  const admins = sanitizeUniqueStrings(
    payload.admins?.length ? payload.admins : payload.groupName ? [currentUserId] : []
  );

  const now = new Date().toISOString();
  const chat = {
    chatId: uuidv4(),
    lastMessageId: payload.lastMessageId,
    lastMessageContent: payload.lastMessageContent,
    lastMessageAt: payload.lastMessageAt,
    createdBy: payload.groupName ? payload.createdBy || currentUserId : undefined,
    groupName: payload.groupName,
    admins,
    participants,
    createdAt: now,
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: CHATS_TABLE,
      Item: chat,
    })
  );

  return normalizeChat(chat, currentUserId);
}

export async function listChats(currentUserId) {
  const result = await docClient.send(
    new ScanCommand({
      TableName: CHATS_TABLE,
      FilterExpression: "contains(participants, :userId)",
      ExpressionAttributeValues: {
        ":userId": currentUserId,
      },
    })
  );

  const chats = (result.Items || []).map((chat) =>
    normalizeChat(chat, currentUserId)
  );

  return chats.sort((a, b) => {
    const left = b.updatedAt || "";
    const right = a.updatedAt || "";
    return left.localeCompare(right);
  });
}

export async function getChatDetails(chatId, currentUserId) {
  const chat = await getChatById(chatId);
  if (!chat) {
    throw new Error("Chat not found");
  }

  ensureParticipant(chat, currentUserId);

  return normalizeChat(chat, currentUserId);
}

export async function updateChat(chatId, currentUserId, updates) {
  const existingChat = await getChatById(chatId);
  if (!existingChat) {
    throw new Error("Chat not found");
  }

  ensureParticipant(existingChat, currentUserId);

  const nextParticipants = updates.participants
    ? sanitizeUniqueStrings(updates.participants)
    : sanitizeUniqueStrings(existingChat.participants || []);

  if (!nextParticipants.includes(currentUserId)) {
    throw new Error("You cannot remove yourself from this chat");
  }

  const nextAdmins = updates.admins
    ? sanitizeUniqueStrings(updates.admins)
    : sanitizeUniqueStrings(existingChat.admins || []);

  const result = await docClient.send(
    new UpdateCommand({
      TableName: CHATS_TABLE,
      Key: { chatId },
      UpdateExpression:
        "SET lastMessageId = :lastMessageId, lastMessageContent = :lastMessageContent, lastMessageAt = :lastMessageAt, createdBy = :createdBy, groupName = :groupName, admins = :admins, participants = :participants, updatedAt = :updatedAt",
      ExpressionAttributeValues: {
        ":lastMessageId":
          updates.lastMessageId ?? existingChat.lastMessageId ?? null,
        ":lastMessageContent":
          updates.lastMessageContent ?? existingChat.lastMessageContent ?? null,
        ":lastMessageAt":
          updates.lastMessageAt ?? existingChat.lastMessageAt ?? null,
        ":createdBy": existingChat.createdBy ?? null,
        ":groupName": updates.groupName ?? existingChat.groupName ?? null,
        ":admins": nextAdmins,
        ":participants": nextParticipants,
        ":updatedAt": new Date().toISOString(),
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return normalizeChat(result.Attributes, currentUserId);
}
