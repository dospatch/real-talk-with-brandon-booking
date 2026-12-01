# Automatic Google Calendar booking posts to Discord

The Discord bot now exposes a secured webhook at:

`https://real-talk-with-brandon-bot-8uhl.onrender.com/calendar-webhook`

It posts booking details to the Discord channel configured by `BOOKING_NOTIFICATION_CHANNEL_ID`. Keep this channel staff-only. The webhook accepts only JSON requests with the `X-Calendar-Webhook-Secret` header matching Render's `CALENDAR_WEBHOOK_SECRET`.

## Connect Google Calendar (one-time setup)

1. Open [Google Apps Script](https://script.google.com/) while signed into the Google account that receives the appointment bookings.
2. Create a **New project**.
3. In the editor, replace the starter code with the contents of `google-calendar-discord-sync.gs` from this folder.
4. Open **Project Settings → Script Properties → Add script property** and add:
   - `CALENDAR_WEBHOOK_URL` = `https://real-talk-with-brandon-bot-8uhl.onrender.com/calendar-webhook`
   - `CALENDAR_WEBHOOK_SECRET` = the same secret value configured as `CALENDAR_WEBHOOK_SECRET` in Render. Do not share it in Discord or paste it into a public file.
   - `BOOKING_KEYWORD` = a phrase that appears in the appointment event title. Default: `Real Talk with Brandon`. If your actual calendar event title uses different wording, use a distinctive phrase from that title.
   - Optional `CALENDAR_ID` = the calendar ID if bookings arrive on a calendar other than your default calendar. Leave it out for the default calendar.
5. Save, select `installBookingDiscordSync`, and press **Run**. Approve the Google Calendar permissions.
6. The installer marks existing matching events as seen (so it won't spam old bookings) and creates a five-minute automatic trigger.
7. If you want the booking you already made to post once, select and run `postNextUpcomingBookingOnce` in Apps Script. It sends the next upcoming matching appointment one time. Then make a new test booking; new bookings should appear in the configured private Discord channel within about five minutes.

## Check the connection

Open the bot health page:

`https://real-talk-with-brandon-bot-8uhl.onrender.com/health`

It should report `"status":"ok"` and `"calendarWebhook":true`. If the webhook flag is false, verify Render has both `CALENDAR_WEBHOOK_SECRET` and `BOOKING_NOTIFICATION_CHANNEL_ID`.

If the script runs but no Discord post appears, open Apps Script **Executions** and inspect the latest `syncNewBookings` run. Confirm the calendar is correct and `BOOKING_KEYWORD` matches the appointment title.

## Notes

- The script posts only new calendar events whose title contains the configured keyword.
- It does not post attendee email addresses or private descriptions.
- Existing bookings are marked as seen when the installer first runs; create a new test booking to verify.
- Google Apps Script checks every five minutes, so the Discord post is not instant.
- Calendar cancellations and edits are not currently mirrored; this integration posts new bookings.
