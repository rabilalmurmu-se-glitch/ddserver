import {
  CreateTableCommand,
  ListTablesCommand,
} from "@aws-sdk/client-dynamodb";
import { docClient as client } from "./db.js";

export async function initTables() {
  const existing = await client.send(new ListTablesCommand({}));
  const tables = existing.TableNames;

  // USERS TABLE
  if (!tables.includes("Users")) {
    console.log("Creating Users table...");
    await client.send(
      new CreateTableCommand({
        TableName: "Users",
        AttributeDefinitions: [
          { AttributeName: "userId", AttributeType: "S" },
        ],
        KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
        BillingMode: "PAY_PER_REQUEST",
      })
    );
  }

  // CHATS TABLE
  if (!tables.includes("Chats")) {
    console.log("Creating Chats table...");
    await client.send(
      new CreateTableCommand({
        TableName: "Chats",
        AttributeDefinitions: [
          { AttributeName: "chatId", AttributeType: "S" },
        ],
        KeySchema: [{ AttributeName: "chatId", KeyType: "HASH" }],
        BillingMode: "PAY_PER_REQUEST",
      })
    );
  }

  // MESSAGES TABLE
  if (!tables.includes("Messages")) {
    console.log("Creating Messages table...");
    await client.send(
      new CreateTableCommand({
        TableName: "Messages",
        AttributeDefinitions: [
          { AttributeName: "chatId", AttributeType: "S" },
          { AttributeName: "timestamp", AttributeType: "N" },
        ],
        KeySchema: [
          { AttributeName: "chatId", KeyType: "HASH" },
          { AttributeName: "timestamp", KeyType: "RANGE" },
        ],
        BillingMode: "PAY_PER_REQUEST",
      })
    );
  }

  console.log("Tables setup complete ✅");
}