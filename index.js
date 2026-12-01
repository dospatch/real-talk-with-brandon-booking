// Render web-service health endpoint plus the Discord bot entry point.
// Render supplies PORT; the fallback supports local development.
require('dotenv').config();

const http = require('node:http');

const PORT = Number(process.env.PORT) || 10000;

const crypto = require('node:crypto');

async function readJsonBody(req, maxBytes = 16000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function secretMatches(received, expected) {
  if (!received || !expected) return false;
  const a = Buffer.from(String(received));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/';
  } catch {
    pathname = '/';
  }

  if ((pathname === '/health' || pathname === '/') && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      service: 'Real Talk with Brandon Discord Bot',
      status: 'ok',
      timestamp: new Date().toISOString()
    }));
    return;
  }

  if (pathname === '/calendar-webhook' && req.method === 'POST') {
    const expectedSecret = process.env.CALENDAR_WEBHOOK_SECRET || '';
    const receivedSecret = req.headers['x-calendar-webhook-secret'] || '';
    const channelId = process.env.BOOKING_NOTIFICATION_CHANNEL_ID || process.env.STAFF_LOG_CHANNEL_ID || '';
    const token = process.env.DISCORD_TOKEN || process.env.DISCORD_BOT_TOKEN || '';

    if (!secretMatches(receivedSecret, expectedSecret)) {
      res.writeHead(401, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    if (!channelId || !token) {
      res.writeHead(503, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Discord notification settings are not configured' }));
      return;
    }

    try {
      const event = await readJsonBody(req);
      const title = String(event.title || 'New interview booking').slice(0, 240);
      const start = String(event.start || 'Time not provided').slice(0, 100);
      const end = String(event.end || '').slice(0, 100);
      const description = String(event.description || '').slice(0, 1000);
      const fields = [{ name: 'Interview time', value: end ? start + ' – ' + end : start, inline: false }];
      if (description) fields.push({ name: 'Booking details', value: description, inline: false });
      const discordResponse = await fetch('https://discord.com/api/v10/channels/' + encodeURIComponent(channelId) + '/messages', {
        method: 'POST',
        headers: {
          Authorization: 'Bot ' + token,
          'Content-Type': 'application/json',
          'User-Agent': 'Real-Talk-with-Brandon-Calendar-Notifier'
        },
        body: JSON.stringify({
          embeds: [{
            title: '📅 New Real Talk with Brandon Booking',
            description: '**' + title.replace(/\*/g, '') + '**',
            color: 0xD4AF37,
            fields,
            footer: { text: 'Automatically posted from the interview calendar' },
            timestamp: new Date().toISOString()
          }]
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!discordResponse.ok) {
        const detail = (await discordResponse.text()).slice(0, 500);
        throw new Error('Discord API returned ' + discordResponse.status + ': ' + detail);
      }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, posted: true }));
    } catch (error) {
      console.error('Calendar webhook failed:', error?.message || error);
      res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Could not post calendar booking to Discord' }));
    }
    return;
  }

  res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Not found', path: pathname }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Health server listening on port ${PORT}`);
});

// Keep the existing bot implementation in its original location.
require('./discord-bot/src/index.js');
