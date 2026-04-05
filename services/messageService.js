import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";
import { docClient } from "../config/db.js";
import { getChatDetails } from "./chatService.js";

const CHATS_TABLE = "Chats";
const MESSAGES_TABLE = "Messages";

function normalizeMessage(message) {
  return {
    ...message,
    status: message.status || "sent",
  };
}

async function getMessage(chatId, timestamp) {
  const result = await docClient.send(
    new GetCommand({
      TableName: MESSAGES_TABLE,
      Key: {
        chatId,
        timestamp,
      },
    })
  );

  return result.Item || null;
}

export async function createMessage(currentUserId, payload) {
  const chat = await getChatDetails(payload.chatId, currentUserId);
  const timestamp = Date.now();
  const now = new Date(timestamp).toISOString();

  const message = {
    chatId: payload.chatId,
    timestamp,
    messageId: uuidv4(),
    senderId: currentUserId,
    messageType: payload.messageType,
    messageContent: payload.messageContent.trim(),
    status: payload.status || "sent",
    createdAt: now,
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: MESSAGES_TABLE,
      Item: message,
    })
  );

  await docClient.send(
    new UpdateCommand({
      TableName: CHATS_TABLE,
      Key: { chatId: chat.chatId },
      UpdateExpression:
        "SET lastMessageId = :lastMessageId, lastMessageContent = :lastMessageContent, lastMessageAt = :lastMessageAt, updatedAt = :updatedAt",
      ExpressionAttributeValues: {
        ":lastMessageId": message.messageId,
        ":lastMessageContent": message.messageContent,
        ":lastMessageAt": message.createdAt,
        ":updatedAt": now,
      },
    })
  );

  return normalizeMessage(message);
}

export async function listMessages(chatId, currentUserId) {
  await getChatDetails(chatId, currentUserId);

  const result = await docClient.send(
    new QueryCommand({
      TableName: MESSAGES_TABLE,
      KeyConditionExpression: "chatId = :chatId",
      ExpressionAttributeValues: {
        ":chatId": chatId,
      },
      ScanIndexForward: true,
    })
  );

  return (result.Items || []).map(normalizeMessage);
}

export async function updateMessageStatus(
  chatId,
  timestamp,
  currentUserId,
  status
) {
  await getChatDetails(chatId, currentUserId);

  const numericTimestamp = Number(timestamp);
  if (Number.isNaN(numericTimestamp)) {
    throw new Error("Invalid message timestamp");
  }

  const existingMessage = await getMessage(chatId, numericTimestamp);
  if (!existingMessage) {
    throw new Error("Message not found");
  }

  const result = await docClient.send(
    new UpdateCommand({
      TableName: MESSAGES_TABLE,
      Key: {
        chatId,
        timestamp: numericTimestamp,
      },
      UpdateExpression: "SET #status = :status, updatedAt = :updatedAt",
      ExpressionAttributeNames: {
        "#status": "status",
      },
      ExpressionAttributeValues: {
        ":status": status,
        ":updatedAt": new Date().toISOString(),
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return normalizeMessage(result.Attributes);
}
