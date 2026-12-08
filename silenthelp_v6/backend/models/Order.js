const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderId:       { type: String, unique: true, required: true },
  buyerName:     { type: String, required: true },
  phone:         { type: String, required: true },
  address:       { type: String, required: true },
  items:         [{ name: String, emoji: String, qty: Number, price: Number }],
  total:         { type: Number, default: 0 },
  isPaid:        { type: Boolean, default: false },
  payment:       { type: String, default: "upi" },
  status:        { type: String, default: "confirmed", enum: ["confirmed","pickup","in_transit","delivered"] },
  deliveryPartner: String,
  lat: Number, lng: Number
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
