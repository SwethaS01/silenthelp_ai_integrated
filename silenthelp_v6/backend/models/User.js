const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone:    { type: String, default: "" },
  address:  { type: String, default: "" },
  city:     { type: String, default: "" },
  pincode:  { type: String, default: "" },
  otp:      { type: String, default: null },
  otpExpiry:{ type: Date,   default: null }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
