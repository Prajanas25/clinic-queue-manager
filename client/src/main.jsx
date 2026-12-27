import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Display from './Display.jsx';
import Staff from './Staff.jsx';
import './styles.css';

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  const staff = hash === '#staff';
  return (
    <main>
      <nav><strong>Clinic queue</strong><a href={staff ? '#' : '#staff'}>{staff ? 'Waiting room screen' : 'Reception'}</a></nav>
      {staff ? <Staff /> : <Display />}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
