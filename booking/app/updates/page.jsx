const DISCORD_INVITE = 'https://discord.gg/BaktNA8mwv';

export const metadata = {
  title: 'Updates & Changelog | Real Talk with Brandon',
  description: 'Website, podcast, and community updates for Real Talk with Brandon.',
};

export default function UpdatesPage() {
  return <main className="site-shell">
    <nav className="nav"><a className="wordmark" href="/"><span className="brand-discord-mark">🎙️</span> REAL TALK <span>•</span> BRANDON</a><div className="nav-actions"><a className="nav-link" href="/">Home</a><a className="nav-link" href="/apply">Guest application ↗</a><a className="nav-link discord-nav" href={DISCORD_INVITE} target="_blank" rel="noreferrer">Join Discord ↗</a></div></nav>
    <section className="hero"><p className="eyebrow">NEWS · RELEASES · COMMUNITY</p><h1>Updates &<br/><em>changelog.</em></h1><p className="lead">Follow what is new with Real Talk with Brandon — website improvements, guest application updates, podcast news, new episodes, and community announcements.</p><div className="actions"><a className="primary" href={DISCORD_INVITE} target="_blank" rel="noreferrer">Follow updates on Discord <span>↗</span></a><a className="secondary" href="/">Back to the homepage</a></div></section>
    <section className="details"><article><p className="eyebrow">WHERE UPDATES ARE POSTED</p><h2>Stay in the loop.</h2><p>Our Discord community is the home for announcements, website updates, release notes, changelogs, episode announcements, and community news. Join the server and check the official updates channels.</p></article><div className="facts"><div><span>WEBSITE</span><strong>Website updates</strong></div><div><span>RELEASE NOTES</span><strong>Changelog</strong></div><div><span>SHOW</span><strong>Episode announcements</strong></div><div><span>COMMUNITY</span><strong>Community news</strong></div></div></section>
    <footer><div><strong>REAL TALK WITH BRANDON</strong><span>Every story deserves a conversation.</span></div><a href={DISCORD_INVITE} target="_blank" rel="noreferrer">Discord community ↗</a></footer>
  </main>;
}
