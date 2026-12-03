
const express = require("express");
const { Telegraf, Markup } = require("telegraf");

const app = express();
const bot = new Telegraf(process.env.BOT_TOKEN);

const APP_URL = process.env.APP_URL;

app.get("/", (req, res) => {
  res.send("AdCash Backend is running!");
});

bot.start(async (ctx) => {
  await ctx.reply(
    "💚 Welcome to AdCash!\n\nOpen your AdCash Mini App below.",
    Markup.inlineKeyboard([
      Markup.button.webApp("Open AdCash", APP_URL)
    ])
  );
});

app.get("/health", (req, res) => {
  res.send("OK");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log("AdCash server started");
  try {
    await bot.launch();
    console.log("Telegram bot started");
  } catch (error) {
    console.error("Bot startup failed:", error.message);
  }
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
