import jwt from "jsonwebtoken";

const DEFAULT_EXPIRES_IN = "7d";

function getJwtSecret() {
  return process.env.JWT_SECRET || "change-this-jwt-secret-in-production";
}

export function signJwt(payload, options = {}) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: options.expiresIn || DEFAULT_EXPIRES_IN,
  });
}

export function verifyJwt(token) {
  if (!token) {
    throw new Error("Token is required");
  }

  try {
    return jwt.verify(token, getJwtSecret());
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new Error("Token has expired");
    }

    throw new Error("Invalid token signature");
  }
}
