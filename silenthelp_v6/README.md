# SilentHelp v4

A safe, judgment-free platform for introverts. Ask for help, donate food, buy surplus meals, track orders, and download invoices.

## ✅ What's Fixed & Added in v4

### 🎨 Single Unified Professional Theme
- One consistent Dark Teal + Violet + Gold color scheme
- No theme switcher — clean, polished, professional
- CSS custom properties for perfect consistency

### 👋 Login Name — Hello Banner
- After login: "Hello, [Name]!" chip appears in the navbar (top right)
- Green animated welcome banner appears below navbar
- Quick-links: Ask Help, Food Market, My Orders, Logout
- Name pre-filled in all forms automatically
- Login/Register buttons hidden when logged in

### 📦 My Orders Page (new)
- Shows all orders the logged-in user has placed
- Each order row shows: ID, items, date, status chip, amount
- **Track** button → goes to tracking page with that order pre-filled
- **Invoice** button → opens invoice modal for that order

### 🧾 Invoice — Download for Paid & Free Orders
- Beautiful invoice modal with SilentHelp branding
- Shows: Order ID, customer details, all items, total
- Badge: "⭐ Paid Order" or "🆓 Free Claim"
- **Download PDF** button → opens print dialog (Save as PDF)
- **Print** button → direct print
- Works for EVERY order in My Orders and on the Tracking page

### 🗄️ DB Name Changed
- MongoDB database: `silenthelp_db` (was `silenthelp`)
- All form submissions saved to MongoDB
- New collections: contacts, orders (in addition to existing ones)

## 📁 Structure
```
silenthelp_v4/
├── frontend/
│   ├── index.html   ← All pages: home, help, market, checkout, my-orders, donate, track, contact, login, register
│   ├── style.css    ← Single professional dark theme
│   └── script.js    ← Login state, hello banner, orders, invoice PDF
└── backend/
    ├── server.js
    ├── .env.example
    ├── models/
    │   ├── User.js, HelpRequest.js, Donation.js, Order.js, Contact.js
    └── routes/
        ├── authRoutes.js, helpRoutes.js, donationRoutes.js, orderRoutes.js, contactRoutes.js
```

## 🚀 Setup
```bash
cd backend
npm install
cp .env.example .env
# Set MONGO_URI=mongodb://127.0.0.1:27017/silenthelp_db
npm start
```
Open `frontend/index.html` in browser.

## 🔑 Demo Orders to Track
- `SH-20260331-001` — In Transit
- `SH-20260331-002` — Delivered
- `SH-20260331-003` — Confirmed

## 🌐 API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| POST | /api/auth/register | Register |
| POST | /api/auth/login-password | Login |
| POST | /api/auth/send-otp | Send OTP |
| POST | /api/auth/verify-otp | Verify OTP |
| POST | /api/help | Submit help |
| POST | /api/donate | Submit donation |
| POST | /api/orders | Place order → saved to silenthelp_db |
| GET  | /api/orders/:id | Track order |
| POST | /api/contact | Contact form → saved to silenthelp_db |
