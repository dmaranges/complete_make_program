import { Router } from "express";
import { createCyclesController } from "../controllers/cycles.controller.js";

/**
 * Mounts list and authorized cycle mutations below /api/v1.
 * @param {object} config - Database connections used for scoped planning.
 * @returns {import("express").Router}
 */
export const createCyclesRouter = (config) => {
  const router = Router();
  const cycles = createCyclesController(config);
  router.get("/cycles", cycles.list);
  router.post("/cycles", cycles.create);
  router.patch("/cycles/:id", cycles.update);
  router.delete("/cycles/:id", cycles.remove);
  return router;
};
