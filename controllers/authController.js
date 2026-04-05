import {
  getAuthenticatedUser,
  getUserByEmailId,
  getUserByUserId,
  loginUser,
  requestPasswordReset,
  registerUser,
  resetForgottenPassword,
  updateAuthenticatedUser,
} from "../services/authService.js";

function getStatusCode(errorMessage) {
  if (errorMessage.includes("must be") || errorMessage.includes("required")) {
    return 400;
  }

  if (
    errorMessage === "Invalid emailId or password" ||
    errorMessage === "Missing authorization token" ||
    errorMessage === "Invalid password reset token" ||
    errorMessage === "Invalid token signature" ||
    errorMessage === "Token has expired"
  ) {
    return 401;
  }

  if (errorMessage === "User already exists with this emailId") {
    return 409;
  }

  if (errorMessage === "User not found") {
    return 404;
  }

  return 500;
}

function handleError(res, error) {
  const message = error.message || "Something went wrong";
  const statusCode = getStatusCode(message);

  res.status(statusCode).json({ message });
}

export async function register(req, res) {
  try {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function login(req, res) {
  try {
    const result = await loginUser(req.body);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function getMe(req, res) {
  try {
    const user = await getAuthenticatedUser(req.user.userId);
    res.status(200).json({ user });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getUserByEmail(req, res) {
  const emailId = req.query.emailId?.trim();

  if (!emailId) {
    return res.status(400).json({ message: "emailId is required" });
  }

  try {
    const user = await getUserByEmailId(emailId);
    res.status(200).json({ user });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getUserById(req, res) {
  const userId = req.query.userId?.trim();

  if (!userId) {
    return res.status(400).json({ message: "userId is required" });
  }

  try {
    const user = await getUserByUserId(userId);
    res.status(200).json({ user });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateMe(req, res) {
  try {
    const user = await updateAuthenticatedUser(req.user.userId, req.body);
    res.status(200).json({ user });
  } catch (error) {
    handleError(res, error);
  }
}

export async function forgotPassword(req, res) {
  try {
    const result = await requestPasswordReset(req.body);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function resetPassword(req, res) {
  try {
    const result = await resetForgottenPassword(req.body);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}
