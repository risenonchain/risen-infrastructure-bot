require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");

// =============================
// ENV VALIDATION
// =============================
if (!process.env.BOT_TOKEN) {
  console.error("❌ BOT_TOKEN is missing in environment variables.");
  process.exit(1);
}

// =============================
// BOT INITIALIZATION (POLLING - STABLE MODE)
// =============================
const bot = new TelegramBot(process.env.BOT_TOKEN, {
  polling: {
    interval: 300,
    autoStart: true,
  },
});

console.log("🚀 RISEN Bot Running in Production Mode...");

// =============================
// GLOBAL ERROR HANDLERS (CRITICAL FOR RAILWAY)
// =============================
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

// =============================
// CONFIG
// =============================
const CONTRACT_ADDRESS = "0x4052fba357d000c74e1e90222a3894b083993a6d";
const PANCAKE_LINK = `https://pancakeswap.finance/swap?outputCurrency=${CONTRACT_ADDRESS}`;
const CHART_LINK = "https://dexscreener.com/bsc/0x7d8771ef1a3b686ec8223f51cbdc46a0f3b202a6";
const WEBSITE_LINK = "https://risenonchain.net";
const LITEPAPER_LINK = "https://risenonchain.net/litepaper";

// =============================
// HOME TEXT
// =============================
const HOME_TEXT = `RISEN Infrastructure Panel

<b>⭐ CORE UTILITIES</b>
<b>🌉 Memecoin Coin Bridge</b> — structured cross-asset movement
<b>🧹 Dust Sweeper</b> — consolidate fragmented balances

<i>Structure over spectacle.</i>

Select an option below:`;

// =============================
// KEYBOARDS
// =============================
const mainMenu = {
  reply_markup: {
    inline_keyboard: [
      [{ text: "✨ 🌉 Memecoin Coin Bridge", callback_data: "bridge" }],
      [{ text: "⚡ 🧹 Dust Sweeper", callback_data: "dust" }],

      [
        { text: "🟢 Buy $RSN", url: PANCAKE_LINK },
        { text: "📈 View Chart", url: CHART_LINK },
      ],
      [
        { text: "📊 Token Status", callback_data: "status" },
        { text: "💧 Liquidity", callback_data: "liquidity" },
      ],
      [
        { text: "🧱 Contract", callback_data: "contract" },
        { text: "📄 Litepaper", url: LITEPAPER_LINK },
      ],
      [
        { text: "🌐 Website", url: WEBSITE_LINK },
        { text: "ℹ️ About RISEN", callback_data: "about" },
      ],
    ],
  },
};

const backMenu = {
  reply_markup: {
    inline_keyboard: [[{ text: "⬅ Back to Menu", callback_data: "menu" }]],
  },
};

// =============================
// SAFE EDIT FUNCTION
// =============================
async function editOrSend(chatId, messageId, text, keyboard) {
  try {
    await bot.editMessageText(text, {
      chat_id: chatId,
      message_id: messageId,
      parse_mode: "HTML",
      ...keyboard,
      disable_web_page_preview: true,
    });
  } catch (err) {
    await bot.sendMessage(chatId, text, {
      parse_mode: "HTML",
      ...keyboard,
      disable_web_page_preview: true,
    });
  }
}

// =============================
// START COMMAND
// =============================
bot.onText(/^\/start$/, async (msg) => {
  try {
    await bot.sendMessage(msg.chat.id, HOME_TEXT, {
      parse_mode: "HTML",
      ...mainMenu,
      disable_web_page_preview: true,
    });
  } catch (err) {
    console.error("Start command error:", err);
  }
});

// =============================
// CALLBACK HANDLER
// =============================
bot.on("callback_query", async (query) => {
  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;

  let text = null;
  let keyboard = backMenu;

  switch (query.data) {
    case "status":
      text = `📊 <b>Token Status</b>

<b>Token:</b> $RSN
<b>Supply:</b> 1,000,000,000 (Fixed)
<b>Tax:</b> 3% Buy / 3% Sell
<b>Anti-Whale:</b> Active
<b>Max Tx:</b> 1%
<b>Max Wallet:</b> 1%

<i>Structure over spectacle.</i>`;
      break;

    case "liquidity":
      text = `💧 <b>Liquidity Infrastructure</b>

Liquidity is reinforced structurally — not promotional.

Live metrics will be available after launch.`;
      break;

    case "contract":
      text = `🧱 <b>Official Contract</b>

<code>${CONTRACT_ADDRESS}</code>

Always verify the contract before trading.`;
      break;

    case "bridge":
      text = `🌉 <b>Memecoin Coin Bridge</b>

Bridge utility is under structured development.

• Non-custodial integration  
• Security-first architecture  

<i>Stay aligned.</i>`;
      break;

    case "dust":
      text = `🧹 <b>Dust Sweeper</b>

Analyze fragmented balances across chains.

• Non-custodial  
• Signature-based verification  
• No private keys stored  

<i>Phase 2 deployment.</i>`;
      break;

    case "about":
      text = `ℹ️ <b>About RISEN</b>

RISEN is a structured digital asset engineered for durability and disciplined growth.

• Fixed Supply  
• Controlled Friction  
• Liquidity Reinforcement  
• Transparent Allocation  

<i>Belief earned over time.</i>`;
      break;

    case "menu":
      text = HOME_TEXT;
      keyboard = mainMenu;
      break;

    default:
      await bot.answerCallbackQuery(query.id);
      return;
  }

  try {
    await editOrSend(chatId, messageId, text, keyboard);
    await bot.answerCallbackQuery(query.id);
  } catch (err) {
    console.error("Callback error:", err);
  }
});
