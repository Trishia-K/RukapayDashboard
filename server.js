// ============================================================
//  RukaPay Subscriber Analytics Dashboard — server.js
//  Run:  node server.js   →   http://localhost:3000
//
//  DATA STRUCTURE GUIDE:
//  ─────────────────────
//  All mock data is organised into four separate datasets,
//  each powering a different section of the dashboard.
//
//  1. registrationFunnel   — Download → NIN → Account Created → Wallet Funded
//  2. featureUsage         — Which features active subscribers use most
//  3. transactionFunnels   — Step-by-step journeys for Scan to Pay,
//                            Send Money, Buy Airtime, Pay Bills, USSD
//  4. paymentChannels      — Which channel (MTN, Airtel, Wallet etc.)
//                            subscribers use to fund / transact
//
//  HOW TO SWAP IN REAL DATA LATER:
//  ────────────────────────────────
//  When you get database access, replace each hardcoded array below
//  with a real database query. Each API endpoint is clearly labelled.
//  Example (using pg for PostgreSQL):
//
//    const { rows } = await db.query(`
//      SELECT action, COUNT(*) as count, status
//      FROM subscriber_events
//      GROUP BY action, status
//    `);
//    res.json(rows);
//
// ============================================================

const express = require("express");
const path    = require("path");

const app  = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, "public")));


// ════════════════════════════════════════════════════════════
//  DATASET 1 — REGISTRATION / ACQUISITION FUNNEL
//  Source: RukaPay onboarding flow (rukapay.co.ug/how-it-works)
//
//  Real steps confirmed from their website:
//    Step 1: App Downloaded         — user gets app from Play Store / App Store
//    Step 2: Phone Number Entered   — first screen after opening
//    Step 3: OTP Verified           — one-time password sent via SMS
//    Step 4: NIN Submitted          — National Identification Number (KYC)
//                                     ← MAJOR DROP-OFF POINT
//                                       many users don't have their NIN card handy
//    Step 5: Account Created        — KYC approved, account is live
//    Step 6: Wallet Funded          — user loads money for the first time
//    Step 7: First Transaction      — user completes their very first payment
//
//  count = number of users who REACHED this step (cumulative drop-off)
//  dropped = number who stopped at this specific step
// ════════════════════════════════════════════════════════════

const registrationFunnel = [
  {
    step:    1,
    label:   "App Downloaded",
    count:   1200,
    dropped: 180,
    note:    "Users who downloaded from Play Store or App Store",
  },
  {
    step:    2,
    label:   "Phone Number Entered",
    count:   1020,
    dropped: 95,
    note:    "Opened the app and started registration",
  },
  {
    step:    3,
    label:   "OTP Verified",
    count:   925,
    dropped: 60,
    note:    "SMS OTP received and confirmed",
  },
  {
    step:    4,
    label:   "NIN Submitted",
    count:   865,
    dropped: 310,   // ← largest single drop-off: users lack NIN card
    note:    "⚠️ Highest drop-off — many users do not have their NIN card available at registration time",
  },
  {
    step:    5,
    label:   "Account Created",
    count:   555,
    dropped: 90,
    note:    "KYC approved, RukaPay account is active",
  },
  {
    step:    6,
    label:   "Wallet Funded",
    count:   465,
    dropped: 110,
    note:    "User loaded money via Mobile Money, bank transfer, or agent",
  },
  {
    step:    7,
    label:   "First Transaction",
    count:   355,
    dropped: 0,
    note:    "Completed at least one payment — fully active subscriber",
  },
];


// ════════════════════════════════════════════════════════════
//  DATASET 2 — FEATURE USAGE
//  Which RukaPay features do active subscribers use most?
//  Source: Features confirmed on rukapay.co.ug homepage
//          "Everything In Your Pocket" section
//
//  features: Scan to Pay (QR), Send Money, Buy Airtime,
//            Pay Bills, Wallet Transfer, USSD *289#
// ════════════════════════════════════════════════════════════

