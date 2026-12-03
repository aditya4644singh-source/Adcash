
const express = require("express");
const { Telegraf, Markup } = require("telegraf");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN;
const APP_URL = process.env.APP_URL;

const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

// Supabase Demo Connection
const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

// Private Admin Login
function adminAuth(req, res, next) {
  const auth = req.headers.authorization || "";

  if (!auth.startsWith("Basic ")) {
    res.set("WWW-Authenticate", 'Basic realm="AdCash Admin"');
    return res.status(401).send("Admin Login Required");
  }

  let decoded;

  try {
    decoded = Buffer.from(auth.slice(6), "base64").toString();
  } catch {
    return res.status(401).send("Invalid Login");
  }

  const separator = decoded.indexOf(":");

  if (separator < 0) {
    return res.status(401).send("Invalid Login");
  }

  const username = decoded.slice(0, separator);
  const password = decoded.slice(separator + 1);

  if (
    !ADMIN_USER ||
    !ADMIN_PASSWORD ||
    username !== ADMIN_USER ||
    password !== ADMIN_PASSWORD
  ) {
    return res.status(401).send("Wrong Username or Password");
  }

  next();
}

// Home
app.get("/", (req, res) => {
  res.send("AdCash Server is Running");
});

// Private Admin Dashboard
app.get("/admin", adminAuth, (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>AdCash Admin</title>
    <style>
      body {
        margin: 0;
        padding: 20px;
        font-family: Arial, sans-serif;
        background: #eaf7ef;
        color: #183c29;
      }
      header {
        background: #087d43;
        color: white;
        padding: 20px;
        border-radius: 15px;
        text-align: center;
      }
      .card {
        background: white;
        padding: 20px;
        margin-top: 15px;
        border-radius: 12px;
        box-shadow: 0 2px 8px #0001;
      }
      h2 { color: #087d43; }
      .number {
        font-size: 27px;
        font-weight: bold;
      }
      .note {
        color: #666;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <header>
      <h1>AdCash Admin Panel</h1>
      <p>Private Dashboard | निजी डैशबोर्ड</p>
    </header>

    <div class="card">
      <h2>Dashboard Overview</h2>
      <p>Total Demo Users / डेमो यूज़र</p>
      <div class="number">0</div>
    </div>

    <div class="card">
      <p>Total Demo Rewards / डेमो रिवॉर्ड</p>
      <div class="number">₹0.00</div>
    </div>

    <div class="card">
      <p>Pending Withdrawals / बाकी रिक्वेस्ट</p>
      <div class="number">0</div>
    </div>

    <div class="card">
      <h2>Advertisement Status</h2>
      <p>Demo Mode / डेमो मोड</p>
      <p>कोई वास्तविक Ad Network कनेक्ट नहीं है।</p>
    </div>

    <div class="card">
      <h2>Database Status</h2>
      <p>Demo Database Connection</p>
      <p>Check: /db-health</p>
    </div>

    <div class="card">
      <h2>Important Notice</h2>
      <p>This is a demo dashboard. No real rewards or payments are connected.</p>
      <p>यह केवल डेमो डैशबोर्ड है।</p>
    </div>
  </body>
  </html>
  `);
});

// Database Health Check
app.get("/db-health", async (req, res) => {
  if (!supabase) {
    return res.status(503).send("Supabase configuration missing");
  }

  try {
    const { error } = await supabase
      .from("demo_users")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Database error:", error.message);
      return res.status(500).send("Database Check Failed");
    }

    res.send("AdCash Demo Database Connected");
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Database Check Failed");
  }
});

// Server Health Check
app.get("/health", (req, res) => {
  res.send("AdCash Server is Running");
});

// Telegram Bot
if (BOT_TOKEN && APP_URL) {
  const bot = new Telegraf(BOT_TOKEN);

  bot.start((ctx) => {
    ctx.reply(
      "Welcome to AdCash! आपका स्वागत है।",
      Markup.inlineKeyboard([
        Markup.button.webApp("Open AdCash", APP_URL)
      ])
    );
  });

  bot.launch().catch((error) => {
    console.error("Bot launch error:", error.message);
  });
}

app.listen(PORT, () => {
  console.log("AdCash Server running on port " + PORT);
});
