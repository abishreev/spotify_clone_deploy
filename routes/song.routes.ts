

import { Router } from "express";
import * as songController from "../controllers/song.controller";
import { validate } from "../middleware/validate.middleware";
import {
    createSongSchema,
    updateSongSchema
} from "../validation/song.validation";
import { requireAuth, requireRole } from "../middleware/auth.middleware";

const router = Router();
router.get("/", songController.searchSong);
router.post(
    "/",
    requireAuth,
    requireRole("admin"),
    validate(createSongSchema),
    songController.createSong
);

router.put(
    "/:id",
    requireAuth,
    requireRole("admin"),
    validate(updateSongSchema),
    songController.updateSong
);

router.delete(
    "/",
    requireAuth,
    requireRole("admin"),
    songController.deleteSong
);

export default router;

// helps to add song to the database and update song details in the database.
// it is mount to the app.ts file and the base route is /api/songs
// also add validation with zod routing 