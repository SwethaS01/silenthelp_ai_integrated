-- ============================================================
--  SilentHelp Pro — Database Reference & Seed Script
--  DB Name : silenthelp_pro_db  (MongoDB)
--  Version : v6
--  Note    : MongoDB uses BSON/JSON, not SQL tables.
--            This file documents all collections with
--            sample seed data in MongoDB shell syntax.
--            Run each block in: mongosh silenthelp_pro_db
-- ============================================================

-- ── 1. USERS ──────────────────────────────────────────────
-- Collection: users
-- Fields: name, email, password (bcrypt), phone, address,
--         city, pincode, otp, otpExpiry, createdAt, updatedAt

/*
db.users.insertMany([
  {
    name: "Arun Kumar",
    email: "arun@example.com",
    password: "$2a$10$exampleHashedPasswordHere",
    phone: "+91 98765 43210",
    address: "12, Gandhi Street",
    city: "Chennai",
    pincode: "600001",
    otp: null,
    otpExpiry: null,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Priya S",
    email: "priya@example.com",
    password: "$2a$10$exampleHashedPasswordHere",
    phone: "+91 91234 56789",
    address: "45, Anna Nagar",
    city: "Coimbatore",
    pincode: "641001",
    otp: null,
    otpExpiry: null,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 2. HELP REQUESTS ──────────────────────────────────────
-- Collection: helprequests
-- Fields: userName, category, title, message, location,
--         mode (free|paid), price, status, createdAt

/*
db.helprequests.insertMany([
  {
    userName: "Ravi M",
    category: "Academic / Subject Doubt",
    title: "Help with Calculus Integration",
    message: "I am stuck on definite integral problems for my 12th board exam. Need step-by-step guidance.",
    location: "Kumbakonam",
    mode: "free",
    price: "free",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    userName: "Ananya B",
    category: "Career Advice",
    title: "How to transition from BCA to software job?",
    message: "I just finished BCA and want to get into software development. Need guidance on what to learn.",
    location: "Madurai",
    mode: "paid",
    price: "149",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    userName: "Selvi R",
    category: "Mental Wellness",
    title: "Feeling overwhelmed with exam pressure",
    message: "I have 5 exams in a week and I cannot focus. Need someone to talk to.",
    location: "Trichy",
    mode: "free",
    price: "free",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 3. DONATIONS ──────────────────────────────────────────
-- Collection: donations
-- Fields: donorName, phone, location, foodType, quantity,
--         eventType, notes, mode (free|paid), price, status

/*
db.donations.insertMany([
  {
    donorName: "Murugan Catering",
    phone: "+91 94444 11111",
    location: "T Nagar, Chennai",
    foodType: "Biryani & Raita",
    quantity: "50 packets",
    eventType: "Wedding",
    notes: "Fresh, prepared today morning. Available for pickup till 4 PM.",
    mode: "free",
    price: 0,
    status: "available",
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    donorName: "Raj Sweets",
    phone: "+91 98888 22222",
    location: "Adyar, Chennai",
    foodType: "Ladoo & Halwa",
    quantity: "100 pieces",
    eventType: "Festival",
    notes: "Surplus sweets from Pongal celebration.",
    mode: "paid",
    price: 20,
    status: "available",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 4. ORDERS ─────────────────────────────────────────────
-- Collection: orders
-- Fields: buyerName, buyerEmail, buyerPhone, buyerAddress,
--         donationId, quantity, totalPrice, paymentMethod,
--         status (confirmed|picked_up|in_transit|delivered),
--         orderId, createdAt

/*
db.orders.insertMany([
  {
    buyerName: "Kavitha D",
    buyerEmail: "kavitha@example.com",
    buyerPhone: "+91 99001 23456",
    buyerAddress: "78, Velachery Main Road, Chennai - 600042",
    donationId: ObjectId("000000000000000000000001"),
    quantity: "2 packets",
    totalPrice: 0,
    paymentMethod: "Free Claim",
    status: "delivered",
    orderId: "SH-2026-001",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 5. CONTACTS ───────────────────────────────────────────
-- Collection: contacts
-- Fields: name, email, phone, subject, message, createdAt

/*
db.contacts.insertMany([
  {
    name: "Suresh P",
    email: "suresh@example.com",
    phone: "+91 87654 32109",
    subject: "Partnership / NGO",
    message: "We are an NGO in Madurai. Interested in partnering with SilentHelp for food distribution.",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 6. SCHEDULED HELP (NEW v6) ────────────────────────────
-- Collection: scheduledhelps
-- Fields: userName, email, category, title, message,
--         scheduledDate, scheduledTime, language, status

/*
db.scheduledhelps.insertMany([
  {
    userName: "Deepika N",
    email: "deepika@example.com",
    category: "Tech & Coding",
    title: "Need help with React hooks",
    message: "I am learning React and confused about useState vs useEffect. Need a mentor session.",
    scheduledDate: new Date("2026-04-10"),
    scheduledTime: "05:00 PM - 06:00 PM",
    language: "en",
    status: "scheduled",
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    userName: "Vignesh T",
    email: "vignesh@example.com",
    category: "Finance & Legal",
    title: "How to file ITR for first time?",
    message: "This is my first job and I need to file income tax return. Need guidance in Tamil.",
    scheduledDate: new Date("2026-04-12"),
    scheduledTime: "10:00 AM - 11:00 AM",
    language: "ta",
    status: "scheduled",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 7. EMERGENCY HELP (NEW v6) ────────────────────────────
-- Collection: emergencyhelps
-- Fields: userName, phone, location, situation, category,
--         language, status (pending|acknowledged|resolved)

/*
db.emergencyhelps.insertMany([
  {
    userName: "Anonymous",
    phone: "+91 90000 11111",
    location: "Near Central Bus Stand, Trichy",
    category: "Mental Health Crisis",
    situation: "I am feeling very low and do not know what to do. Please help.",
    language: "en",
    status: "acknowledged",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── 8. VOLUNTEERS (NEW v6) ────────────────────────────────
-- Collection: volunteers
-- Fields: userId (ref User), name, email, phone, skills[],
--         points, badge, tasksCompleted, isActive
-- Badge Algorithm (Greedy Thresholds):
--   0–49 pts   → 🌱 Newcomer
--   50–99 pts  → 🥉 Starter
--   100–199 pts→ 🥈 Helper
--   200–499 pts→ 🥇 Hero
--   500+ pts   → ⭐ Champion

/*
db.volunteers.insertMany([
  {
    name: "Lakshmi A",
    email: "lakshmi.vol@example.com",
    phone: "+91 88888 77777",
    skills: ["Mentoring", "Counselling", "Language Help"],
    points: 320,
    badge: "🥇 Hero",
    tasksCompleted: 28,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Kartik R",
    email: "kartik.vol@example.com",
    phone: "+91 77777 66666",
    skills: ["Food Delivery", "Logistics"],
    points: 180,
    badge: "🥈 Helper",
    tasksCompleted: 15,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Meena S",
    email: "meena.vol@example.com",
    phone: "+91 66666 55555",
    skills: ["Tech Support", "Mentoring"],
    points: 540,
    badge: "⭐ Champion",
    tasksCompleted: 47,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Dinesh B",
    email: "dinesh.vol@example.com",
    phone: "+91 55555 44444",
    skills: ["Emergency Response", "Food Delivery"],
    points: 60,
    badge: "🥉 Starter",
    tasksCompleted: 5,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
*/

