// Auto-detect backend: works on localhost, LAN IP and deployed hosting
const API = (location.protocol === 'file:')
  ? 'http://localhost:5000/api'
  : `${location.origin}/api`;

/* ══════════════════════════════════════
   AUTH STATE — persisted in localStorage
══════════════════════════════════════ */
let currentUser = null;

function loadAuthState() {
  const token = localStorage.getItem('sh_token');
  const name  = localStorage.getItem('sh_name');
  const email = localStorage.getItem('sh_email');
  if (token && name) {
    currentUser = { token, name, email };
    showLoggedInUI(name, email);
  }
}

function showLoggedInUI(name, email) {
  const chip = document.getElementById('navWelcome');
  const chipName = document.getElementById('navWelcomeName');
  chip.classList.add('visible');
  chipName.textContent = `Hello, ${name}! 👋`;

  const myOrders = document.getElementById('navMyOrders');
  if (myOrders) myOrders.style.display = 'flex';

  document.getElementById('navLogin').style.display    = 'none';
  document.getElementById('navRegister').style.display = 'none';
  document.getElementById('mobileLogin').style.display    = 'none';
  document.getElementById('mobileRegister').style.display = 'none';
  document.getElementById('mobileLogout').style.display   = 'flex';

  const banner = document.getElementById('helloBanner');
  document.getElementById('helloName').textContent = name;
  banner.classList.add('visible');

  if (email) localStorage.setItem('sh_email', email);

  const helpUserEl = document.getElementById('helpUser');
  if (helpUserEl && !helpUserEl.value) helpUserEl.value = name;
  const donorEl = document.getElementById('donorName');
  if (donorEl && !donorEl.value) donorEl.value = name;
}

function logout() {
  localStorage.removeItem('sh_token');
  localStorage.removeItem('sh_name');
  localStorage.removeItem('sh_email');
  localStorage.removeItem('sh_orders');
  currentUser = null;
  closeProfileModal();

  document.getElementById('navWelcome').classList.remove('visible');
  const myOrders = document.getElementById('navMyOrders');
  if (myOrders) myOrders.style.display = 'none';
  document.getElementById('navLogin').style.display    = '';
  document.getElementById('navRegister').style.display = '';
  document.getElementById('mobileLogin').style.display    = '';
  document.getElementById('mobileRegister').style.display = '';
  document.getElementById('mobileLogout').style.display   = 'none';
  document.getElementById('helloBanner').classList.remove('visible');
  showPage('home');
}

/* ══════════════════════════════════════
   ORDERS STORAGE
══════════════════════════════════════ */
function getStoredOrders() {
  try { return JSON.parse(localStorage.getItem('sh_orders') || '[]'); }
  catch { return []; }
}
function saveOrder(order) {
  const orders = getStoredOrders();
  order.placedAt = order.placedAt || Date.now();
  orders.unshift(order);
  localStorage.setItem('sh_orders', JSON.stringify(orders));
}

/* ══════════════════════════════════════
   PAGE NAVIGATION
══════════════════════════════════════ */
const PAGES = ['home','help','food-market','checkout','donate','track','my-orders','contact','login','register','ai-chat'];
let currentPage = 'home';

function showPage(name) {
  if (name === currentPage) return;
  if ((name === 'my-orders') && !currentUser) {
    showPage('login');
    setMsg('authMsg', '⚠ Please login to view your orders.', 'error');
    return;
  }
  const oldEl = document.getElementById(`page-${currentPage}`);
  const newEl = document.getElementById(`page-${name}`);
  if (!newEl) return;

  oldEl.classList.add('leaving');
  setTimeout(() => {
    oldEl.classList.remove('active','leaving');
    newEl.classList.add('active','entering');
    setTimeout(() => newEl.classList.remove('entering'), 500);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerReveals(newEl);
    if (name === 'help')        initHelpMap();
    if (name === 'food-market') { renderFoodGrid('all'); initFoodMap(); }
    if (name === 'checkout')    { initDeliveryMap(); updateCheckoutTotal(); showPaymentPanel('upi'); setTimeout(generateUPIQR, 300); }
    if (name === 'donate')      initPickupMap();
    if (name === 'contact')     initContactMap();
    if (name === 'my-orders')   renderMyOrders();
    if (name === 'login' && currentUser) showPage('home');
    if (name === 'ai-chat') aiChatInit();
    const fab = document.getElementById('aiFab');
    if (fab) fab.style.display = (name === 'ai-chat') ? 'none' : 'flex';
  }, 220);
  currentPage = name;
}

/* ══════════════════════════════════════
   REVEAL + INIT
══════════════════════════════════════ */
function triggerReveals(container) {
  container.querySelectorAll('.reveal').forEach((el, i) => {
    setTimeout(() => el.classList.add('visible'), i * 75);
  });
}
window.addEventListener('load', () => {
  loadAuthState();
  triggerReveals(document.getElementById('page-home'));
  initParticles();
  initNavScroll();
  populateFoodData();
});

/* ══════════════════════════════════════
   MOBILE NAV
══════════════════════════════════════ */
function toggleMenu() {
  document.getElementById('hamburger').classList.toggle('open');
  document.getElementById('mobileMenu').classList.toggle('open');
}
function initNavScroll() {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    nav.style.background = window.scrollY > 30 ? 'rgba(7,9,15,0.96)' : 'rgba(7,9,15,0.80)';
  });
}

/* ══════════════════════════════════════
   AUTH TABS / MESSAGES
══════════════════════════════════════ */
function switchTab(tab) {
  ['pass','otp'].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle('active', t === tab);
    document.getElementById(`panel-${t}`).classList.toggle('active', t === tab);
  });
  clearMsg('authMsg');
}
function setMsg(id, text, type = 'success') {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = `form-msg ${type} visible`;
}
function clearMsg(id) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ''; el.className = 'form-msg'; }
}
function setLoading(btn, loading) {
  if (!btn) return;
  btn.classList.toggle('loading', loading);
  btn.disabled = loading;
}

/* ══════════════════════════════════════
   API HELPERS
══════════════════════════════════════ */
async function apiCall(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}

