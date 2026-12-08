const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema({
  donorName: { type: String, required: true },
  phone:     { type: String, required: true },
  location:  { type: String, required: true },
  foodType:  { type: String, required: true },
  quantity:  String,
  eventType: String,
  notes:     String,
  mode:  { type: String, default: "free", enum: ["free","paid"] },
  price: { type: Number, default: 0 },
  status:{ type: String, default: "available" }
}, { timestamps: true });

module.exports = mongoose.model("Donation", donationSchema);
