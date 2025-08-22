const express = require("express");
const router = express.Router();
const reelController = require("../controllers/reelController");
const auth = require("../middleware/auth");

// Public routes
router.get("/", reelController.getReels);
router.get("/:id", reelController.getReelById);

// Protected routes (require authentication)
router.post("/", auth, reelController.createReel);
router.post("/:id/like", auth, reelController.likeReel);
router.post("/:id/comment", auth, reelController.addComment);
router.post("/:id/share", auth, reelController.shareReel);

module.exports = router;
