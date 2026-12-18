import { Router } from "express";
import * as playlistController from "../controllers/playlist.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
    createPlaylistSchema,
    updatePlaylistSchema
} from "../validation/playlist.validation";

const router = Router();

router.use(requireAuth);
router.get("/", playlistController.getPlaylists);
router.post("/", validate(createPlaylistSchema), playlistController.createPlaylist);
router.get("/:playlistId", playlistController.getPlaylist);
router.patch(
    "/:playlistId",
    validate(updatePlaylistSchema),
    playlistController.updatePlaylist
);
router.delete("/:playlistId", playlistController.deletePlaylist);
router.post("/:playlistId/songs/:songId", playlistController.addSongToPlaylist);
router.delete("/:playlistId/songs/:songId", playlistController.removeSongFromPlaylist);

export default router;