const featureUsage = [
  {
    feature:     "Buy Airtime",
    users:       298,
    sessions:    1140,
    description: "Top-up MTN, Airtel and other networks instantly",
  },
  {
    feature:     "Scan to Pay (QR)",
    users:       254,
    sessions:    870,
    description: "Scan merchant QR code at point of sale",
  },
  {
    feature:     "Send Money",
    users:       231,
    sessions:    640,
    description: "Transfer to any RukaPay wallet or mobile money account",
  },
  {
    feature:     "Pay Bills",
    users:       178,
    sessions:    430,
    description: "Electricity (Yaka), water, TV subscriptions, school fees",
  },
  {
    feature:     "Wallet Transfer",
    users:       134,
    sessions:    310,
    description: "Real-time P2P and wallet-to-wallet transfers",
  },
  {
    feature:     "USSD *289#",
    users:       98,
    sessions:    210,
    description: "Feature phone access — no smartphone or internet needed",
  },
];


// ════════════════════════════════════════════════════════════
//  DATASET 3 — TRANSACTION FUNNELS
//  Step-by-step journeys for each transaction type.
//  Steps sourced directly from rukapay.co.ug/how-it-works
//
//  Each funnel has an id, a label, and an array of steps.
//  count = users who reached that step
//  dropped = users who stopped there
//  dropReason = the most likely cause (for display on dashboard)
// ════════════════════════════════════════════════════════════

const transactionFunnels = {

  // ── Scan to Pay (QR)
  // Source: "Scan to Pay" section — rukapay.co.ug/how-it-works
  scanToPay: {
    label: "Scan to Pay (QR)",
    icon:  "📷",
    steps: [
      { step: 1, label: "Opened App",           count: 254, dropped: 18, dropReason: "App slow to load or crash on open" },
      { step: 2, label: "Selected Scan to Pay", count: 236, dropped: 22, dropReason: "User could not find the feature or chose another option" },
      { step: 3, label: "Camera Opened",         count: 214, dropped: 30, dropReason: "Camera permission denied or QR code not visible/clear" },
      { step: 4, label: "QR Code Scanned",       count: 184, dropped: 14, dropReason: "QR code could not be read (damaged, pixelated, or wrong format)" },
      { step: 5, label: "Amount Confirmed",      count: 170, dropped: 20, dropReason: "User saw amount or merchant name and chose not to continue" },
      { step: 6, label: "PIN / Biometric Entered", count: 150, dropped: 12, dropReason: "PIN forgotten or biometric not set up" },
      { step: 7, label: "Payment Complete",      count: 138, dropped: 0,  dropReason: "" },
    ],
  },

  // ── Send Money (App to App)
  // Source: "App to App" section — rukapay.co.ug/how-it-works
  sendMoney: {
    label: "Send Money",
    icon:  "💸",
    steps: [
      { step: 1, label: "Opened App",              count: 231, dropped: 12, dropReason: "App slow to load" },
      { step: 2, label: "Selected Send Money",     count: 219, dropped: 19, dropReason: "User navigated away or chose a different feature" },
      { step: 3, label: "Recipient Number Entered",count: 200, dropped: 25, dropReason: "Wrong number entered, or recipient not on RukaPay" },
      { step: 4, label: "Amount Entered",          count: 175, dropped: 18, dropReason: "Insufficient wallet balance — user had not funded wallet" },
      { step: 5, label: "PIN / Biometric Entered", count: 157, dropped: 14, dropReason: "PIN forgotten or biometric not set up" },
      { step: 6, label: "Transfer Complete",       count: 143, dropped: 0,  dropReason: "" },
    ],
  },

  // ── Buy Airtime
  // Source: Homepage "Buy Airtime" feature — rukapay.co.ug
  buyAirtime: {
    label: "Buy Airtime",
    icon:  "📶",
    steps: [
      { step: 1, label: "Opened App",           count: 298, dropped: 10, dropReason: "App slow to load" },
      { step: 2, label: "Selected Buy Airtime",  count: 288, dropped: 15, dropReason: "User switched to another feature" },
      { step: 3, label: "Network Selected",      count: 273, dropped: 8,  dropReason: "Desired network not listed or selection glitch" },
      { step: 4, label: "Phone Number Entered",  count: 265, dropped: 12, dropReason: "Entered wrong number, then abandoned" },
      { step: 5, label: "Amount Selected",       count: 253, dropped: 9,  dropReason: "Insufficient balance for selected amount" },
      { step: 6, label: "PIN Confirmed",         count: 244, dropped: 8,  dropReason: "PIN forgotten" },
      { step: 7, label: "Airtime Purchased",     count: 236, dropped: 0,  dropReason: "" },
    ],
  },

  // ── Pay Bills
  // Source: Homepage "Pay Bills" feature — electricity, water, TV, school fees
  payBills: {
    label: "Pay Bills",
    icon:  "🧾",
    steps: [
      { step: 1, label: "Opened App",          count: 178, dropped: 8,  dropReason: "App slow to load" },
      { step: 2, label: "Selected Pay Bills",   count: 170, dropped: 14, dropReason: "User unsure which bill category to choose" },
      { step: 3, label: "Biller Selected",      count: 156, dropped: 20, dropReason: "Their specific biller (e.g. NWSC, UMEME) not listed yet" },
      { step: 4, label: "Account Number Entered",count: 136, dropped: 18, dropReason: "User did not have their account/meter number on hand" },
      { step: 5, label: "Amount Entered",       count: 118, dropped: 11, dropReason: "Insufficient balance" },
      { step: 6, label: "PIN Confirmed",        count: 107, dropped: 9,  dropReason: "PIN forgotten" },
      { step: 7, label: "Bill Paid",            count:  98, dropped: 0,  dropReason: "" },
    ],
  },

};


