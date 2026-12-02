🎙️ Real Talk with Brandon

Real Stories. Real Voices. Real Conversations.

About the Project

Welcome to The Real Podcast Network, a growing podcast business built around sharing stories, learning from others, and creating meaningful conversations. Our featured show, Real Talk with Brandon, is hosted by Brandon D. Coleman Jr.

This project includes a Discord bot designed to help manage the behind-the-scenes work of running the Real Talk with Brandon community. From guest applications to interview scheduling, the bot helps keep the process organized so more attention can be given to the people and stories being shared.

💬 What Does the Bot Do?

The Real Podcast Network Discord bot supports the network community and manages the guest experience for Real Talk with Brandon.

- Guest Applications: Helps organize the process of receiving and reviewing applications from people interested in appearing on the show.
- Application Decisions: Allows authorized staff to approve or decline guest applications.
- Booking Links: Sends approved guests the information they need to book an interview.
- Interview Scheduling: Helps schedule interviews and manage configured reminders.
- Interview Tracking: Allows staff to mark interviews as completed.
- Bot Status: Provides commands to check whether the bot is online.
- Update Monitoring: Helps check the running version against the latest GitHub commit.
- Official Updates: Staff can publish website updates, changelog/release notes, episode announcements, and community news with `/post-update`.

The goal is to make guest coordination easier, improve organization, and provide a smoother experience for both guests and the team.

🎤 The Vision Behind Real Talk with Brandon

Real Talk with Brandon is about giving people an opportunity to share their experiences, talk about their journeys, and connect with others through honest conversations.

Every person has a story worth hearing. This project aims to help create an organized space where guests can prepare for interviews and where meaningful discussions can take place.

The Discord bot supports that vision by handling important organizational tasks behind the scenes.

⚙️ How It Works

The bot supports a straightforward guest workflow:

1. A prospective guest submits an application.
2. An authorized team member reviews the application.
3. The guest receives an approval or decline decision.
4. Approved guests receive the booking link.
5. An interview is scheduled.
6. Configured reminders help keep the interview on track.
7. Staff mark the interview as completed.

The level of automation depends on the bot's implementation and configuration.

### Official Discord updates

Run `/setup-server` after restarting the bot to create the `OFFICIAL UPDATES` category with `#website-updates`, `#changelog`, and `#community-news`. The bot also uses the existing `#announcements` and `#podcast-episodes` channels. Authorized staff can use `/post-update` and choose Website update, Changelog / release notes, Episode announcement, or Community news, then provide a title, details, and an optional HTTPS link. The command publishes a branded embed to the matching channel.

🛠️ Technology

The network platform uses:

- JavaScript and Node.js to run the bot.
- Discord API to interact with the Discord community.
- GitHub to maintain the source code and track updates.
- A compatible Node.js host for the Discord bot.

🚀 Project Goals

- Make podcast guest management easier.
- Keep interview scheduling organized.
- Improve communication with guests.
- Reduce repetitive administrative work.
- Maintain a reliable and manageable Discord bot.
- Continue improving the tools that support Real Talk with Brandon.

🔒 Security

The bot uses environment variables for sensitive configuration, including Discord credentials. Tokens and other secrets should remain private and must never be committed to the public repository.

❤️ The Mission

Real Talk with Brandon is more than a booking workflow. It's about people, experiences, and conversations that matter.

The bot is one part of the project, helping organize the work behind each interview so the focus can remain on what matters most: giving people a chance to tell their stories.

Welcome to Real Talk with Brandon. 🎙️

Guest application tracking

Staff can use `/track-application` to create or update a record, `/application-status` to review one record, and `/list-applications` to see records or filter by status. Records are stored in `discord-bot/data/guest-applications.json`. Approval, decline, interview scheduling, and completion commands update records automatically. External form submissions are not automatically imported unless a webhook/integration is configured. Keep the host data directory persistent across redeployments and avoid storing sensitive personal answers in staff notes.


🌐 Guest application website

The `web/` directory contains a separate Next.js guest application website and private staff dashboard. It uses PostgreSQL for website application records, a Discord webhook for staff notifications, and Resend for applicant emails. Setup and environment variables are documented in [`web/README.md`](web/README.md).

The website is a separate app and must be deployed as a separate Vercel project with its Root Directory set to `web`. Keep the repository root and its existing Node.js entry point unchanged for the Discord bot host. The website's PostgreSQL records are separate from the bot's local JSON tracking records; the first version synchronizes notifications, not the bot's local JSON database.
