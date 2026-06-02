// Telegram webhook server — deployed to Render for always-on phone access to your AI OS.
// Handles: natural language questions and commands (via Claude agent), plus /decide decision capture.
// Usage from phone: ask anything in plain English, or "/decide <your decision>".

import http from 'http';
import '../utils/client.ts';
import { handleChat } from './chat-handler.ts';

const TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? '';
const ALLOWED_CHAT_ID = parseInt(process.env.TELEGRAM_CHAT_ID ?? '0', 10);
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET ?? '';
const PORT = parseInt(process.env.PORT ?? '3000', 10);

if (!TOKEN || !WEBHOOK_SECRET) {
  console.error('TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET must be set');
  process.exit(1);
}

async function sendReply(chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
  });
}

function stripDecidePrefix(text: string): string {
  return text.replace(/^\/decide\s+/i, '').trim();
}

const server = http.createServer(async (req, res) => {
  // Health check — used by the keep-alive workflow to prevent cold starts
  if ((req.method === 'GET' || req.method === 'HEAD') && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }

  if (req.method === 'POST' && req.url === `/webhook/${WEBHOOK_SECRET}`) {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);

    let body: any;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      res.writeHead(400).end('bad json');
      return;
    }

    const msg = body?.message;
    if (msg?.chat?.id) {
      const chatId: number = msg.chat.id;

      // Security: only respond to the owner's chat ID
      if (ALLOWED_CHAT_ID && chatId !== ALLOWED_CHAT_ID) {
        console.warn(`Ignored message from unknown chat: ${chatId}`);
        res.writeHead(200).end('ok');
        return;
      }

      if (msg.text) {
        const rawText = msg.text as string;

        try {
          // "/decide <question>" — log a decision directly
          if (rawText.startsWith('/decide ')) {
            const text = stripDecidePrefix(rawText);
            if (text.length > 0) {
              const { logDecision } = await import('../decisions/log-decision.ts');
              const result = await logDecision({
                question: text,
                source: 'telegram-capture',
                status: 'logged',
                tags: ['telegram-direct'],
              });
              await sendReply(chatId, `✅ Decision logged (\`${result.id.slice(0, 8)}…\`). Review in 30 days.`);
              res.writeHead(200).end('ok');
              return;
            }
          }

          // Everything else: plain English → Claude agent with tool use.
          // Respond to Telegram immediately so the webhook doesn't time out on a cold start.
          res.writeHead(200).end('ok');
          sendReply(chatId, '...').catch(() => {});
          handleChat(rawText)
            .then(reply => sendReply(chatId, reply))
            .catch(err => sendReply(chatId, `❌ Error: ${err.message}`));
          return;
        } catch (err: any) {
          console.error('Handler error:', err.message);
          await sendReply(chatId, `❌ Error: ${err.message}`);
        }
      }
    }

    res.writeHead(200).end('ok');
    return;
  }

  res.writeHead(404).end();
});

server.listen(PORT, () => {
  console.log(`Telegram webhook server on port ${PORT}`);
});
