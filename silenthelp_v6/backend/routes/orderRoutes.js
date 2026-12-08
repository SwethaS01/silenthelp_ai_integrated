const express = require("express");
const Order   = require("../models/Order");
const router  = express.Router();

// Place order
router.post("/", async (req, res) => {
  try {
    const { orderId } = req.body;
    const id = orderId || `SH-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(Math.floor(Math.random()*9000)+1000)}`;
    const order = await Order.create({ ...req.body, orderId: id });
    res.json({ message: "Order placed successfully", orderId: id, order });
  } catch (err) {
    res.status(500).json({ message: "Failed to place order", error: err.message });
  }
});

// Track by order ID
router.get("/:orderId", async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update status
router.patch("/:orderId/status", async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status: req.body.status },
      { new: true }
    );
    res.json({ message: "Status updated", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// All orders
router.get("/", async (req, res) => {
  const data = await Order.find().sort({ createdAt: -1 });
  res.json(data);
});

module.exports = router;
