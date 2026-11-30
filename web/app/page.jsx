'use client';
import { useState } from 'react';

const initialForm = { name: '', introName: '', email: '', about: '', background: '', topic: '', avoidTopics: '', availability: '', links: '', details: '' };
const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || 'https://discord.gg/BaktNA8mwv';
function DiscordMark({ size = 22 }) { return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19.4 5.2a16.9 16.9 0 0 0-4.1-1.3l-.5 1a15.4 15.4 0 0 0-5.6 0l-.5-1a16.9 16.9 0 0 0-4.1 1.3C2 9 1.3 12.7 1.7 16.3a16.8 16.8 0 0 0 5 2.5l1.1-1.8-1.7-.8.4-.3a11.7 11.7 0 0 0 11 0l.4.3-1.7.8 1.1 1.8a16.8 16.8 0 0 0 5-2.5c.5-4.2-.8-7.8-2.9-11.1ZM8.7 14.2c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>; }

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
    <nav className="top"><a className="brand" href="https://real-talk-with-brandon-booking.vercel.app/"><span className="brand-discord-mark"><DiscordMark size={20}/></span><span>REAL TALK <span>•</span> BRANDON</span></a><div className="nav-actions"><a href="https://real-talk-with-brandon-booking.vercel.app/updates">Updates & changelog ↗</a><a className="discord-join" href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer"><DiscordMark size={18}/> Join Discord ↗</a></div></nav>
    <section className="hero">
      <p className="eyebrow">YOUR VOICE. YOUR STORY.</p>
      <h1>Welcome to<br/><em>Real Talk with Brandon.</em></h1>
      <p className="intro"><strong>Every person has a story. Every story deserves a conversation.</strong></p>
      <p className="intro">Hosted by Brandon D. Coleman Jr., Real Talk with Brandon welcomes people from all walks of life. You do not have to be famous, have a large following, own a business, or be a content creator. If you have a story, experience, perspective, passion, or something meaningful to share, there is a place for you here.</p>
      <p className="intro">Conversations may cover personal journeys, YouTube, gaming, streaming, AI music, entertainment, books, creativity, business, careers, history, politics, current events, social issues, challenges, achievements, projects, and future plans.</p>
      <p className="intro">This is about getting to know the person behind the story—not just promoting a channel or project.</p>
    </section>
    <section className="panel">
      <div className="panel-head"><div><p className="eyebrow">GUEST APPLICATION</p><h2>Tell us about yourself</h2></div><span className="step">01 / APPLY</span></div>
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
        <button disabled={state.busy}>{state.busy ? 'Submitting…' : 'Submit application'} <span>→</span></button>
        {state.message && <p role="status" className={state.error ? 'notice error' : 'notice'}>{state.message}</p>}
        {state.submitted && process.env.NEXT_PUBLIC_DISCORD_INVITE_URL && <div className="after-submit"><p>Your application is in! Its current status is Pending Review. We will email you when the team updates your application. Join the Real Talk with Brandon Discord community to stay connected while you wait.</p><a className="discord-join" href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL} target="_blank" rel="noreferrer">Join our Discord community <span>↗</span></a></div>}
        <p className="privacy">Your application is reviewed by the Real Talk with Brandon team. Your status begins as Pending Review. We will send confirmation and status updates to the email address you provided. If accepted, you will receive the interview booking link. Interviews are approximately 60 minutes and take place online through Google Meet. You may identify subjects you prefer not to discuss.</p>
      </form>
    </section>
    <footer><span>REAL TALK WITH BRANDON</span><span>Every story deserves a conversation.</span></footer>
  </main>;
}
