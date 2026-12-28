import jwt from "jsonwebtoken";
import { getSessionUser } from "../models/sql/User.js";
import { HttpError, uuid } from "./generalValidation.js";

const issuer = "make-program";
const audience = "make-program-api";

export const issueAccessToken = (userId, { jwtSecret, jwtExpiresIn }) =>
  jwt.sign({}, jwtSecret, {
    algorithm: "HS256",
    issuer,
    audience,
    subject: userId,
    expiresIn: jwtExpiresIn,
  });

const unauthorized = () =>
  new HttpError(401, "UNAUTHENTICATED", "A valid application session is required.");

const readSubject = (authorization, secret) => {
  const match = /^Bearer\s+(\S+)$/i.exec(authorization ?? "");
  if (!match) {
    throw unauthorized();
  }
  try {
    const claims = jwt.verify(match[1], secret, { algorithms: ["HS256"], issuer, audience });
    if (!uuid.safeParse(claims.sub).success || typeof claims.exp !== "number") {
      throw unauthorized();
    }
    return claims.sub;
  } catch {
    throw unauthorized();
  }
};

/**
 * Validates the bearer token and loads the current assignment from PostgreSQL.
 * @param {object} config - Database pool and JWT configuration.
 * @returns {import("express").RequestHandler}
 */
export const requireAuth = ({ pool, jwtSecret }) => async (req, res, next) => {
  try {
    const subject = readSubject(req.get("authorization"), jwtSecret);
    const user = await getSessionUser(pool, subject);
    if (!user) {
      throw unauthorized();
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};