-- ── INDEX RECOMMENDATIONS ─────────────────────────────────
-- Run these in mongosh for performance:

/*
db.users.createIndex({ email: 1 }, { unique: true });
db.helprequests.createIndex({ createdAt: -1 });
db.helprequests.createIndex({ status: 1 });
db.donations.createIndex({ status: 1 });
db.donations.createIndex({ location: 1 });
db.orders.createIndex({ buyerEmail: 1 });
db.orders.createIndex({ orderId: 1 }, { unique: true });
db.scheduledhelps.createIndex({ scheduledDate: 1 });
db.scheduledhelps.createIndex({ userName: 1 });
db.emergencyhelps.createIndex({ status: 1 });
db.emergencyhelps.createIndex({ createdAt: -1 });
db.volunteers.createIndex({ email: 1 }, { unique: true });
db.volunteers.createIndex({ points: -1 });
*/

-- ── HOW TO USE ────────────────────────────────────────────
-- 1. Start MongoDB:     mongod --dbpath /data/db
-- 2. Open shell:        mongosh
-- 3. Select DB:         use silenthelp_pro_db
-- 4. Paste any block above (remove /* */ comments) to seed
-- 5. Verify:            show collections
--                       db.volunteers.find().pretty()
-- ============================================================
-- END OF SILENTHELP PRO DATABASE REFERENCE v6
-- ============================================================

