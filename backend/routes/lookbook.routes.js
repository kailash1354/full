// backend/routes/lookbook.routes.js
import express from "express";
import {
  getLookbooks,
  getLookbookBySlug,
  createLookbook,
  updateLookbook,
  deleteLookbook,
} from "../controllers/lookbook.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { body } from "express-validator";
import { validationErrorHandler } from "../middleware/errorHandler.js";

const router = express.Router();

// --- Public Routes ---
router.get("/", getLookbooks);
router.get("/slug/:slug", getLookbookBySlug);

// --- Admin Routes ---
router.post(
  "/",
  protect,
  authorize("admin"),
  [
    body("title").notEmpty().withMessage("Title is required"),
    body("featuredProducts")
      .isArray({ min: 1 })
      .withMessage("At least one featured product is required"),
  ],
  validationErrorHandler,
  createLookbook
);

router.put(
  "/:id",
  protect,
  authorize("admin"),
  [body("title").optional().notEmpty().withMessage("Title cannot be empty")],
  validationErrorHandler,
  updateLookbook
);

router.delete("/:id", protect, authorize("admin"), deleteLookbook);

export default router;
