const express    = require("express");
const mongoose   = require("mongoose");
const cors       = require("cors");
const dotenv     = require("dotenv");
const path       = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });
const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

// Serve static frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

// ── API Routes ──
app.use("/api/auth",           require("./routes/authRoutes"));
app.use("/api/help",           require("./routes/helpRoutes"));
app.use("/api/donate",         require("./routes/donationRoutes"));
app.use("/api/orders",         require("./routes/orderRoutes"));
app.use("/api/contact",        require("./routes/contactRoutes"));
app.use("/api/scheduled-help", require("./routes/scheduledHelpRoutes"));
app.use("/api/emergency",      require("./routes/emergencyRoutes"));
app.use("/api/volunteers",     require("./routes/volunteerRoutes"));
app.use("/api/ai-chat",        require("./routes/aiChatRoutes"));

// ── MongoDB ── DB name: silenthelp_pro_db ──
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/silenthelp_pro_db";

mongoose.connect(MONGO_URI)
  .then(() => console.log(`✅ MongoDB connected → ${MONGO_URI}`))
  .catch(err => console.error("❌ MongoDB Error:", err.message));

app.get("/", (req, res) => res.send("SilentHelp API v6 ✦ Running"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server on http://localhost:${PORT}`);
  console.log(`🌐 Open the website at http://localhost:${PORT}  (NOT by double-clicking index.html)`);
  console.log(process.env.GROQ_API_KEY ? "🤖 GROQ_API_KEY found" : "❌ GROQ_API_KEY missing in backend/.env");
});
