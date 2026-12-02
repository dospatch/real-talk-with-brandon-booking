// Render health endpoint, secure calendar webhook receiver, and Discord bot entry point.
require('dotenv').config();

const http = require('node:http');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 10000;
const MAX_BODY_BYTES = 1024 * 1024;
const CALENDAR_WEBHOOK_SECRET = String(process.env.CALENDAR_WEBHOOK_SECRET || '');
const BOOKING_NOTIFICATION_CHANNEL_ID = String(process.env.BOOKING_NOTIFICATION_CHANNEL_ID || '');
const DISCORD_TOKEN = process.env.DISCORD_TOKEN || process.env.DISCORD_BOT_TOKEN || '';

function json(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function safeSecretMatch(received, expected) {
  if (!received || !expected) return false;
  const a = Buffer.from(String(received));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
      const error = new Error('Request body too large');
      error.statusCode = 413;
      throw error;
    }
  }
  try { return JSON.parse(body || '{}'); }
  catch {
    const error = new Error('Invalid JSON body');
    error.statusCode = 400;
    throw error;
  }
}

async function postBookingToDiscord(event) {
  if (!DISCORD_TOKEN || !BOOKING_NOTIFICATION_CHANNEL_ID) {
    throw new Error('Discord bot token or BOOKING_NOTIFICATION_CHANNEL_ID is not configured');
  }
  const title = String(event.summary || event.title || 'New interview booking').slice(0, 240);
  const start = event.start?.dateTime || event.start?.date || event.start || event.startTime || 'Time not provided';
  const end = event.end?.dateTime || event.end?.date || event.end || event.endTime || '';
  const eventId = String(event.eventId || event.id || '').slice(0, 200);
  const eventUrl = String(event.htmlLink || event.url || '').trim();
  const description = [
    '**New Real Talk with Brandon booking**',
    '',
    '**Guest / event:** ' + title,
    '**Start:** ' + String(start).slice(0, 200),
    end ? '**End:** ' + String(end).slice(0, 200) : '',
    eventId ? '**Calendar event ID:** ' + eventId : '',
    eventUrl.startsWith('https://') ? '**Calendar event:** ' + eventUrl : '',
    '',
    'Booking confirmation was received by the calendar.'
  ].filter(Boolean).join('\n');

  const response = await fetch('https://discord.com/api/v10/channels/' + encodeURIComponent(BOOKING_NOTIFICATION_CHANNEL_ID) + '/messages', {
    method: 'POST',
    headers: {
      Authorization: 'Bot ' + DISCORD_TOKEN,
      'Content-Type': 'application/json',
      'User-Agent': 'Real-Talk-with-Brandon-Calendar-Webhook'
    },
    body: JSON.stringify({ content: description, allowed_mentions: { parse: [] } }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error('Discord API returned HTTP ' + response.status + ': ' + detail.slice(0, 300));
  }
  return await response.json();
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/';
  } catch { pathname = '/'; }

  if ((pathname === '/health' || pathname === '/') && req.method === 'GET') {
    return json(res, 200, {
      service: 'Real Talk with Brandon Discord Bot',
      status: 'ok',
      calendarWebhook: Boolean(CALENDAR_WEBHOOK_SECRET && BOOKING_NOTIFICATION_CHANNEL_ID),
      websiteChangelog: Boolean(process.env.GITHUB_TOKEN),
      timestamp: new Date().toISOString()
    });
  }

  if (pathname === '/calendar-webhook' && req.method === 'POST') {
    if (!CALENDAR_WEBHOOK_SECRET) return json(res, 503, { error: 'Calendar webhook secret is not configured' });
    const supplied = req.headers['x-calendar-webhook-secret'] || req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!safeSecretMatch(supplied, CALENDAR_WEBHOOK_SECRET)) return json(res, 401, { error: 'Unauthorized' });
    try {
      const event = await readJson(req);
      if (!event || typeof event !== 'object' || Array.isArray(event)) return json(res, 400, { error: 'Expected a calendar event object' });
      const message = await postBookingToDiscord(event);
      return json(res, 200, { ok: true, posted: true, messageId: message.id });
    } catch (error) {
      console.error('Calendar webhook failed:', error?.message || error);
      return json(res, error.statusCode || 502, { error: error.message || 'Calendar notification failed' });
    }
  }

  return json(res, 404, { error: 'Not found', path: pathname });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Health and calendar webhook server listening on port ' + PORT);
});

// Keep the Discord Gateway bot in its original location.
require('./discord-bot/src/index.js');
