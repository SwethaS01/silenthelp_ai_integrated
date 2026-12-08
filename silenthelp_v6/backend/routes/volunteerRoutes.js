const express = require("express");
const Volunteer = require("../models/Volunteer");
const router = express.Router();

// Register as volunteer
router.post("/register", async (req, res) => {
  try {
    const existing = await Volunteer.findOne({ email: req.body.email });
    if (existing) return res.status(400).json({ message: "Already registered as volunteer" });
    const volunteer = await Volunteer.create(req.body);
    res.json({ message: "Registered as volunteer successfully!", volunteer });
  } catch (err) {
    res.status(500).json({ message: "Failed to register", error: err.message });
  }
});

// Get leaderboard
router.get("/leaderboard", async (req, res) => {
  try {
    const data = await Volunteer.find({ isActive: true }).sort({ points: -1 }).limit(20);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch leaderboard", error: err.message });
  }
});

// Get volunteer by email
router.get("/me/:email", async (req, res) => {
  try {
    const v = await Volunteer.findOne({ email: req.params.email });
    if (!v) return res.status(404).json({ message: "Not found" });
    res.json(v);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
});

// Add points (called internally when volunteer helps)
router.patch("/points/:id", async (req, res) => {
  try {
    const { points } = req.body;
    const v = await Volunteer.findById(req.params.id);
    if (!v) return res.status(404).json({ message: "Volunteer not found" });
    v.points += points;
    v.tasksCompleted += 1;
    // Badge logic (Greedy threshold algorithm)
    if (v.points >= 500) v.badge = "⭐ Champion";
    else if (v.points >= 200) v.badge = "🥇 Hero";
    else if (v.points >= 100) v.badge = "🥈 Helper";
    else if (v.points >= 50)  v.badge = "🥉 Starter";
    else v.badge = "🌱 Newcomer";
    await v.save();
    res.json({ message: "Points updated", volunteer: v });
  } catch (err) {
    res.status(500).json({ message: "Failed to update points", error: err.message });
  }
});

module.exports = router;
