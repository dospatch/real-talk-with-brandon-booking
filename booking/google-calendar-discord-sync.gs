/**
 * Real Talk with Brandon — Google Calendar to Discord booking notifications.
 *
 * Install once from script.google.com:
 * 1. Create a standalone Apps Script project and paste this file.
 * 2. Add Script Properties: CALENDAR_WEBHOOK_URL, CALENDAR_WEBHOOK_SECRET,
 *    and optionally CALENDAR_ID and BOOKING_KEYWORD.
 * 3. Run installBookingDiscordSync() and approve Google Calendar permissions.
 *
 * The installer records existing matching events so it won't spam Discord
 * with old bookings. New matching appointments are checked every 5 minutes.
 */

const SEEN_PREFIX = 'RTB_SEEN_';

function installBookingDiscordSync() {
  const props = PropertiesService.getScriptProperties();
  const webhookUrl = props.getProperty('CALENDAR_WEBHOOK_URL');
  const secret = props.getProperty('CALENDAR_WEBHOOK_SECRET');
  if (!webhookUrl || !secret) {
    throw new Error('Add CALENDAR_WEBHOOK_URL and CALENDAR_WEBHOOK_SECRET in Project Settings > Script Properties first.');
  }

  const calendar = getBookingCalendar_();
  const keyword = getBookingKeyword_().toLowerCase();
  const now = new Date();
  const future = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const existing = calendar.getEvents(now, future);
  let baseline = 0;
  for (const event of existing) {
    if (String(event.getTitle() || '').toLowerCase().includes(keyword)) {
      markSeen_(event.getId());
      baseline++;
    }
  }

  // Avoid creating duplicate triggers when the installer is run again.
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'syncNewBookings')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncNewBookings').timeBased().everyMinutes(5).create();

  console.log('Booking-to-Discord sync installed. Existing matching events marked as seen: ' + baseline);
  console.log('Calendar: ' + calendar.getName() + ' | booking title keyword: ' + keyword);
}

function postNextUpcomingBookingOnce() {
  // Optional one-time helper: send the next already-booked matching appointment
  // after installation. It clears only that event's seen marker, then runs sync.
  const calendar = getBookingCalendar_();
  const keyword = getBookingKeyword_().toLowerCase();
  const now = new Date();
  const future = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const event = calendar.getEvents(now, future)
    .filter(e => String(e.getTitle() || '').toLowerCase().includes(keyword))
    .sort((a, b) => a.getStartTime().getTime() - b.getStartTime().getTime())[0];
  if (!event) throw new Error('No upcoming event matched BOOKING_KEYWORD. Check the calendar and keyword.');
  PropertiesService.getScriptProperties().deleteProperty(seenKey_(event.getId()));
  syncNewBookings();
  console.log('Requested one-time post for the next matching booking: ' + event.getTitle());
}

function syncNewBookings() {
  const props = PropertiesService.getScriptProperties();
  const webhookUrl = props.getProperty('CALENDAR_WEBHOOK_URL');
  const secret = props.getProperty('CALENDAR_WEBHOOK_SECRET');
  if (!webhookUrl || !secret) throw new Error('Webhook URL or secret is missing from Script Properties.');

  const calendar = getBookingCalendar_();
  const keyword = getBookingKeyword_().toLowerCase();
  const now = new Date();
  const future = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const events = calendar.getEvents(now, future);

  for (const event of events) {
    const eventId = event.getId();
    const title = String(event.getTitle() || 'New interview booking');
    if (!title.toLowerCase().includes(keyword) || isSeen_(eventId)) continue;

    const payload = {
      eventId: eventId,
      summary: title,
      start: event.getStartTime().toISOString(),
      end: event.getEndTime().toISOString(),
      htmlLink: event.getEventUrl()
    };

    const response = UrlFetchApp.fetch(webhookUrl, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Calendar-Webhook-Secret': secret },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const status = response.getResponseCode();
    if (status >= 200 && status < 300) {
      markSeen_(eventId);
      console.log('Posted booking to Discord: ' + title + ' (' + eventId + ')');
    } else {
      console.error('Discord webhook returned HTTP ' + status + ' for event ' + eventId + ': ' + response.getContentText().slice(0, 500));
    }
  }
}

function getBookingCalendar_() {
  const calendarId = PropertiesService.getScriptProperties().getProperty('CALENDAR_ID');
  const calendar = calendarId ? CalendarApp.getCalendarById(calendarId) : CalendarApp.getDefaultCalendar();
  if (!calendar) throw new Error('Calendar not found. Set CALENDAR_ID to the calendar that receives appointment bookings.');
  return calendar;
}

function getBookingKeyword_() {
  return PropertiesService.getScriptProperties().getProperty('BOOKING_KEYWORD') || 'Real Talk with Brandon';
}

function seenKey_(eventId) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(eventId));
  return SEEN_PREFIX + digest.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}

function isSeen_(eventId) {
  return PropertiesService.getScriptProperties().getProperty(seenKey_(eventId)) === '1';
}

function markSeen_(eventId) {
  PropertiesService.getScriptProperties().setProperty(seenKey_(eventId), '1');
}
