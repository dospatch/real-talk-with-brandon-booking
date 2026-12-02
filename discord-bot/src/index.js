require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const {
  Client, GatewayIntentBits, ChannelType, PermissionsBitField,
  EmbedBuilder, Events, REST, Routes
} = require('discord.js');

const { commands } = require('./commands');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SCHEDULES_FILE = path.join(DATA_DIR, 'guest-schedules.json');
const APPLICATIONS_FILE = path.join(DATA_DIR, 'guest-applications.json');
const APPLICATION_STATUSES = ['submitted', 'under_review', 'approved', 'declined', 'interview_scheduled', 'completed'];

function readApplications() {
  try {
    if (!fs.existsSync(APPLICATIONS_FILE)) return [];
    const data = JSON.parse(fs.readFileSync(APPLICATIONS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (error) { console.error('Could not read guest application file:', error); return []; }
}
function writeApplications(applications) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = APPLICATIONS_FILE + '.tmp';
  fs.writeFileSync(tempFile, JSON.stringify(applications, null, 2), 'utf8');
  fs.renameSync(tempFile, APPLICATIONS_FILE);
}
function findApplication(applications, guildId, userId) {
  return applications.find(item => item.guildId === guildId && item.userId === userId);
}
function upsertApplication(guildId, user, status, notes, actorId) {
  const applications = readApplications();
  let item = findApplication(applications, guildId, user.id);
  const now = new Date().toISOString();
  if (!item) { item = { id: guildId + '-' + user.id, guildId, userId: user.id, username: user.tag || user.username || user.id, status, createdAt: now, updatedAt: now, history: [] }; applications.push(item); }
  item.username = user.tag || user.username || user.id; item.status = status; item.updatedAt = now; item.lastUpdatedBy = actorId || null;
  if (notes) item.notes = notes.slice(0, 1000);
  item.history = Array.isArray(item.history) ? item.history : [];
  item.history.push({ status, at: now, by: actorId || null, notes: notes ? notes.slice(0, 1000) : null });
  writeApplications(applications); return item;
}
function applicationStatusLabel(status) {
  return ({ submitted: 'Submitted', under_review: 'Under review', approved: 'Approved', declined: 'Declined', interview_scheduled: 'Interview scheduled', completed: 'Completed' })[status] || status;
}

async function publishWebsiteUpdate({ type, title, details, link, author }) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { published: false, reason: 'GITHUB_TOKEN is not configured on the bot host.' };
  const repository = process.env.GITHUB_REPOSITORY || 'dospatch/real-talk-with-brandon-booking';
  const filePath = 'booking/content/updates.json';
  const apiUrl = `https://api.github.com/repos/${repository}/contents/${filePath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'Real-Talk-with-Brandon-Updates-Bot'
  };
  const existingResponse = await fetch(apiUrl, { headers });
  if (!existingResponse.ok) throw new Error(`GitHub read failed (${existingResponse.status}). Check the token's repository Contents permission.`);
  const existingFile = await existingResponse.json();
  const decoded = Buffer.from(String(existingFile.content || '').replace(/\s/g, ''), 'base64').toString('utf8');
  const items = JSON.parse(decoded);
  if (!Array.isArray(items)) throw new Error('The website updates file is not a JSON array.');
  const item = {
    id: `discord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    title: title.slice(0, 256),
    details: details.slice(0, 3500),
    date: new Date().toISOString().slice(0, 10),
    link: link || '',
    author: String(author || 'Real Talk staff').slice(0, 100)
  };
  items.unshift(item);
  const body = {
    message: `Website update: ${item.title}`,
    content: Buffer.from(JSON.stringify(items, null, 2), 'utf8').toString('base64'),
    sha: existingFile.sha
  };
  // Publish to the configured branch explicitly so the target is never ambiguous.
  body.branch = process.env.GITHUB_BRANCH || 'main';
  const putResponse = await fetch(apiUrl, { method: 'PUT', headers, body: JSON.stringify(body) });
  if (!putResponse.ok) {
    let githubMessage = '';
    try {
      const errorData = await putResponse.json();
      githubMessage = String(errorData.message || '');
      if (Array.isArray(errorData.errors)) {
        githubMessage += ': ' + errorData.errors.map(error => typeof error === 'string' ? error : JSON.stringify(error)).join('; ');
      }
    } catch {}
    const diagnosis = putResponse.status === 403
      ? 'GitHub denied the write. Check Contents: Read and write, repository access, and whether the target branch is protected.'
      : 'GitHub rejected the website update.';
    throw new Error(`GitHub publish failed (${putResponse.status}). ${diagnosis}${githubMessage ? ' GitHub says: ' + githubMessage.slice(0, 500) : ''}`);
  }
  return { published: true, item };
}


function readSchedules() {
  try {
    if (!fs.existsSync(SCHEDULES_FILE)) return [];
    const data = JSON.parse(fs.readFileSync(SCHEDULES_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Could not read guest schedule file:', error);
    return [];
  }
}

function writeSchedules(schedules) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = `${SCHEDULES_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(schedules, null, 2), 'utf8');
  fs.renameSync(tempFile, SCHEDULES_FILE);
}

function formatStoredDateTime(value) {
  return String(value || 'Date/time unavailable');
}

async function runReminderSweep() {
  const schedules = readSchedules();
  let changed = false;
  const now = Date.now();

  for (const item of schedules) {
    if (item.status !== 'scheduled') continue;
    const remaining = Number(item.startsAt) - now;
    if (!Number.isFinite(remaining) || remaining <= 0) {
      if (remaining <= 0) {
        item.status = 'past_due';
        changed = true;
      }
      continue;
    }

    let reminderKey = null;
    let reminderText = '';
    if (remaining <= 15 * 60 * 1000 && !item.reminders?.fifteenMinutes) {
      reminderKey = 'fifteenMinutes';
      reminderText = 'Your Real Talk with Brandon interview is coming up in about 15 minutes.';
    } else if (remaining <= 60 * 60 * 1000 && !item.reminders?.oneHour) {
      reminderKey = 'oneHour';
      reminderText = 'Your Real Talk with Brandon interview is coming up within the next hour.';
    } else if (remaining <= 24 * 60 * 60 * 1000 && !item.reminders?.oneDay) {
      reminderKey = 'oneDay';
      reminderText = 'Your Real Talk with Brandon interview is coming up within the next 24 hours.';
    }

    if (!reminderKey) continue;
    try {
      const user = await client.users.fetch(item.userId);
      await user.send(`${reminderText}\n\nScheduled time (as entered): ${formatStoredDateTime(item.displayDateTime)}\nBooking link: ${BOOKING_URL}`);
      item.reminders = { ...(item.reminders || {}), [reminderKey]: true };
      changed = true;
      console.log(`Sent ${reminderKey} reminder to guest ${item.userId} for schedule ${item.id}.`);
    } catch (error) {
      console.error(`Reminder send failed for guest ${item.userId} (schedule ${item.id}):`, error?.message || error);
    }
  }

  if (changed) writeSchedules(schedules);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Discord may emit a client-level error for expired/deleted interaction messages.
// Handle it explicitly so one stale response cannot crash the whole bot process.
client.on('error', error => {
  console.error('Discord client error handled:', error?.message || error);
});

const APPLICATION_URL = process.env.GUEST_APPLICATION_URL || 'https://real-talk-with-brandon-guest-portal.vercel.app';
const BOOKING_URL = process.env.BOOKING_URL || 'https://calendar.app.google/TbraiQqQtypEeQfx7';
const OWNER_USER_ID = process.env.OWNER_USER_ID || '';
const BOT_VERSION = process.env.BOT_VERSION || require('../package.json').version || 'unknown';
const DEPLOY_COMMIT = (process.env.DEPLOY_COMMIT || process.env.GITHUB_SHA || '').trim();
const GITHUB_REPO = process.env.GITHUB_REPO || 'dospatch/real-talk-with-brandon-booking';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const STARTED_AT = new Date();
const BUILD_ID = DEPLOY_COMMIT ? DEPLOY_COMMIT.slice(0, 7) : 'unknown';

const ROLE_DEFS = [
  { name: 'Network Owner', color: 0xD4AF37, hoist: true },
  { name: 'Network Administrator', color: 0xE74C3C, hoist: true },
  { name: 'Network Team', color: 0x3498DB, hoist: true },
  { name: 'Approved Guest', color: 0x2ECC71, hoist: true },
  { name: 'Past Guest', color: 0x9B59B6, hoist: true },
  { name: 'Guest Applicant', color: 0xF1C40F, hoist: false },
  { name: 'Community Member', color: 0x95A5A6, hoist: false }
];

const CATEGORY_DEFS = [
  { name: '📌 WELCOME & INFO', channels: [
    { name: 'welcome', type: 'text', topic: 'Welcome to The Real Podcast Network — real stories, real voices, real conversations.' },
    { name: 'rules', type: 'text', topic: 'Read the community rules before participating.' },
    { name: 'announcements', type: 'text', topic: 'Official Real Podcast Network announcements.' },
    { name: 'introductions', type: 'text', topic: 'Introduce yourself to the community.' }
  ]},
  { name: '📢 NETWORK UPDATES', channels: [
    { name: 'website-updates', type: 'text', topic: 'Official updates about The Real Podcast Network website and shows.' },
    { name: 'changelog', type: 'text', topic: 'Release notes and changelogs for the website, bot, and community tools.' },
    { name: 'community-news', type: 'text', topic: 'Community news, new features, and important server information.' }
  ]},
  { name: '🎙️ SHOWS & GUESTS', channels: [
    { name: 'guest-information', type: 'text', topic: 'Learn how to apply to be a guest on Real Talk with Brandon.' },
    { name: 'guest-application', type: 'text', topic: 'Use the application link below. Do not post private application details here.' },
    { name: 'application-status', type: 'text', topic: 'General application status guidance. Individual decisions are sent privately.' }
  ]},
  { name: '📅 EPISODES & INTERVIEWS', channels: [
    { name: 'approved-guests', type: 'text', topic: 'Information for approved podcast guests.' },
    { name: 'past-guests', type: 'text', topic: 'Featured guests who have completed an interview.' },
    { name: 'podcast-episodes', type: 'text', topic: 'New episodes, clips, and episode discussions.' }
  ]},
  { name: '💬 COMMUNITY', channels: [
    { name: 'general-chat', type: 'text', topic: 'Friendly community conversation.' },
    { name: 'podcast-discussions', type: 'text', topic: 'Discuss podcast topics and episodes.' },
    { name: 'suggest-a-topic', type: 'text', topic: 'Suggest topics for future conversations.' },
    { name: 'creator-promotions', type: 'text', topic: 'Share your creative work respectfully.' },
    { name: 'Community Voice', type: 'voice' }
  ]},
  { name: '🔒 PRIVATE STAFF', private: true, channels: [
    { name: 'staff-chat', type: 'text', topic: 'Private staff coordination.' },
    { name: 'application-reviews', type: 'text', topic: 'Private application review notes. Do not share outside the authorized team.' },
    { name: 'staff-logs', type: 'text', topic: 'Bot and moderation log channel.' }
  ]}
];

function isOwnerOrAdmin(interaction) {
  if (OWNER_USER_ID && interaction.user.id === OWNER_USER_ID) return true;
  return interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator) ||
    interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild);
}

async function findRole(guild, name) {
  return guild.roles.cache.find(r => r.name === name) || null;
}
async function ensureRole(guild, def) {
  return (await findRole(guild, def.name)) ||
    guild.roles.create({ name: def.name, color: def.color, hoist: def.hoist, reason: 'The Real Podcast Network server setup' });
}
async function privateStaffOverwrites(guild) {
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] }
  ];

  // Explicitly allow the bot's own highest role so an @everyone deny cannot
  // lock the bot out of the private category/channels.
  const botRole = guild.members.me?.roles?.highest;
  const access = [
    PermissionsBitField.Flags.ViewChannel,
    PermissionsBitField.Flags.SendMessages,
    PermissionsBitField.Flags.ReadMessageHistory,
    PermissionsBitField.Flags.ManageChannels
  ];
  if (botRole && botRole.id !== guild.roles.everyone.id) {
    overwrites.push({ id: botRole.id, allow: access });
  }

  for (const name of ['Network Team', 'Network Administrator', 'Network Owner']) {
    const role = await findRole(guild, name);
    if (role) overwrites.push({
      id: role.id,
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ReadMessageHistory
      ]
    });
  }
  return overwrites;
}