/* ══════════════════════════════════════
   LOCATION DETECTION
══════════════════════════════════════ */
function detectLocation(inputId, ev) {
  const btn = (ev && ev.currentTarget) || (window.event && window.event.target) || null;
  const orig = btn ? btn.textContent : '';
  const setBtn = t => { if (btn) btn.textContent = t; };
  const input = document.getElementById(inputId);

  if (!navigator.geolocation) { alert('Your browser does not support location. Please type it manually.'); return; }
  if (!window.isSecureContext) {
    alert('Location only works on https:// or http://localhost.\nOpen the site as http://localhost:5000 (not by double-clicking the file or using an IP address).');
    return;
  }
  setBtn('⏳');

  const fail = err => {
    setBtn(orig);
    const msgs = {
      1: 'Location permission denied.\nClick the 🔒 icon in the address bar → allow Location → try again.',
      2: 'Your device could not find its position. Turn on GPS/Wi-Fi and try again, or type it manually.',
      3: 'Location request timed out. Please try again or type it manually.'
    };
    alert(msgs[err && err.code] || 'Unable to detect location. Please enter manually.');
  };

  navigator.geolocation.getCurrentPosition(
    async pos => {
      const { latitude: lat, longitude: lng } = pos.coords;
      let text = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2&accept-language=en`);
        if (r.ok) { const d = await r.json(); if (d && d.display_name) text = d.display_name; }
      } catch (e) { /* keep coordinates as fallback */ }
      if (input) input.value = text;
      // move any map on this page to the detected spot
      const mapId = { location: 'pickupMap' }[inputId];
      if (mapId && maps[mapId]) {
        maps[mapId].setView([lat, lng], 16);
        L.marker([lat, lng], { icon: mkIcon('📍') }).addTo(maps[mapId]);
      }
      setBtn(orig);
    },
    fail,
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
  );
}

/* ══════════════════════════════════════
   HELP MODE
══════════════════════════════════════ */
let helpMode = 'free';
function switchHelpMode(mode) {
  helpMode = mode;
  document.getElementById('help-mode-free').classList.toggle('active', mode === 'free');
  document.getElementById('help-mode-paid').classList.toggle('active', mode === 'paid');
  document.getElementById('paid-help-banner').classList.toggle('hidden', mode !== 'paid');
}

/* ══════════════════════════════════════
   DONATE MODE
══════════════════════════════════════ */
let donateMode = 'free';
function switchDonateMode(mode) {
  donateMode = mode;
  document.getElementById('donate-mode-free').classList.toggle('active', mode === 'free');
  document.getElementById('donate-mode-paid').classList.toggle('active', mode === 'paid');
  document.getElementById('paid-donate-banner').classList.toggle('hidden', mode !== 'paid');
  document.getElementById('priceField').style.display = mode === 'paid' ? 'flex' : 'none';
}

/* ══════════════════════════════════════
   FOOD MARKET
══════════════════════════════════════ */
const FOOD_ITEMS = [
  { id:1, name:'Wedding Biryani',   desc:'Fragrant basmati biryani from a wedding reception. 30+ plates.', emoji:'🍛', img:'https://images.unsplash.com/photo-1563379091339-03246963d96d?w=400&q=80', price:40,  type:'paid',  category:'nonveg', qty:'30 plates', location:'Anna Nagar, Chennai', event:'Wedding',           lat:13.0827, lng:80.2707 },
  { id:2, name:'Sambar Rice Set',   desc:'Freshly prepared sambar rice with papad and pickle.',             emoji:'🍚', img:'https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=400&q=80', price:0,   type:'free',  category:'veg',    qty:'20 plates', location:'T. Nagar, Chennai',   event:'Religious Function',lat:13.0418, lng:80.2341 },
  { id:3, name:'Mixed Sweets Box',  desc:'Assorted sweets — laddu, halwa, badusha from a birthday.',       emoji:'🍮', img:'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80', price:25,  type:'paid',  category:'sweets', qty:'50 boxes',  location:'Mylapore, Chennai',   event:'Birthday',          lat:13.0339, lng:80.2619 },
  { id:4, name:'Chicken Curry Meal',desc:'Full meals with chicken curry, rice, and rasam.',                 emoji:'🍗', img:'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80', price:60,  type:'paid',  category:'nonveg', qty:'15 plates', location:'Adyar, Chennai',      event:'Corporate Event',   lat:13.0012, lng:80.2565 },
  { id:5, name:'Idli Sambar Plate', desc:'Fresh morning idlis with sambar and chutneys.',                  emoji:'🥞', img:'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&q=80', price:0,   type:'free',  category:'veg',    qty:'40 plates', location:'Velachery, Chennai',  event:'Restaurant Surplus',lat:12.9815, lng:80.2209 },
  { id:6, name:'Gulab Jamun',       desc:'Soft gulab jamun in sugar syrup, freshly made today.',           emoji:'🟤', img:'https://images.unsplash.com/photo-1666120844767-a7e6c2d29fbe?w=400&q=80', price:15,  type:'paid',  category:'sweets', qty:'100 pcs',   location:'Porur, Chennai',      event:'Wedding',           lat:13.0358, lng:80.1570 },
  { id:7, name:'Pongal Combo',      desc:'Traditional ven pongal with sambar and coconut chutney.',        emoji:'🫕', img:'https://images.unsplash.com/photo-1567337710282-00832b415979?w=400&q=80', price:0,   type:'free',  category:'veg',    qty:'25 plates', location:'Tambaram, Chennai',   event:'Religious Function',lat:12.9249, lng:80.1000 },
  { id:8, name:'Mutton Biryani',    desc:'Slow-cooked mutton biryani with raita and salan.',               emoji:'🍲', img:'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=400&q=80', price:80,  type:'paid',  category:'nonveg', qty:'12 plates', location:'Chromepet, Chennai',  event:'Birthday',          lat:12.9516, lng:80.1462 },
  { id:9, name:'Veg Pulao',         desc:'Fragrant mixed vegetable pulao from a corporate lunch.',         emoji:'🍱', img:'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=400&q=80', price:20,  type:'paid',  category:'veg',    qty:'18 plates', location:'OMR, Chennai',        event:'Corporate Event',   lat:12.9000, lng:80.2270 },
  { id:10,name:'Payasam',           desc:'Sweet kheer/payasam from a temple function.',                    emoji:'🍶', img:'https://images.unsplash.com/photo-1571197119669-4f8f57e8b2ec?w=400&q=80', price:0,   type:'free',  category:'sweets', qty:'30 cups',   location:'Triplicane, Chennai', event:'Religious Function',lat:13.0570, lng:80.2726 },
];
let cart = [];
function populateFoodData() { /* data ready above */ }

function filterFood(type, el) {
  document.querySelectorAll('.ftab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderFoodGrid(type);
}
function searchFood(query) {
  const q = query.toLowerCase();
  renderFoodGrid('all', FOOD_ITEMS.filter(f =>
    f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) ||
    f.category.includes(q) || f.location.toLowerCase().includes(q)
  ));
}
function renderFoodGrid(filter, overrideList) {
  const grid = document.getElementById('foodGrid');
  if (!grid) return;
  let items = overrideList || FOOD_ITEMS;
  if (filter !== 'all') items = items.filter(f => f.type === filter || f.category === filter);
  if (!items.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-dimmer);padding:60px 0">No food items found for this filter.</div>';
    return;
  }
  grid.innerHTML = items.map(f => `
    <div class="food-card" onclick="openFoodDetail(${f.id})">
      <div class="food-card-img">
        ${f.img ? `<img src="${f.img}" alt="${f.name}" style="width:100%;height:100%;object-fit:cover;border-radius:0" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span style="display:none;align-items:center;justify-content:center;width:100%;height:100%;font-size:3.3rem">${f.emoji}</span>` : `<span>${f.emoji}</span>`}
        <span class="food-badge ${f.type==='free'?'badge-free':'badge-paid'}">${f.type==='free'?'FREE':'BUY'}</span>
        ${f._userDonated ? '<span class="food-badge-user">👤 User Donated</span>' : ''}
      </div>
      <div class="food-card-body">
        <h4>${f.name}</h4><p>${f.desc}</p>
        <div class="food-card-meta">
          <div><div class="food-price">${f.type==='free'?'Free 🎁':'₹'+f.price+'/plate'}</div><div class="food-location">📍 ${f.location}</div></div>
          <button class="food-add-btn" onclick="addToCart(${f.id},event)">${f.type==='free'?'Claim':'Add to Cart'}</button>
        </div>
      </div>
    </div>`).join('');
}
function addToCart(id, e) {
  e.stopPropagation();
  const item = FOOD_ITEMS.find(f => f.id === id);
  if (!item) return;
  const existing = cart.find(c => c.id === id);
  existing ? existing.qty++ : cart.push({ ...item, qty: 1 });
  updateCartBar(); updateCheckoutTotal();
  const btn = e.target;
  const orig = btn.textContent;
  btn.textContent = '✓ Added!';
  btn.style.background = 'linear-gradient(130deg,#2EFFA0,#34D399)';
  setTimeout(() => { btn.textContent = orig; btn.style.background = ''; }, 1100);
}
function updateCartBar() {
  const bar = document.getElementById('cartBar');
  const count = cart.reduce((s,c) => s+c.qty, 0);
  const total = cart.reduce((s,c) => s+(c.price*c.qty), 0);
  document.getElementById('cartCount').textContent = count;
  document.getElementById('cartTotal').textContent = total;
  count > 0 ? bar.classList.add('visible') : bar.classList.remove('visible');
}
function updateCheckoutTotal() {
  const total = cart.reduce((s,c) => s+(c.price*c.qty), 0);
  const el = document.getElementById('checkoutTotal');
  if (el) el.textContent = total;
  const summary = document.getElementById('orderSummary');
  if (!summary) return;
  if (!cart.length) { summary.innerHTML = '<div style="color:var(--text-dimmer);font-size:0.88rem;text-align:center;padding:8px">Your cart is empty.</div>'; return; }
  summary.innerHTML = cart.map(c => `<div class="item-row"><span>${c.emoji} ${c.name} × ${c.qty}</span><span>${c.price===0?'Free':'₹'+(c.price*c.qty)}</span></div>`).join('') +
    `<div class="item-row" style="font-weight:700;color:var(--accent)"><span>Total</span><span>₹${total}</span></div>`;
}

async function placeOrder() {
  const name    = document.getElementById('checkoutName').value.trim();
  const phone   = document.getElementById('checkoutPhone').value.trim();
  const address = document.getElementById('checkoutAddress').value.trim();
  const payment = document.querySelector('input[name="payment"]:checked')?.value || 'upi';
  if (!name || !phone || !address) return setMsg('checkoutMsg','⚠ Please fill all fields.','error');
  if (!cart.length) return setMsg('checkoutMsg','⚠ Your cart is empty!','error');

  if (payment === 'card') {
    const cardNum  = (document.getElementById('cardNumber')?.value || '').replace(/\s/g,'');
    const cardName = (document.getElementById('cardName')?.value || '').trim();
    const cardExp  = (document.getElementById('cardExpiry')?.value || '').trim();
    const cardCvv  = (document.getElementById('cardCvv')?.value || '').trim();
    if (!cardNum || cardNum.length < 15) return setMsg('checkoutMsg','⚠ Enter a valid card number.','error');
    if (!cardName)  return setMsg('checkoutMsg','⚠ Enter cardholder name.','error');
    if (!cardExp || !/^\d{2}\/\d{2}$/.test(cardExp)) return setMsg('checkoutMsg','⚠ Enter valid expiry (MM/YY).','error');
    if (!cardCvv || cardCvv.length < 3) return setMsg('checkoutMsg','⚠ Enter valid CVV.','error');
  }

  const btn = document.querySelector('#page-checkout .btn-primary');
  setLoading(btn, true);
  try {
    await new Promise(r => setTimeout(r, 1400));
    const orderId = `SH-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(Math.floor(Math.random()*9000)+1000)}`;
    const total   = cart.reduce((s,c) => s+(c.price*c.qty), 0);
    const isPaid  = total > 0;

    let cardInfo = null;
    if (payment === 'card') {
      const rawNum = (document.getElementById('cardNumber').value || '').replace(/\s/g,'');
      cardInfo = {
        last4: rawNum.slice(-4),
        maskedNum: '**** **** **** ' + rawNum.slice(-4),
        cardName: (document.getElementById('cardName').value || '').trim(),
        expiry: (document.getElementById('cardExpiry').value || '').trim()
      };
    }

    const orderObj = {
      orderId, buyerName: name, phone, address, payment,
      items: cart.map(c => ({ name: c.name, emoji: c.emoji, qty: c.qty, price: c.price })),
      total, isPaid,
      status: 'confirmed',
      date: new Date().toISOString(),
      ...(cardInfo && { cardInfo })
    };

    saveOrder(orderObj);
    try { await apiCall(`${API}/orders`, { ...orderObj, buyerName: name }); } catch {}

    setMsg('checkoutMsg', `✓ Order placed! Your ID: ${orderObj.orderId}. Check My Orders for invoice & tracking.`, 'success');
    cart = [];
    updateCartBar(); updateCheckoutTotal();
    ['checkoutName','checkoutPhone','checkoutAddress','cardNumber','cardName','cardExpiry','cardCvv'].forEach(id => { const e = document.getElementById(id); if(e) e.value=''; });
    const pn = document.getElementById('previewNum'); if(pn) pn.textContent = '•••• •••• •••• ••••';
    const ph = document.getElementById('previewName'); if(ph) ph.textContent = 'YOUR NAME';
    const pe = document.getElementById('previewExp'); if(pe) pe.textContent = 'MM/YY';
    setTimeout(() => showPage('my-orders'), 2000);
  } catch {
    setMsg('checkoutMsg','⚠ Could not place order.','error');
  } finally {
    setLoading(btn, false);
  }
}

/* ══════════════════════════════════════
   MY ORDERS PAGE
══════════════════════════════════════ */
function renderMyOrders() {
  const list = document.getElementById('myOrdersList');
  const orders = getStoredOrders().sort((a,b)=>new Date(b.date)-new Date(a.date));
  if (!orders.length) {
    list.innerHTML = '<div class="empty-orders">📭 You haven\'t placed any orders yet.<br><br><button class="btn-primary" onclick="showPage(\'food-market\')">Browse Food Market</button></div>';
    return;
  }
  list.innerHTML = orders.map(o => `
    <div class="order-row">
      <div class="order-row-left">
        <h4>${o.orderId}</h4>
        <p>${o.items.map(i => i.emoji+' '+i.name+(i.qty>1?' ×'+i.qty:'')).join(', ')}</p>
        <p style="margin-top:4px;font-size:0.75rem;color:var(--text-dimmer)">${new Date(o.date).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p>
      </div>
      <div class="order-row-right">
        <span class="order-status-chip status-${o.status}">${statusLabel(o.status)}</span>
        <span class="order-amount">${o.total>0?'₹'+o.total:'Free'}</span>
        <button class="btn-sm" onclick="trackOrderById('${o.orderId}')">📍 Track</button>
        <button class="btn-sm btn-invoice" onclick="openInvoice(${JSON.stringify(o).replace(/"/g,'&quot;')})">🧾 Invoice</button>
      </div>
    </div>`).join('');
}
function statusLabel(s) {
  return { confirmed:'✓ Confirmed', pickup:'🍱 Picked Up', in_transit:'🚗 On the Way', delivered:'✅ Delivered' }[s] || s;
}
function trackOrderById(id) {
  showPage('track');
  setTimeout(() => { document.getElementById('trackOrderId').value = id; trackOrder(); }, 400);
}

/* ══════════════════════════════════════
   INVOICE
══════════════════════════════════════ */
let currentInvoice = null;
function openInvoice(order) {
  if (typeof order === 'string') {
    try { order = JSON.parse(order); } catch { return; }
  }
  currentInvoice = order;
  const dateStr = new Date(order.date).toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });
  const isPaid  = order.total > 0;

  document.getElementById('invoiceContent').innerHTML = `
    <div class="inv-logo">
      <svg width="22" height="22" viewBox="0 0 28 28" fill="none"><path d="M14 2L17.5 10H26L19.5 15L22 23L14 18L6 23L8.5 15L2 10H10.5L14 2Z" fill="url(#isg)"/><defs><linearGradient id="isg" x1="2" y1="2" x2="26" y2="26"><stop stop-color="#2EFFA0"/><stop offset="1" stop-color="#9B8FFF"/></linearGradient></defs></svg>
      <span class="inv-logo-text">SilentHelp</span>
    </div>
    <div class="inv-type-badge ${isPaid?'inv-type-paid':'inv-type-free'}">${isPaid?'⭐ Paid Order':'🆓 Free Claim'}</div>
    <div class="inv-title">INVOICE / RECEIPT</div>
    <div class="inv-id">${order.orderId}</div>
    <div class="inv-grid">
      <div class="inv-field"><label>Customer</label><p>${order.buyerName}</p></div>
      <div class="inv-field"><label>Phone</label><p>${order.phone}</p></div>
      <div class="inv-field"><label>Delivery Address</label><p>${order.address}</p></div>
      <div class="inv-field"><label>Payment Method</label><p>${payLabel(order.payment)}${order.cardInfo ? `<br><small style="color:#aaa">Card: ${order.cardInfo.maskedNum} · Exp: ${order.cardInfo.expiry}</small>` : ''}</p></div>
      <div class="inv-field"><label>Order Date</label><p>${dateStr}</p></div>
      <div class="inv-field"><label>Status</label><p>${statusLabel(order.status)}</p></div>
    </div>
    <table class="inv-table">
      <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
      <tbody>
        ${order.items.map(i => `<tr><td>${i.emoji} ${i.name}</td><td>${i.qty}</td><td>${i.price===0?'Free':'₹'+i.price}</td><td>${i.price===0?'Free':'₹'+(i.price*i.qty)}</td></tr>`).join('')}
        <tr class="inv-total-row"><td colspan="3">Total Amount</td><td>${order.total>0?'₹'+order.total:'Free (₹0)'}</td></tr>
      </tbody>
    </table>
    <div class="inv-footer-note">Thank you for using SilentHelp 🙏<br>This is a computer-generated receipt. No signature required.<br>support@silenthelp.in</div>`;

  document.getElementById('invoiceModal').classList.add('open');
}

function openInvoiceFromTrack() {
  const id = document.getElementById('trackDisplayId').textContent;
  const orders = getStoredOrders();
  const o = orders.find(x => x.orderId === id);
  if (o) { openInvoice(o); return; }
  openInvoice({
    orderId: id || 'SH-DEMO', buyerName: currentUser?.name || 'Customer',
    phone: '+91 9876543210', address: 'Chennai, Tamil Nadu',
    payment: 'upi', items: [{ emoji:'🍛', name:'Wedding Biryani', qty:2, price:40 }],
    total: 80, isPaid: true, status:'in_transit', date: new Date().toISOString()
  });
}

function payLabel(p) {
  return { upi:'📱 UPI / GPay', card:'💳 Debit/Credit Card', cod:'💵 Cash on Delivery' }[p] || p;
}
function closeInvoice() {
  document.getElementById('invoiceModal').classList.remove('open');
  currentInvoice = null;
}
function printInvoice() { window.print(); }

function downloadInvoicePDF() {
  if (!currentInvoice) return;
  const content = document.getElementById('invoiceContent');
  const printWin = window.open('', '_blank');
  printWin.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
  <title>Invoice ${currentInvoice.orderId}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 40px auto; color: #111; }
    .inv-logo-text { font-size: 1.3rem; font-weight: 700; color: #2EFFA0; }
    .inv-type-badge { display:inline-block; padding:4px 14px; border-radius:50px; font-size:0.75rem; font-weight:700; margin-bottom:12px; }
    .inv-type-paid { background:#ede9fe; color:#7c3aed; }
    .inv-type-free { background:#d1fae5; color:#059669; }
    .inv-title { font-size:0.8rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:#888; }
    .inv-id { font-size:1.5rem; font-weight:700; margin:4px 0 16px; }
    .inv-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px; }
    .inv-field label { font-size:0.72rem; font-weight:700; text-transform:uppercase; color:#999; }
    .inv-field p { font-size:0.92rem; margin-top:3px; }
    table { width:100%; border-collapse:collapse; margin-bottom:14px; }
    th { font-size:0.75rem; font-weight:700; text-transform:uppercase; color:#999; text-align:left; padding:6px 0; border-bottom:1px solid #eee; }
    td { font-size:0.9rem; padding:7px 0; border-bottom:1px solid #f5f5f5; }
    .inv-total-row td { font-weight:700; color:#059669; border:none; font-size:1rem; padding-top:12px; }
    .inv-footer-note { font-size:0.78rem; color:#999; text-align:center; margin-top:18px; border-top:1px solid #eee; padding-top:14px; }
    @media print { body { margin:20px; } }
  </style></head><body>${content.innerHTML}</body></html>`);
  printWin.document.close();
  printWin.focus();
  setTimeout(() => { printWin.print(); printWin.close(); }, 600);
}

/* ══════════════════════════════════════
   ORDER TRACKING
══════════════════════════════════════ */
const DEMO_ORDERS = {
  'SH-20260331-001': { status:'in_transit', item:'🍛 Wedding Biryani (3 plates)', pickup:'Anna Nagar, Chennai', delivery:'T. Nagar, Chennai', eta:'25 min', rider:'Ravi K.', phone:'+91 9876543210' },
  'SH-20260331-002': { status:'delivered',  item:'🍮 Sweets Box (2 boxes)',       pickup:'Mylapore',           delivery:'Adyar',           eta:'Delivered', rider:'Priya S.', phone:'+91 9123456789' },
  'SH-20260331-003': { status:'confirmed',  item:'🍚 Sambar Rice Set (5 plates)', pickup:'T. Nagar',           delivery:'Velachery',       eta:'45 min', rider:'Assigning...', phone:'' },
};
const STEP_MAP = { confirmed:0, pickup:1, in_transit:2, delivered:3 };
const STATUS_LABELS = { confirmed:'✓ Order Confirmed', pickup:'🍱 Being Picked Up', in_transit:'🚗 On the Way', delivered:'✅ Delivered' };

function liveOrderStatus(order) {
  if (!order.placedAt) return { status: order.status || 'confirmed', elapsedMin: 0 };
  const elapsedMin = (Date.now() - order.placedAt) / 60000;
  let status;
  if      (elapsedMin < 2)  status = 'confirmed';
  else if (elapsedMin < 12) status = 'pickup';
  else if (elapsedMin < 42) status = 'in_transit';
  else                      status = 'delivered';
  return { status, elapsedMin };
}

function etaText(order) {
  if (!order.placedAt) return order.eta || '~40 min';
  const { status, elapsedMin } = liveOrderStatus(order);
  if (status === 'delivered') return 'Delivered ✅';
  const remaining = Math.max(0, Math.ceil(42 - elapsedMin));
  return `~${remaining} min`;
}

let _trackRefreshTimer = null;

function trackOrder() {
  const raw = document.getElementById('trackOrderId').value.trim().toUpperCase();
  const orderId = raw || 'SH-20260331-001';

  const localOrders = getStoredOrders();
  const localOrder  = localOrders.find(o => o.orderId === orderId);
  const demo        = DEMO_ORDERS[orderId] || DEMO_ORDERS['SH-20260331-001'];

  const order = localOrder
    ? {
        status:   liveOrderStatus(localOrder).status,
        item:     localOrder.items.map(i => i.emoji + ' ' + i.name).join(', '),
        pickup:   'Donor Location',
        delivery: localOrder.address,
        eta:      etaText(localOrder),
        rider:    'Ravi K.',
        phone:    localOrder.phone || '',
        _local:   localOrder
      }
    : demo;

  _renderTrackUI(orderId, order);

  if (_trackRefreshTimer) clearInterval(_trackRefreshTimer);
  if (localOrder && order.status !== 'delivered') {
    _trackRefreshTimer = setInterval(() => {
      if (currentPage !== 'track') { clearInterval(_trackRefreshTimer); return; }
      const fresh = getStoredOrders().find(o => o.orderId === orderId);
      if (!fresh) { clearInterval(_trackRefreshTimer); return; }
      const updated = {
        status:   liveOrderStatus(fresh).status,
        item:     fresh.items.map(i => i.emoji + ' ' + i.name).join(', '),
        pickup:   'Donor Location',
        delivery: fresh.address,
        eta:      etaText(fresh),
        rider:    'Ravi K.',
        phone:    fresh.phone || '',
        _local:   fresh
      };
      _renderTrackUI(orderId, updated);
      if (updated.status === 'delivered') clearInterval(_trackRefreshTimer);
    }, 30000);
  }
}

