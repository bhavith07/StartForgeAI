import express from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { findStartupLearningVideos } from "../services/youtubeLearningService.js";

const router = express.Router();

router.post("/videos", authenticateToken, async (req, res) => {
  try {
    const videos = await findStartupLearningVideos({
      idea: req.body.idea,
      industry: req.body.industry,
      audience: req.body.audience,
    });
    return res.json({ success: true, ...videos });
  } catch (error) {
    console.error("Startup learning video search failed:", error.message);
    return res.status(error.status || 502).json({
      success: false,
      message: error.message || "Could not load YouTube recommendations right now.",
    });
  }
});

export default router;
