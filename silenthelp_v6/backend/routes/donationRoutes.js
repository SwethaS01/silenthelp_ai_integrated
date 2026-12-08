const express = require("express");
const Donation = require("../models/Donation");
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const donation = await Donation.create(req.body);
    res.json({ message: "Food donation submitted", donation });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit donation", error: err.message });
  }
});

router.get("/", async (req, res) => {
  const data = await Donation.find().sort({ createdAt: -1 });
  res.json(data);
});

module.exports = router;
