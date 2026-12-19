import { captureException } from "@/lib/monitoring/logger";

const TELEGRAM_API_BASE = "https://api.telegram.org";

export interface TelegramInlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  inlineKeyboard?: TelegramInlineButton[][]
): Promise<boolean> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") return false;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return false;

  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: text.slice(0, 3900),
      disable_web_page_preview: true,
    };
    if (inlineKeyboard && inlineKeyboard.length > 0) {
      payload.reply_markup = { inline_keyboard: inlineKeyboard };
    }

    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (err) {
    captureException(err, { action: "sendTelegramMessage" });
    return false;
  }
}

export async function answerTelegramCallback(callbackQueryId: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !callbackQueryId) return;
  try {
    await fetch(`${TELEGRAM_API_BASE}/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId }),
    });
  } catch {
    // non-fatal
  }
}

export async function sendTelegramAdminAlert(text: string): Promise<boolean> {
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  if (!adminChatId) return false;
  return sendTelegramMessage(adminChatId, text);
}
