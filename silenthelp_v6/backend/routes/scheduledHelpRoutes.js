const express = require("express");
const ScheduledHelp = require("../models/ScheduledHelp");
const router = express.Router();

// Submit scheduled help request
router.post("/", async (req, res) => {
  try {
    const help = await ScheduledHelp.create(req.body);
    res.json({ message: "Scheduled help request submitted", help });
  } catch (err) {
    res.status(500).json({ message: "Failed to schedule help", error: err.message });
  }
});

// Get all scheduled help requests
router.get("/", async (req, res) => {
  try {
    const data = await ScheduledHelp.find().sort({ scheduledDate: 1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
});

// Get by user name
router.get("/user/:name", async (req, res) => {
  try {
    const data = await ScheduledHelp.find({ userName: req.params.name }).sort({ scheduledDate: 1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
});

module.exports = router;
