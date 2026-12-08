const mongoose = require("mongoose");

const emergencyHelpSchema = new mongoose.Schema({
  userName:   { type: String, required: true },
  phone:      { type: String, required: true },
  location:   { type: String, required: true },
  situation:  { type: String, required: true },
  category:   { type: String, required: true },
  language:   { type: String, default: "en" },
  status:     { type: String, default: "pending", enum: ["pending","acknowledged","resolved"] }
}, { timestamps: true });

module.exports = mongoose.model("EmergencyHelp", emergencyHelpSchema);