-- ── AI CHAT SESSIONS ──────────────────────────────────────
-- Collection: aichats
-- Fields: userId (ref users), userName, userEmail,
--         messages (array), mood, totalMessages,
--         status, createdAt, updatedAt
--
-- Each document = one full chat session with Lyra
-- Messages array stores alternating user/assistant turns

/*
db.aichats.insertMany([
  {
    userId: null,
    userName: "Guest",
    userEmail: null,
    mood: "😰 Anxious",
    messages: [
      {
        role: "user",
        content: "I'm feeling really anxious about my exams.",
        timestamp: new Date()
      },
      {
        role: "assistant",
        content: "That anxiety before exams is completely understandable 💙 Here are 3 things that can help:\n\n1. Break your syllabus into small daily chunks\n2. Try 5 minutes of deep breathing before studying\n3. Get 7-8 hours of sleep — memory consolidates during sleep\n\nWhat subject are you most worried about?",
        timestamp: new Date()
      },
      {
        role: "user",
        content: "Mathematics. I always blank out during the test.",
        timestamp: new Date()
      },
      {
        role: "assistant",
        content: "Math anxiety is super common! Here's what helps:\n\n1. Practice under timed conditions at home so the test feels familiar\n2. Start with the easiest questions first to build confidence\n3. If you blank out, close your eyes, breathe, and write down everything you remember about the topic\n\nYou've got this! 🌟",
        timestamp: new Date()
      }
    ],
    totalMessages: 4,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    userId: ObjectId("000000000000000000000001"),
    userName: "Arun Kumar",
    userEmail: "arun@example.com",
    mood: null,
    messages: [
      {
        role: "user",
        content: "What is the capital of France?",
        timestamp: new Date()
      },
      {
        role: "assistant",
        content: "The capital of France is **Paris** 🗼\n\nIt's also the most visited city in the world and home to famous landmarks like the Eiffel Tower, the Louvre, and Notre-Dame Cathedral.",
        timestamp: new Date()
      }
    ],
    totalMessages: 2,
    status: "ended",
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

-- Indexes for aichats collection
db.aichats.createIndex({ userId: 1 });
db.aichats.createIndex({ userEmail: 1 });
db.aichats.createIndex({ createdAt: -1 });
db.aichats.createIndex({ status: 1 });
*/

-- ── HOW AI CHAT DB WORKS ──────────────────────────────────
-- 1. Frontend sends: { message, history, sessionId, mood, userId, userName, userEmail }
-- 2. Backend calls Groq → gets reply
-- 3. If sessionId exists → appends to that document
--    If no sessionId    → creates new document
-- 4. Backend returns: { reply, sessionId }
-- 5. Frontend stores sessionId and sends it on every next message
--
-- API Endpoints:
--   POST   /api/ai-chat              → send message + save
--   GET    /api/ai-chat/history/:userId  → all sessions for a user
--   GET    /api/ai-chat/session/:id      → full session messages
--   PATCH  /api/ai-chat/end/:id          → mark session ended
-- ============================================================
-- END OF SILENTHELP PRO DATABASE REFERENCE v6 (WITH AI CHAT)
-- ============================================================
