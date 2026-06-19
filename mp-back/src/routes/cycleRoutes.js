import { Router } from "express";
import * as cycleController from "../controllers/cycleController.js";
import { validateBook } from "../middlewares/validateBook.js";

const router = Router();

router.get("/", cycleController.getCycles);
router.get("/:id", cycleController.getCycle);

router.post("/", cycleController.postCycle);

export default router;
