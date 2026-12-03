// ANKA SANAL NUMARA BOT — Node.js 22+, Telegraf, Express
'use strict';

const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { Telegraf, Markup } = require('telegraf');

const SITE_URL = 'https://ankasms.site/';
const ADMIN_URL = 'https://t.me/SONPATRONN';
const PHOTO_PATH = path.join(__dirname, 'assets', 'anka-vip.png');

const texts = {
  welcome: '🖤 <b>ANKA SMS</b>\n✨ Sanal numara alışverişinin VIP adresi\n\nSatın almak için aşağıdaki butona dokunun.',
  menu: '🖤 <b>ANKA SMS | VIP MENÜ</b>\n━━━━━━━━━━━━━━\n✨ Size nasıl yardımcı olabiliriz?',
  help: 'ℹ️ <b>Yardım</b>\n\n• Sanal numara satın almak için satış sitemizi ziyaret edin.\n• Destek için yöneticiye yazın.\n• Menü için /menu, kullanıcı kimliğiniz için /id yazın.',
};

function mainMenuKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.url('🛒 SANAL NUMARA SATIN AL', SITE_URL)],
    [Markup.button.url('🌐 SATIŞ SİTEMİZ', SITE_URL)],
    [Markup.button.url('👨‍💻 YÖNETİCİYE ULAŞ', ADMIN_URL)],
  ]);
}

async function sendVipMessage(ctx, caption, keyboard) {
  const options = { parse_mode: 'HTML', ...keyboard };
  if (fs.existsSync(PHOTO_PATH)) {
    return ctx.replyWithPhoto({ source: fs.createReadStream(PHOTO_PATH) }, { caption, ...options });
  }
  // Görsel henüz eklenmemişse bot çalışmaya devam eder ve yalnızca tek mesaj yollar.
  return ctx.reply(caption, options);
}

function createBot(token, options = {}) {
  const bot = new Telegraf(token);
  const adminUsername = (options.adminUsername || 'SONPATRONN').replace(/^@/, '').toLowerCase();
  const stats = { starts: 0, uniqueUsers: new Set() };

  bot.start(async (ctx) => {
    stats.starts += 1;
    stats.uniqueUsers.add(ctx.from.id);
    await sendVipMessage(ctx, texts.welcome, mainMenuKeyboard());
  });

  bot.command('menu', (ctx) => sendVipMessage(ctx, texts.menu, mainMenuKeyboard()));
  bot.command('help', (ctx) => ctx.reply(texts.help, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([[Markup.button.callback('🏠 ANA MENÜ', 'show_menu')]]),
  }));
  bot.command('id', (ctx) => ctx.reply(`🆔 Telegram kullanıcı ID'niz: <code>${ctx.from.id}</code>`, { parse_mode: 'HTML' }));

  bot.command('stats', async (ctx) => {
    if ((ctx.from.username || '').toLowerCase() !== adminUsername) {
      return ctx.reply('⛔ Bu komut yalnızca bot yöneticisi içindir.');
    }
    return ctx.reply(
      `👑 <b>ANKA SMS | Yönetici İstatistikleri</b>\n\n🚀 Toplam /start: <b>${stats.starts}</b>\n👤 Farklı kullanıcı: <b>${stats.uniqueUsers.size}</b>`,
      { parse_mode: 'HTML' },
    );
  });

  bot.action('show_menu', async (ctx) => {
    await ctx.answerCbQuery();
    await sendVipMessage(ctx, texts.menu, mainMenuKeyboard());
  });

  bot.on('text', (ctx) => ctx.reply('🤔 Bu komutu anlayamadım. Yardım için /help, menü için /menu yazabilirsiniz.'));
  bot.catch((error) => console.error('Bot güncelleme hatası:', error));
  return { bot, stats };
}

function createApp() {
  const app = express();
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok', service: 'anka-sanal-numara-bot' }));
  return app;
}

async function main() {
  const token = process.env.BOT_TOKEN;
  if (!token) throw new Error('BOT_TOKEN ortam değişkeni tanımlanmalıdır.');
  const port = Number(process.env.PORT || 3000);
  const { bot } = createBot(token, { adminUsername: process.env.ADMIN_USERNAME });
  const app = createApp();
  const webhookUrl = process.env.WEBHOOK_URL;

  // Bir süreçte yalnızca tek alım yöntemi çalışır: varsayılan polling veya açık webhook.
  if (webhookUrl) {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
      throw new Error('WEBHOOK_URL kullanıldığında geçerli bir WEBHOOK_SECRET zorunludur.');
    }
    const webhookPath = '/telegram';
    app.use(express.json());
    app.post(webhookPath, (req, res, next) => {
      if (req.get('X-Telegram-Bot-Api-Secret-Token') !== secret) return res.sendStatus(403);
      next();
    }, bot.webhookCallback(webhookPath));
    await bot.telegram.setWebhook(`${webhookUrl.replace(/\/$/, '')}${webhookPath}`, { secret_token: secret });
  }

  const server = app.listen(port, '0.0.0.0', () => console.log(`ANKA SMS bot sağlık sunucusu ${port} portunda çalışıyor.`));
  if (!webhookUrl) await bot.launch();
  console.log(webhookUrl ? 'Telegram webhook modu aktif.' : 'Telegram polling modu aktif.');

  const shutdown = async (signal) => {
    console.log(`${signal} alındı; bot kapatılıyor.`);
    if (!webhookUrl) bot.stop(signal);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Başlatma hatası:', error.message);
    process.exit(1);
  });
}

module.exports = { createApp, createBot, sendVipMessage, texts };
