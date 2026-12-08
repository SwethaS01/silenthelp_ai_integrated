const mongoose = require("mongoose");

const scheduledHelpSchema = new mongoose.Schema({
  userName:     { type: String, required: true },
  email:        { type: String, default: "" },
  category:     { type: String, required: true },
  title:        { type: String, required: true },
  message:      { type: String, required: true },
  scheduledDate:{ type: Date,   required: true },
  scheduledTime:{ type: String, required: true },
  language:     { type: String, default: "en" },
  status:       { type: String, default: "scheduled", enum: ["scheduled","in-progress","done","cancelled"] }
}, { timestamps: true });

module.exports = mongoose.model("ScheduledHelp", scheduledHelpSchema);
