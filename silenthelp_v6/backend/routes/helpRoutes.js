const express = require("express");
const HelpRequest = require("../models/HelpRequest");
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const help = await HelpRequest.create(req.body);
    res.json({ message: "Help request submitted", help });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit help request", error: err.message });
  }
});

router.get("/", async (req, res) => {
  const data = await HelpRequest.find().sort({ createdAt: -1 });
  res.json(data);
});

module.exports = router;
