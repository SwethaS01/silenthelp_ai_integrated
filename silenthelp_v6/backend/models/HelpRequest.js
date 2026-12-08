const mongoose = require("mongoose");

const helpRequestSchema = new mongoose.Schema({
  userName: { type: String, required: true },
  category: String,
  title:    String,
  message:  String,
  location: String,
  mode:  { type: String, default: "free" },
  price: { type: String, default: "free" },
  status:{ type: String, default: "open" }
}, { timestamps: true });

module.exports = mongoose.model("HelpRequest", helpRequestSchema);
