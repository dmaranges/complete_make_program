import { Router } from "express";
import { createUsersController } from "../controllers/users.controller.js";

/**
 * Mounts profile, group, invitation and membership endpoints below /api/v1.
 * @param {import("pg").Pool} pool - Identity database pool.
 * @returns {import("express").Router}
 */
export const createUsersRouter = (pool) => {
  const router = Router();
  const users = createUsersController(pool);
  router.get("/users", users.members);
  router.get("/users/me", users.me);
  router.get("/users/me/group", users.group);
  router.patch("/users/me/group/founding-date", users.setFoundingDate);
  router.get("/users/me/branches", users.branches);
  router.get("/users/me/invitations", users.invitations);
  router.post("/users/me/invitations/:id/accept", users.accept);
  router.post("/invitations", users.invite);
  router.post("/users/:id/branch-leader", users.promote);
  router.post("/admin/group-leaders", users.designate);
  router.get("/admin/districts", users.districts);
  router.get("/admin/groups", users.groups);
  router.post("/admin/groups", users.registerGroup);
  router.patch("/admin/groups/:id/official-email", users.setOfficialEmail);
  return router;
};