function _renderTrackUI(orderId, order) {
  document.getElementById('trackResult').classList.remove('hidden');
  document.getElementById('trackDisplayId').textContent = orderId;
  const isLive = order.status !== 'delivered';
  document.getElementById('trackStatusLabel').innerHTML =
    (STATUS_LABELS[order.status] || '✓ Active') +
    (isLive ? '<span class="track-live-badge">LIVE</span>' : '');
  document.getElementById('trackEta').innerHTML = `<div class="eta-label">Est. Arrival</div><div class="eta-time">${order.eta}</div>`;

  const cur = STEP_MAP[order.status] ?? 0;
  ['confirmed','pickup','transit','delivered'].forEach((key, i) => {
    const el = document.getElementById(`step-${key}`);
    if (!el) return;
    el.classList.remove('done','active');
    if (i < cur) el.classList.add('done');
    else if (i === cur) el.classList.add('active');
  });
  document.querySelectorAll('.step-line').forEach((line, i) => line.classList.toggle('done', i < cur));

  let timeBadge = '';
  if (order._local?.placedAt) {
    const mins = Math.floor((Date.now() - order._local.placedAt) / 60000);
    timeBadge = `<div class="track-detail-item"><label>Time Elapsed</label><p>${mins} min ago</p></div>`;
  }

  document.getElementById('trackDetails').innerHTML = `
    <div class="track-detail-item"><label>Order ID</label><p>${orderId}</p></div>
    <div class="track-detail-item"><label>Items</label><p>${order.item}</p></div>
    <div class="track-detail-item"><label>Pickup Point</label><p>📍 ${order.pickup}</p></div>
    <div class="track-detail-item"><label>Delivery To</label><p>🏠 ${order.delivery}</p></div>
    <div class="track-detail-item"><label>Delivery Partner</label><p>${order.rider}</p></div>
    <div class="track-detail-item"><label>Contact</label><p>${order.phone || 'Assigning...'}</p></div>
    ${timeBadge}`;

  document.getElementById('trackResult').scrollIntoView({ behavior:'smooth', block:'start' });
  setTimeout(() => initTrackMap(order), 400);
}

/* ══════════════════════════════════════
   MAPS
══════════════════════════════════════ */
const TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const TILE_LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
const ATTR = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors';
let maps = {};

function makeMap(id, lat, lng, zoom) {
  if (maps[id]) { maps[id].remove(); delete maps[id]; }
  const m = L.map(id, { zoomControl: true }).setView([lat, lng], zoom);
  L.tileLayer(TILE, { attribution: ATTR, maxNativeZoom: 16, maxZoom: 19 }).addTo(m);
  L.tileLayer(TILE_LABELS, { maxNativeZoom: 16, maxZoom: 19 }).addTo(m);
  maps[id] = m; return m;
}
function mkIcon(emoji) {
  return L.divIcon({
    html: `<div style="font-size:1.3rem;background:rgba(13,17,23,0.92);border:2px solid #2EFFA0;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(46,255,160,0.4)">${emoji}</div>`,
    className:'', iconSize:[36,36], iconAnchor:[18,36]
  });
}

function initHelpMap() {
  const m = makeMap('helpMap', 13.0827, 80.2707, 12);
  [{ lat:13.0500, lng:80.2120, n:'T. Nagar' },{ lat:13.0100, lng:80.2550, n:'Adyar' },{ lat:13.0850, lng:80.2750, n:'Anna Nagar' },{ lat:12.9800, lng:80.2150, n:'Velachery' }]
    .forEach(c => L.marker([c.lat,c.lng],{icon:mkIcon('🤝')}).addTo(m).bindPopup(`<b>SilentHelp Centre — ${c.n}</b><br>Open 9am – 6pm`));
}
function initFoodMap() {
  const m = makeMap('foodMap', 13.0200, 80.2170, 12);
  FOOD_ITEMS.forEach(f => L.marker([f.lat,f.lng],{icon:mkIcon(f.emoji)}).addTo(m).bindPopup(`<b>${f.name}</b><br>${f.location}<br><b>${f.type==='free'?'FREE':'₹'+f.price}</b>`));
}
function initPickupMap() {
  const m = makeMap('pickupMap', 13.0827, 80.2707, 12);
  let mk = null;
  m.on('click', e => {
    if (mk) mk.remove();
    mk = L.marker([e.latlng.lat,e.latlng.lng],{icon:mkIcon('📍')}).addTo(m);
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${e.latlng.lat}&lon=${e.latlng.lng}&format=json`)
      .then(r=>r.json()).then(d=>{ const el=document.getElementById('location'); if(el) el.value=d.display_name||''; }).catch(()=>{});
  });
}
function initDeliveryMap() {
  const m = makeMap('deliveryMap', 13.0827, 80.2707, 12);
  let mk = null;
  m.on('click', e => {
    if (mk) mk.remove();
    mk = L.marker([e.latlng.lat,e.latlng.lng],{icon:mkIcon('🏠')}).addTo(m);
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${e.latlng.lat}&lon=${e.latlng.lng}&format=json`)
      .then(r=>r.json()).then(d=>{ const el=document.getElementById('checkoutAddress'); if(el&&!el.value) el.value=d.display_name||''; }).catch(()=>{});
  });
}
function initTrackMap(order) {
  const m = makeMap('trackMap', 13.0500, 80.2300, 12);
  const pLL=[13.0827,80.2707], dLL=[13.0418,80.2341], rLL=[13.0620,80.2510];
  L.marker(pLL,{icon:mkIcon('🍱')}).addTo(m).bindPopup(`Pickup: ${order.pickup}`);
  L.marker(dLL,{icon:mkIcon('🏠')}).addTo(m).bindPopup(`Deliver to: ${order.delivery}`);
  if (order.status==='in_transit') {
    L.marker(rLL,{icon:mkIcon('🛵')}).addTo(m).bindPopup(`${order.rider} is on the way!`).openPopup();
    L.polyline([pLL,rLL,dLL],{color:'#2EFFA0',weight:3,opacity:0.65,dashArray:'7,5'}).addTo(m);
  }
  m.fitBounds([pLL,dLL],{padding:[40,40]});
}
function initContactMap() {
  const m = makeMap('contactMap', 13.0827, 80.2707, 13);
  L.marker([13.0827,80.2707],{icon:mkIcon('✦')}).addTo(m).bindPopup('<b>SilentHelp HQ</b><br>Chennai, Tamil Nadu 600001').openPopup();
}

