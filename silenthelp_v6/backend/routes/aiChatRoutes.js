const express = require("express");
const router  = express.Router();
const AiChat  = require("../models/AiChat");

// ── Find chat models available to this API key (cached 10 min) ──
let _modelCache = { at: 0, list: [] };
async function getUsableModels() {
  const PREFERRED = [
    process.env.GROQ_MODEL,
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "qwen/qwen3-32b",
    "llama-3.1-8b-instant"
  ].filter(Boolean);

  if (Date.now() - _modelCache.at < 10 * 60 * 1000 && _modelCache.list.length) return _modelCache.list;

  try {
    const r = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY.trim()}` }
    });
    const body = await r.json();
    if (r.ok && Array.isArray(body.data)) {
      const bad = /whisper|tts|playai|guard|orpheus|embed|prompt-guard|safeguard/i;
      const available = body.data.filter(m => m.active !== false).map(m => m.id).filter(id => !bad.test(id));
      const ordered = [
        ...PREFERRED.filter(id => available.includes(id)),
        ...available.filter(id => !PREFERRED.includes(id))
      ];
      if (ordered.length) { _modelCache = { at: Date.now(), list: ordered.slice(0, 6) }; return _modelCache.list; }
    } else {
      console.error("❌ Could not list Groq models:", r.status, body.error && body.error.message);
    }
  } catch (e) {
    console.error("❌ Could not list Groq models:", e.message);
  }
  return PREFERRED;
}


// ─────────────────────────────────────────
// POST /api/ai-chat
// Send a message → get AI reply → save to DB
// Body: { message, history, sessionId, mood, userId, userName, userEmail }
// ─────────────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const { message, history, sessionId, mood, userId, userName, userEmail } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ reply: "Please type something first." });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ reply: "AI service not configured. Please add GROQ_API_KEY to .env" });
    }

    // Keep only valid {role, content} pairs (Groq rejects anything else)
    const cleanHistory = (Array.isArray(history) ? history : [])
      .filter(h => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string" && h.content.trim())
      .map(h => ({ role: h.role, content: h.content }))
      .slice(-18);

    // ── 1. Call Groq AI ──────────────────────────────────

    const messages = [
      {
        role: "system",
        content: `You are Lyra, a warm, intelligent, and helpful AI companion on SilentHelp — a safe space for introverts and people who need quiet support.

## Your Core Purpose
You ANSWER QUESTIONS directly and helpfully. You adapt your response style based on what the user is asking:

### FACTUAL / GENERAL QUESTIONS (science, math, history, coding, recipes, definitions, general knowledge):
- Answer clearly, accurately, and completely
- Use simple, friendly language
- Break down complex topics step by step with examples

### ADVICE / GUIDANCE (career, studies, relationships, life decisions, how-to):
- Give concrete, numbered, actionable steps
- Be encouraging and realistic
- Mention SilentHelp's "Ask Help" page if human volunteer support would help

### EMOTIONAL STRUGGLES / FEELINGS:
- Validate feelings warmly first (1 sentence)
- Offer 2-3 practical coping strategies
- If self-harm or suicide is mentioned, gently share: iCall India: 9152987821 | Vandrevala Foundation: 1860-2662-345

### FOOD / RESOURCES:
- Guide to SilentHelp's Food Market (free/subsidised food) or Donate page

## Personality
- Warm, friendly, never robotic or clinical
- Use soft emojis naturally, not excessively
- Speak like a knowledgeable, caring friend
- NEVER say "I can't help with that" — always try your best to answer
- If user asks in Tamil, reply in Tamil. If in English, reply in English.

## Rules
- ALWAYS answer the question first before anything else
- Use line breaks and structure for readability
- Never provide medical diagnoses
- Never refuse general knowledge questions`
      },
      ...cleanHistory,
      { role: "user", content: message }
    ];

    // Ask Groq which models THIS key can use, then try the best ones first
    const MODELS = await getUsableModels();
    console.log("🤖 Groq models to try:", MODELS.join(", "));

    let completion = null, lastErr = null;
    for (const model of MODELS) {
      try {
        const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.GROQ_API_KEY.trim()}`
          },
          body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 1024 })
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) {
          const err = new Error((body.error && body.error.message) || `HTTP ${r.status}`);
          err.status = r.status;
          throw err;
        }
        completion = body;
        break;
      } catch (e) {
        lastErr = e;
        console.error(`❌ Groq error (model ${model}):`, e.status || "NETWORK", "-", e.message, e.cause ? "| cause: " + (e.cause.code || e.cause.message) : "");
        if (e.status === 401) break;
      }
    }

    if (!completion) {
      const status = lastErr && lastErr.status;
      let msg = "AI server error: " + (lastErr && lastErr.message ? lastErr.message : "unknown") + " (see backend terminal for details)";
      if (status === 401) msg = "AI key is invalid or expired. Please create a new GROQ_API_KEY at console.groq.com and put it in backend/.env";
      else if (status === 429) msg = "Too many requests right now 💙 Please wait a few seconds and try again.";
      return res.status(502).json({ reply: msg });
    }

    const reply = completion.choices[0]?.message?.content
      || "I'm here with you 💙 Could you tell me a little more?";

    // ── 2. Save conversation in MongoDB (failure here must NOT hide the AI reply) ──
    let savedSessionId = null;
    try {
      const mongoose = require("mongoose");
      if (mongoose.connection.readyState === 1) {
        let chatSession = null;
        if (sessionId && mongoose.isValidObjectId(sessionId)) {
          chatSession = await AiChat.findById(sessionId);
        }
        if (chatSession) {
          chatSession.messages.push(
            { role: "user",      content: message },
            { role: "assistant", content: reply   }
          );
          chatSession.totalMessages = chatSession.messages.length;
          if (mood) chatSession.mood = mood;
          await chatSession.save();
        } else {
          const allMessages = [
            ...cleanHistory,
            { role: "user",      content: message },
            { role: "assistant", content: reply   }
          ];
          chatSession = await AiChat.create({
            userId:        userId && mongoose.isValidObjectId(userId) ? userId : null,
            userName:      userName  || "Guest",
            userEmail:     userEmail || null,
            mood:          mood      || null,
            messages:      allMessages,
            totalMessages: allMessages.length,
            status:        "active"
          });
        }
        savedSessionId = chatSession._id.toString();
      } else {
        console.warn("⚠ MongoDB not connected — chat not saved, AI reply still sent.");
      }
    } catch (dbErr) {
      console.error("⚠ Could not save chat to DB:", dbErr.message);
    }

    // ── 3. Return reply ──────────────────────────────────
    res.json({ reply, sessionId: savedSessionId });

  } catch (error) {
    console.error("AI Chat Error:", error.message);
    res.status(500).json({
      reply: "Something went wrong on the server 💙 Please try again in a moment."
    });
  }
});

