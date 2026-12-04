
const express = require("express");
const { Telegraf, Markup } = require("telegraf");
const { createClient } = require("@supabase/supabase-js");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const APP_URL = process.env.APP_URL;
const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const bot = new Telegraf(process.env.BOT_TOKEN);

// Demo referral tracking (temporary memory only)
const referrals = new Map();

app.get("/health", (req, res) => {
  res.json({ status: "AdCash is running", mode: "DEMO" });
});

app.get("/db-health", async (req, res) => {
  const { error } = await supabase
    .from("demo_users")
    .select("id")
    .limit(1);

  if (error) {
    return res.status(500).json({
      status: "Database Check Failed",
      message: error.message
    });
  }

  res.json({ status: "Database Connected" });
});

app.post("/signup", async (req, res) => {
  try {
    const { full_name, mobile_number, password, referral_code } = req.body;

    if (!full_name || !mobile_number || !password) {
      return res.status(400).json({
        success: false,
        message: "All required fields are needed"
      });
    }

    if (!/^[6-9]\d{9}$/.test(String(mobile_number))) {
      return res.status(400).json({
        success: false,
        message: "Invalid Indian mobile number"
      });
    }

    if (String(password).length < 10) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 10 characters"
      });
    }

    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("mobile_number", String(mobile_number))
      .maybeSingle();

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Mobile number already registered"
      });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const newReferralCode = crypto.randomBytes(6).toString("hex");

    const { data, error } = await supabase
      .from("users")
      .insert({
        full_name,
        mobile_number: String(mobile_number),
        password_hash,
        referral_code: newReferralCode,
        referred_by: referral_code || null
      })
      .select("id, full_name, referral_code")
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: data
    });

  } catch (error) {
    console.error("Signup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

app.post("/signup", async (req, res) => {
  try {
    const { full_name, mobile_number, password, referral_code } = req.body;

    if (!full_name || !mobile_number || !password) {
      return res.status(400).json({
        success: false,
        message: "All required fields are needed"
      });
    }

    if (!/^[6-9]\d{9}$/.test(String(mobile_number))) {
      return res.status(400).json({
        success: false,
        message: "Invalid Indian mobile number"
      });
    }

    if (String(password).length < 10) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 10 characters"
      });
    }

    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("mobile_number", String(mobile_number))
      .maybeSingle();

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Mobile number already registered"
      });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const newReferralCode = crypto.randomBytes(6).toString("hex");

    const { data, error } = await supabase
      .from("users")
      .insert({
        full_name,
        mobile_number: String(mobile_number),
        password_hash,
        referral_code: newReferralCode,
        referred_by: referral_code || null
      })
      .select("id, full_name, referral_code")
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: data
    });

  } catch (error) {
    console.error("Signup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

// Referral statistics (demo only)
app.get("/referrals/:userId", (req, res) => {
  const userId = String(req.params.userId);
  res.json({
    userId,
    demoReferrals: referrals.get(userId) || 0,
    mode: "DEMO"
  });
});

// Admin dashboard
app.get("/admin", (req, res) => {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Basic ")) {
    res.set("WWW-Authenticate", 'Basic realm="AdCash Admin"');
    return res.status(401).send("Admin Login Required");
  }

  const decoded = Buffer.from(auth.split(" ")[1], "base64")
    .toString();

  const separator = decoded.indexOf(":");
  const username = decoded.slice(0, separator);
  const password = decoded.slice(separator + 1);

  if (
    username !== ADMIN_USER ||
    password !== ADMIN_PASSWORD
  ) {
    return res.status(401).send("Invalid Login");
  }

  res.send(`
    <html>
    <head><title>AdCash Admin</title></head>
    <body style="font-family:Arial;background:#eef8f0;padding:25px">
      <h1 style="color:#087d3c">AdCash Admin Dashboard</h1>
      <h2>Demo Dashboard</h2>
      <p>Mode: DEMO ONLY</p>
      <p>Referral records in current server session: ${referrals.size}</p>
      <p>No real payments or rewards are processed.</p>
    </body>
    </html>
  `);
});

// Telegram start command
bot.start(async (ctx) => {
  const userId = String(ctx.from.id);
  const payload = ctx.startPayload || "";

  if (payload.startsWith("ref_")) {
    const referrerId = payload.slice(4);

    if (
      referrerId &&
      referrerId !== userId &&
      /^\d+$/.test(referrerId)
    ) {
      referrals.set(
        referrerId,
        (referrals.get(referrerId) || 0) + 1
      );
    }
  }

  await ctx.reply(
    "💚 Welcome to AdCash!\n\nYour demo earning app is ready.",
    Markup.inlineKeyboard([
      [Markup.button.webApp("🚀 Open AdCash", APP_URL)]
    ])
  );
});

bot.catch((err) => {
  console.error("Telegram Bot Error:", err);
});
app.get("/referrals/:userId", (req, res) => {
  const userId = req.params.userId;

  res.json({
    userId,
    message: "Referral demo API is working",
    count: 0,
    mode: "DEMO"
  });
});
// Start server and bot
app.listen(PORT, async () => {
  console.log("AdCash server running on port " + PORT);

  try {
    await bot.launch();
    console.log("AdCash Telegram Bot started");
  } catch (error) {
    console.error("Bot launch error:", error.message);
  }
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
