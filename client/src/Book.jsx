import { useState } from 'react';
import { api } from './api.js';

const load = () => { try { return JSON.parse(localStorage.getItem('myToken')); } catch { return null; } };

export default function Book({ queue }) {
  const [saved, setSaved] = useState(load);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = saved?.date === queue.date ? saved : null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const token = await api('/queue/book', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      try { localStorage.setItem('myToken', JSON.stringify(token)); } catch { /* storage unavailable */ }
      setSaved(token);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  if (mine) {
    const place = queue.waiting.find(t => t.number === mine.number);
    let status = 'Please check with reception.';
    if (queue.current === mine.number) status = 'It is your turn now.';
    else if (place) status = `Estimated wait: about ${place.waitMinutes} min.`;
    return <section><h2>Your token is {mine.number}</h2><p>{status}</p></section>;
  }

  return (
    <section>
      <h2>Take a token online</h2>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={submit}>
        <input name="patientName" placeholder="Your name" aria-label="Your name" minLength="2" maxLength="60" required />
        <input name="phone" placeholder="10-digit phone" aria-label="Phone" pattern="\d{10}" required />
        <button disabled={busy}>Get token</button>
      </form>
    </section>
  );
}
