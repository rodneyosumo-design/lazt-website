import { useState, type FormEvent } from 'react';
import { CONTACT_EMAIL } from '../data/works';

const INTERESTS = ['Campus tour pilot', '3D capture', 'Something else'];
type Status = { kind: 'idle' | 'sending' | 'error'; msg?: string } | { kind: 'sent'; name: string; email: string };

export default function Contact({ interest, setInterest }: { interest: string; setInterest: (v: string) => void }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [invalid, setInvalid] = useState<{ name?: boolean; email?: boolean }>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '').trim();
    if (get('_honey')) return; // bot
    const data = { interest, name: get('name'), email: get('email'), organization: get('organization'), role: get('role'), message: get('message') };

    const nameOk = data.name.length > 1;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email);
    setInvalid({ name: !nameOk, email: !emailOk });
    if (!nameOk || !emailOk) {
      setStatus({ kind: 'error', msg: !nameOk ? 'Add your name so we know who to reply to.' : 'Enter a valid email so we can reply.' });
      (e.currentTarget.elements.namedItem(!nameOk ? 'name' : 'email') as HTMLInputElement).focus();
      return;
    }

    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('https://formsubmit.co/ajax/' + CONTACT_EMAIL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...data,
          _subject: `LAZT site: ${data.interest}${data.organization ? ' · ' + data.organization : ''}`,
          _replyto: data.email,
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !(json.success === true || json.success === 'true')) throw new Error(json.message || 'send failed');
      setStatus({ kind: 'sent', name: data.name.split(/\s+/)[0], email: data.email });
    } catch {
      setStatus({ kind: 'error', msg: 'mail' });
    }
  }

  return (
    <section className="section contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap split">
        <div className="split__head reveal">
          <p className="kicker">Book a walkthrough</p>
          <h2 id="contact-title">See it on your campus.</h2>
          <p>Tell us a little about your school. We’ll show you a live demo and sketch what a pilot on your campus could look like.</p>
          <p className="contact__alt">Prefer email? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
        </div>

        {status.kind === 'sent' ? (
          <div className="form form__done reveal is-in" role="status">
            <p className="kicker">Message sent</p>
            <h3>Thanks, {status.name}.</h3>
            <p>We’ll get back to you at {status.email}.</p>
          </div>
        ) : (
          <form className="form reveal" noValidate onSubmit={submit}
            onInput={e => { const t = e.target as HTMLElement; if (t.getAttribute('aria-invalid') === 'true') setInvalid(v => ({ ...v, [(t as HTMLInputElement).name]: false })); }}>
            <fieldset className="chips">
              <legend>I’m interested in</legend>
              {INTERESTS.map(v => (
                <label key={v}><input type="radio" name="interest" value={v} checked={interest === v} onChange={() => setInterest(v)} /><span>{v}</span></label>
              ))}
            </fieldset>
            <div className="form__grid">
              <label className="field"><span>Name</span><input name="name" autoComplete="name" required aria-invalid={invalid.name || undefined} /></label>
              <label className="field"><span>Email</span><input type="email" name="email" autoComplete="email" required aria-invalid={invalid.email || undefined} /></label>
              <label className="field"><span>School or company</span><input name="organization" autoComplete="organization" /></label>
              <label className="field"><span>Role</span><input name="role" autoComplete="organization-title" /></label>
              <label className="field field--full"><span>Anything we should know?</span><textarea name="message" rows={4} /></label>
            </div>
            <input className="hp" type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <div className="form__foot">
              <button className="btn" type="submit" disabled={status.kind === 'sending'}>
                {status.kind === 'sending' ? 'Sending…' : 'Send'} <span aria-hidden="true">→</span>
              </button>
              <p className={`form__note${status.kind === 'error' ? ' is-error' : ''}`} role="status" aria-live="polite">
                {status.kind === 'error' && (status.msg === 'mail'
                  ? <>Couldn’t send right now. Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> instead.</>
                  : status.msg)}
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
