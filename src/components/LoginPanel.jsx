import React, { useState } from 'react'

export default function LoginPanel({ session, onLogin, onSetSession, onLogout, loading, error }) {
  const [mode, setMode] = useState('session')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [sessionInput, setSessionInput] = useState('')

  if (session) {
    return (
      <div className="flex items-center gap-3">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span className="text-xs text-emerald-400">e-GP Connected</span>
        <button onClick={onLogout} className="text-xs text-slate-500 hover:text-red-400">Disconnect</button>
      </div>
    )
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (mode === 'session') {
      onSetSession(sessionInput.trim())
    } else {
      onLogin(username, password)
    }
  }

  return (
    <div className="glass rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">🔐</span>
        <h3 className="font-semibold text-white text-sm">Connect to e-GP</h3>
      </div>
      <p className="text-xs text-slate-400 mb-4">
        Login to access bid evaluation data, document purchasers, and official estimated costs
      </p>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('session')}
          className={`px-3 py-1 text-xs rounded-lg ${mode === 'session' ? 'bg-brand-500/20 text-brand-400' : 'text-slate-400 hover:text-white'}`}
        >
          Session ID
        </button>
        <button
          onClick={() => setMode('login')}
          className={`px-3 py-1 text-xs rounded-lg ${mode === 'login' ? 'bg-brand-500/20 text-brand-400' : 'text-slate-400 hover:text-white'}`}
        >
          Username/Password
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'session' ? (
          <div>
            <label className="text-xs text-slate-400 block mb-1">JSESSIONID (from browser DevTools)</label>
            <input
              type="text"
              value={sessionInput}
              onChange={e => setSessionInput(e.target.value)}
              placeholder="Paste your JSESSIONID here"
              className="w-full text-sm font-mono"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Open eprocure.gov.bd → DevTools → Application → Cookies → copy JSESSIONID value
            </p>
          </div>
        ) : (
          <>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e-GP username"
                className="w-full text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="e-GP password"
                className="w-full text-sm"
              />
            </div>
          </>
        )}

        {error && <p className="text-xs text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
        >
          {loading ? 'Connecting...' : 'Connect'}
        </button>
      </form>
    </div>
  )
}
