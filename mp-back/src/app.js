import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { HttpError } from "./middlewares/generalValidation.js";
import { requireAuth } from "./middlewares/requireAuth.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { createCyclesRouter } from "./routes/cycles.routes.js";
import { createSchedulesRouter } from "./routes/schedules.routes.js";
import { createUsersRouter } from "./routes/users.routes.js";

const handleError = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ code: error.code, message: error.message });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ code: "INVALID_JSON", message: "The request must contain valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ code: "PAYLOAD_TOO_LARGE", message: "The request body is too large." });
  }
  console.error("Unhandled API error:", error.code ?? error.name);
  return res.status(500).json({ code: "INTERNAL_ERROR", message: "An unexpected error occurred." });
};

/**
 * Composes the API without opening a listener.
 * @param {object} config - Runtime configuration and database connections.
 * @returns {import("express").Express}
 */
export const createApp = (config) => {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { code: "RATE_LIMITED", message: "Too many requests. Try again later." },
  }));
  app.use(express.json({ limit: "256kb" }));

  app.use("/auth", createAuthRouter(config));

  const api = express.Router();
  api.use(requireAuth(config));
  api.use(createUsersRouter(config.pool));
  api.use(createCyclesRouter(config));
  api.use(createSchedulesRouter(config));
  app.use("/api/v1", api);

  app.use((req, res) => res.status(404).json({ code: "NOT_FOUND", message: "The route does not exist." }));
  app.use(handleError);
  return app;
};
