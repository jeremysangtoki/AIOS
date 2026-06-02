import { readFileSync } from 'fs';
import { basename } from 'path';

/** Send a plain text message to your phone via Telegram. */
export async function sendToPhone(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.warn(`[telegram] Not configured — logging to console:\n${text}`);
    return;
  }
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: 'Markdown' }),
  });
}

/** Send a file (document) to your phone via Telegram, with an optional caption. */
export async function sendFileToPhone(filePath: string, caption?: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.warn(`[telegram] Not configured — skipping file send: ${filePath}`);
    return;
  }
  const buffer = readFileSync(filePath);
  const fileName = basename(filePath);

  const form = new FormData();
  form.append('chat_id', chat);
  form.append('document', new Blob([buffer]), fileName);
  if (caption) form.append('caption', caption);

  await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: 'POST',
    body: form,
  });
}

/**
 * Send an alert message to your phone. Falls back to console logging
 * when Telegram is not yet configured, so scripts never crash before setup.
 */
export async function telegramAlert(message: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.warn(`[telegram] Not configured — logging alert to console:\n${message}`);
    return;
  }
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: message, parse_mode: 'Markdown' }),
  });
}