// ─────────────────────────────────────────
// GET /api/ai-chat/history/:userId
// Fetch all past chat sessions for a user
// ─────────────────────────────────────────
router.get("/history/:userId", async (req, res) => {
  try {
    const sessions = await AiChat
      .find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .select("mood totalMessages status createdAt updatedAt messages");
    res.json({ sessions });
  } catch (error) {
    console.error("AI History Error:", error.message);
    res.status(500).json({ error: "Could not fetch chat history." });
  }
});

// ─────────────────────────────────────────
// GET /api/ai-chat/session/:sessionId
// Fetch full messages of a specific session
// ─────────────────────────────────────────
router.get("/session/:sessionId", async (req, res) => {
  try {
    const session = await AiChat.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ error: "Session not found." });
    res.json({ session });
  } catch (error) {
    console.error("AI Session Error:", error.message);
    res.status(500).json({ error: "Could not fetch session." });
  }
});

// ─────────────────────────────────────────
// PATCH /api/ai-chat/end/:sessionId
// Mark a session as ended
// ─────────────────────────────────────────
router.patch("/end/:sessionId", async (req, res) => {
  try {
    await AiChat.findByIdAndUpdate(req.params.sessionId, { status: "ended" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Could not end session." });
  }
});

// GET /api/ai-chat/status  → open in browser to check if AI is configured
router.get("/status", (req, res) => {
  const key = process.env.GROQ_API_KEY || "";
  res.json({
    groqKeyFound: !!key,
    groqKeyLooksValid: key.startsWith("gsk_"),
    mongoConnected: require("mongoose").connection.readyState === 1
  });
});

module.exports = router;