async function ensureCategory(guild, name, privateStaff, staffRole) {
  // Only reuse a category if Discord confirms it is accessible in this guild.
  // A stale cached channel ID can cause Discord API error 50001 (Missing Access).
  const cached = guild.channels.cache.find(
    c => c.type === ChannelType.GuildCategory && c.name === name
  );

  if (cached) {
    const verified = await guild.channels.fetch(cached.id).catch(() => null);
    if (verified && verified.guildId === guild.id &&
        verified.type === ChannelType.GuildCategory) {
        if (privateStaff) await verified.permissionOverwrites.set(
          await privateStaffOverwrites(guild),
          'Repair private staff category permissions during setup'
        );
        return verified;
      }
    console.warn(`Ignoring inaccessible/stale category "${name}" (${cached.id}); creating a replacement.`);
  }

  const permissionOverwrites = privateStaff
    ? await privateStaffOverwrites(guild)
    : [];

  return guild.channels.create({
    name,
    type: ChannelType.GuildCategory,
    permissionOverwrites,
    reason: 'The Real Podcast Network server setup'
  });
}

async function ensureChannel(guild, category, def, privateStaff) {
  const type = def.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText;
  let channel = guild.channels.cache.find(c => c.name === def.name && c.parentId === category.id && c.type === type);
  const options = { name: def.name, type, parent: category.id, topic: def.type === 'text' ? def.topic : undefined };

  if (privateStaff) {
    options.permissionOverwrites = await privateStaffOverwrites(guild);
  }

  if (!channel) channel = await guild.channels.create(options);
  else if (privateStaff) await channel.permissionOverwrites.set(
    await privateStaffOverwrites(guild),
    'Repair private staff channel permissions during setup'
  );
  return channel;
}
async function getLatestGithubCommit() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'Real-Talk-with-Brandon-Bot' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/commits/${encodeURIComponent(GITHUB_BRANCH)}`, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
  const data = await response.json();
  return { sha: data.sha, message: (data.commit?.message || 'No commit message').split('\n')[0], date: data.commit?.committer?.date || data.commit?.author?.date || null, url: data.html_url };
}
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}
function deploymentEmbed() {
  return new EmbedBuilder().setColor(0x3498DB).setTitle('The Real Podcast Network — Bot Status')
    .addFields(
      { name: 'Bot', value: '🟢 Online', inline: true },
      { name: 'Version', value: String(BOT_VERSION), inline: true },
      { name: 'Running build', value: BUILD_ID, inline: true },
      { name: 'Uptime', value: formatUptime(Date.now() - STARTED_AT.getTime()), inline: true },
      { name: 'Started at', value: STARTED_AT.toISOString(), inline: true },
      { name: 'Deployment verification', value: DEPLOY_COMMIT ? 'Build commit is configured' : '⚠️ Unknown — host must set DEPLOY_COMMIT or GITHUB_SHA', inline: false }
    ).setFooter({ text: 'GitHub updates do not automatically deploy to ACLClouds.' });
}
async function logToStaff(guild, message) {
  const ch = guild.channels.cache.find(c => c.name === 'staff-logs' && c.type === ChannelType.GuildText);
  if (ch) ch.send({ content: message }).catch(() => {});
}
async function sendBooking(user) {
  const embed = new EmbedBuilder()
    .setColor(0x3498DB)
    .setTitle('You’re approved for Real Talk with Brandon!')
    .setDescription('Thank you for applying to be a guest. Your application has been approved. Use the private booking link below to choose an interview time.')
    .addFields({ name: 'Book your interview', value: BOOKING_URL })
    .setFooter({ text: 'Real Talk with Brandon • Real Conversations. Real Stories. Real People.' });
  return user.send({ embeds: [embed] });
}

client.once(Events.ClientReady, async c => {
  console.log(`Logged in as ${c.user.tag}`);
  console.log(`Deployment report: version=${BOT_VERSION}; build=${BUILD_ID}; started=${STARTED_AT.toISOString()}`);
  if (!DEPLOY_COMMIT) console.warn('Deployment version is UNKNOWN: set DEPLOY_COMMIT or GITHUB_SHA in the hosting environment.');
  setInterval(() => runReminderSweep().catch(error => console.error('Reminder sweep failed:', error)), 60_000);
  runReminderSweep().catch(error => console.error('Initial reminder sweep failed:', error));

  // Use the authenticated bot application's ID rather than relying on a manually
  // copied CLIENT_ID. Register to the configured server when supplied; otherwise
  // register immediately in every server this bot is currently a member of.
  const configuredClientId = process.env.CLIENT_ID || '';
  const clientId = c.application?.id || c.user.id;
  if (configuredClientId && configuredClientId !== clientId) {
    console.warn(`CLIENT_ID does not match the logged-in application; using ${clientId} from Discord.`);
  }
  const configuredGuildId = (process.env.GUILD_ID || '').trim();
  const guildIds = configuredGuildId
    ? [configuredGuildId]
    : [...c.guilds.cache.keys()];

  if (!guildIds.length) {
    console.error('Slash commands not registered: bot is not in any server. Invite it with both bot and applications.commands scopes.');
    return;
  }

  try {
    const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);
    console.log(`Registering ${commands.length} Real Talk with Brandon slash commands for ${guildIds.length} server(s)...`);
    for (const guildId of guildIds) {
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
      console.log(`Registered ${commands.length} slash commands in guild ${guildId}.`);
    }
    console.log('Slash-command registration completed successfully.');
  } catch (error) {
    console.error('Slash-command registration failed:', error?.message || error);
    if (error?.code === 50001 || error?.rawError?.code === 50001) {
      console.error('Discord reports Missing Access. Verify GUILD_ID and reinvite the bot to that server with applications.commands scope.');
    } else if (error?.code === 50035 || error?.rawError?.code === 50035) {
      console.error('Discord rejected the command payload. Check command option names/descriptions and the application ID.');
    }
  }
});

client.on(Events.GuildMemberAdd, async member => {
  try {
    const role = await findRole(member.guild, 'Community Member');
    if (role) await member.roles.add(role, 'Welcome role');
    const welcome = member.guild.channels.cache.find(c => c.name === 'welcome' && c.type === ChannelType.GuildText);
    if (welcome) await welcome.send(`Welcome ${member} to **Real Talk with Brandon**! Please read #rules and introduce yourself. 🎙️`);
  } catch (e) { console.error('Welcome handler error:', e); }
});

