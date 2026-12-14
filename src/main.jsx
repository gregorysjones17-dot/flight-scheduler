import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// Access PIN: "1126" (SHA-256 hash)
const EXPECTED_HASH = '5817ae4948371f9b6b7d94615c0704e6a13ba5a773938351ebd832d0fcdbdf2f';

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.trim()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function PinGate() {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('fps_gate_ok') === '1');
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (unlocked) return <App />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digest = await sha256(pin);
    if (digest === EXPECTED_HASH) {
      sessionStorage.setItem('fps_gate_ok', '1');
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-2xl space-y-4 text-slate-100"
      >
        <div className="text-center space-y-1">
          <div className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Authorized Access Only
          </div>
          <h1 className="text-xl font-bold">Flight Period Scheduler</h1>
          <p className="text-xs text-slate-400">Enter unit access PIN to continue</p>
        </div>

        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            if (error) setError(false);
          }}
          placeholder="Enter PIN"
          className="w-full px-4 py-3 text-center text-lg tracking-widest bg-slate-900 border border-slate-600 rounded-lg focus:outline-none focus:border-sky-400"
        />

        {error && (
          <p className="text-xs text-rose-400 text-center font-medium">
            Incorrect PIN. Try again.
          </p>
        )}

        <button
          type="submit"
          className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg transition"
        >
          Unlock Scheduler
        </button>
      </form>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PinGate />
  </React.StrictMode>
);
