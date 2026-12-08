const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  role:      { type: String, enum: ["user", "assistant"], required: true },
  content:   { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const aiChatSchema = new mongoose.Schema(
  {
    // Linked to a logged-in user (optional — guests get null)
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    userName:  { type: String, default: "Guest" },
    userEmail: { type: String, default: null },

    // Full conversation stored as array of messages
    messages: [messageSchema],

    // Mood selected by user at start of session (optional)
    mood: { type: String, default: null },

    // Total message count for quick stats
    totalMessages: { type: Number, default: 0 },

    // Session status
    status: { type: String, enum: ["active", "ended"], default: "active" }
  },
  { timestamps: true }  // adds createdAt and updatedAt
);

module.exports = mongoose.model("AiChat", aiChatSchema);