client.on(Events.MessageCreate, async message => {
  if (!message.guild || message.author.bot) return;
  const suspicious = /(discord\.com\/api\/webhooks\/|mfa\.[\w-]{20,}|(?:token|password|secret)\s*[:=]\s*\S{12,})/i;
  if (suspicious.test(message.content)) {
    await message.delete().catch(() => {});
    await message.author.send('Your message was removed because it may contain a private token, password, or credential. Never share credentials in Discord.').catch(() => {});
    await logToStaff(message.guild, `Credential-safety filter removed a message from ${message.author.tag} in #${message.channel.name}.`);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const { commandName } = interaction;

  try {
    if (commandName === 'bot-status') {
      return interaction.reply({ embeds: [deploymentEmbed()], ephemeral: true });
    }
    if (commandName === 'deployment-status' || commandName === 'update-check') {
      await interaction.deferReply({ ephemeral: true });
      const latest = await getLatestGithubCommit();
      const same = DEPLOY_COMMIT && DEPLOY_COMMIT.toLowerCase() === latest.sha.toLowerCase();
      const embed = new EmbedBuilder().setColor(same ? 0x2ECC71 : 0xF1C40F)
        .setTitle(commandName === 'update-check' ? 'GitHub Update Check' : 'Deployment Status')
        .addFields(
          { name: 'Currently running build', value: DEPLOY_COMMIT ? DEPLOY_COMMIT.slice(0, 12) : 'Unknown — set DEPLOY_COMMIT/GITHUB_SHA on the host', inline: false },
          { name: 'Latest GitHub commit', value: latest.sha.slice(0, 12), inline: false },
          { name: 'Latest commit message', value: latest.message.slice(0, 900), inline: false },
          { name: 'Latest commit date', value: latest.date || 'Not provided', inline: false },
          { name: 'Result', value: !DEPLOY_COMMIT ? '⚠️ GitHub is reachable, but the running build cannot be verified until the host supplies its deployed commit.' : same ? '✅ Running commit matches GitHub.' : '🔔 Running commit differs from GitHub. Updates are not installed automatically.', inline: false }
        ).setURL(latest.url);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (['reset-server', 'setup-server', 'approve-guest', 'decline-guest', 'send-booking', 'guest-complete', 'schedule-guest', 'track-application', 'application-status', 'list-applications', 'deployment-status', 'update-check', 'post-update'].includes(commandName) && !isOwnerOrAdmin(interaction)) {
      return interaction.reply({ content: 'Only the podcast owner or authorized server administrators can use this command.', ephemeral: true });
    }

    if (commandName === 'track-application') {
      const guest = interaction.options.getUser('guest', true);
      const status = interaction.options.getString('status', true);
      const notes = interaction.options.getString('notes') || '';
      const item = upsertApplication(interaction.guildId, guest, status, notes, interaction.user.id);
      const member = await interaction.guild.members.fetch(guest.id).catch(() => null);
      const applicantRole = await findRole(interaction.guild, 'Guest Applicant');
      const approvedRole = await findRole(interaction.guild, 'Approved Guest');
      if (member) {
        const pastRole = await findRole(interaction.guild, 'Past Guest');
        if (['submitted', 'under_review'].includes(status) && applicantRole) await member.roles.add(applicantRole).catch(() => {});
        else if (applicantRole) await member.roles.remove(applicantRole).catch(() => {});
        if (['approved', 'interview_scheduled'].includes(status) && approvedRole) await member.roles.add(approvedRole).catch(() => {});
        else if (approvedRole) await member.roles.remove(approvedRole).catch(() => {});
        if (status === 'completed' && pastRole) await member.roles.add(pastRole).catch(() => {});
        else if (pastRole && status !== 'completed') await member.roles.remove(pastRole).catch(() => {});
      }
      await logToStaff(interaction.guild, 'Application tracked: ' + guest.tag + ' → ' + applicationStatusLabel(status) + ' by ' + interaction.user.tag + '.');
      return interaction.reply({ content: 'Saved application for ' + guest + ': **' + applicationStatusLabel(item.status) + '**.', ephemeral: true });
    }
    if (commandName === 'application-status') {
      const guest = interaction.options.getUser('guest', true);
      const item = findApplication(readApplications(), interaction.guildId, guest.id);
      if (!item) return interaction.reply({ content: 'No application record found for ' + guest + '. Use /track-application to add one.', ephemeral: true });
      const history = (item.history || []).slice(-5).reverse().map(x => '• ' + applicationStatusLabel(x.status) + ' — ' + x.at).join('\n') || 'No history recorded.';
      const embed = new EmbedBuilder().setColor(0x3498DB).setTitle('Guest Application Record').addFields(
        { name: 'Guest', value: guest.tag + ' (' + guest.id + ')' },
        { name: 'Status', value: applicationStatusLabel(item.status), inline: true },
        { name: 'Last updated', value: item.updatedAt || 'Unknown', inline: true },
        { name: 'Private notes', value: (item.notes || 'No notes recorded.').slice(0, 1000) },
        { name: 'Recent history', value: history.slice(0, 1000) });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
    if (commandName === 'list-applications') {
      const filter = interaction.options.getString('status') || 'all';
      const items = readApplications().filter(x => x.guildId === interaction.guildId && (filter === 'all' || x.status === filter)).sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      if (!items.length) return interaction.reply({ content: 'No application records match that filter yet.', ephemeral: true });
      const lines = items.slice(0, 20).map(x => '• <@' + x.userId + '> — **' + applicationStatusLabel(x.status) + '** — ' + String(x.updatedAt || '').slice(0,10));
      const embed = new EmbedBuilder().setColor(0x3498DB).setTitle('Guest Applications (' + items.length + ')').setDescription(lines.join('\n')).setFooter({ text: items.length > 20 ? 'Showing 20 most recently updated records.' : 'Private staff view • records stored on host.' });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (commandName === 'guest-help') {
      return interaction.reply({
        ephemeral: true,
        content: `**Real Talk with Brandon — Guest Process**\n1. Submit the application: ${APPLICATION_URL}\n2. Wait for a private review decision.\n3. Only approved guests receive the booking link.\n\nPlease do not post personal application information in public channels.`
      });
    }

    if (commandName === 'post-update') {
      const type = interaction.options.getString('type', true);
      const title = interaction.options.getString('title', true).trim();
      const details = interaction.options.getString('details', true).trim();
      const link = interaction.options.getString('link') || '';
      if (link && (!link.startsWith('https://') || link.includes(' '))) {
        return interaction.reply({ content: 'The optional link must begin with https://.', ephemeral: true });
      }
      const destinations = { website: 'website-updates', changelog: 'changelog', episode: 'podcast-episodes', community: 'community-news' };
      const destination = destinations[type];
      const channel = interaction.guild.channels.cache.find(c => c.name === destination && c.type === ChannelType.GuildText);
      if (!channel) return interaction.reply({ content: 'I could not find the updates channel. Run /setup-server first, then try again.', ephemeral: true });
      const labels = { website: 'Website Update', changelog: 'Changelog / Release Notes', episode: 'Episode Announcement', community: 'Community News' };
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(title.slice(0, 256)).setDescription(details.slice(0, 4000))
        .setFooter({ text: 'Real Talk with Brandon • ' + labels[type] }).setTimestamp();
      if (link) embed.addFields({ name: 'More information', value: link.slice(0, 1024) });
      await interaction.deferReply({ ephemeral: true });
      await channel.send({ embeds: [embed] });
      let websiteResult = null;
      try {
        websiteResult = await publishWebsiteUpdate({ type, title, details, link, author: interaction.user.tag });
      } catch (error) {
        console.error('Website update publish failed:', error);
        websiteResult = { published: false, reason: error.message || 'Publishing failed.' };
      }
      await logToStaff(interaction.guild, 'Published ' + labels[type] + ' in #' + destination + ' by ' + interaction.user.tag + (websiteResult?.published ? ' and added it to the website changelog.' : '. Website feed not updated: ' + (websiteResult?.reason || 'unknown reason')));
      const websiteNote = websiteResult?.published
        ? '\nAlso published to the website changelog. Vercel will rebuild from the GitHub update.'
        : '\nDiscord post succeeded, but the website feed was not updated: ' + (websiteResult?.reason || 'unknown reason');
      return interaction.editReply({ content: 'Posted your update in ' + channel + '.' + websiteNote });
    }

    if (commandName === 'reset-server') {
      const confirmation = interaction.options.getString('confirm', true).trim();
      if (confirmation !== 'RESET CHANNELS') {
        return interaction.reply({ content: 'Reset cancelled. To confirm, run /reset-server and type exactly RESET CHANNELS.', ephemeral: true });
      }
      await interaction.deferReply({ ephemeral: true });
      const guild = interaction.guild;
      const roles = {};
      for (const def of ROLE_DEFS) roles[def.name] = await ensureRole(guild, def);
      if (OWNER_USER_ID) {
        const ownerMember = await guild.members.fetch(OWNER_USER_ID).catch(() => null);
        if (ownerMember) await ownerMember.roles.add(roles['Network Owner']).catch(() => {});
      }
      const oldChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
      const channels = [...oldChannels.values()].filter(Boolean);
      const ordered = channels.sort((a, b) => {
        const aCategory = a.type === ChannelType.GuildCategory ? 1 : 0;
        const bCategory = b.type === ChannelType.GuildCategory ? 1 : 0;
        return aCategory - bCategory;
      });
      let deleted = 0;
      for (const channel of ordered) {
        await channel.delete('Fresh start reset requested by server owner/admin').then(() => deleted++).catch(error => {
          console.error('Could not delete channel during fresh reset:', channel.name, error?.message || error);
        });
      }
      let created = 0;
      for (const catDef of CATEGORY_DEFS) {
        const cat = await ensureCategory(guild, catDef.name, !!catDef.private, roles['Network Team']);
        for (const channelDef of catDef.channels) {
          await ensureChannel(guild, cat, channelDef, !!catDef.private);
          created++;
        }
      }
      const appChannel = guild.channels.cache.find(c => c.name === 'guest-application' && c.type === ChannelType.GuildText);
      if (appChannel) {
        const embed = new EmbedBuilder().setColor(0x3498DB).setTitle('Apply to Be a Guest')
          .setDescription('Want to share your story on **Real Talk with Brandon**? Complete the official guest application below.\n\n**Approval-first process:** Every application is reviewed before an interview is scheduled. Submitting an application does not guarantee acceptance. Please keep application details private.')
          .addFields({ name: 'Guest application', value: APPLICATION_URL })
          .setFooter({ text: 'Real Conversations. Real Stories. Real People.' });
        await appChannel.send({ embeds: [embed] });
      }
      const welcomeChannel = guild.channels.cache.find(c => c.name === 'welcome' && c.type === ChannelType.GuildText);
      if (welcomeChannel) await welcomeChannel.send({ embeds: [new EmbedBuilder().setColor(0x3498DB).setTitle('Welcome to Real Talk with Brandon!')
        .setDescription('Real Conversations. Real Stories. Real People.\n\nPlease read #rules, introduce yourself, and respect everyone in the community.')] });
      await logToStaff(guild, 'Fresh server rebuild completed by ' + interaction.user.tag + '.');
      return interaction.editReply({ content: 'Fresh start complete. Deleted ' + deleted + ' old channels and rebuilt ' + created + ' new channels across ' + CATEGORY_DEFS.length + ' categories. Existing members and roles were preserved. Please review the new permissions and bot role hierarchy.' });
    }

    if (commandName === 'setup-server') {
      await interaction.deferReply({ ephemeral: true });
      const roles = {};
      for (const def of ROLE_DEFS) roles[def.name] = await ensureRole(interaction.guild, def);
      if (OWNER_USER_ID) {
        const ownerMember = await interaction.guild.members.fetch(OWNER_USER_ID).catch(() => null);
        if (ownerMember) await ownerMember.roles.add(roles['Network Owner']).catch(() => {});
      }
      let created = 0;
      for (const catDef of CATEGORY_DEFS) {
        const cat = await ensureCategory(interaction.guild, catDef.name, !!catDef.private, roles['Network Team']);
        for (const channelDef of catDef.channels) {
          await ensureChannel(interaction.guild, cat, channelDef, !!catDef.private);
          created++;
        }
      }
      const appChannel = interaction.guild.channels.cache.find(c => c.name === 'guest-application' && c.type === ChannelType.GuildText);
      if (appChannel) {
        const recent = await appChannel.messages.fetch({ limit: 25 }).catch(() => new Map());
        const alreadyPosted = [...recent.values()].some(m =>
          m.author.id === c.user.id && m.embeds.some(e => e.title === 'Apply to Be a Guest')
        );
        if (!alreadyPosted) {
        const embed = new EmbedBuilder()
          .setColor(0x3498DB)
          .setTitle('Apply to Be a Guest')
          .setDescription('Want to share your story on **Real Talk with Brandon**? Complete the official guest application below.\n\n**Approval-first process:** Every application is reviewed before an interview is scheduled. Submitting an application does not guarantee acceptance. Application responses are private and should not be posted in this channel.')
          .addFields({ name: 'Guest application', value: APPLICATION_URL })
          .setFooter({ text: 'Real Conversations. Real Stories. Real People.' });
        await appChannel.send({ embeds: [embed] });
        }
      }
      const welcomeChannel = interaction.guild.channels.cache.find(c => c.name === 'welcome' && c.type === ChannelType.GuildText);
      if (welcomeChannel) {
        const recent = await welcomeChannel.messages.fetch({ limit: 25 }).catch(() => new Map());
        const alreadyPosted = [...recent.values()].some(m =>
          m.author.id === c.user.id && m.embeds.some(e => e.title === 'Welcome to Real Talk with Brandon!')
        );
        if (!alreadyPosted) await welcomeChannel.send({ embeds: [new EmbedBuilder().setColor(0x3498DB).setTitle('Welcome to Real Talk with Brandon!').setDescription('Real Conversations. Real Stories. Real People.\n\nPlease read #rules, introduce yourself, and be respectful of everyone in the community.')]}).catch(() => {});
      }
      await logToStaff(interaction.guild, `Server setup completed by ${interaction.user.tag}.`);
      const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe();
      const highestBotRole = botMember.roles.highest;
      const unmanageableRoles = Object.values(roles).filter(role => role.id !== interaction.guild.id && role.position >= highestBotRole.position);
      const warnings = [];
      if (unmanageableRoles.length) warnings.push('Move the bot role above: ' + unmanageableRoles.map(r => r.name).join(', ') + '.');
      if (!botMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) warnings.push('Grant the bot Manage Roles.');
      if (!botMember.permissions.has(PermissionsBitField.Flags.ManageChannels)) warnings.push('Grant the bot Manage Channels.');
      await interaction.editReply(`Setup complete. Created or checked ${Object.keys(roles).length} roles and ${created} channels.${warnings.length ? '\n\n⚠️ **Permissions to fix:**\n• ' + warnings.join('\n• ') : '\n\n✅ Bot permissions look ready.'}`);
    }

    if (commandName === 'approve-guest') {
      await interaction.deferReply({ ephemeral: true });
      const guest = interaction.options.getUser('guest', true);
      const notes = interaction.options.getString('notes') || 'No notes added.';
      const member = await interaction.guild.members.fetch(guest.id).catch(() => null);
      if (!member) return interaction.editReply({ content: 'That user is not a member of this server. Invite them first, then approve them.' });
      upsertApplication(interaction.guildId, guest, 'approved', interaction.options.getString('notes') || '', interaction.user.id);
      const approvedRole = await findRole(interaction.guild, 'Approved Guest');
      const applicantRole = await findRole(interaction.guild, 'Guest Applicant');
      if (approvedRole) await member.roles.add(approvedRole);
      if (applicantRole) await member.roles.remove(applicantRole).catch(() => {});
      try {
        await sendBooking(guest);
        await interaction.editReply({ content: `Approved ${guest} and sent the booking link privately.` });
      } catch {
        await interaction.editReply({ content: `Approved ${guest}, but I could not DM them. They may have DMs disabled. Use /send-booking after they enable DMs.` });
      }
      await logToStaff(interaction.guild, `Application approved for ${guest.tag} by ${interaction.user.tag}. Private review notes: ${notes}`);
      return;
    }

    if (commandName === 'decline-guest') {
      await interaction.deferReply({ ephemeral: true });
      upsertApplication(interaction.guildId, interaction.options.getUser('guest', true), 'declined', interaction.options.getString('reason') || '', interaction.user.id);
      const guest = interaction.options.getUser('guest', true);
      const reason = interaction.options.getString('reason') || 'Thank you for applying to Real Talk with Brandon. We are unable to move forward with your application at this time. We appreciate your interest and wish you the best.';
      try {
        await guest.send(`Thank you for applying to **Real Talk with Brandon**. After review, we are unable to move forward with your application at this time.\n\n${reason}`);
      } catch {}
      await logToStaff(interaction.guild, `Application declined for ${guest.tag} by ${interaction.user.tag}.`);
      return interaction.editReply({ content: `Recorded the decline for ${guest}. I attempted to send them a private message.` });
    }

    if (commandName === 'send-booking') {
      await interaction.deferReply({ ephemeral: true });
      const guest = interaction.options.getUser('guest', true);
      const member = await interaction.guild.members.fetch(guest.id).catch(() => null);
      const approvedRole = await findRole(interaction.guild, 'Approved Guest');
      if (!member || !approvedRole || !member.roles.cache.has(approvedRole.id)) {
        return interaction.editReply({ content: 'This member does not have the Approved Guest role. Approve them first.' });
      }
      await sendBooking(guest);
      await logToStaff(interaction.guild, `Booking link resent privately to ${guest.tag} by ${interaction.user.tag}.`);
      return interaction.editReply({ content: `Sent the booking link privately to ${guest}.` });
    }

    if (commandName === 'schedule-guest') {
      const guest = interaction.options.getUser('guest', true);
      const rawDateTime = interaction.options.getString('datetime', true).trim();
      const topic = interaction.options.getString('topic') || 'Interview topic to be confirmed';
      if (!/(Z|[+-]\d{2}:\d{2})$/i.test(rawDateTime)) {
        return interaction.reply({ content: 'Include a timezone in the date/time, such as 2026-10-20T18:00:00-05:00 or 2026-10-20T23:00:00Z.', ephemeral: true });
      }
      const startsAt = new Date(rawDateTime).getTime();
      if (!Number.isFinite(startsAt) || startsAt <= Date.now()) {
        return interaction.reply({ content: 'Enter a valid interview date and time in the future.', ephemeral: true });
      }
      await interaction.deferReply({ ephemeral: true });
      const member = await interaction.guild.members.fetch(guest.id).catch(() => null);
      const approvedRole = await findRole(interaction.guild, 'Approved Guest');
      if (!member || !approvedRole || !member.roles.cache.has(approvedRole.id)) {
        return interaction.editReply({ content: 'Approve this guest first, and make sure they have the Approved Guest role.' });
      }

      const schedules = readSchedules();
      const duplicate = schedules.find(existing =>
        existing.guildId === interaction.guildId &&
        existing.userId === guest.id &&
        existing.status === 'scheduled'
      );
      if (duplicate) {
        return interaction.editReply({ content: `This guest already has a scheduled interview (${duplicate.displayDateTime}). Mark that interview complete or past due before creating another schedule.` });
      }

      const item = {
        id: `${interaction.guildId}-${guest.id}-${startsAt}`,
        guildId: interaction.guildId,
        userId: guest.id,
        topic,
        displayDateTime: rawDateTime,
        startsAt,
        status: 'scheduled',
        reminders: {}
      };
      schedules.push(item);
      writeSchedules(schedules);
      upsertApplication(interaction.guildId, guest, 'interview_scheduled', 'Interview scheduled for ' + rawDateTime + '. Topic: ' + topic, interaction.user.id);

      await guest.send(`Your Real Talk with Brandon interview has been scheduled.\n\n**Time as entered:** ${rawDateTime}\n**Topic:** ${topic}\n\nBooking details: ${BOOKING_URL}\nYou will receive automatic reminders before the interview.`).catch(() => {});
      await logToStaff(interaction.guild, `Interview scheduled for ${guest.tag} by ${interaction.user.tag}. Time: ${rawDateTime}. Topic: ${topic}.`);
      return interaction.editReply({ content: `Scheduled ${guest} for ${rawDateTime}. Automatic reminders are enabled while the bot is running and its schedule file is preserved.` });
    }

    if (commandName === 'guest-complete') {
      await interaction.deferReply({ ephemeral: true });
      const guest = interaction.options.getUser('guest', true);
      const member = await interaction.guild.members.fetch(guest.id).catch(() => null);
      if (!member) return interaction.editReply({ content: 'That user is not a member of this server.' });
      upsertApplication(interaction.guildId, guest, 'completed', 'Interview marked complete.', interaction.user.id);
      const pastRole = await findRole(interaction.guild, 'Past Guest');
      const approvedRole = await findRole(interaction.guild, 'Approved Guest');
      const alreadyPastGuest = Boolean(pastRole && member.roles.cache.has(pastRole.id));
      if (pastRole) await member.roles.add(pastRole);
      if (approvedRole) await member.roles.remove(approvedRole).catch(() => {});

      if (!alreadyPastGuest) {
        const pastChannel = interaction.guild.channels.cache.find(c => c.name === 'past-guests' && c.type === ChannelType.GuildText);
        if (pastChannel) {
          await pastChannel.send({
            embeds: [new EmbedBuilder()
              .setColor(0x9B59B6)
              .setTitle('Past Guest Spotlight')
              .setDescription(`Thank you to ${guest} for joining **Real Talk with Brandon**!\n\nReal Conversations. Real Stories. Real People.`)
              .addFields({ name: 'Guest', value: `${guest.tag} (${guest.id})` })
              .setFooter({ text: 'Real Talk with Brandon • Past Guest Directory' })]
          });
        } else {
          console.warn('Could not publish past guest spotlight: #past-guests was not found.');
        }
      }
      await logToStaff(interaction.guild, `${guest.tag} marked as a Past Guest by ${interaction.user.tag}.`);
      return interaction.editReply({ content: alreadyPastGuest ? `${guest} already has the Past Guest role; no duplicate directory post was created.` : `Marked ${guest} as a Past Guest and published them to #past-guests.` });
    }
  } catch (error) {
    const discordCode = error?.code ?? error?.rawError?.code ?? 'unknown';
    const errorMessage = String(error?.message || error || 'Unknown error').slice(0, 700);
    console.error(`Command ${commandName} failed (Discord/API code: ${discordCode}): ${errorMessage}`);
    if (error?.stack) console.error(error.stack);

    let hint = 'Check the hosting console for the full error.';
    if (String(discordCode) === '50013' || /Missing Permissions/i.test(errorMessage)) {
      hint = 'Permission denied: grant the bot Manage Channels and Manage Roles, then move its highest role above the roles it creates or assigns.';
    } else if (String(discordCode) === '50001' || /Missing Access/i.test(errorMessage)) {
      hint = 'The bot cannot access a target channel or server. Confirm it is in the correct server and can view the affected channels.';
    } else if (/Unknown Guild|Unknown Server/i.test(errorMessage) || String(discordCode) === '10004') {
      hint = 'Check that GUILD_ID is the correct server ID and that this bot has joined that server.';
    } else if (/Unknown Role/i.test(errorMessage) || String(discordCode) === '10011') {
      hint = 'A target role was not found. Run /setup-server again after checking Manage Roles and role hierarchy.';
    } else if (/Invalid Form Body|Expected a string/i.test(errorMessage)) {
      hint = 'A required setting or message field may be empty. Check BOOKING_URL and GUEST_APPLICATION_URL in the hosting environment.';
    }

    const msg = `The /${commandName} command failed. Error code: ${discordCode}. ${hint}`;
    if (interaction.deferred || interaction.replied) await interaction.followUp({ content: msg, ephemeral: true }).catch(() => {});
    else await interaction.reply({ content: msg, ephemeral: true }).catch(() => {});
  }
});

const BOT_TOKEN = process.env.DISCORD_TOKEN || process.env.DISCORD_BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('Missing DISCORD_TOKEN or DISCORD_BOT_TOKEN in environment variables.');
  process.exit(1);
}
client.login(BOT_TOKEN);
