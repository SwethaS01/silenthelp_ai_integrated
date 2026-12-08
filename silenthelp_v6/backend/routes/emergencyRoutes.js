const express = require("express");
const EmergencyHelp = require("../models/EmergencyHelp");
const router = express.Router();

// Submit emergency request
router.post("/", async (req, res) => {
  try {
    const emergency = await EmergencyHelp.create(req.body);
    res.json({ message: "Emergency help request received! Help is on the way.", emergency });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit emergency request", error: err.message });
  }
});

// Get all emergencies (admin use)
router.get("/", async (req, res) => {
  try {
    const data = await EmergencyHelp.find().sort({ createdAt: -1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
});

// Update status
router.patch("/:id", async (req, res) => {
  try {
    const updated = await EmergencyHelp.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to update", error: err.message });
  }
});

module.exports = router;
