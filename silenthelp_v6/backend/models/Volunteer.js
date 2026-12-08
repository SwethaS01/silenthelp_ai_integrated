const mongoose = require("mongoose");

const volunteerSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  name:      { type: String, required: true },
  email:     { type: String, required: true },
  phone:     { type: String, default: "" },
  skills:    [{ type: String }],
  points:    { type: Number, default: 0 },
  badge:     { type: String, default: "Newcomer" },
  tasksCompleted: { type: Number, default: 0 },
  isActive:  { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Volunteer", volunteerSchema);
