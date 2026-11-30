const GUEST_PORTAL = '/apply';
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'Therealpodcastnetwork@gmail.com';
const DISCORD_INVITE = 'https://discord.gg/BaktNA8mwv';
function PodcastMark({ size = 18 }) { return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.93V21h2v-3.07A7 7 0 0 0 19 11h-2Z"/></svg>; }
function DiscordMark({ size = 22 }) { return <svg width={size} height={size * 0.8} viewBox="0 0 640 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M524.531 69.836a1.5 1.5 0 0 0-.764-.7A485 485 0 0 0 404.081 32.03a1.82 1.82 0 0 0-1.923.91 338 338 0 0 0-14.9 30.6a447.9 447.9 0 0 0-134.426 0a310 310 0 0 0-15.135-30.6a1.89 1.89 0 0 0-1.924-.91a483.7 483.7 0 0 0-119.688 37.107a1.7 1.7 0 0 0-.788.676C39.068 183.651 18.186 294.69 28.43 404.354a2.02 2.02 0 0 0 .765 1.375a487.7 487.7 0 0 0 146.825 74.189a1.9 1.9 0 0 0 2.063-.676A348 348 0 0 0 208.12 430.4a1.86 1.86 0 0 0-1.019-2.588a321 321 0 0 1-45.868-21.853a1.885 1.885 0 0 1-.185-3.126a251 251 0 0 0 9.109-7.137a1.82 1.82 0 0 1 1.9-.256c96.229 43.917 200.41 43.917 295.5 0a1.81 1.81 0 0 1 1.924.233a235 235 0 0 0 9.132 7.16a1.884 1.884 0 0 1-.162 3.126a301.4 301.4 0 0 1-45.89 21.83a1.875 1.875 0 0 0-1 2.611a391 391 0 0 0 30.014 48.815a1.86 1.86 0 0 0 2.063.7A486 486 0 0 0 610.7 405.729a1.88 1.88 0 0 0 .765-1.352c12.264-126.783-20.532-236.912-86.934-334.541M222.491 337.58c-28.972 0-52.844-26.587-52.844-59.239s23.409-59.241 52.844-59.241c29.665 0 53.306 26.82 52.843 59.239c0 32.654-23.41 59.241-52.843 59.241m195.38 0c-28.971 0-52.843-26.587-52.843-59.239s23.409-59.241 52.843-59.241c29.667 0 53.307 26.82 52.844 59.239c0 32.654-23.177 59.241-52.844 59.241"/></svg>; }

export default function Home() {
  return (
    <main className="site-shell">
      <nav className="nav">
        <a className="wordmark" href="/"><span className="brand-podcast-mark"><PodcastMark size={18}/></span> REAL TALK <span>•</span> BRANDON</a>
        <div className="nav-actions">
          <a className="nav-link" href="/apply">Guest application ↗</a>
          <a className="nav-link" href="/updates">Updates & changelog</a>
          <a className="nav-link discord-nav" href={DISCORD_INVITE} target="_blank" rel="noreferrer"><DiscordMark size={18}/> Discord ↗</a>
        </div>
      </nav>
      <section className="hero">
        <p className="eyebrow">REAL CONVERSATIONS · REAL EXPERIENCES · REAL STORIES</p>
        <h1>Every person has a story.<br /><em>Every story deserves a conversation.</em></h1>
        <p className="lead">Welcome to Real Talk with Brandon, hosted by Brandon D. Coleman Jr. A place for open, genuine conversations with people from all walks of life.</p>
        <div className="actions">
          <a className="primary" href={GUEST_PORTAL}>Apply to be a guest <span>→</span></a>
          <a className="secondary" href={'mailto:' + CONTACT_EMAIL}>Contact the show</a>
        </div>
        <p className="note">You do not need to be famous, have a large following, or own a business. If you have a story or perspective to share, we want to hear from you.</p>
      </section>
      <section className="details">
        <article>
          <p className="eyebrow">THE CONVERSATION</p>
          <h2>Bring your story.<br /><em>We'll bring the questions.</em></h2>
          <p>Talk about your journey, creative work, music, gaming, books, business, community, history, current events, challenges, achievements, or the topics that matter to you.</p>
        </article>
        <div className="facts">
          <div><span>INTERVIEW LENGTH</span><strong>Approximately 60 minutes</strong></div>
          <div><span>FORMAT</span><strong>Online video interview</strong></div>
          <div><span>PLATFORM</span><strong>Google Meet</strong></div>
          <div><span>HOST</span><strong>Brandon D. Coleman Jr.</strong></div>
        </div>
      </section>
      <section className="steps">
        <p className="eyebrow">HOW IT WORKS</p>
        <h2>From application to conversation.</h2>
        <div className="step-grid">
          <div><b>01</b><h3>Apply</h3><p>Complete the guest application right here on this website.</p></div>
          <div><b>02</b><h3>Review</h3><p>Your application starts as Pending Review. We send confirmation and status updates to your email.</p></div>
          <div><b>03</b><h3>Book</h3><p>Approved guests receive the interview scheduling link and choose an available time.</p></div>
          <div><b>04</b><h3>Talk</h3><p>Join your Google Meet interview and have a real conversation with Brandon.</p></div>
        </div>
        <div className="actions">
          <a className="primary" href={GUEST_PORTAL}>Start your guest application <span>→</span></a>
          <a className="secondary" href={DISCORD_INVITE} target="_blank" rel="noreferrer">Join our Discord community ↗</a>
        </div>
      </section>
      <footer>
        <div><strong>REAL TALK WITH BRANDON</strong><span>Every story deserves a conversation.</span></div>
        <a href={'mailto:' + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
      </footer>
    </main>
  );
}
