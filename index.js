require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const https = require("https");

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
const CONTRACT_ADDRESS = "0xfAae1faAdC569895162c5584ffBCA845f4147777";
const PANCAKE_LINK = `https://pancakeswap.finance/swap?outputCurrency=${CONTRACT_ADDRESS}`;
const CHART_LINK = `https://dexscreener.com/bsc/${CONTRACT_ADDRESS}`;
const WEBSITE_LINK = "https://risenonchain.net";
const litpaperLink = "https://risenonchain.net/litepaper";
const LITEPAPER_LINK = litpaperLink;
const GUARDIAN_API_BASE = process.env.GUARDIAN_API_BASE || "https://risen-rush-backend.onrender.com";

// =============================
// HOME TEXT
// =============================
const HOME_TEXT = `🛡️ <b>RISEN Infrastructure Panel v2.0</b>

<b>⭐ CORE UTILITIES</b>
<b>🛡️ RISEN Guardian</b> — multichain security intelligence
<b>🌉 Neural Bridge</b> — structured cross-asset movement
<b>🧹 Dust Sweeper</b> — consolidate fragmented balances
<b>⚡ Secure Swap</b> — protected on-chain trading

<i>Intelligence over impulse.</i>

Select an option below:`;

// =============================
// KEYBOARDS
// =============================
const mainMenu = {
  reply_markup: {
    inline_keyboard: [
      [{ text: "🛡️ RISEN Guardian Scan", callback_data: "guardian" }],
      [{ text: "🧠 AI Market Intelligence", callback_data: "ai_market" }],
      [{ text: "⚡ Neural Bridge", callback_data: "bridge" }, { text: "🧹 Dust Sweeper", callback_data: "dust" }],
      [{ text: "🔄 Secure Swap", callback_data: "swap" }],
      [
        { text: "📊 Token Status", callback_data: "status" },
        { text: "📈 View Chart", url: CHART_LINK },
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
// BOT UTILS
// =============================
function backendRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${GUARDIAN_API_BASE}${path}`);
    const options = {
      method: method,
      headers: {
        "X-Bot-Secret": process.env.BOT_TOKEN,
        "Content-Type": "application/json"
      }
    };

    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (res.statusCode >= 400) reject(new Error(result.detail || "Request failed"));
          else resolve(result);
        } catch (e) { reject(new Error("Invalid server response")); }
      });
    });

    req.on('error', (err) => reject(err));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// =============================
// LINK COMMAND
// =============================
bot.onText(/\/link (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const email = match[1].trim();

  try {
    await backendRequest("POST", `/bot/link?chat_id=${chatId}&email=${email}`);
    bot.sendMessage(chatId, `✅ <b>Account Linked Successfully!</b>\nLinked to: <code>${email}</code>\n\nYou can now access <b>Secure Swap</b> and <b>Wallet Intelligence</b>.`, { parse_mode: "HTML" });
  } catch (err) {
    bot.sendMessage(chatId, `❌ <b>Linking Failed:</b> ${err.message}`, { parse_mode: "HTML" });
  }
});

// =============================
// WALLET COMMAND
// =============================
bot.onText(/\/wallet/, async (msg) => {
  const chatId = msg.chat.id;

  try {
    const response = await backendRequest("GET", `/bot/wallet/${chatId}`);

    if (response.status === "empty") {
      const text = `🛡️ <b>Secure Wallet Node</b>\n\nNo trading wallet detected for this account.\n\nTo generate a non-custodial wallet, use:\n<code>/create_wallet [YOUR_PIN]</code>\n\n<i>⚠️ Use at least 4 digits. Private keys are encrypted using this PIN + System Secret.</i>`;
      bot.sendMessage(chatId, text, { parse_mode: "HTML" });
    } else {
      let portfolioText = "";
      if (response.portfolio && response.portfolio.length > 0) {
        portfolioText = `\n\n<b>📦 Portfolio Assets:</b>\n` +
          response.portfolio.map(p => `• ${p.name}: <b>${p.balance.toFixed(2)} ${p.symbol}</b>`).join('\n');
      }

      const text = `🛡️ <b>Secure Wallet Node</b>

<b>Address:</b> <code>${response.address}</code>
<b>Network:</b> ${response.network.toUpperCase()}
<b>Balance:</b> 💰 <b>${response.balance_bnb.toFixed(4)} BNB</b>${portfolioText}

<i>All keys are stored in the RISEN Shielded Layer.</i>`;
      bot.sendMessage(chatId, text, { parse_mode: "HTML" });
    }
  } catch (err) {
    bot.sendMessage(chatId, `❌ <b>Wallet Error:</b> ${err.message}`, { parse_mode: "HTML" });
  }
});

// =============================
// CREATE WALLET COMMAND
// =============================
bot.onText(/\/create_wallet (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const pin = match[1].trim();

  // Delete the PIN message immediately for security
  bot.deleteMessage(chatId, msg.message_id).catch(() => {});

  try {
    const response = await backendRequest("POST", `/bot/wallet/create?chat_id=${chatId}&pin=${pin}`);
    bot.sendMessage(chatId, `✅ <b>Wallet Generated!</b>\nAddress: <code>${response.address}</code>\n\nYour private key is now encrypted in the Shielded Layer. <b>Do not forget your PIN.</b>`, { parse_mode: "HTML" });
  } catch (err) {
    bot.sendMessage(chatId, `❌ <b>Generation Failed:</b> ${err.message}`, { parse_mode: "HTML" });
  }
});

// =============================
// BUY COMMAND
// =============================
bot.onText(/\/buy (\w+) (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const amount = match[1];
  const address = match[2].trim();

  // 1. Audit First
  const statusMsg = await bot.sendMessage(chatId, `🔍 <b>Auditing Target...</b>`, { parse_mode: "HTML" });

  try {
    const scan = await backendRequest("GET", `/guardian/scan/${address}?network=bsc`);
    const safetyScore = 100 - (scan.risk_score || 0);

    if (scan.is_honeypot || safetyScore < 30) {
      return bot.editMessageText(`🚨 <b>TRADE ABORTED: HIGH RISK</b>\n\nSafety Score: <b>${safetyScore}/100</b>\nHoneypot: <b>${scan.is_honeypot ? "YES" : "NO"}</b>\n\nGuardian has blocked this trade to protect your capital.`, {
        chat_id: chatId,
        message_id: statusMsg.message_id,
        parse_mode: "HTML"
      });
    }

    bot.editMessageText(`✅ <b>Audit Passed.</b> Safety Score: <b>${safetyScore}/100</b>\n\nTo confirm purchase of <b>${amount} BNB</b> worth of this token, please enter your <b>PIN</b>:`, {
        chat_id: chatId,
        message_id: statusMsg.message_id,
        parse_mode: "HTML"
    });

    // Listen for next message (PIN)
    const pinListener = async (pinMsg) => {
      if (pinMsg.chat.id === chatId && pinMsg.text && pinMsg.text.length >= 4 && !isNaN(pinMsg.text)) {
        bot.removeListener("message", pinListener);
        bot.deleteMessage(chatId, pinMsg.message_id).catch(() => {});

        await bot.sendMessage(chatId, `⚡ <b>Transmitting Trade to Shielded Layer...</b>`, { parse_mode: "HTML" });

        try {
          const trade = await backendRequest("POST", `/bot/trade/buy?chat_id=${chatId}&pin=${pinMsg.text}&token_address=${address}&amount_bnb=${amount}`);
          bot.sendMessage(chatId, `🚀 <b>Trade Executed!</b>\n\nTransaction Hash: <a href="https://bscscan.com/tx/${trade.tx_hash}">${trade.tx_hash}</a>`, { parse_mode: "HTML" });
        } catch (err) {
          bot.sendMessage(chatId, `❌ <b>Execution Error:</b> ${err.message}`, { parse_mode: "HTML" });
        }
      }
    };
    bot.on("message", pinListener);

    // Auto-remove listener after 60 seconds to prevent leaks
    setTimeout(() => bot.removeListener("message", pinListener), 60000);

  } catch (err) {
    bot.editMessageText(`❌ <b>Audit Error:</b> ${err.message}`, {
      chat_id: chatId,
      message_id: statusMsg.message_id,
      parse_mode: "HTML"
    });
  }
});

// =============================
// SELL COMMAND
// =============================
bot.onText(/\/sell (\w+) (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const percentage = match[1]; // e.g. 50, 100
  const address = match[2].trim();

  bot.sendMessage(chatId, `📉 <b>Selling ${percentage}% of holdings...</b>\nPlease enter your <b>PIN</b> to authorize:`, { parse_mode: "HTML" });

  const sellListener = async (pinMsg) => {
    if (pinMsg.chat.id === chatId && pinMsg.text && pinMsg.text.length >= 4 && !isNaN(pinMsg.text)) {
      bot.removeListener("message", sellListener);
      bot.deleteMessage(chatId, pinMsg.message_id).catch(() => {});

      await bot.sendMessage(chatId, `⚡ <b>Executing Liquidation...</b>`, { parse_mode: "HTML" });

      try {
        const trade = await backendRequest("POST", `/bot/trade/sell?chat_id=${chatId}&pin=${pinMsg.text}&token_address=${address}&percentage=${percentage}`);
        bot.sendMessage(chatId, `✅ <b>Sell Executed!</b>\n\nTransaction Hash: <a href="https://bscscan.com/tx/${trade.tx_hash}">${trade.tx_hash}</a>`, { parse_mode: "HTML" });
      } catch (err) {
        bot.sendMessage(chatId, `❌ <b>Liquidation Error:</b> ${err.message}`, { parse_mode: "HTML" });
      }
    }
  };
  bot.on("message", sellListener);
  setTimeout(() => bot.removeListener("message", sellListener), 60000);
});

// =============================
// SCAN COMMAND
// =============================
bot.onText(/\/scan (\w+) (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const network = match[1].toLowerCase();
  const address = match[2].trim();

  const statusMsg = await bot.sendMessage(chatId, `🔍 <b>Consulting Guardian Intelligence...</b>\nNetwork: <code>${network.toUpperCase()}</code>\nTarget: <code>${address}</code>`, { parse_mode: "HTML" });

  const url = `${GUARDIAN_API_BASE}/guardian/scan/${address}?network=${network}`;

  https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        if (res.statusCode !== 200) throw new Error(result.detail || "Scan failed");

        const safetyScore = 100 - (result.risk_score || 0);
        const riskEmoji = safetyScore > 80 ? "✅" : safetyScore > 50 ? "⚠️" : "🚨";

        const report = `🛡️ <b>Guardian Security Report</b>

<b>Network:</b> ${network.toUpperCase()}
<b>Safety Score:</b> ${riskEmoji} <b>${safetyScore}/100</b>
<b>Honeypot:</b> ${result.is_honeypot ? "🚫 DETECTED" : "✅ CLEAN"}
<b>Buy Tax:</b> ${result.buy_tax}%
<b>Sell Tax:</b> ${result.sell_tax}%

<b>Verdict:</b> ${safetyScore > 80 ? "Relatively Safe" : safetyScore > 40 ? "Proceed with Caution" : "HIGH DANGER"}`;

        const scanMenu = {
          reply_markup: {
            inline_keyboard: [
              [{ text: "🧠 Get AI Verdict (Elite)", callback_data: `ai_verdict_${result.id}` }],
              [{ text: "⬅ Back to Menu", callback_data: "menu" }]
            ]
          }
        };

        bot.editMessageText(report, {
          chat_id: chatId,
          message_id: statusMsg.message_id,
          parse_mode: "HTML",
          ...scanMenu
        });
      } catch (err) {
        bot.editMessageText(`❌ <b>Intelligence Error:</b> ${err.message}`, {
          chat_id: chatId,
          message_id: statusMsg.message_id,
          parse_mode: "HTML"
        });
      }
    });
  }).on("error", (err) => {
    bot.editMessageText(`❌ <b>Uplink Interrupted:</b> ${err.message}`, {
      chat_id: chatId,
      message_id: statusMsg.message_id,
      parse_mode: "HTML"
    });
  });
});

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
<b>Contract:</b> <code>${CONTRACT_ADDRESS}</code>
<b>Tax:</b> 3% Buy / 3% Sell
<b>Total Supply:</b> 1,000,000,000
<b>Ecosystem Sync:</b> Active

<i>Ecosystem nodes fully operational.</i>`;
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

    case "guardian":
      text = `🛡️ <b>RISEN Guardian Intelligence</b>

Execute real-time multichain security scans.

• Honeypot Detection
• Tax Analysis
• Proxy Verification

To scan, use command:
<code>/scan [network] [address]</code>

Supported: <code>bsc, eth, polygon, base, arbitrum</code>`;
      break;

    case "swap":
      text = `🔄 <b>Secure Swap Protocol</b>

Execute protected trades directly via Telegram.

1. Link your account: <code>/link [email]</code>
2. Access wallet: <code>/wallet</code>
3. Buy: <code>/buy [amount_bnb] [address]</code>
4. Sell: <code>/sell [percentage] [address]</code>

• Fee-on-Transfer Support
• Anti-MEV Protection
• Low Slippage Optimization

<i>Trading nodes operational.</i>`;
      break;

    case "ai_market":
      text = `🧠 <b>RISEN AI Market Intelligence</b>

I am scanning the neural matrix for market shifts...

<b>🔥 Current Narrative:</b> High-Fidelity Infrastructure
<b>📊 Smart Money:</b> Accumulating $RSN Clusters
<b>🛡️ Risk Profile:</b> Low (Structural Strength)

<i>"The transition from impulse to structure is the only sustainable path."</i>

Select a target to analyze:
/scan bsc [address]`;
      break;

    default:
      if (query.data && query.data.startsWith("ai_verdict_")) {
        const scanId = query.data.replace("ai_verdict_", "");
        try {
          const res = await backendRequest("GET", `/guardian/scan/${scanId}/explain`);
          text = `🧠 <b>Guardian AI Verdict</b>\n\n${res.explanation}\n\n<i>Synchronized with Neural Hub V2.1</i>`;
        } catch (err) {
          text = `❌ <b>AI Access Denied:</b> ${err.message}`;
        }
      } else {
        await bot.answerCallbackQuery(query.id);
        return;
      }
      break;
  }

  try {
    await editOrSend(chatId, messageId, text, keyboard);
    await bot.answerCallbackQuery(query.id);
  } catch (err) {
    console.error("Callback error:", err);
  }
});
