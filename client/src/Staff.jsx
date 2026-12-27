import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const labels = { waiting: 'Waiting', in_consultation: 'With doctor', done: 'Done', skipped: 'Skipped' };
const actions = { waiting: [['skipped', 'Skip']], in_consultation: [['done', 'Mark done'], ['skipped', 'Skip']], skipped: [['waiting', 'Rejoin queue']], done: [] };

export default function Staff() {
  const [loggedIn, setLoggedIn] = useState(!!sessionStorage.getItem('token'));
  const [tokens, setTokens] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handle = useCallback(e => {
    if (e.status === 401) { sessionStorage.removeItem('token'); setLoggedIn(false); }
    setError(e.message);
  }, []);
  const load = useCallback(() => api('/tokens').then(setTokens).catch(handle), [handle]);
  useEffect(() => {
    if (!loggedIn) return;
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [loggedIn, load]);

  async function run(task) {
    setBusy(true); setError('');
    try { await task(); } catch (e) { handle(e); }
    setBusy(false);
  }

  function login(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    run(async () => {
      const { token } = await api('/auth/login', { method: 'POST', body });
      sessionStorage.setItem('token', token);
      setLoggedIn(true);
    });
  }

  function addPatient(e) {
    e.preventDefault();
    const form = e.target;
    run(async () => {
      await api('/tokens', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      await load();
    });
  }

  const change = (id, status) => run(async () => { await api(`/tokens/${id}/status`, { method: 'PATCH', body: { status } }); await load(); });
  const callNext = () => run(async () => { await api('/queue/next', { method: 'POST' }); await load(); });
  const alert = error && <p role="alert">{error}</p>;

  if (!loggedIn) return (
    <form onSubmit={login}>
      {alert}
      <input name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input name="password" type="password" placeholder="Password" aria-label="Password" required />
      <button disabled={busy}>Log in</button>
    </form>
  );

  return (
    <>
      {alert}
      <form onSubmit={addPatient}>
        <input name="patientName" placeholder="Patient name" aria-label="Patient name" minLength="2" maxLength="60" required />
        <input name="phone" placeholder="10-digit phone" aria-label="Phone" pattern="\d{10}" required />
        <button disabled={busy}>Add patient</button>
      </form>
      <button onClick={callNext} disabled={busy}>Call next patient</button>
      <ul>
        {tokens.map(t => (
          <li key={t._id}>
            <b>{t.number}. {t.patientName}</b><span>{labels[t.status]}{t.source === 'online' && ' (online)'}</span>
            {actions[t.status].map(([status, text]) => <button key={status} disabled={busy} onClick={() => change(t._id, status)}>{text}</button>)}
          </li>
        ))}
      </ul>
    </>
  );
}
