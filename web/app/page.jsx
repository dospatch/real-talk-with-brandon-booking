'use client';
import { useState } from 'react';

const initialForm = { name: '', introName: '', email: '', about: '', background: '', topic: '', avoidTopics: '', availability: '', links: '', details: '' };
const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || 'https://discord.gg/BaktNA8mwv';
function PodcastMark({ size = 18 }) { return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.93V21h2v-3.07A7 7 0 0 0 19 11h-2Z"/></svg>; }
function DiscordMark({ size = 22 }) { return <svg width={size} height={size * 0.8} viewBox="0 0 640 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M524.531 69.836a1.5 1.5 0 0 0-.764-.7A485 485 0 0 0 404.081 32.03a1.82 1.82 0 0 0-1.923.91 338 338 0 0 0-14.9 30.6a447.9 447.9 0 0 0-134.426 0a310 310 0 0 0-15.135-30.6a1.89 1.89 0 0 0-1.924-.91a483.7 483.7 0 0 0-119.688 37.107a1.7 1.7 0 0 0-.788.676C39.068 183.651 18.186 294.69 28.43 404.354a2.02 2.02 0 0 0 .765 1.375a487.7 487.7 0 0 0 146.825 74.189a1.9 1.9 0 0 0 2.063-.676A348 348 0 0 0 208.12 430.4a1.86 1.86 0 0 0-1.019-2.588a321 321 0 0 1-45.868-21.853a1.885 1.885 0 0 1-.185-3.126a251 251 0 0 0 9.109-7.137a1.82 1.82 0 0 1 1.9-.256c96.229 43.917 200.41 43.917 295.5 0a1.81 1.81 0 0 1 1.924.233a235 235 0 0 0 9.132 7.16a1.884 1.884 0 0 1-.162 3.126a301.4 301.4 0 0 1-45.89 21.83a1.875 1.875 0 0 0-1 2.611a391 391 0 0 0 30.014 48.815a1.86 1.86 0 0 0 2.063.7A486 486 0 0 0 610.7 405.729a1.88 1.88 0 0 0 .765-1.352c12.264-126.783-20.532-236.912-86.934-334.541M222.491 337.58c-28.972 0-52.844-26.587-52.844-59.239s23.409-59.241 52.844-59.241c29.665 0 53.306 26.82 52.843 59.239c0 32.654-23.41 59.241-52.843 59.241m195.38 0c-28.971 0-52.843-26.587-52.843-59.239s23.409-59.241 52.843-59.241c29.667 0 53.307 26.82 52.844 59.239c0 32.654-23.177 59.241-52.844 59.241"/></svg>; }

export default function Home() {
  const [form, setForm] = useState(initialForm);
  const [state, setState] = useState({ busy: false, message: '', error: false, submitted: false });
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setState({ busy: true, message: '', error: false, submitted: false });
    try {
      const res = await fetch('/api/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit your application.');
      setForm(initialForm);
      setState({ busy: false, message: `Your application has been received. Your status is Pending Review. Reference number: ${data.id}.`, error: false, submitted: true });
    } catch (err) { setState({ busy: false, message: err.message || 'Something went wrong.', error: true }); }
  }
  return <main className="shell">
    <nav className="top"><a className="brand" href="/"><span className="brand-podcast-mark"><PodcastMark size={18}/></span><span>THE REAL <span>PODCAST NETWORK</span></span></a><div className="nav-actions"><a href="/updates">Network updates ↗</a><a className="discord-join" href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer"><DiscordMark size={18}/> Join Network Discord ↗</a></div></nav>
    <section className="hero">
      <p className="eyebrow">A HOME FOR REAL CONVERSATIONS</p>
      <h1>Real stories.<br/><em>Real voices.</em></h1>
      <p className="intro"><strong>The Real Podcast Network brings people together through honest conversations, personal stories, creativity, and community.</strong></p>
      <p className="intro">Our network is built around the people behind the stories. Whether you are a creator, gamer, author, entrepreneur, or someone with a life experience worth sharing, there is room for your voice.</p>
      <p className="intro">Discover our shows, connect with the community, and apply to become a guest.</p>
    </section>
    <section className="panel show-panel">
      <div className="panel-head"><div><p className="eyebrow">FEATURED SHOW</p><h2>Real Talk with Brandon</h2></div><span className="step">NETWORK SHOW 01</span></div>
      <p className="intro">Hosted by Brandon D. Coleman Jr., Real Talk with Brandon is a welcoming interview show about real people, meaningful experiences, lessons learned, creative work, and the journeys that shape us.</p>
      <p className="intro">You do not need to be famous or have a large following. If you have a story, perspective, passion, or project you would like to share, we invite you to apply.</p>
      <div className="show-actions"><a className="discord-join" href="#guest-application">Apply to be a guest <span>↓</span></a><a className="quiet" href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">Join the community ↗</a></div>
    </section>
    <section className="panel" id="guest-application">
      <div className="panel-head"><div><p className="eyebrow">REAL TALK WITH BRANDON • GUEST APPLICATION</p><h2>Tell us your story</h2></div><span className="step">01 / APPLY</span></div>
      <form onSubmit={submit} className="form">
        <label>Full name<input name="name" autoComplete="name" value={form.name} onChange={change} required maxLength={120} placeholder="Your full name"/></label>
        <label>What name would you like me to use when introducing you? <span className="optional">(optional)</span><input name="introName" value={form.introName} onChange={change} maxLength={120} placeholder="Your preferred introduction name"/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={change} required maxLength={254} placeholder="you@example.com"/></label>
        <label>Tell us a little about yourself or your work<textarea name="about" value={form.about} onChange={change} required maxLength={3000} rows={4} placeholder="Your background, work, interests, or personal journey"/></label>
        <label>What is your story, background, or area of interest? <span className="optional">(optional)</span><textarea name="background" value={form.background} onChange={change} maxLength={1800} rows={3} placeholder="What would you like listeners to learn about you?"/></label>
        <label>What would you like us to discuss?<textarea name="topic" value={form.topic} onChange={change} required maxLength={1800} rows={3} placeholder="Topics, experiences, projects, or ideas"/></label>
        <label>Are there any subjects you would prefer not to discuss? <span className="optional">(optional)</span><textarea name="avoidTopics" value={form.avoidTopics} onChange={change} maxLength={1500} rows={2} placeholder="You can leave this blank if there are none"/></label>
        <label>Availability<textarea name="availability" value={form.availability} onChange={change} required maxLength={1500} rows={3} placeholder="Days, times, and time zone"/></label>
        <label>Website, YouTube, social media, or project links <span className="optional">(optional)</span><input name="links" value={form.links} onChange={change} maxLength={1000} placeholder="Links we can review"/></label>
        <label>Anything special you would like listeners to know? <span className="optional">(optional)</span><textarea name="details" value={form.details} onChange={change} maxLength={3000} rows={3} placeholder="Anything else you want to share"/></label>
        <button disabled={state.busy}>{state.busy ? 'Submitting…' : 'Submit guest application'} <span>→</span></button>
        {state.message && <p role="status" className={state.error ? 'notice error' : 'notice'}>{state.message}</p>}
        {state.submitted && process.env.NEXT_PUBLIC_DISCORD_INVITE_URL && <div className="after-submit"><p>Your application is in! Its current status is Pending Review. We will email you when the team updates your application. Join The Real Podcast Network Discord community while you wait.</p><a className="discord-join" href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL} target="_blank" rel="noreferrer">Join the network community <span>↗</span></a></div>}
        <p className="privacy">Your application is reviewed by the Real Talk with Brandon team. Your status begins as Pending Review. We will send confirmation and status updates to the email address you provided. If accepted, you will receive the interview booking link. Interviews are approximately 60 minutes and take place online through Google Meet. You may identify subjects you prefer not to discuss.</p>
      </form>
    </section>
    <footer><span>THE REAL PODCAST NETWORK</span><span>Real Talk with Brandon • Every story deserves a conversation.</span></footer>
  </main>;
}
