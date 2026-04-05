import {
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";
import { docClient } from "../config/db.js";
import { signJwt, verifyJwt } from "../utils/jwt.js";
import { comparePassword, hashPassword } from "../utils/password.js";

const USERS_TABLE = "Users";

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

async function getUserByEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  const result = await docClient.send(
    new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: "emailId = :emailId",
      ExpressionAttributeValues: {
        ":emailId": normalizedEmail,
      },
    })
  );

  return result.Items?.[0] || null;
}

export async function getUserByEmailId(emailId) {
  const user = await getUserByEmail(emailId);
  if (!user) {
    throw new Error("User not found");
  }

  return sanitizeUser(user);
}

async function getUserById(userId) {
  const result = await docClient.send(
    new GetCommand({
      TableName: USERS_TABLE,
      Key: { userId },
    })
  );

  return result.Item || null;
}

export async function getUserByUserId(userId) {
  const user = await getUserById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  return sanitizeUser(user);
}

export async function registerUser({
  userName,
  emailId,
  mobile,
  password,
  photo,
  bio,
}) {
  const existingUser = await getUserByEmail(emailId);
  if (existingUser) {
    throw new Error("User already exists with this emailId");
  }

  const now = new Date().toISOString();
  const user = {
    userId: uuidv4(),
    userName: userName.trim(),
    emailId: normalizeEmail(emailId),
    mobile: mobile?.trim(),
    passwordHash: await hashPassword(password),
    photo: photo?.trim(),
    bio: bio?.trim(),
    createdAt: now,
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: USERS_TABLE,
      Item: user,
    })
  );

  const safeUser = sanitizeUser(user);

  return {
    user: safeUser,
    token: signJwt({
      userId: safeUser.userId,
      emailId: safeUser.emailId,
    }),
  };
}

export async function loginUser({ emailId, password }) {
  const user = await getUserByEmail(emailId);
  if (!user) {
    throw new Error("Invalid emailId or password");
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new Error("Invalid emailId or password");
  }

  const safeUser = sanitizeUser(user);

  return {
    user: safeUser,
    token: signJwt({
      userId: safeUser.userId,
      emailId: safeUser.emailId,
    }),
  };
}

export async function getAuthenticatedUser(userId) {
  const user = await getUserById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  return sanitizeUser(user);
}

export async function updateAuthenticatedUser(userId, updates) {
  const existingUser = await getUserById(userId);
  if (!existingUser) {
    throw new Error("User not found");
  }

  if (updates.emailId) {
    const emailOwner = await getUserByEmail(updates.emailId);
    if (emailOwner && emailOwner.userId !== userId) {
      throw new Error("User already exists with this emailId");
    }
  }

  const nextUserName = updates.userName?.trim();
  const nextEmailId = updates.emailId ? normalizeEmail(updates.emailId) : undefined;
  const nextMobile = updates.mobile?.trim();
  const nextPhoto = updates.photo?.trim();
  const nextBio = updates.bio?.trim();

  const result = await docClient.send(
    new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression:
        "SET userName = :userName, emailId = :emailId, mobile = :mobile, photo = :photo, bio = :bio, updatedAt = :updatedAt",
      ExpressionAttributeValues: {
        ":userName": nextUserName ?? existingUser.userName,
        ":emailId": nextEmailId ?? existingUser.emailId,
        ":mobile": nextMobile ?? existingUser.mobile ?? null,
        ":photo": nextPhoto ?? existingUser.photo ?? null,
        ":bio": nextBio ?? existingUser.bio ?? null,
        ":updatedAt": new Date().toISOString(),
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return sanitizeUser(result.Attributes);
}

export async function requestPasswordReset({ emailId }) {
  const user = await getUserByEmail(emailId);

  if (!user) {
    return {
      message:
        "If an account exists with this emailId, a password reset token has been generated.",
    };
  }

  const resetToken = signJwt(
    {
      userId: user.userId,
      emailId: user.emailId,
      purpose: "password-reset",
    },
    { expiresIn: "15m" }
  );

  return {
    message:
      "If an account exists with this emailId, a password reset token has been generated.",
    resetToken,
  };
}

export async function resetForgottenPassword({ token, password }) {
  let payload;

  try {
    payload = verifyJwt(token);
  } catch (error) {
    if (
      error.message === "Invalid token signature" ||
      error.message === "Token has expired"
    ) {
      throw error;
    }

    throw new Error("Invalid password reset token");
  }

  if (payload.purpose !== "password-reset" || !payload.userId) {
    throw new Error("Invalid password reset token");
  }

  const existingUser = await getUserById(payload.userId);
  if (!existingUser) {
    throw new Error("User not found");
  }

  await docClient.send(
    new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { userId: existingUser.userId },
      UpdateExpression:
        "SET passwordHash = :passwordHash, updatedAt = :updatedAt",
      ExpressionAttributeValues: {
        ":passwordHash": await hashPassword(password),
        ":updatedAt": new Date().toISOString(),
      },
    })
  );

  return {
    message: "Password reset successfully",
  };
}
