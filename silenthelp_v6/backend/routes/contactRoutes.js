const express           = require("express");
const Contact           = require("../models/Contact");
const { sendContactEmail } = require("../utils/mailer");
const router            = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !message)
      return res.status(400).json({ error: "Missing required fields" });

    // 1. Save to DB
    const entry = await Contact.create({ name, email, phone, subject, message });
    console.log("📬 Contact:", name, email, subject);

    // 2. Send email to owner
    try {
      await sendContactEmail({ name, email, phone, subject, message });
      console.log("✅ Contact email sent to owner");
    } catch (mailErr) {
      // Don't fail the request if email fails — DB already saved
      console.error("❌ Contact email error:", mailErr.message);
    }

    res.json({ message: "Message received. We will get back to you within 24 hours.", entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", async (req, res) => {
  const data = await Contact.find().sort({ createdAt: -1 });
  res.json(data);
});

module.exports = router;
