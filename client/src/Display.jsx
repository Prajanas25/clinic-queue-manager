import { useEffect, useState } from 'react';
import { api } from './api.js';
import Book from './Book.jsx';

export default function Display() {
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const load = () => api('/queue/public')
      .then(data => { setQueue(data); setError(''); })
      .catch(e => setError(e.message));
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {queue && (
        <>
          <section className="now"><h1>Now seeing</h1><p>{queue.current ?? '–'}</p></section>
          <Book queue={queue} />
          <h2>Waiting</h2>
          {queue.waiting.length === 0 && <p>No one is waiting.</p>}
          <ul>{queue.waiting.map(t => <li key={t.number}><b>Token {t.number}</b><span>about {t.waitMinutes} min</span></li>)}</ul>
        </>
      )}
    </>
  );
}
