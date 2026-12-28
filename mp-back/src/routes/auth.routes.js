import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { emailAddress, endpoint, HttpError, nonblankText, parseInput } from "../middlewares/generalValidation.js";
import { issueAccessToken } from "../middlewares/requireAuth.js";
import { signInProfile, toSessionProfile } from "../models/sql/User.js";

const credentialInput = z.strictObject({ credential: nonblankText.max(10000) });
const googleIdentity = z.object({
  sub: nonblankText,
  email: emailAddress,
  email_verified: z.literal(true),
  name: z.string().optional(),
  picture: z.string().optional(),
});

const createVerifier = (clientId) => {
  const google = new OAuth2Client(clientId);
  return async (credential) => {
    const ticket = await google.verifyIdToken({ idToken: credential, audience: clientId });
    return ticket.getPayload();
  };
};

const requireGoogleIdentity = async (verifyCredential, credential) => {
  try {
    const result = googleIdentity.parse(await verifyCredential(credential));
    return { subject: result.sub, email: result.email, fullName: result.name ?? "", avatar: result.picture ?? null };
  } catch {
    throw new HttpError(401, "INVALID_GOOGLE_CREDENTIAL", "A verified Google credential is required.");
  }
};

/**
 * Mounts Google sign-in and exchanges a verified ID token for an API session.
 * @param {object} config - Google client ID, database pool and session configuration.
 * @returns {import("express").Router}
 */
export const createAuthRouter = (config) => {
  const router = Router();
  const verifyCredential = config.verifyGoogleCredential ?? createVerifier(config.googleClientId);

  router.post("/google", endpoint(async (req) => {
    const { credential } = parseInput(credentialInput, req.body);
    const identity = await requireGoogleIdentity(verifyCredential, credential);
    const user = await signInProfile(config.pool, identity);
    return { token: issueAccessToken(user.id, config), user: toSessionProfile(user) };
  }));

  return router;
};
