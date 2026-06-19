import { Router } from "express";
import * as bookController from "../controllers/bookController.js";
import { validateBook } from "../middlewares/validateBook.js";

const router = Router();

router.get("/", bookController.getBooks);
router.get("/:id", bookController.getBooks);

router.post("/", validateBook, bookController.postBook);

export default router;
