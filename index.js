// ANKA SANAL NUMARA BOT — Node.js 22+, Telegraf, Express
'use strict';

const express = require('express');
const { Telegraf, Markup } = require('telegraf');

const SITE_URL = 'https://ankasms.site/';
const CHANNEL_URL = 'https://t.me/+yvZISxFzfp5hY2Zk';
const ADMIN_URL = 'https://t.me/SONPATRONN';
const CHANNEL_USERNAME = '@SANALNUMARASATISI';

const texts = {
  welcome: '🖤 <b>ANKA SMS</b>\n✨ Sanal numara alışverişinin güvenilir adresi\n\nDevam etmek için Telegram kanalımıza katılın ve üyeliğinizi doğrulayın.',
  join: '🔒 <b>Kanal üyeliği gerekli</b>\n\nAna menüyü açabilmek için önce @SANALNUMARASATISI kanalımıza katılın. Katıldıktan sonra aşağıdaki kontrol düğmesine dokunun.',
  notMember: '⚠️ Kanal üyeliğiniz doğrulanamadı. Kanala katıldıktan sonra tekrar deneyin.',
  checkError: '❌ Üyelik şu anda kontrol edilemiyor. Lütfen biraz sonra tekrar deneyin.',
  menu: '🖤 <b>ANKA SMS | VIP MENÜ</b>\n━━━━━━━━━━━━━━\n✨ Size nasıl yardımcı olabiliriz?',
  help: 'ℹ️ <b>Yardım</b>\n\n• Sanal numara satın almak için satış sitemizi ziyaret edin.\n• Destek için yöneticiye yazın.\n• Menüye dönmek için /menu komutunu kullanın.\n• Telegram kimliğinizi görmek için /id komutunu kullanın.',
};

function membershipKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.url('📢 KANALA KATIL', CHANNEL_URL)],
    [Markup.button.callback('✅ ÜYELİĞİMİ KONTROL ET', 'check_membership')],
  ]);
}

function mainMenuKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.url('🛒 SANAL NUMARA SATIN AL', SITE_URL)],
    [Markup.button.url('🌐 SATIŞ SİTEMİZ', SITE_URL)],
    [Markup.button.url('👨‍💻 YÖNETİCİYE ULAŞ', ADMIN_URL)],
    [Markup.button.url('📢 TELEGRAM KANALIMIZ', CHANNEL_URL)],
    [Markup.button.callback('↩️ Geri dön', 'show_membership')],
  ]);
}

function isMemberStatus(member) {
  if (!member) return false;
  if (['creator', 'administrator', 'member'].includes(member.status)) return true;
  return member.status === 'restricted' && member.is_member === true;
}

function createBot(token, options = {}) {
  const bot = new Telegraf(token);
  const channelId = options.channelId || CHANNEL_USERNAME;
  const adminUsername = (options.adminUsername || 'SONPATRONN').replace(/^@/, '').toLowerCase();
  const stats = { starts: 0, uniqueUsers: new Set() };

  async function hasMembership(userId) {
    // Fail closed: API errors must never grant access.
    try {
      return isMemberStatus(await bot.telegram.getChatMember(channelId, userId));
    } catch (error) {
      console.error('Kanal üyeliği kontrol hatası:', error.message);
      return null;
    }
  }

  async function showMembership(ctx, isWelcome = false) {
    await ctx.reply(isWelcome ? texts.welcome : texts.join, {
      parse_mode: 'HTML', ...membershipKeyboard(),
    });
  }

  async function showMenu(ctx) {
    await ctx.reply(texts.menu, { parse_mode: 'HTML', ...mainMenuKeyboard() });
  }

  async function requireMembership(ctx) {
    const result = await hasMembership(ctx.from.id);
    if (result === true) return true;
    if (result === null) {
      await ctx.reply(texts.checkError, membershipKeyboard());
    } else {
      await ctx.reply(texts.notMember, membershipKeyboard());
    }
    return false;
  }

  bot.start(async (ctx) => {
    stats.starts += 1;
    stats.uniqueUsers.add(ctx.from.id);
    const member = await hasMembership(ctx.from.id);
    if (member === true) return showMenu(ctx);
    await showMembership(ctx, true);
    if (member === null) await ctx.reply(texts.checkError, membershipKeyboard());
  });

  bot.command('menu', async (ctx) => {
    if (await requireMembership(ctx)) await showMenu(ctx);
  });

  bot.command('help', async (ctx) => {
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🏠 ANA MENÜ', 'show_menu')],
      [Markup.button.callback('↩️ Geri dön', 'show_membership')],
    ]);
    await ctx.reply(texts.help, { parse_mode: 'HTML', ...keyboard });
  });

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

  bot.action('check_membership', async (ctx) => {
    await ctx.answerCbQuery();
    const member = await hasMembership(ctx.from.id);
    if (member === true) return showMenu(ctx);
    if (member === null) return ctx.reply(texts.checkError, membershipKeyboard());
    return ctx.reply(texts.notMember, membershipKeyboard());
  });

  bot.action('show_menu', async (ctx) => {
    await ctx.answerCbQuery();
    if (await requireMembership(ctx)) await showMenu(ctx);
  });

  bot.action('show_membership', async (ctx) => {
    await ctx.answerCbQuery();
    return showMembership(ctx);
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
  const channelId = process.env.CHANNEL_ID || CHANNEL_USERNAME;
  const { bot } = createBot(token, { channelId, adminUsername: process.env.ADMIN_USERNAME });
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

module.exports = { createApp, createBot, isMemberStatus, texts };