/* ══════════════════════════════════════
   AUTH
══════════════════════════════════════ */
async function register() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  if (!name||!email||!password) return setMsg('regMsg','⚠ Please fill in all fields.','error');
  const btn = document.querySelector('#page-register .btn-primary');
  setLoading(btn, true);
  try {
    const data = await apiCall(`${API}/auth/register`,{name,email,password});
    if (data.message && !data.error) {
      setMsg('regMsg','✓ Registered successfully! Please login to continue.','success');
      ['regName','regEmail','regPassword'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
      setTimeout(()=>showPage('login'),1500);
    } else { setMsg('regMsg',data.message||data.error||'Registration failed.','error'); }
  } catch { setMsg('regMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

async function loginPassword() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!email||!password) return setMsg('authMsg','⚠ Please fill in all fields.','error');
  const btn = document.querySelector('#panel-pass .btn-primary');
  setLoading(btn, true);
  try {
    const data = await apiCall(`${API}/auth/login-password`,{email,password});
    if (data.token) {
      localStorage.setItem('sh_token', data.token);
      localStorage.setItem('sh_name',  data.name || 'User');
      localStorage.setItem('sh_email', email);
      currentUser = { token: data.token, name: data.name||'User', email };
      showLoggedInUI(data.name||'User', email);
      setMsg('authMsg',`✓ Welcome back, ${data.name||'friend'}! 👋`,'success');
      setTimeout(()=>showPage('home'),1200);
    } else { setMsg('authMsg',data.message||'Invalid credentials.','error'); }
  } catch { setMsg('authMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

async function sendOTP() {
  const email = document.getElementById('otpEmail').value.trim();
  if (!email) return setMsg('authMsg','⚠ Enter your email first.','error');
  const btn = document.querySelector('#panel-otp .btn-ghost');
  setLoading(btn,true);
  try {
    const data = await apiCall(`${API}/auth/send-otp`,{email});
    setMsg('authMsg',data.message||data.error, data.message?'success':'error');
  } catch { setMsg('authMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

async function verifyOTP() {
  const email = document.getElementById('otpEmail').value.trim();
  const otp   = document.getElementById('otp').value.trim();
  if (!email||!otp) return setMsg('authMsg','⚠ Enter email and OTP.','error');
  const btn = document.querySelector('#panel-otp .btn-primary');
  setLoading(btn,true);
  try {
    const data = await apiCall(`${API}/auth/verify-otp`,{email,otp});
    if (data.token) {
      localStorage.setItem('sh_token', data.token);
      localStorage.setItem('sh_name',  data.name||'User');
      localStorage.setItem('sh_email', email);
      currentUser = { token: data.token, name: data.name||'User', email };
      showLoggedInUI(data.name||'User', email);
      setMsg('authMsg',`✓ ${data.message}`,'success');
      setTimeout(()=>showPage('home'),1200);
    } else { setMsg('authMsg',data.message||'Invalid OTP.','error'); }
  } catch { setMsg('authMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

/* ══════════════════════════════════════
   HELP SUBMIT
══════════════════════════════════════ */
async function submitHelp() {
  const body = {
    userName: document.getElementById('helpUser').value.trim(),
    category: document.getElementById('helpCategory').value,
    title:    document.getElementById('helpTitle').value.trim(),
    message:  document.getElementById('helpMessage').value.trim(),
    location: document.getElementById('helpLocation').value.trim(),
    mode: helpMode,
    price: helpMode==='paid' ? (document.querySelector('input[name="helpPrice"]:checked')?.value||'149') : 'free'
  };
  if (!body.userName||!body.category||!body.title||!body.message) return setMsg('helpMsg','⚠ Please fill in all required fields.','error');
  const btn = document.querySelector('#page-help .btn-primary');
  setLoading(btn,true);
  try {
    const data = await apiCall(`${API}/help`,body);
    if (data.message&&!data.error) {
      setMsg('helpMsg',`✓ Help request submitted! ${helpMode==='paid'?'An expert will respond within 2 hours.':'Someone will respond soon.'}`,'success');
      ['helpUser','helpCategory','helpTitle','helpMessage','helpLocation'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
    } else { setMsg('helpMsg',data.message||data.error,'error'); }
  } catch { setMsg('helpMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

/* ══════════════════════════════════════
   DONATION SUBMIT
══════════════════════════════════════ */
async function submitDonation() {
  const body = {
    donorName: document.getElementById('donorName').value.trim(),
    phone:     document.getElementById('phone').value.trim(),
    location:  document.getElementById('location').value.trim(),
    foodType:  document.getElementById('foodType').value.trim(),
    quantity:  document.getElementById('quantity').value.trim(),
    eventType: document.getElementById('eventType').value,
    notes:     document.getElementById('notes').value.trim(),
    mode:  donateMode,
    price: donateMode==='paid' ? document.getElementById('foodPrice').value : '0'
  };
  if (!body.donorName||!body.phone||!body.location||!body.foodType) return setMsg('donationMsg','⚠ Please fill in required fields.','error');
  if (donateMode==='paid'&&!body.price) return setMsg('donationMsg','⚠ Please enter a price for sell mode.','error');
  const btn = document.querySelector('#page-donate .btn-primary');
  setLoading(btn,true);
  try {
    const data = await apiCall(`${API}/donate`,body);
    if (data.message&&!data.error) {
      setMsg('donationMsg', donateMode==='paid'?'✓ Food listed for sale in the Food Market! Thank you 🙏':'✓ Free donation submitted! Thank you for your kindness 🙏','success');
      ['donorName','phone','location','foodType','quantity','eventType','notes','foodPrice'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
    } else { setMsg('donationMsg',data.message||data.error,'error'); }
  } catch { setMsg('donationMsg','⚠ Could not connect to server.','error'); }
  finally { setLoading(btn,false); }
}

/* ══════════════════════════════════════
   CONTACT SUBMIT
══════════════════════════════════════ */
async function submitContact() {
  const name    = document.getElementById('contactName').value.trim();
  const email   = document.getElementById('contactEmail').value.trim();
  const phone   = (document.getElementById('contactPhone') || {}).value || '';
  const subject = document.getElementById('contactSubject').value;
  const message = document.getElementById('contactMessage').value.trim();
  if (!name||!email||!subject||!message) return setMsg('contactMsg','⚠ Please fill in all required fields.','error');
  const btn = document.querySelector('#page-contact .btn-primary');
  setLoading(btn,true);
  try {
    const res = await fetch(`${API}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, subject, message })
    });
    const data = await res.json();
    if (res.ok) {
      setMsg('contactMsg','✓ Message sent! We\'ll get back to you within 24 hours.','success');
      ['contactName','contactEmail','contactPhone','contactSubject','contactMessage'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
    } else {
      setMsg('contactMsg', data.error || '⚠ Could not send message.', 'error');
    }
  } catch { setMsg('contactMsg','⚠ Could not connect to server. Please try again.','error'); }
  finally { setLoading(btn,false); }
}

/* ══════════════════════════════════════
   PROFILE MODAL
══════════════════════════════════════ */
async function openProfileModal() {
  if (!currentUser) return showPage('login');

  const name  = localStorage.getItem('sh_name') || '';
  const email = localStorage.getItem('sh_email') || '';
  document.getElementById('profileAvatar').textContent      = name.charAt(0) || '?';
  document.getElementById('profileAvatarName').textContent  = name;
  document.getElementById('profileAvatarEmail').textContent = email;
  document.getElementById('profileEmailDisplay').textContent = email;
  document.getElementById('profileName').value = name;
  clearMsg('profileMsg');

  document.getElementById('profileModal').classList.add('open');

  try {
    const res = await fetch(`${API}/auth/profile`, {
      headers: { 'Authorization': `Bearer ${currentUser.token}` }
    });
    if (res.ok) {
      const user = await res.json();
      document.getElementById('profileName').value    = user.name    || '';
      document.getElementById('profilePhone').value   = user.phone   || '';
      document.getElementById('profileAddress').value = user.address || '';
      document.getElementById('profileCity').value    = user.city    || '';
      document.getElementById('profilePincode').value = user.pincode || '';
      document.getElementById('profileAvatar').textContent      = (user.name||'?').charAt(0).toUpperCase();
      document.getElementById('profileAvatarName').textContent  = user.name || '';
      document.getElementById('profileAvatarEmail').textContent = user.email || email;
      document.getElementById('profileEmailDisplay').textContent = user.email || email;
    }
  } catch { /* silently use cached data */ }
}

function closeProfileModal() {
  const modal = document.getElementById('profileModal');
  if (modal) modal.classList.remove('open');
}

async function saveProfile() {
  if (!currentUser) return;
  const name    = document.getElementById('profileName').value.trim();
  const phone   = document.getElementById('profilePhone').value.trim();
  const address = document.getElementById('profileAddress').value.trim();
  const city    = document.getElementById('profileCity').value.trim();
  const pincode = document.getElementById('profilePincode').value.trim();

  if (!name) return setMsg('profileMsg', '⚠ Name cannot be empty.', 'error');

  const btn = document.querySelector('.profile-save-btn');
  setLoading(btn, true);
  try {
    const res = await fetch(`${API}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify({ name, phone, address, city, pincode })
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('sh_name', name);
      currentUser.name = name;
      document.getElementById('helloName').textContent      = name;
      document.getElementById('navWelcomeName').textContent = `Hello, ${name}! 👋`;
      document.getElementById('profileAvatar').textContent      = name.charAt(0).toUpperCase();
      document.getElementById('profileAvatarName').textContent  = name;
      setMsg('profileMsg', '✓ Profile saved successfully!', 'success');
    } else {
      setMsg('profileMsg', data.message || '⚠ Could not save profile.', 'error');
    }
  } catch { setMsg('profileMsg', '⚠ Could not connect to server.', 'error'); }
  finally { setLoading(btn, false); }
}

function logoutFromProfile() {
  closeProfileModal();
  logout();
}

document.addEventListener('click', function(e) {
  const modal = document.getElementById('profileModal');
  if (modal && e.target === modal) closeProfileModal();
});
document.addEventListener('click', function(e) {
  const inv = document.getElementById('invoiceModal');
  if (inv && e.target === inv) closeInvoice();
});

/* ══════════════════════════════════════
   PARTICLES
══════════════════════════════════════ */
let animFrame=null;
function initParticles() {
  const canvas=document.getElementById('particleCanvas');
  if(!canvas)return;
  if(animFrame)cancelAnimationFrame(animFrame);
  const ctx=canvas.getContext('2d');
  function resize(){canvas.width=window.innerWidth;canvas.height=window.innerHeight;}
  resize(); window.addEventListener('resize',resize);
  const COLORS=['rgba(46,255,160,','rgba(155,143,255,','rgba(255,181,71,'];
  const pts=Array.from({length:65},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:Math.random()*1.7+0.3,vx:(Math.random()-0.5)*0.27,vy:(Math.random()-0.5)*0.27,c:COLORS[Math.floor(Math.random()*3)],a:Math.random()*0.42+0.08}));
  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pts.forEach(p=>{
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=p.c+p.a+')';ctx.fill();
      p.x+=p.vx;p.y+=p.vy;
      if(p.x<0)p.x=canvas.width;if(p.x>canvas.width)p.x=0;
      if(p.y<0)p.y=canvas.height;if(p.y>canvas.height)p.y=0;
    });
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
      const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);
      if(d<125){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle=pts[i].c+(0.038*(1-d/125))+')';ctx.lineWidth=0.45;ctx.stroke();}
    }
    animFrame=requestAnimationFrame(draw);
  }
  draw();
}

/* ══════════════════════════════════════
   PAYMENT PANEL SWITCHING
══════════════════════════════════════ */
function showPaymentPanel(type) {
  ['upi','card','cod'].forEach(t => {
    const el = document.getElementById(t + 'Panel');
    if (el) el.style.display = (t === type) ? 'block' : 'none';
  });
  if (type === 'upi') generateUPIQR();
}

/* ══════════════════════════════════════
   UPI QR GENERATION
══════════════════════════════════════ */
const UPI_ID   = 'silenthelp@upi';
const UPI_NAME = 'SilentHelp';

function generateUPIQR() {
  const canvas  = document.getElementById('upiQRCanvas');
  const overlay = document.getElementById('upiQROverlay');
  if (!canvas) return;
  const total = cart.reduce((s,c) => s + c.price * c.qty, 0);
  const upiStr = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}${total > 0 ? '&am=' + total : ''}&cu=INR`;
  drawQR(canvas, upiStr);
  if (overlay) overlay.style.display = 'none';
}

function drawQR(canvas, text) {
  if (window.qrcode) {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      const size = 180;
      const ctx = canvas.getContext('2d');
      canvas.width = size; canvas.height = size;
      const mod = qr.getModuleCount();
      const cell = size / mod;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0,0,size,size);
      ctx.fillStyle = '#0d0f14';
      for (let r = 0; r < mod; r++) {
        for (let c = 0; c < mod; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(Math.floor(c * cell), Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
      return;
    } catch(e) {}
  }
  const ctx = canvas.getContext('2d');
  const s = 180;
  canvas.width = s; canvas.height = s;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,s,s);
  [[0,0],[0,s-42],[s-42,0]].forEach(([x,y]) => {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
    ctx.strokeRect(x+4,y+4,38,38);
    ctx.fillStyle = '#111';
    ctx.fillRect(x+12,y+12,22,22);
  });
  ctx.fillStyle = '#333';
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      if ((i+j)%2===0) ctx.fillRect(50+i*13, 50+j*13, 10, 10);
  ctx.fillStyle = '#666';
  ctx.font = '8px monospace';
  ctx.fillText('UPI QR', 65, 165);
}

(function loadQRLib() {
  if (window.qrcode) { return; }
  const s2 = document.createElement('script');
  s2.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
  s2.onload = () => {
    const upiPanel = document.getElementById('upiPanel');
    if (upiPanel && upiPanel.style.display !== 'none') generateUPIQR();
  };
  document.head.appendChild(s2);
})();

function copyUPI() {
  navigator.clipboard.writeText(UPI_ID).then(() => {
    const btn = document.querySelector('.btn-copy-upi');
    if (btn) { const orig = btn.textContent; btn.textContent = '✓ Copied!'; setTimeout(()=>btn.textContent=orig, 1500); }
  }).catch(() => { prompt('Copy this UPI ID:', UPI_ID); });
}

let qrVideoStream = null;
async function triggerQRScan() {
  const result = document.getElementById('qrScanResult');
  if (!navigator.mediaDevices) {
    result.style.display = 'block';
    result.innerHTML = '⚠ Camera not supported. Please upload a QR image instead.';
    return;
  }
  result.style.display = 'block';
  result.innerHTML = '📷 Opening camera…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    qrVideoStream = stream;
    const videoWrap = document.createElement('div');
    videoWrap.id = 'qrVideoWrap';
    videoWrap.style.cssText = 'margin-top:10px;position:relative;';
    const video = document.createElement('video');
    video.id = 'qrVideo'; video.autoplay = true; video.playsInline = true;
    video.style.cssText = 'width:180px;height:180px;object-fit:cover;border-radius:8px;border:2px solid var(--accent)';
    video.srcObject = stream;
    const stopBtn = document.createElement('button');
    stopBtn.textContent = '✕ Stop Camera';
    stopBtn.className = 'btn-scan-upi';
    stopBtn.style.marginTop = '6px';
    stopBtn.onclick = stopQRScan;
    videoWrap.appendChild(video);
    videoWrap.appendChild(document.createElement('br'));
    videoWrap.appendChild(stopBtn);
    result.innerHTML = '🔍 Scanning for QR code…';
    result.appendChild(videoWrap);
    video.play();
    const scanInterval = setInterval(() => {
      if (!qrVideoStream) { clearInterval(scanInterval); return; }
      try {
        const c = document.createElement('canvas');
        c.width = video.videoWidth; c.height = video.videoHeight;
        c.getContext('2d').drawImage(video, 0, 0);
        if (window.BarcodeDetector) {
          new BarcodeDetector({ formats: ['qr_code'] }).detect(c).then(codes => {
            if (codes.length) {
              clearInterval(scanInterval);
              stopQRScan();
              result.innerHTML = `✅ QR Detected: <strong>${codes[0].rawValue}</strong>`;
            }
          });
        } else {
          clearInterval(scanInterval);
          result.innerHTML = '⚠ QR detection not supported in this browser.';
          stopQRScan();
        }
      } catch {}
    }, 500);
  } catch(e) {
    result.innerHTML = `⚠ Camera error: ${e.message}`;
  }
}

function stopQRScan() {
  if (qrVideoStream) { qrVideoStream.getTracks().forEach(t => t.stop()); qrVideoStream = null; }
  const wrap = document.getElementById('qrVideoWrap');
  if (wrap) wrap.remove();
}

function readQRFromFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const result = document.getElementById('qrScanResult');
  result.style.display = 'block';
  result.innerHTML = '🔍 Reading QR from image…';
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    if (window.BarcodeDetector) {
      new BarcodeDetector({ formats: ['qr_code'] }).detect(c).then(codes => {
        result.innerHTML = codes.length
          ? `✅ QR Decoded: <strong>${codes[0].rawValue}</strong>`
          : '⚠ No QR code found in image.';
      }).catch(() => { result.innerHTML = '⚠ Could not read QR code.'; });
    } else {
      result.innerHTML = '⚠ QR detection not supported in this browser.';
    }
  };
  img.src = url;
  e.target.value = '';
}

/* ══════════════════════════════════════
   CARD FORM HELPERS
══════════════════════════════════════ */
function formatCardNum(input) {
  let v = input.value.replace(/\D/g,'').slice(0,16);
  input.value = v.replace(/(.{4})/g,'$1 ').trim();
  const preview = document.getElementById('previewNum');
  if (preview) {
    const padded = v.padEnd(16,'•');
    preview.textContent = padded.replace(/(.{4})/g,'$1 ').trim();
  }
}

function formatExpiry(input) {
  let v = input.value.replace(/\D/g,'').slice(0,4);
  if (v.length >= 3) v = v.slice(0,2) + '/' + v.slice(2);
  input.value = v;
  const preview = document.getElementById('previewExp');
  if (preview) preview.textContent = v || 'MM/YY';
}

/* ═══════════════════════════════════════════════
   NEW FEATURES v6 — SilentHelp Pro
   Scheduled Help | Emergency | Volunteers |
   Multi-language | Request Board | Rewards
   ═══════════════════════════════════════════════ */

/* ── Multi-language label maps ── */
const LANG_LABELS = {
  en: { name:"Your Name",phone:"Phone Number",location:"Location",msg:"Describe your situation",submit:"Submit",category:"Category" },
  ta: { name:"உங்கள் பெயர்",phone:"தொலைபேசி எண்",location:"இடம்",msg:"உங்கள் நிலையை விவரிக்கவும்",submit:"சமர்ப்பிக்கவும்",category:"வகை" },
  hi: { name:"आपका नाम",phone:"फ़ोन नंबर",location:"स्थान",msg:"अपनी स्थिति बताएं",submit:"सबमिट करें",category:"श्रेणी" },
  te: { name:"మీ పేరు",phone:"ఫోన్ నంబర్",location:"స్థానం",msg:"మీ పరిస్థితిని వివరించండి",submit:"సమర్పించండి",category:"వర్గం" },
  ml: { name:"നിങ്ങളുടെ പേര്",phone:"ഫോൺ നമ്പർ",location:"സ്ഥലം",msg:"നിങ്ങളുടെ സ്ഥിതി വിവരിക്കുക",submit:"സമർപ്പിക്കുക",category:"വിഭാഗം" },
  kn: { name:"ನಿಮ್ಮ ಹೆಸರು",phone:"ಫೋನ್ ಸಂಖ್ಯೆ",location:"ಸ್ಥಳ",msg:"ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿ ವಿವರಿಸಿ",submit:"ಸಲ್ಲಿಸಿ",category:"ವರ್ಗ" }
};

function selectLang(btn, prefix) {
  const chips = btn.parentElement.querySelectorAll(".lang-chip");
  chips.forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  const lang = btn.dataset.lang;
  document.getElementById(prefix === "sched" ? "schedLang" : "emergLang").value = lang;
  applyLangLabels(prefix, lang);
}

function applyLangLabels(prefix, lang) {
  const lbl = LANG_LABELS[lang] || LANG_LABELS.en;
  if (prefix === "emerg") {
    const nameEl = document.getElementById("emergName");
    const phoneEl = document.getElementById("emergPhone");
    const locEl = document.getElementById("emergLocation");
    const msgEl = document.getElementById("emergSituation");
    if (nameEl) nameEl.placeholder = lbl.name;
    if (phoneEl) phoneEl.placeholder = lbl.phone;
    if (locEl) locEl.placeholder = lbl.location;
    if (msgEl) msgEl.placeholder = lbl.msg;
  }
  if (prefix === "sched") {
    const nameEl = document.getElementById("schedName");
    if (nameEl) nameEl.placeholder = lbl.name;
  }
}

/* ── SCHEDULED HELP ── */
async function submitScheduledHelp() {
  const name  = document.getElementById("schedName").value.trim();
  const email = document.getElementById("schedEmail").value.trim();
  const cat   = document.getElementById("schedCategory").value;
  const date  = document.getElementById("schedDate").value;
  const time  = document.getElementById("schedTime").value;
  const title = document.getElementById("schedTitle").value.trim();
  const msg   = document.getElementById("schedMessage").value.trim();
  const lang  = document.getElementById("schedLang").value;
  const el    = document.getElementById("schedMsg");

  if (!name || !cat || !date || !time || !title || !msg) {
    el.textContent = "⚠️ Please fill all required fields.";
    el.className = "form-msg error";
    return;
  }
  el.textContent = "Booking your session...";
  el.className = "form-msg";
  try {
    const res = await fetch(`${API}/scheduled-help`, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ userName:name, email, category:cat, scheduledDate:date, scheduledTime:time, title, message:msg, language:lang })
    });
    const data = await res.json();
    el.textContent = "✅ " + data.message;
    el.className = "form-msg success";
    loadUpcomingSessions(name);
  } catch {
    el.textContent = "❌ Failed. Please try again.";
    el.className = "form-msg error";
  }
}

async function loadUpcomingSessions(name) {
  try {
    const res = await fetch(`${API}/scheduled-help/user/${encodeURIComponent(name)}`);
    const data = await res.json();
    const wrap = document.getElementById("schedUpcomingWrap");
    const list = document.getElementById("schedList");
    if (!data.length) return;
    wrap.style.display = "block";
    list.innerHTML = data.map(s => `
      <div class="sched-item">
        <div class="sched-item-head">
          <span class="sched-date">📅 ${new Date(s.scheduledDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
          <span class="sched-time">🕐 ${s.scheduledTime}</span>
          <span class="sched-status-badge ${s.status}">${s.status}</span>
        </div>
        <div class="sched-title">${s.title}</div>
        <div class="sched-cat">${s.category}</div>
      </div>`).join("");
  } catch(e) { console.error(e); }
}

/* ── EMERGENCY HELP ── */
async function submitEmergency() {
  const name  = document.getElementById("emergName").value.trim();
  const phone = document.getElementById("emergPhone").value.trim();
  const loc   = document.getElementById("emergLocation").value.trim();
  const cat   = document.getElementById("emergCategory").value;
  const sit   = document.getElementById("emergSituation").value.trim();
  const lang  = document.getElementById("emergLang").value;
  const el    = document.getElementById("emergMsg");

  if (!name || !phone || !loc || !cat || !sit) {
    el.textContent = "⚠️ Please fill all fields.";
    el.className = "form-msg error";
    return;
  }
  el.textContent = "🆘 Sending emergency request...";
  el.className = "form-msg";
  try {
    const res = await fetch(`${API}/emergency`, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ userName:name, phone, location:loc, category:cat, situation:sit, language:lang })
    });
    const data = await res.json();
    el.textContent = "✅ " + data.message;
    el.className = "form-msg success";
    // Clear form
    ["emergName","emergPhone","emergLocation","emergSituation"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("emergCategory").value = "";
  } catch {
    el.textContent = "❌ Failed. Please try again or call 112.";
    el.className = "form-msg error";
  }
}

/* ── VOLUNTEER REWARDS ── */
function switchVolunteerTab(tab) {
  ["join","board","my"].forEach(t => {
    document.getElementById("vtab-"+t).classList.toggle("active", t===tab);
    document.getElementById("vpanel-"+t).style.display = t===tab ? "block":"none";
  });
  if (tab === "board") loadLeaderboard();
}

function toggleSkill(btn) {
  btn.classList.toggle("selected");
}

async function registerVolunteer() {
  const name  = document.getElementById("volName").value.trim();
  const email = document.getElementById("volEmail").value.trim();
  const phone = document.getElementById("volPhone").value.trim();
  const skills = [...document.querySelectorAll(".skill-chip.selected")].map(b => b.textContent);
  const el    = document.getElementById("volMsg");

  if (!name || !email) {
    el.textContent = "⚠️ Name and email are required.";
    el.className = "form-msg error";
    return;
  }
  el.textContent = "Registering...";
  el.className = "form-msg";
  try {
    const res = await fetch(`${API}/volunteers/register`, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ name, email, phone, skills })
    });
    const data = await res.json();
    if (!res.ok) { el.textContent = "⚠️ " + data.message; el.className="form-msg error"; return; }
    el.textContent = "✅ " + data.message + " Your starting badge: 🌱 Newcomer";
    el.className = "form-msg success";
  } catch {
    el.textContent = "❌ Registration failed.";
    el.className = "form-msg error";
  }
}

async function loadLeaderboard() {
  const wrap = document.getElementById("leaderboardWrap");
  try {
    const res  = await fetch(`${API}/volunteers/leaderboard`);
    const data = await res.json();
    if (!data.length) { wrap.innerHTML = "<p style='text-align:center;opacity:.6'>No volunteers yet. Be the first!</p>"; return; }
    wrap.innerHTML = `<div class="leaderboard-table">
      <div class="lb-header"><span>#</span><span>Name</span><span>Badge</span><span>Tasks</span><span>Points</span></div>
      ${data.map((v,i) => `
      <div class="lb-row ${i<3?'lb-top':''}">
        <span class="lb-rank">${i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}</span>
        <span class="lb-name">${v.name}</span>
        <span class="lb-badge">${v.badge}</span>
        <span class="lb-tasks">${v.tasksCompleted}</span>
        <span class="lb-points">${v.points} pts</span>
      </div>`).join("")}
    </div>`;
  } catch {
    wrap.innerHTML = "<p style='text-align:center;opacity:.6'>Failed to load leaderboard.</p>";
  }
}

async function fetchMyVolProfile() {
  const email = document.getElementById("volMyEmail").value.trim();
  const el    = document.getElementById("volMyMsg");
  const card  = document.getElementById("volMyProfile");
  if (!email) { el.textContent="⚠️ Enter your email."; return; }
  el.textContent = "Fetching...";
  try {
    const res  = await fetch(`${API}/volunteers/me/${encodeURIComponent(email)}`);
    if (!res.ok) { el.textContent="❌ No volunteer profile found."; el.className="form-msg error"; return; }
    const v    = await res.json();
    el.textContent = "";
    card.style.display = "block";
    card.innerHTML = `
      <div class="vol-profile-inner">
        <div class="vol-badge-big">${v.badge}</div>
        <h3>${v.name}</h3>
        <p class="vol-email">${v.email}</p>
        <div class="vol-stats-row">
          <div class="vol-stat"><strong>${v.points}</strong><span>Points</span></div>
          <div class="vol-stat"><strong>${v.tasksCompleted}</strong><span>Tasks Done</span></div>
        </div>
        <div class="vol-skills-row">${(v.skills||[]).map(s=>`<span class="skill-chip selected">${s}</span>`).join("")}</div>
        <div class="vol-progress-bar-wrap">
          <div class="vol-progress-bar" style="width:${Math.min(v.points/500*100,100)}%"></div>
        </div>
        <small>${v.points}/500 pts to Champion</small>
      </div>`;
  } catch {
    el.textContent = "❌ Error fetching profile.";
    el.className = "form-msg error";
  }
}

/* ── REQUEST BOARD (Donation/Help/Scheduled display) ── */
let allRequests = [];

const DEMO_REQUESTS = [
  { _id:"dr1", _type:"help", title:"Need help understanding my college form", userName:"Priya R.", category:"Education", mode:"free", message:"I have to fill a scholarship form but I don't understand some of the fields. Can anyone guide me through it? It's urgent as deadline is soon.", createdAt: new Date(Date.now()-3600000).toISOString() },
  { _id:"dr2", _type:"donation", foodType:"Chicken Biryani", donorName:"Raj Events", location:"Anna Nagar, Chennai", quantity:"25 plates", mode:"free", notes:"Left over from a corporate event today. Still hot and packed. Available for pickup until 8 PM.", createdAt: new Date(Date.now()-7200000).toISOString() },
  { _id:"dr3", _type:"help", title:"Looking for someone to help me move furniture", userName:"Karthik M.", category:"Physical Help", mode:"free", message:"Need 2-3 people this Saturday to help move a few heavy furniture items from one room to another. Will arrange food.", createdAt: new Date(Date.now()-10800000).toISOString() },
  { _id:"dr4", _type:"donation", foodType:"Veg Meals (Rice + Sambar)", donorName:"Shalini K.", location:"T. Nagar, Chennai", quantity:"15 plates", mode:"free", notes:"Home-cooked surplus from a family function. Freshly made this morning.", createdAt: new Date(Date.now()-14400000).toISOString() },
  { _id:"dr5", _type:"scheduled", title:"Weekly grocery run for elderly neighbour", userName:"Meena S.", scheduledDate: new Date(Date.now()+86400000).toISOString(), scheduledTime:"10:00 AM", status:"pending", message:"My elderly neighbour cannot go out. Need someone to help pick up groceries once a week. Happy to pay for time.", createdAt: new Date(Date.now()-18000000).toISOString() },
  { _id:"dr6", _type:"donation", foodType:"Assorted Sweets Box", donorName:"Murugan Sweets", location:"Mylapore, Chennai", quantity:"30 boxes", mode:"paid", price:20, notes:"Surplus Diwali sweet boxes. Very fresh. ₹20 per box only to recover packaging cost.", createdAt: new Date(Date.now()-21600000).toISOString() },
];

async function loadRequestBoard() {
  const board = document.getElementById("requestBoard");
  board.innerHTML = "<div class='loading-spinner'>Loading...</div>";
  try {
    const [helpRes, donRes, schedRes] = await Promise.all([
      fetch(`${API}/help`),
      fetch(`${API}/donate`),
      fetch(`${API}/scheduled-help`)
    ]);
    const helps  = (await helpRes.json()).map(h => ({...h, _type:"help"}));
    const dons   = (await donRes.json()).map(d => ({...d, _type:"donation"}));
    const scheds = (await schedRes.json()).map(s => ({...s, _type:"scheduled"}));
    const live = [...helps, ...dons, ...scheds];
    allRequests = (live.length ? live : DEMO_REQUESTS).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    renderRequestBoard("all");
  } catch {
    // Fall back to demo data so UI is always usable
    allRequests = [...DEMO_REQUESTS];
    renderRequestBoard("all");
  }
}

function filterRequests(type, btn) {
  document.querySelectorAll(".rfilter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderRequestBoard(type);
}

function renderRequestBoard(type) {
  const board = document.getElementById("requestBoard");
  const list  = type === "all" ? allRequests : allRequests.filter(r => r._type === type);
  if (!list.length) { board.innerHTML = "<p style='text-align:center;padding:40px;opacity:.6'>No entries found.</p>"; return; }
  board.innerHTML = list.map((r,i) => {
    const rid = r._id || r.id || ('req-'+i);
    const accepted = (JSON.parse(localStorage.getItem('sh_accepted_requests')||'[]')).includes(String(rid));
    if (r._type === "help") return `
      <div class="req-card req-help req-clickable" onclick="openRequestDialog('${rid}','help','${(r.title||'Help Request').replace(/'/g,"\\'")}','${(r.userName||'Anonymous').replace(/'/g,"\\'")}','${(r.message||'').substring(0,200).replace(/'/g,"\\'")}')">
        <div class="req-type-tag help">🤝 Help</div>
        <h4>${r.title || "Help Request"}</h4>
        <p>${r.message ? r.message.substring(0,120)+"…" : ""}</p>
        <div class="req-meta"><span>👤 ${r.userName}</span><span>📂 ${r.category||"General"}</span><span class="req-mode ${r.mode}">${r.mode==="paid"?"⭐ Premium":"🆓 Free"}</span></div>
        <div class="req-action-row">
          <button class="req-msg-btn" onclick="event.stopPropagation();openRequestDialog('${rid}','help','${(r.title||'Help Request').replace(/'/g,"\\'")}','${(r.userName||'Anonymous').replace(/'/g,"\\'")}','${(r.message||'').substring(0,200).replace(/'/g,"\\'")}')">💬 Send Message</button>
          <button class="req-accept-btn ${accepted?'accepted':''}" onclick="event.stopPropagation();acceptRequest('${rid}','help','${(r.userName||'Anonymous').replace(/'/g,"\\'")}',this)">${accepted?'✅ Accepted':'✔ Accept'}</button>
        </div>
      </div>`;
    if (r._type === "donation") return `
      <div class="req-card req-donation req-clickable" onclick="openRequestDialog('${rid}','donation','${(r.foodType||'Food').replace(/'/g,"\\'")}','${(r.donorName||'Anonymous').replace(/'/g,"\\'")}','${(r.notes||'Available for pickup').substring(0,200).replace(/'/g,"\\'")}')">
        <div class="req-type-tag donation">🍱 Food</div>
        <h4>${r.foodType}</h4>
        <p>${r.notes ? r.notes.substring(0,120) : "Available for pickup"}</p>
        <div class="req-meta"><span>👤 ${r.donorName}</span><span>📍 ${r.location}</span><span>📦 Qty: ${r.quantity||"N/A"}</span><span class="req-mode ${r.mode}">${r.mode==="paid"?"💰 ₹"+r.price:"🆓 Free"}</span></div>
        <div class="req-action-row">
          <button class="req-msg-btn" onclick="event.stopPropagation();openRequestDialog('${rid}','donation','${(r.foodType||'Food').replace(/'/g,"\\'")}','${(r.donorName||'Anonymous').replace(/'/g,"\\'")}','${(r.notes||'Available for pickup').substring(0,200).replace(/'/g,"\\'")}')">💬 Send Message</button>
          <button class="req-accept-btn ${accepted?'accepted':''}" onclick="event.stopPropagation();acceptRequest('${rid}','donation','${(r.donorName||'Anonymous').replace(/'/g,"\\'")}',this)">${accepted?'✅ Accepted':'✔ Accept'}</button>
        </div>
      </div>`;
    if (r._type === "scheduled") return `
      <div class="req-card req-scheduled req-clickable" onclick="openRequestDialog('${rid}','scheduled','${(r.title||'Scheduled Help').replace(/'/g,"\\'")}','${(r.userName||'Anonymous').replace(/'/g,"\\'")}','${(r.message||'').substring(0,200).replace(/'/g,"\\'")}')">
        <div class="req-type-tag scheduled">📅 Scheduled</div>
        <h4>${r.title}</h4>
        <p>${r.message ? r.message.substring(0,120)+"…" : ""}</p>
        <div class="req-meta"><span>👤 ${r.userName}</span><span>📅 ${new Date(r.scheduledDate).toLocaleDateString("en-IN")}</span><span>🕐 ${r.scheduledTime}</span><span class="sched-status-badge ${r.status}">${r.status}</span></div>
        <div class="req-action-row">
          <button class="req-msg-btn" onclick="event.stopPropagation();openRequestDialog('${rid}','scheduled','${(r.title||'Scheduled Help').replace(/'/g,"\\'")}','${(r.userName||'Anonymous').replace(/'/g,"\\'")}','${(r.message||'').substring(0,200).replace(/'/g,"\\'")}')">💬 Send Message</button>
          <button class="req-accept-btn ${accepted?'accepted':''}" onclick="event.stopPropagation();acceptRequest('${rid}','scheduled','${(r.userName||'Anonymous').replace(/'/g,"\\'")}',this)">${accepted?'✅ Accepted':'✔ Accept'}</button>
        </div>
      </div>`;
    return "";
  }).join("");
}

/* ── Hook page load for request board ── */
const _origShowPage = typeof showPage === "function" ? showPage : null;
if (window.showPage) {
  const _old = window.showPage;
  window.showPage = function(id) {
    _old(id);
    if (id === "request") loadRequestBoard();
    if (id === "scheduled") { /* auto load sessions if name stored */ }
    if (id === "volunteers") loadLeaderboard();
  };
}

/* ── Also hook in help page: add Scheduled Help button ── */
document.addEventListener("DOMContentLoaded", () => {
  // Add scheduled help shortcut button on help page mode selector
  const modeSelector = document.querySelector(".mode-selector");
  if (modeSelector) {
    const schedBtn = document.createElement("button");
    schedBtn.className = "mode-btn";
    schedBtn.innerHTML = `<span class="mode-icon">📅</span><div><strong>Schedule Help</strong><small>Pick a date & time slot</small></div>`;
    schedBtn.onclick = () => showPage("scheduled");
    modeSelector.appendChild(schedBtn);
  }

  // Set min date for scheduled help
  const dateInput = document.getElementById("schedDate");
  if (dateInput) {
    const today = new Date();
    today.setDate(today.getDate()+1);
    dateInput.min = today.toISOString().split("T")[0];
  }

  // Emergency SOS fab-style badge on nav
  const emergBtn = document.querySelector(".nav-emergency-btn");
  if (emergBtn) emergBtn.setAttribute("title","24/7 Emergency Assistance");
});

/* ══════════════════════════════════════════════════════════════
   FEATURE 1 — GLOBAL DONATION ALERT BANNER
   Shows on every account when a new food donation is submitted.
   Polls API every 60s for new donations (lastSeenDonation key).
══════════════════════════════════════════════════════════════ */

let _donationPollTimer = null;

function showDonationBanner(donation) {
  const t = SH_I18N[currentAppLang] || SH_I18N.en;
  const banner = document.getElementById('donationAlertBanner');
  document.getElementById('dabTitle').textContent = t.dabTitle;
  document.getElementById('dabMsg').textContent =
    `${donation.donorName || t.dabSomeone} ${t.dabDonated}: ${donation.foodType} — ${donation.location}`;
  document.getElementById('dabCta').textContent = t.dabCta;
  banner.classList.remove('hidden');
  document.body.classList.add('banner-visible');
}

function closeDonationBanner() {
  const banner = document.getElementById('donationAlertBanner');
  banner.classList.add('hidden');
  document.body.classList.remove('banner-visible');
}

async function pollForNewDonations() {
  try {
    const res = await fetch(`${API}/donate`);
    if (!res.ok) return;
    const donations = await res.json();
    if (!Array.isArray(donations) || !donations.length) return;

    // Sort by newest
    const sorted = [...donations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const newest = sorted[0];
    if (!newest) return;

    const lastSeen = localStorage.getItem('sh_lastSeenDonation');
    const newestId = newest._id || newest.id || newest.createdAt;

    if (lastSeen !== String(newestId)) {
      // New donation found — show banner
      localStorage.setItem('sh_lastSeenDonation', String(newestId));
      // Only show if not already seen in this session
      const sessionSeen = sessionStorage.getItem('sh_bannerShown_' + newestId);
      if (!sessionSeen) {
        sessionStorage.setItem('sh_bannerShown_' + newestId, '1');
        showDonationBanner(newest);
        // Auto-dismiss after 12 seconds
        setTimeout(closeDonationBanner, 12000);
      }
    }
  } catch { /* silent fail */ }
}

function startDonationPolling() {
  if (_donationPollTimer) clearInterval(_donationPollTimer);
  pollForNewDonations(); // immediate check
  _donationPollTimer = setInterval(pollForNewDonations, 60000);
}

// Trigger banner after successful donation submission — hook into submitDonation
const _origSubmitDonation = window.submitDonation;
window.submitDonationWithBanner = async function() {
  // Call the original
  await submitDonation();
  // After a short delay, poll for the new donation to trigger banner on all tabs
  setTimeout(pollForNewDonations, 1500);
};

// Start polling when page loads
document.addEventListener('DOMContentLoaded', () => {
  startDonationPolling();
});

/* ══════════════════════════════════════════════════════════════
   FEATURE 2 — FULL PAGE I18N (profile language setting)
   Translations for all major UI text.
   Stored in localStorage as 'sh_appLang'.
   When user selects a language in profile, the whole page
   re-renders in that language.
══════════════════════════════════════════════════════════════ */

let currentAppLang = localStorage.getItem('sh_appLang') || 'en';

const SH_I18N = {
  en: {
    // Nav
    navHome:'Home', navHelp:'Get Help', navFoodMarket:'Food Market',
    navDonate:'Donate', navTrack:'Track Order', navMyOrders:'My Orders',
    navContact:'Contact', navRequest:'Requests', navLogin:'Login', navRegister:'Register',
    // Hero
    heroTitle:'A Safe Space for Introverts',
    heroSub:'Designed for those who hesitate to ask for help in person.',
    heroBrowse:'Browse Food Market →',
    // Profile modal
    profileModalTitle:'👤 My Profile',
    lblProfileName:'Full Name', lblProfilePhone:'Phone Number',
    lblProfileAddress:'Address', lblProfileCity:'City',
    lblProfilePincode:'Pincode', lblProfileEmail:'Email',
    lblProfileEmailNote:'(email cannot be changed)',
    lblProfileLang:'🌐 App Language',
    btnSaveProfile:'💾 Save Changes', btnLogout:'🚪 Logout',
    // Donation section
    pageDonateTitleText:'Donate Food', donateSub:'Turn leftover food into meals for those in need.',
    // Track section
    pageTrackTitle:'Track Your Order',
    trackSub:'Real-time updates on your food order delivery.',
    btnTrack:'Track Now', lblEta:'Est. Arrival',
    lblOrderId:'Order ID', lblItems:'Items',
    lblPickup:'Pickup Point', lblDelivery:'Delivery To',
    lblPartner:'Delivery Partner', lblContact:'Contact',
    lblTimeElapsed:'Time Elapsed',
    statusConfirmed:'✓ Order Confirmed', statusPickup:'🍱 Being Picked Up',
    statusTransit:'🚗 On the Way', statusDelivered:'✅ Delivered',
    // My orders
    pageMyOrdersTitle:'My Orders',
    myOrdersSub:'All your food orders — track delivery and download invoices.',
    emptyOrders:"You haven't placed any orders yet.",
    // Food market
    pageFoodMarketTitle:'Food Market',
    foodMarketSub:'Browse surplus food at low cost or claim free items near you.',
    // Donate banner
    dabTitle:'🍱 New Food Available!',
    dabSomeone:'Someone', dabDonated:'donated food',
    dabCta:'View Food →',
    // Misc
    btnAddToCart:'Add to Cart 🛒', btnCheckout:'Proceed to Checkout →',
    minAgo:'min ago', deliveredText:'Delivered ✅',
    // Contact
    pageContactTitle:'Contact Us',
    contactSub:'Have questions? We\'re here.',
    // Requests
    pageRequestTitle:'Community Requests',
    requestSub:'Browse all open help requests, food donations, and available listings.',
  },
  ta: {
    navHome:'முகப்பு', navHelp:'உதவி பெறு', navFoodMarket:'உணவு சந்தை',
    navDonate:'நன்கொடை', navTrack:'ஆர்டர் கண்காணி', navMyOrders:'என் ஆர்டர்கள்',
    navContact:'தொடர்பு', navRequest:'கோரிக்கைகள்', navLogin:'உள்நுழை', navRegister:'பதிவு செய்',
    heroTitle:'உள்முகக் கூச்சமுள்ளோருக்கான பாதுகாப்பான இடம்',
    heroSub:'நேரில் கேட்க தயங்குவோருக்காக வடிவமைக்கப்பட்டது.',
    heroBrowse:'உணவு சந்தை காண →',
    profileModalTitle:'👤 என் சுயவிவரம்',
    lblProfileName:'முழு பெயர்', lblProfilePhone:'தொலைபேசி எண்',
    lblProfileAddress:'முகவரி', lblProfileCity:'நகரம்',
    lblProfilePincode:'அஞ்சல் குறியீடு', lblProfileEmail:'மின்னஞ்சல்',
    lblProfileEmailNote:'(மின்னஞ்சல் மாற்ற இயலாது)',
    lblProfileLang:'🌐 ஆப் மொழி',
    btnSaveProfile:'💾 சேமி', btnLogout:'🚪 வெளியேறு',
    pageDonateTitleText:'உணவு தானம்', donateSub:'மிச்சமான உணவை தேவையுள்ளவர்களுக்கு கொடுங்கள்.',
    pageTrackTitle:'ஆர்டர் கண்காணி',
    trackSub:'உங்கள் ஆர்டரின் நேரடி நிலை.',
    btnTrack:'கண்காணி', lblEta:'வரும் நேரம்',
    lblOrderId:'ஆர்டர் எண்', lblItems:'பொருட்கள்',
    lblPickup:'எடுக்கும் இடம்', lblDelivery:'வழங்கும் இடம்',
    lblPartner:'டெலிவரி நபர்', lblContact:'தொடர்பு',
    lblTimeElapsed:'கடந்த நேரம்',
    statusConfirmed:'✓ உறுதிப்படுத்தப்பட்டது', statusPickup:'🍱 எடுக்கப்படுகிறது',
    statusTransit:'🚗 வழியில் உள்ளது', statusDelivered:'✅ வழங்கப்பட்டது',
    pageMyOrdersTitle:'என் ஆர்டர்கள்',
    myOrdersSub:'உங்கள் அனைத்து ஆர்டர்களும்.',
    emptyOrders:'நீங்கள் இன்னும் ஆர்டர் செய்யவில்லை.',
    pageFoodMarketTitle:'உணவு சந்தை',
    foodMarketSub:'குறைந்த விலையில் உணவு வாங்குங்கள் அல்லது இலவசமாக பெறுங்கள்.',
    dabTitle:'🍱 புதிய உணவு கிடைக்கிறது!',
    dabSomeone:'யாரோ', dabDonated:'உணவு தந்துள்ளனர்',
    dabCta:'உணவு காண →',
    btnAddToCart:'கார்ட்டில் சேர் 🛒', btnCheckout:'சரிபார்க்க →',
    minAgo:'நிமிடம் முன்', deliveredText:'வழங்கப்பட்டது ✅',
    pageContactTitle:'தொடர்பு கொள்ளுங்கள்', contactSub:'கேள்விகள் உள்ளதா? நாங்கள் இங்கே உள்ளோம்.',
    pageRequestTitle:'சமூக கோரிக்கைகள்', requestSub:'அனைத்து கோரிக்கைகளையும் பாருங்கள்.',
  },
  hi: {
    navHome:'होम', navHelp:'सहायता लें', navFoodMarket:'फूड मार्केट',
    navDonate:'दान करें', navTrack:'ऑर्डर ट्रैक', navMyOrders:'मेरे ऑर्डर',
    navContact:'संपर्क', navRequest:'अनुरोध', navLogin:'लॉगिन', navRegister:'रजिस्टर',
    heroTitle:'अंतर्मुखी लोगों के लिए सुरक्षित स्थान',
    heroSub:'उनके लिए बनाया गया जो व्यक्तिगत रूप से मदद मांगने में हिचकिचाते हैं।',
    heroBrowse:'फूड मार्केट देखें →',
    profileModalTitle:'👤 मेरी प्रोफ़ाइल',
    lblProfileName:'पूरा नाम', lblProfilePhone:'फोन नंबर',
    lblProfileAddress:'पता', lblProfileCity:'शहर',
    lblProfilePincode:'पिन कोड', lblProfileEmail:'ईमेल',
    lblProfileEmailNote:'(ईमेल नहीं बदला जा सकता)',
    lblProfileLang:'🌐 ऐप भाषा',
    btnSaveProfile:'💾 सहेजें', btnLogout:'🚪 लॉगआउट',
    pageDonateTitleText:'भोजन दान करें', donateSub:'बचे हुए खाने को ज़रूरतमंदों तक पहुँचाएँ।',
    pageTrackTitle:'ऑर्डर ट्रैक करें',
    trackSub:'आपके ऑर्डर की लाइव स्थिति।',
    btnTrack:'ट्रैक करें', lblEta:'अनुमानित समय',
    lblOrderId:'ऑर्डर ID', lblItems:'आइटम',
    lblPickup:'पिकअप पॉइंट', lblDelivery:'डिलीवरी पता',
    lblPartner:'डिलीवरी पार्टनर', lblContact:'संपर्क',
    lblTimeElapsed:'बीता समय',
    statusConfirmed:'✓ पुष्टि हो गई', statusPickup:'🍱 पिकअप हो रहा है',
    statusTransit:'🚗 रास्ते में है', statusDelivered:'✅ डिलीवर हो गया',
    pageMyOrdersTitle:'मेरे ऑर्डर',
    myOrdersSub:'आपके सभी ऑर्डर।',
    emptyOrders:'आपने अभी तक कोई ऑर्डर नहीं दिया।',
    pageFoodMarketTitle:'फूड मार्केट',
    foodMarketSub:'कम कीमत पर खाना खरीदें या मुफ्त में लें।',
    dabTitle:'🍱 नया खाना उपलब्ध है!',
    dabSomeone:'किसी ने', dabDonated:'खाना दान किया',
    dabCta:'खाना देखें →',
    btnAddToCart:'कार्ट में जोड़ें 🛒', btnCheckout:'चेकआउट करें →',
    minAgo:'मिनट पहले', deliveredText:'डिलीवर हो गया ✅',
    pageContactTitle:'संपर्क करें', contactSub:'कोई सवाल? हम यहाँ हैं।',
    pageRequestTitle:'सामुदायिक अनुरोध', requestSub:'सभी अनुरोध और दान देखें।',
  },
  te: {
    navHome:'హోమ్', navHelp:'సహాయం పొందండి', navFoodMarket:'ఫుడ్ మార్కెట్',
    navDonate:'దానం', navTrack:'ఆర్డర్ ట్రాక్', navMyOrders:'నా ఆర్డర్లు',
    navContact:'సంప్రదించండి', navRequest:'అభ్యర్థనలు', navLogin:'లాగిన్', navRegister:'నమోదు',
    heroTitle:'అంతర్ముఖులకు సురక్షిత స్థలం',
    heroSub:'నేరుగా సహాయం అడగడానికి సంకోచించేవారికి రూపొందించబడింది.',
    heroBrowse:'ఫుడ్ మార్కెట్ చూడండి →',
    profileModalTitle:'👤 నా ప్రొఫైల్',
    lblProfileName:'పూర్తి పేరు', lblProfilePhone:'ఫోన్ నంబర్',
    lblProfileAddress:'చిరునామా', lblProfileCity:'నగరం',
    lblProfilePincode:'పిన్ కోడ్', lblProfileEmail:'ఇమెయిల్',
    lblProfileEmailNote:'(ఇమెయిల్ మార్చడం సాధ్యం కాదు)',
    lblProfileLang:'🌐 యాప్ భాష',
    btnSaveProfile:'💾 సేవ్ చేయండి', btnLogout:'🚪 లాగ్అవుట్',
    pageDonateTitleText:'ఆహారం దానం చేయండి', donateSub:'మిగిలిన ఆహారాన్ని అవసరమైన వారికి ఇవ్వండి.',
    pageTrackTitle:'ఆర్డర్ ట్రాక్ చేయండి',
    trackSub:'మీ ఆర్డర్ లైవ్ స్థితి.',
    btnTrack:'ట్రాక్ చేయండి', lblEta:'అంచనా సమయం',
    lblOrderId:'ఆర్డర్ ID', lblItems:'వస్తువులు',
    lblPickup:'పికప్ పాయింట్', lblDelivery:'డెలివరీ చిరునామా',
    lblPartner:'డెలివరీ పార్ట్నర్', lblContact:'సంప్రదింపు',
    lblTimeElapsed:'గడిచిన సమయం',
    statusConfirmed:'✓ నిర్ధారించబడింది', statusPickup:'🍱 తీసుకోబడుతోంది',
    statusTransit:'🚗 దారిలో ఉంది', statusDelivered:'✅ డెలివర్ చేయబడింది',
    pageMyOrdersTitle:'నా ఆర్డర్లు', myOrdersSub:'మీ అన్ని ఆర్డర్లు.',
    emptyOrders:'మీరు ఇంకా ఆర్డర్ చేయలేదు.',
    pageFoodMarketTitle:'ఫుడ్ మార్కెట్', foodMarketSub:'తక్కువ ధరలో ఆహారం కొనండి.',
    dabTitle:'🍱 కొత్త ఆహారం అందుబాటులో!',
    dabSomeone:'ఎవరైనా', dabDonated:'ఆహారం దానం చేశారు',
    dabCta:'ఆహారం చూడండి →',
    btnAddToCart:'కార్ట్‌కు జోడించు 🛒', btnCheckout:'చెక్అవుట్ →',
    minAgo:'నిమిషాల క్రితం', deliveredText:'డెలివర్ చేయబడింది ✅',
    pageContactTitle:'సంప్రదించండి', contactSub:'సందేహాలున్నాయా? మేము ఇక్కడ ఉన్నాం.',
    pageRequestTitle:'సామాజిక అభ్యర్థనలు', requestSub:'అన్ని అభ్యర్థనలు చూడండి.',
  },
  ml: {
    navHome:'ഹോം', navHelp:'സഹായം നേടൂ', navFoodMarket:'ഭക്ഷണ മാർക്കറ്റ്',
    navDonate:'ദാനം ചെയ്യൂ', navTrack:'ഓർഡർ ട്രാക്ക്', navMyOrders:'എന്റെ ഓർഡറുകൾ',
    navContact:'ബന്ധപ്പെടുക', navRequest:'അഭ്യർഥനകൾ', navLogin:'ലോഗിൻ', navRegister:'രജിസ്റ്റർ',
    heroTitle:'ഉൾവലിഞ്ഞവർക്കുള്ള സുരക്ഷിത ഇടം',
    heroSub:'നേരിൽ സഹായം ചോദിക്കാൻ മടിക്കുന്നവർക്കായി.',
    heroBrowse:'ഭക്ഷണ മാർക്കറ്റ് കാണൂ →',
    profileModalTitle:'👤 എന്റെ പ്രൊഫൈൽ',
    lblProfileName:'പൂർണ്ണ പേര്', lblProfilePhone:'ഫോൺ നമ്പർ',
    lblProfileAddress:'വിലാസം', lblProfileCity:'നഗരം',
    lblProfilePincode:'പിൻ കോഡ്', lblProfileEmail:'ഇമെയിൽ',
    lblProfileEmailNote:'(ഇമെയിൽ മാറ്റാൻ കഴിയില്ല)',
    lblProfileLang:'🌐 ആപ്പ് ഭാഷ',
    btnSaveProfile:'💾 സേവ് ചെയ്യൂ', btnLogout:'🚪 ലോഗ്ഔട്ട്',
    pageDonateTitleText:'ഭക്ഷണം ദാനം ചെയ്യൂ', donateSub:'ബാക്കിയുള്ള ഭക്ഷണം ആവശ്യക്കാർക്ക് നൽകൂ.',
    pageTrackTitle:'ഓർഡർ ട്രാക്ക് ചെയ്യൂ',
    trackSub:'നിങ്ങളുടെ ഓർഡറിന്റെ തൽസമയ നില.',
    btnTrack:'ട്രാക്ക് ചെയ്യൂ', lblEta:'കണക്കാക്കിയ സമയം',
    lblOrderId:'ഓർഡർ ID', lblItems:'ഇനങ്ങൾ',
    lblPickup:'പിക്കപ്പ് പോയിന്റ്', lblDelivery:'ഡെലിവറി വിലാസം',
    lblPartner:'ഡെലിവറി പങ്കാളി', lblContact:'ബന്ധപ്പെടൽ',
    lblTimeElapsed:'കഴിഞ്ഞ സമയം',
    statusConfirmed:'✓ സ്ഥിരീകരിച്ചു', statusPickup:'🍱 ശേഖരിക്കുന്നു',
    statusTransit:'🚗 വഴിയിൽ', statusDelivered:'✅ ഡെലിവർ ചെയ്തു',
    pageMyOrdersTitle:'എന്റെ ഓർഡറുകൾ', myOrdersSub:'നിങ്ങളുടെ എല്ലാ ഓർഡറുകളും.',
    emptyOrders:'നിങ്ങൾ ഇതുവരെ ഓർഡർ ചെയ്തിട്ടില്ല.',
    pageFoodMarketTitle:'ഭക്ഷണ മാർക്കറ്റ്', foodMarketSub:'കുറഞ്ഞ വിലയ്ക്ക് ഭക്ഷണം വാങ്ങൂ.',
    dabTitle:'🍱 പുതിയ ഭക്ഷണം ലഭ്യമാണ്!',
    dabSomeone:'ആരോ', dabDonated:'ഭക്ഷണം ദാനം ചെയ്തു',
    dabCta:'ഭക്ഷണം കാണൂ →',
    btnAddToCart:'കാർട്ടിൽ ചേർക്കൂ 🛒', btnCheckout:'ചെക്ക്ഔട്ട് →',
    minAgo:'മിനിറ്റ് മുമ്പ്', deliveredText:'ഡെലിവർ ചെയ്തു ✅',
    pageContactTitle:'ബന്ധപ്പെടുക', contactSub:'ചോദ്യങ്ങൾ ഉണ്ടോ? ഞങ്ങൾ ഇവിടെ ഉണ്ട്.',
    pageRequestTitle:'കമ്മ്യൂണിറ്റി അഭ്യർഥനകൾ', requestSub:'എല്ലാ അഭ്യർഥനകളും കാണൂ.',
  },
  kn: {
    navHome:'ಮನೆ', navHelp:'ಸಹಾಯ ಪಡೆಯಿರಿ', navFoodMarket:'ಆಹಾರ ಮಾರುಕಟ್ಟೆ',
    navDonate:'ದಾನ ಮಾಡಿ', navTrack:'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್', navMyOrders:'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
    navContact:'ಸಂಪರ್ಕಿಸಿ', navRequest:'ವಿನಂತಿಗಳು', navLogin:'ಲಾಗಿನ್', navRegister:'ನೋಂದಣಿ',
    heroTitle:'ಅಂತರ್ಮುಖಿಗಳಿಗೆ ಸುರಕ್ಷಿತ ಸ್ಥಳ',
    heroSub:'ನೇರವಾಗಿ ಸಹಾಯ ಕೇಳಲು ಹಿಂಜರಿಯುವವರಿಗಾಗಿ.',
    heroBrowse:'ಆಹಾರ ಮಾರುಕಟ್ಟೆ ಬ್ರೌಸ್ ಮಾಡಿ →',
    profileModalTitle:'👤 ನನ್ನ ಪ್ರೊಫೈಲ್',
    lblProfileName:'ಪೂರ್ಣ ಹೆಸರು', lblProfilePhone:'ಫೋನ್ ಸಂಖ್ಯೆ',
    lblProfileAddress:'ವಿಳಾಸ', lblProfileCity:'ನಗರ',
    lblProfilePincode:'ಪಿನ್ ಕೋಡ್', lblProfileEmail:'ಇಮೇಲ್',
    lblProfileEmailNote:'(ಇಮೇಲ್ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ)',
    lblProfileLang:'🌐 ಅಪ್ಲಿಕೇಶನ್ ಭಾಷೆ',
    btnSaveProfile:'💾 ಸೇವ್ ಮಾಡಿ', btnLogout:'🚪 ಲಾಗ್ಔಟ್',
    pageDonateTitleText:'ಆಹಾರ ದಾನ', donateSub:'ಉಳಿದ ಆಹಾರವನ್ನು ಅಗತ್ಯವಿರುವವರಿಗೆ ನೀಡಿ.',
    pageTrackTitle:'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    trackSub:'ನಿಮ್ಮ ಆರ್ಡರ್‌ನ ನೇರ ಸ್ಥಿತಿ.',
    btnTrack:'ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', lblEta:'ಅಂದಾಜು ಸಮಯ',
    lblOrderId:'ಆರ್ಡರ್ ID', lblItems:'ವಸ್ತುಗಳು',
    lblPickup:'ಪಿಕಪ್ ಪಾಯಿಂಟ್', lblDelivery:'ಡೆಲಿವರಿ ವಿಳಾಸ',
    lblPartner:'ಡೆಲಿವರಿ ಪಾರ್ಟ್ನರ್', lblContact:'ಸಂಪರ್ಕ',
    lblTimeElapsed:'ಕಳೆದ ಸಮಯ',
    statusConfirmed:'✓ ದೃಢಪಡಿಸಲಾಗಿದೆ', statusPickup:'🍱 ಪಿಕಪ್ ಆಗುತ್ತಿದೆ',
    statusTransit:'🚗 ದಾರಿಯಲ್ಲಿದೆ', statusDelivered:'✅ ತಲುಪಿಸಲಾಗಿದೆ',
    pageMyOrdersTitle:'ನನ್ನ ಆರ್ಡರ್‌ಗಳು', myOrdersSub:'ನಿಮ್ಮ ಎಲ್ಲಾ ಆರ್ಡರ್‌ಗಳು.',
    emptyOrders:'ನೀವು ಇನ್ನೂ ಆರ್ಡರ್ ಮಾಡಿಲ್ಲ.',
    pageFoodMarketTitle:'ಆಹಾರ ಮಾರುಕಟ್ಟೆ', foodMarketSub:'ಕಡಿಮೆ ಬೆಲೆಗೆ ಆಹಾರ ಖರೀದಿಸಿ.',
    dabTitle:'🍱 ಹೊಸ ಆಹಾರ ಲಭ್ಯವಿದೆ!',
    dabSomeone:'ಯಾರೋ', dabDonated:'ಆಹಾರ ದಾನ ಮಾಡಿದ್ದಾರೆ',
    dabCta:'ಆಹಾರ ನೋಡಿ →',
    btnAddToCart:'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ 🛒', btnCheckout:'ಚೆಕ್‌ಔಟ್ →',
    minAgo:'ನಿಮಿಷಗಳ ಹಿಂದೆ', deliveredText:'ತಲುಪಿಸಲಾಗಿದೆ ✅',
    pageContactTitle:'ಸಂಪರ್ಕಿಸಿ', contactSub:'ಪ್ರಶ್ನೆಗಳಿವೆಯೇ? ನಾವಿಲ್ಲಿದ್ದೇವೆ.',
    pageRequestTitle:'ಸಮುದಾಯ ವಿನಂತಿಗಳು', requestSub:'ಎಲ್ಲಾ ವಿನಂತಿಗಳನ್ನು ನೋಡಿ.',
  }
};

// Map of DOM element IDs to i18n keys
const I18N_DOM_MAP = [
  // Profile modal
  ['profileModalTitle',   'profileModalTitle', 'textContent'],
  ['lbl-profile-name',    'lblProfileName',    'textContent'],
  ['lbl-profile-phone',   'lblProfilePhone',   'textContent'],
  ['lbl-profile-address', 'lblProfileAddress', 'textContent'],
  ['lbl-profile-city',    'lblProfileCity',    'textContent'],
  ['lbl-profile-pincode', 'lblProfilePincode', 'textContent'],
  ['lbl-profile-email',   'lblProfileEmail',   'textContent'],
  ['lbl-profile-email-note', 'lblProfileEmailNote', 'textContent'],
  ['lbl-profile-lang',    'lblProfileLang',    'textContent'],
  ['btnSaveProfile',      'btnSaveProfile',    'textContent'],
  ['btnLogoutProfile',    'btnLogout',         'textContent'],
  // Tracking page
  ['dabCta',              'dabCta',            'textContent'],
];

// Selectors mapped to i18n keys for page headings
const I18N_QUERY_MAP = [
  // Track page
  { sel: '#page-track h2',         key: 'pageTrackTitle' },
  { sel: '#page-track > .page-header > p', key: 'trackSub' },
  { sel: '#page-my-orders h2',     key: 'pageMyOrdersTitle' },
  { sel: '#page-my-orders > .page-header > p', key: 'myOrdersSub' },
  { sel: '#page-food-market h2',   key: 'pageFoodMarketTitle' },
  { sel: '#page-donate h2',        key: 'pageDonateTitleText' },
  { sel: '#page-contact h2',       key: 'pageContactTitle' },
  { sel: '#page-request h2',       key: 'pageRequestTitle' },
  // Nav links
  { sel: '#navHome',               key: 'navHome' },
  { sel: '#navHelp',               key: 'navHelp' },
  { sel: '#navFoodMarket',         key: 'navFoodMarket' },
  { sel: '#navDonate',             key: 'navDonate' },
  { sel: '#navRequest',            key: 'navRequest' },
  { sel: '#navContact',            key: 'navContact' },
];

function applyAppLang(lang) {
  currentAppLang = lang;
  localStorage.setItem('sh_appLang', lang);
  const t = SH_I18N[lang] || SH_I18N.en;

  // html lang attribute
  document.documentElement.lang = lang;

  // DOM ID map
  I18N_DOM_MAP.forEach(([id, key, prop]) => {
    const el = document.getElementById(id);
    if (el && t[key] !== undefined) el[prop] = t[key];
  });

  // Query selector map
  I18N_QUERY_MAP.forEach(({ sel, key }) => {
    const el = document.querySelector(sel);
    if (el && t[key] !== undefined) el.textContent = t[key];
  });

  // STATUS_LABELS override for tracking page
  if (window.STATUS_LABELS) {
    window.STATUS_LABELS.confirmed = t.statusConfirmed;
    window.STATUS_LABELS.pickup    = t.statusPickup;
    window.STATUS_LABELS.in_transit= t.statusTransit;
    window.STATUS_LABELS.delivered = t.statusDelivered;
  }

  // Update active chip in profile
  document.querySelectorAll('#profileLangChips .lang-chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.lang === lang);
  });
}

function setProfileLang(btn) {
  const lang = btn.dataset.lang;
  applyAppLang(lang);
}

// Apply saved language on page load
document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('sh_appLang') || 'en';
  applyAppLang(saved);
});

/* ══════════════════════════════════════════════════════════════
   FEATURE 3 — SMART ORDER TRACKING RULES
   • TODAY's orders: tracking progress moves every 10 minutes
   • YESTERDAY's orders (or older): auto-mark "Delivered" after 20 min
   • Refresh interval: 10 min for today, cleared immediately for old
══════════════════════════════════════════════════════════════ */

function isToday(timestampMs) {
  const d = new Date(timestampMs);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
         d.getMonth()    === now.getMonth()    &&
         d.getDate()     === now.getDate();
}

function isYesterdayOrOlder(timestampMs) {
  return !isToday(timestampMs);
}

// Override liveOrderStatus with new time rules
window.liveOrderStatus = function(order) {
  if (!order.placedAt) return { status: order.status || 'confirmed', elapsedMin: 0 };
  const elapsedMin = (Date.now() - order.placedAt) / 60000;
  let status;

  if (isYesterdayOrOlder(order.placedAt)) {
    // Old orders: delivered after 20 minutes of elapsed time
    status = elapsedMin >= 20 ? 'delivered' : (order.status || 'confirmed');
  } else {
    // Today's orders: normal progression in 10-min windows
    if      (elapsedMin < 5)  status = 'confirmed';
    else if (elapsedMin < 20) status = 'pickup';
    else if (elapsedMin < 50) status = 'in_transit';
    else                      status = 'delivered';
  }
  return { status, elapsedMin };
};

// Override etaText to use translated strings
window.etaText = function(order) {
  const t = SH_I18N[currentAppLang] || SH_I18N.en;
  if (!order.placedAt) return order.eta || '~40 min';
  const { status, elapsedMin } = window.liveOrderStatus(order);
  if (status === 'delivered') return t.deliveredText || 'Delivered ✅';
  const remaining = Math.max(0, Math.ceil(50 - elapsedMin));
  return `~${remaining} min`;
};

// Override trackOrder to set correct refresh interval
const _origTrackOrder = window.trackOrder;
window.trackOrder = function() {
  const raw = document.getElementById('trackOrderId').value.trim().toUpperCase();
  const orderId = raw || 'SH-20260331-001';
  const localOrders = getStoredOrders();
  const localOrder  = localOrders.find(o => o.orderId === orderId);

  // Call original to render UI
  if (_origTrackOrder) _origTrackOrder.call(this);

  // Override the refresh timer with correct interval
  if (window._trackRefreshTimer) clearInterval(window._trackRefreshTimer);

  if (localOrder) {
    const isOld = isYesterdayOrOlder(localOrder.placedAt);
    const liveStatus = window.liveOrderStatus(localOrder);

    if (liveStatus.status === 'delivered') {
      // Already delivered — no polling needed
      return;
    }

    if (isOld) {
      // Yesterday or older: check every 20 mins, auto-deliver after 20 min elapsed
      window._trackRefreshTimer = setInterval(() => {
        if (currentPage !== 'track') { clearInterval(window._trackRefreshTimer); return; }
        const fresh = getStoredOrders().find(o => o.orderId === orderId);
        if (!fresh) { clearInterval(window._trackRefreshTimer); return; }
        const updated = {
          status:   window.liveOrderStatus(fresh).status,
          item:     fresh.items.map(i => i.emoji + ' ' + i.name).join(', '),
          pickup:   'Donor Location',
          delivery: fresh.address,
          eta:      window.etaText(fresh),
          rider:    'Ravi K.',
          phone:    fresh.phone || '',
          _local:   fresh
        };
        _renderTrackUI(orderId, updated);
        if (updated.status === 'delivered') clearInterval(window._trackRefreshTimer);
      }, 20 * 60 * 1000); // 20 minutes
    } else {
      // Today's order: refresh every 10 minutes
      window._trackRefreshTimer = setInterval(() => {
        if (currentPage !== 'track') { clearInterval(window._trackRefreshTimer); return; }
        const fresh = getStoredOrders().find(o => o.orderId === orderId);
        if (!fresh) { clearInterval(window._trackRefreshTimer); return; }
        const updated = {
          status:   window.liveOrderStatus(fresh).status,
          item:     fresh.items.map(i => i.emoji + ' ' + i.name).join(', '),
          pickup:   'Donor Location',
          delivery: fresh.address,
          eta:      window.etaText(fresh),
          rider:    'Ravi K.',
          phone:    fresh.phone || '',
          _local:   fresh
        };
        _renderTrackUI(orderId, updated);
        if (updated.status === 'delivered') clearInterval(window._trackRefreshTimer);
      }, 10 * 60 * 1000); // 10 minutes
    }
  }
};

// Also update STATUS_LABELS reference used by _renderTrackUI
// to pick up translated values when re-rendering
const _origRenderTrackUI = window._renderTrackUI;
window._renderTrackUI = function(orderId, order) {
  // Update STATUS_LABELS with current language before rendering
  const t = SH_I18N[currentAppLang] || SH_I18N.en;
  STATUS_LABELS.confirmed  = t.statusConfirmed;
  STATUS_LABELS.pickup     = t.statusPickup;
  STATUS_LABELS.in_transit = t.statusTransit;
  STATUS_LABELS.delivered  = t.statusDelivered;
  if (_origRenderTrackUI) _origRenderTrackUI.call(this, orderId, order);
};

/* ═══════════════════════════════════════════════════════
   FEATURE: DONATED FOOD IN MARKET + REQUEST DIALOG + INBOX
   ═══════════════════════════════════════════════════════ */

// Food category to image mapping for donated items
const FOOD_IMG_MAP = {
  biryani: 'https://images.unsplash.com/photo-1563379091339-03246963d96d?w=400&q=80',
  rice:    'https://images.unsplash.com/photo-1546833998-877b37c2e5c6?w=400&q=80',
  sweet:   'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80',
  laddu:   'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80',
  chicken: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80',
  idli:    'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&q=80',
  dosa:    'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&q=80',
  pongal:  'https://images.unsplash.com/photo-1567337710282-00832b415979?w=400&q=80',
  mutton:  'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=400&q=80',
  pulao:   'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=400&q=80',
  payasam: 'https://images.unsplash.com/photo-1571197119669-4f8f57e8b2ec?w=400&q=80',
  gulab:   'https://images.unsplash.com/photo-1666120844767-a7e6c2d29fbe?w=400&q=80',
  default: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=80',
};

function getFoodImg(name) {
  if (!name) return FOOD_IMG_MAP.default;
  const n = name.toLowerCase();
  for (const [key, url] of Object.entries(FOOD_IMG_MAP)) {
    if (key !== 'default' && n.includes(key)) return url;
  }
  return FOOD_IMG_MAP.default;
}

function injectDonatedFoodIntoMarket(donations) {
  // Remove previously injected user donations
  const base = FOOD_ITEMS.filter(f => !f._userDonated);
  const newItems = donations.slice(0,20).map((d, i) => ({
    id: 'ud-' + (d._id || i),
    name: d.foodType || 'Donated Food',
    desc: (d.notes || 'Freshly donated food available for pickup.').substring(0,100),
    emoji: '🍱',
    img: getFoodImg(d.foodType),
    price: d.mode === 'paid' ? (Number(d.price) || 0) : 0,
    type: d.mode === 'paid' ? 'paid' : 'free',
    category: 'veg',
    qty: d.quantity || 'Available',
    location: d.location || 'Chennai',
    event: d.eventType || 'Donation',
    lat: 13.0827, lng: 80.2707,
    _userDonated: true,
    _donorName: d.donorName,
  }));
  FOOD_ITEMS.length = 0;
  base.forEach(f => FOOD_ITEMS.push(f));
  newItems.forEach(f => FOOD_ITEMS.push(f));
  // Re-render food grid if market page is visible
  const grid = document.getElementById('foodGrid');
  if (grid && grid.innerHTML.trim() !== '') renderFoodGrid('all');
}

// Patch pollForNewDonations to also inject into market
const _origPollDonations = pollForNewDonations;
async function pollForNewDonations() {
  try {
    const res = await fetch(`${API}/donate`);
    if (!res.ok) return;
    const donations = await res.json();
    if (!Array.isArray(donations) || !donations.length) return;
    injectDonatedFoodIntoMarket(donations);
    const sorted = [...donations].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
    const newest = sorted[0];
    if (!newest) return;
    const lastSeen = localStorage.getItem('sh_lastSeenDonation');
    const newestId = newest._id || newest.id || newest.createdAt;
    if (lastSeen !== String(newestId)) {
      localStorage.setItem('sh_lastSeenDonation', String(newestId));
      const sessionSeen = sessionStorage.getItem('sh_bannerShown_'+newestId);
      if (!sessionSeen) {
        sessionStorage.setItem('sh_bannerShown_'+newestId,'1');
        showDonationBanner(newest);
        setTimeout(closeDonationBanner, 12000);
      }
    }
  } catch { /* silent */ }
}

/* ── Request Dialog Functions ── */
let _reqDialogData = {};

function openRequestDialog(rid, type, title, person, details) {
  _reqDialogData = { rid, type, title, person, details };
  const modal = document.getElementById('reqDialogModal');
  if (!modal) return;
  document.getElementById('rdTitle').textContent = title;
  document.getElementById('rdPerson').textContent = '👤 ' + person;
  document.getElementById('rdDetails').textContent = details || 'No additional details provided.';
  const tag = document.getElementById('rdTypeTag');
  tag.textContent = type==='help'?'🤝 Help Request':type==='donation'?'🍱 Food Donation':'📅 Scheduled';
  tag.className = 'req-type-tag ' + type;
  document.getElementById('rdMsgInput').value = '';
  document.getElementById('rdMsgStatus').textContent = '';
  const accepted = (JSON.parse(localStorage.getItem('sh_accepted_requests')||'[]')).includes(String(rid));
  const acceptBtn = document.getElementById('rdAcceptBtn');
  acceptBtn.textContent = accepted ? '✅ Already Accepted' : '✔ Accept Request';
  if (accepted) acceptBtn.classList.add('btn-accepted'); else acceptBtn.classList.remove('btn-accepted');
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeReqDialog() {
  const modal = document.getElementById('reqDialogModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

function sendReqMessage() {
  const msg = document.getElementById('rdMsgInput').value.trim();
  const status = document.getElementById('rdMsgStatus');
  if (!msg) { status.style.color='var(--error,#f87171)'; status.textContent='⚠ Please type a message first.'; return; }
  const { rid, type, title, person } = _reqDialogData;
  // Save to inbox (simulates reaching that person)
  const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
  inbox.unshift({ id:Date.now(), to:person, from:'You', requestId:rid, type, title, message:msg, time:new Date().toLocaleString('en-IN'), read:false });
  localStorage.setItem('sh_inbox', JSON.stringify(inbox));
  const sent = JSON.parse(localStorage.getItem('sh_sent')||'[]');
  sent.unshift({ id:Date.now(), to:person, requestId:rid, type, title, message:msg, time:new Date().toLocaleString('en-IN') });
  localStorage.setItem('sh_sent', JSON.stringify(sent));
  status.style.color='var(--accent)';
  status.textContent='✅ Message sent to '+person+'! They will see it in their inbox.';
  document.getElementById('rdMsgInput').value='';
  updateInboxBadge();
  showToast('💬 Message sent to '+person+'!');
}

function acceptFromDialog() {
  const { rid, type, person } = _reqDialogData;
  const accepted = JSON.parse(localStorage.getItem('sh_accepted_requests')||'[]');
  if (!accepted.includes(String(rid))) {
    accepted.push(String(rid));
    localStorage.setItem('sh_accepted_requests', JSON.stringify(accepted));
    const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
    inbox.unshift({ id:Date.now(), to:person, from:'Helper', requestId:rid, type, title:'✅ Your request was accepted!', message:'Someone has accepted your '+type+' request and will reach out to help you soon. Please keep an eye on your inbox.', time:new Date().toLocaleString('en-IN'), read:false, isAcceptNotif:true });
    localStorage.setItem('sh_inbox', JSON.stringify(inbox));
    updateInboxBadge();
  }
  const acceptBtn = document.getElementById('rdAcceptBtn');
  if (acceptBtn) { acceptBtn.textContent='✅ Already Accepted'; acceptBtn.classList.add('btn-accepted'); }
  // Refresh board cards
  document.querySelectorAll('.req-accept-btn').forEach(b => {
    if (b.closest('[data-rid="'+rid+'"]')) { b.textContent='✅ Accepted'; b.classList.add('accepted'); }
  });
  showToast('✅ Request accepted! '+person+' has been notified in their inbox.');
  closeReqDialog();
}

function acceptRequest(rid, type, person, btn) {
  const accepted = JSON.parse(localStorage.getItem('sh_accepted_requests')||'[]');
  if (!accepted.includes(String(rid))) {
    accepted.push(String(rid));
    localStorage.setItem('sh_accepted_requests', JSON.stringify(accepted));
    const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
    inbox.unshift({ id:Date.now(), to:person, from:'Helper', requestId:rid, type, title:'✅ Your request was accepted!', message:'Someone accepted your '+type+' request and will reach out shortly.', time:new Date().toLocaleString('en-IN'), read:false, isAcceptNotif:true });
    localStorage.setItem('sh_inbox', JSON.stringify(inbox));
    updateInboxBadge();
  }
  if (btn) { btn.textContent='✅ Accepted'; btn.classList.add('accepted'); }
  showToast('✅ Request accepted! '+person+' has been notified.');
}

function updateInboxBadge() {
  const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
  const unread = inbox.filter(m=>!m.read).length;
  let badge = document.getElementById('inboxNavBadge');
  if (badge) { badge.textContent=unread; badge.style.display=unread>0?'inline-flex':'none'; }
}

function showToast(msg) {
  let t = document.getElementById('shToast');
  if (!t) { t=document.createElement('div'); t.id='shToast'; t.className='sh-toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 3500);
}

/* ── Inbox Page ── */
function openInboxPage() {
  showPage('inbox');
  renderInbox();
}

function renderInbox() {
  const container = document.getElementById('inboxList');
  if (!container) return;
  const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
  if (!inbox.length) {
    container.innerHTML = '<div style="text-align:center;padding:60px 20px;opacity:.5"><div style="font-size:3rem">📭</div><p>Your inbox is empty</p></div>';
    return;
  }
  container.innerHTML = inbox.map((m,i) => `
    <div class="inbox-msg ${m.read?'':'inbox-unread'} ${m.isAcceptNotif?'inbox-accept':''}">
      <div class="inbox-msg-header">
        <span class="inbox-from">${m.isAcceptNotif?'🔔 System':'💬 '+m.from}</span>
        <span class="inbox-time">${m.time}</span>
        <button class="inbox-del-btn" onclick="deleteInboxMsg(${m.id})">✕</button>
      </div>
      <div class="inbox-subject">${m.title}</div>
      <div class="inbox-body">${m.message}</div>
      ${!m.read?`<button class="inbox-read-btn" onclick="markRead(${m.id})">Mark as read</button>`:''}
    </div>`).join('');
  // Mark all as read after viewing
  const updated = inbox.map(m=>({...m, read:true}));
  localStorage.setItem('sh_inbox', JSON.stringify(updated));
  updateInboxBadge();
}

function markRead(id) {
  const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
  const updated = inbox.map(m=>m.id===id?{...m,read:true}:m);
  localStorage.setItem('sh_inbox',JSON.stringify(updated));
  renderInbox(); updateInboxBadge();
}

function deleteInboxMsg(id) {
  const inbox = JSON.parse(localStorage.getItem('sh_inbox')||'[]');
  localStorage.setItem('sh_inbox', JSON.stringify(inbox.filter(m=>m.id!==id)));
  renderInbox(); updateInboxBadge();
}

// Init inbox badge on load
document.addEventListener('DOMContentLoaded', ()=>{ updateInboxBadge(); });

/* ── Food Detail Modal ── */
function openFoodDetail(id) {
  const f = FOOD_ITEMS.find(item => item.id == id || item.id === id);
  if (!f) return;
  let modal = document.getElementById('foodDetailModal');
  if (!modal) return;
  modal.querySelector('.fdm-img').innerHTML = f.img
    ? `<img src="${f.img}" alt="${f.name}" style="width:100%;height:100%;object-fit:cover" onerror="this.parentElement.innerHTML='<span style=font-size:4rem>${f.emoji}</span>'">`
    : `<span style="font-size:4rem">${f.emoji}</span>`;
  modal.querySelector('.fdm-title').textContent = f.name;
  modal.querySelector('.fdm-badge').textContent = f.type==='free'?'🆓 FREE':'💰 BUY';
  modal.querySelector('.fdm-badge').className = 'fdm-badge ' + f.type;
  modal.querySelector('.fdm-desc').textContent = f.desc;
  modal.querySelector('.fdm-location').textContent = '📍 ' + f.location;
  modal.querySelector('.fdm-qty').textContent = '📦 ' + f.qty;
  modal.querySelector('.fdm-event').textContent = '🎉 ' + f.event;
  modal.querySelector('.fdm-price').textContent = f.type==='free' ? 'Free 🎁' : '₹'+f.price+'/plate';
  if (f._donorName) modal.querySelector('.fdm-donor').textContent = '👤 Donated by '+f._donorName;
  else modal.querySelector('.fdm-donor').textContent = '';
  const addBtn = modal.querySelector('.fdm-add-btn');
  addBtn.textContent = f.type==='free'?'🎁 Claim Now':'🛒 Add to Cart';
  addBtn.onclick = ()=>{ addToCart(f.id, {stopPropagation:()=>{},target:addBtn}); closeFoodDetail(); };
  modal.classList.add('open');
  document.body.style.overflow='hidden';
}

function closeFoodDetail() {
  const modal = document.getElementById('foodDetailModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow='';
}

/* ══════════════════════════════════════════════════════════
   AI CHAT — LYRA  (calls SilentHelp backend /api/ai-chat)
══════════════════════════════════════════════════════════ */

let _aiHistory   = [];
let _aiMood      = '';
let _aiTyping    = false;
let _aiInited    = false;
let _aiSessionId = null;   // DB session ID returned by backend

function aiChatInit() {
  if (_aiInited) return;
  _aiInited    = true;
  _aiHistory   = [];
  _aiSessionId = null;
  const name = (currentUser && currentUser.name) ? currentUser.name.split(' ')[0] : 'friend';
  _aiAppendBubble('bot',
    `Hey ${name} 💚 I'm Lyra — your smart companion here at SilentHelp.\n\nI can help you with **anything** — general questions, study help, career advice, recipes, coding, or just a caring chat if you're going through something tough.\n\nWhat's on your mind today? 😊`
  );
}

function aiSetMood(el, moodLabel) {
  document.querySelectorAll('.ai-mood-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  _aiMood = moodLabel;
  _aiSend(`I'm feeling ${moodLabel} right now.`, true);
}

function aiSendQuick(text) {
  const inp = document.getElementById('aiChatInput');
  if (inp) inp.value = '';
  _aiSend(text, false);
}

function aiSendMessage() {
  const inp = document.getElementById('aiChatInput');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text || _aiTyping) return;
  inp.value = '';
  inp.style.height = 'auto';
  _aiSend(text, false);
}

function aiAutoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

async function _aiSend(text, isMoodAuto) {
  if (_aiTyping) return;

  if (!isMoodAuto) _aiAppendBubble('user', text);
  _aiHistory.push({ role: 'user', content: text });
  if (_aiHistory.length > 20) _aiHistory = _aiHistory.slice(-18);

  _aiTyping = true;
  const btn = document.getElementById('aiSendBtn');
  if (btn) btn.disabled = true;

  const typingEl = document.getElementById('aiChatTyping');
  if (typingEl) {
    typingEl.style.display = 'flex';
    document.getElementById('aiChatMessages').scrollTop = 99999;
  }

  try {
    const resp = await fetch(`${API}/ai-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message:   text,
        history:   _aiHistory.slice(0, -1),
        sessionId: _aiSessionId || undefined,
        mood:      _aiMood || undefined,
        userId:    currentUser?.token   ? undefined : undefined,  // extend if JWT decoded
        userName:  currentUser?.name    || 'Guest',
        userEmail: currentUser?.email   || null
      })
    });
    let data = {};
    try { data = await resp.json(); } catch (e) { data = {}; }
    const reply = data.reply || (resp.ok ? null : `Server error (${resp.status}). Check that the backend is running and GROQ_API_KEY is set.`);

    // Store sessionId returned by backend for subsequent messages
    if (data.sessionId) _aiSessionId = data.sessionId;

    if (typingEl) typingEl.style.display = 'none';

    if (reply) {
      _aiAppendBubble('bot', reply);
      if (resp.ok) _aiHistory.push({ role: 'assistant', content: reply });
      else _aiHistory.pop();
    } else {
      _aiAppendBubble('bot', "I'm here with you 💙 Could you tell me a little more?");
    }
  } catch (e) {
    if (typingEl) typingEl.style.display = 'none';
    _aiHistory.pop();
    _aiAppendBubble('bot', "I can't reach the server 💙 Make sure the backend is running (npm start in the backend folder) and open the site at http://localhost:5000");
  }

  _aiTyping = false;
  if (btn) btn.disabled = false;
  const inp = document.getElementById('aiChatInput');
  if (inp) inp.focus();
}

function _aiAppendBubble(role, text) {
  const container = document.getElementById('aiChatMessages');
  if (!container) return;

  const wrap = document.createElement('div');
  wrap.className = `ai-msg-wrap ${role === 'bot' ? 'ai-msg-bot' : 'ai-msg-user'}`;

  const avatar = document.createElement('div');
  avatar.className = 'ai-msg-avatar';
  avatar.textContent = role === 'bot' ? '💙' : (currentUser?.name?.[0]?.toUpperCase() || '🧑');

  const bubble = document.createElement('div');
  bubble.className = 'ai-msg-bubble';
  bubble.innerHTML = _aiFormat(text);

  if (role === 'bot') {
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
  } else {
    wrap.appendChild(bubble);
    wrap.appendChild(avatar);
  }

  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
}

function _aiFormat(text) {
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.*?)\*/g,'<em>$1</em>')
    .replace(/\n/g,'<br>');
}
