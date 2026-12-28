import { Router } from "express";
import { createSchedulesController } from "../controllers/schedules.controller.js";

/**
 * Mounts scoped programs and activity comments below /api/v1.
 * @param {object} config - Database connections used for scoped planning.
 * @returns {import("express").Router}
 */
export const createSchedulesRouter = (config) => {
  const router = Router();
  const schedules = createSchedulesController(config);
  router.get("/schedules", schedules.list);
  router.post("/schedules", schedules.create);
  router.get("/schedules/:id", schedules.detail);
  router.put("/schedules/:id", schedules.save);
  router.delete("/schedules/:id", schedules.remove);
  router.get("/schedules/:id/activities/:activityId/comments", schedules.listComments);
  router.post("/schedules/:id/activities/:activityId/comments", schedules.addComment);
  return router;
};
