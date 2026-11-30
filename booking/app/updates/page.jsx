const DISCORD_INVITE = 'https://discord.gg/BaktNA8mwv';
function DiscordMark({ size = 18 }) { return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19.4 5.2a16.9 16.9 0 0 0-4.1-1.3l-.5 1a15.4 15.4 0 0 0-5.6 0l-.5-1a16.9 16.9 0 0 0-4.1 1.3C2 9 1.3 12.7 1.7 16.3a16.8 16.8 0 0 0 5 2.5l1.1-1.8-1.7-.8.4-.3a11.7 11.7 0 0 0 11 0l.4.3-1.7.8 1.1 1.8a16.8 16.8 0 0 0 5-2.5c.5-4.2-.8-7.8-2.9-11.1ZM8.7 14.2c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>; }

export const metadata = {
  title: 'Updates & Changelog | Real Talk with Brandon',
  description: 'Website, podcast, and community updates for Real Talk with Brandon.',
};

export default function UpdatesPage() {
  return <main className="site-shell">
    <nav className="nav"><a className="wordmark" href="/"><span className="brand-discord-mark"><DiscordMark size={18}/></span> REAL TALK <span>•</span> BRANDON</a><div className="nav-actions"><a className="nav-link" href="/">Home</a><a className="nav-link" href="/apply">Guest application ↗</a><a className="nav-link discord-nav" href={DISCORD_INVITE} target="_blank" rel="noreferrer"><DiscordMark size={18}/> Join Discord ↗</a></div></nav>
    <section className="hero"><p className="eyebrow">NEWS · RELEASES · COMMUNITY</p><h1>Updates &<br/><em>changelog.</em></h1><p className="lead">Follow what is new with Real Talk with Brandon — website improvements, guest application updates, podcast news, new episodes, and community announcements.</p><div className="actions"><a className="primary" href={DISCORD_INVITE} target="_blank" rel="noreferrer">Follow updates on Discord <span>↗</span></a><a className="secondary" href="/">Back to the homepage</a></div></section>
    <section className="details"><article><p className="eyebrow">WHERE UPDATES ARE POSTED</p><h2>Stay in the loop.</h2><p>Our Discord community is the home for announcements, website updates, release notes, changelogs, episode announcements, and community news. Join the server and check the official updates channels.</p></article><div className="facts"><div><span>WEBSITE</span><strong>Website updates</strong></div><div><span>RELEASE NOTES</span><strong>Changelog</strong></div><div><span>SHOW</span><strong>Episode announcements</strong></div><div><span>COMMUNITY</span><strong>Community news</strong></div></div></section>
    <footer><div><strong>REAL TALK WITH BRANDON</strong><span>Every story deserves a conversation.</span></div><a href={DISCORD_INVITE} target="_blank" rel="noreferrer">Discord community ↗</a></footer>
  </main>;
}
