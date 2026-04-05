import { verifyJwt } from "../utils/jwt.js";

export function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing authorization token" });
    }

    const token = authorization.split(" ")[1];
    const payload = verifyJwt(token);

    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({ message: error.message || "Unauthorized" });
  }
}