//  DATASET 4 — PAYMENT CHANNELS
//  How do subscribers fund their wallet / pay for transactions?
//  Channels confirmed from rukapay.co.ug homepage


const paymentChannels = [
  { channel: "MTN Mobile Money", transactions: 620, color: "#f5b800" },
  { channel: "Airtel Money",     transactions: 390, color: "#e84545" },
  { channel: "RukaPay Wallet",   transactions: 280, color: "#0f1a60" },
  { channel: "Bank Transfer",    transactions: 145, color: "#2240b5" },
  { channel: "USSD *289#",       transactions:  98, color: "#5a6a9a" },
  { channel: "Agent Cash-In",    transactions:  67, color: "#1db77d" },
];



//  API ENDPOINTS
//  Each section of the dashboard calls its own endpoint.
//  When you get database access, replace the res.json() data
//  in each route with your real database query result.


// Overall summary numbers (used by scorecards at the top)
app.get("/api/summary", (req, res) => {
  const totalDownloads    = registrationFunnel[0].count;
  const totalRegistered   = registrationFunnel[4].count; // step 5: Account Created
  const totalActive       = registrationFunnel[6].count; // step 7: First Transaction
  const ninDropOff        = registrationFunnel[3].dropped;
  const conversionRate    = Math.round((totalActive / totalDownloads) * 100);

  res.json({
    generatedAt:      new Date().toISOString(),
    totalDownloads,
    totalRegistered,
    totalActive,
    ninDropOff,
    conversionRate,
    topFeature:       featureUsage[0].feature,
    topChannel:       paymentChannels[0].channel,
  });
});

// Registration funnel
app.get("/api/registration", (req, res) => {
  res.json(registrationFunnel);
});

// Feature usage
app.get("/api/features", (req, res) => {
  res.json(featureUsage);
});

// All transaction funnels
app.get("/api/funnels", (req, res) => {
  res.json(transactionFunnels);
});

// Payment channels
app.get("/api/channels", (req, res) => {
  res.json(paymentChannels);
});


//  START SERVER


app.listen(PORT, () => {
  console.log(`\nRukaPay Analytics Dashboard running`);
  console.log(`   Open → http://localhost:${PORT}\n`);
 // console.log(`   API endpoints available:`);
 // console.log(`   GET /api/summary`);
 // console.log(`   GET /api/registration`);
 // console.log(`   GET /api/features`);
  //console.log(`   GET /api/funnels`);
 // console.log(`   GET /api/channels\n`);
});