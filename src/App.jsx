import { useState, useEffect, useRef, useCallback } from 'react'
import {
  GENERATORS, UPGRADES, ACHIEVEMENTS,
  generatorCost, bulkCost, computeIPS, computeClickPower, fmt,
} from './gameData.js'

const SAVE_KEY = 'kream-art-studio-save-v1'

function freshState() {
  return {
    inspiration: 0,
    totalEarned: 0,
    totalClicks: 0,
    owned: {},        // generatorId -> count
    upgrades: {},     // upgradeId -> true
    achievements: {}, // achievementId -> true
    lastSeen: Date.now(),
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return freshState()
    return { ...freshState(), ...JSON.parse(raw) }
  } catch {
    return freshState()
  }
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [buyQty, setBuyQty] = useState(1)
  const [tab, setTab] = useState('shop')
  const [floats, setFloats] = useState([])   // floating +N click feedback
  const [toast, setToast] = useState(null)    // achievement popup
  const [offlineGain, setOfflineGain] = useState(0)
  const stateRef = useRef(state)
  stateRef.current = state

  const ips = computeIPS(state)
  const clickPower = computeClickPower(state)

  // --- Offline progress (welcome-back bonus) -------------------------------
  useEffect(() => {
    const s = stateRef.current
    const away = (Date.now() - (s.lastSeen || Date.now())) / 1000
    if (away > 10) {
      const earned = computeIPS(s) * Math.min(away, 60 * 60 * 8) // cap at 8h
      if (earned > 0) {
        setOfflineGain(earned)
        setState((p) => ({
          ...p,
          inspiration: p.inspiration + earned,
          totalEarned: p.totalEarned + earned,
        }))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // --- Main game loop: tick production 10x/sec -----------------------------
  useEffect(() => {
    const interval = setInterval(() => {
      setState((p) => {
        const gain = computeIPS(p) / 10
        if (gain <= 0) return p
        return { ...p, inspiration: p.inspiration + gain, totalEarned: p.totalEarned + gain }
      })
    }, 100)
    return () => clearInterval(interval)
  }, [])

  // --- Autosave every 5s + on close ----------------------------------------
  useEffect(() => {
    const save = () => {
      const s = { ...stateRef.current, lastSeen: Date.now() }
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch {}
    }
    const interval = setInterval(save, 5000)
    window.addEventListener('beforeunload', save)
    return () => { clearInterval(interval); window.removeEventListener('beforeunload', save); save() }
  }, [])

  // --- Achievement checking ------------------------------------------------
  useEffect(() => {
    for (const a of ACHIEVEMENTS) {
      if (!state.achievements[a.id] && a.check(state)) {
        setState((p) => ({ ...p, achievements: { ...p.achievements, [a.id]: true } }))
        setToast(a)
        setTimeout(() => setToast((t) => (t && t.id === a.id ? null : t)), 4000)
      }
    }
  }, [state])

  // --- Manual click --------------------------------------------------------
  const handleClick = useCallback((e) => {
    const power = computeClickPower(stateRef.current)
    setState((p) => ({
      ...p,
      inspiration: p.inspiration + power,
      totalEarned: p.totalEarned + power,
      totalClicks: p.totalClicks + 1,
    }))
    const rect = e.currentTarget.getBoundingClientRect()
    const id = Math.random()
    setFloats((f) => [...f, {
      id,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      val: power,
    }])
    setTimeout(() => setFloats((f) => f.filter((fl) => fl.id !== id)), 900)
  }, [])

  // --- Buying --------------------------------------------------------------
  function buyGenerator(gen) {
    setState((p) => {
      const owned = p.owned[gen.id] || 0
      const cost = bulkCost(gen, owned, buyQty)
      if (p.inspiration < cost) return p
      return {
        ...p,
        inspiration: p.inspiration - cost,
        owned: { ...p.owned, [gen.id]: owned + buyQty },
      }
    })
  }

  function buyUpgrade(up) {
    setState((p) => {
      if (p.upgrades[up.id] || p.inspiration < up.cost) return p
      return {
        ...p,
        inspiration: p.inspiration - up.cost,
        upgrades: { ...p.upgrades, [up.id]: true },
      }
    })
  }

  function hardReset() {
    if (!window.confirm('Weet je het zeker? Al je voortgang gaat verloren.')) return
    localStorage.removeItem(SAVE_KEY)
    setState(freshState())
  }

  const availableUpgrades = UPGRADES.filter((u) => {
    if (state.upgrades[u.id]) return false
    if (u.requires) return (state.owned[u.requires.gen] || 0) >= u.requires.count
    return true
  })
  const unlockedAch = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length

  return (
    <div className="game">
      {offlineGain > 0 && (
        <div className="modal-backdrop" onClick={() => setOfflineGain(0)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Welkom terug! 🎨</h2>
            <p>Je atelier maakte door terwijl je weg was:</p>
            <p className="big-gain">+{fmt(offlineGain)} inspiratie</p>
            <button onClick={() => setOfflineGain(0)}>Verder spelen</button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <span className="toast-icon">{toast.icon}</span>
          <div>
            <strong>Prestatie ontgrendeld!</strong>
            <div>{toast.name}</div>
          </div>
        </div>
      )}

      <header className="topbar">
        <h1>🎨 Kream Art Studio</h1>
        <button className="reset-btn" onClick={hardReset}>Reset</button>
      </header>

      <div className="counter">
        <div className="counter-main">{fmt(state.inspiration)}</div>
        <div className="counter-sub">inspiratie</div>
        <div className="counter-ips">{fmt(ips)} / sec</div>
      </div>

      <div className="layout">
        <section className="canvas-area">
          <button className="canvas" onClick={handleClick}>
            <span className="canvas-emoji">🖼️</span>
            <span className="canvas-hint">Klik om te creëren!</span>
            {floats.map((f) => (
              <span key={f.id} className="float" style={{ left: f.x, top: f.y }}>
                +{fmt(f.val)}
              </span>
            ))}
          </button>
          <div className="click-power">+{fmt(clickPower)} per klik</div>

          <div className="stats">
            <div><span>{fmt(state.totalEarned)}</span>totaal verdiend</div>
            <div><span>{state.totalClicks}</span>klikken</div>
            <div><span>{unlockedAch}/{ACHIEVEMENTS.length}</span>prestaties</div>
          </div>
        </section>

        <section className="panel">
          <nav className="tabs">
            <button className={tab === 'shop' ? 'active' : ''} onClick={() => setTab('shop')}>
              Producenten
            </button>
            <button className={tab === 'upgrades' ? 'active' : ''} onClick={() => setTab('upgrades')}>
              Upgrades {availableUpgrades.length > 0 && <em>{availableUpgrades.length}</em>}
            </button>
            <button className={tab === 'ach' ? 'active' : ''} onClick={() => setTab('ach')}>
              Prestaties
            </button>
          </nav>

          {tab === 'shop' && (
            <>
              <div className="qty-row">
                <span>Koop aantal:</span>
                {[1, 10, 100].map((q) => (
                  <button key={q} className={buyQty === q ? 'qty active' : 'qty'}
                          onClick={() => setBuyQty(q)}>×{q}</button>
                ))}
              </div>
              <div className="list">
                {GENERATORS.map((gen, i) => {
                  const owned = state.owned[gen.id] || 0
                  const prevOwned = i === 0 ? 1 : (state.owned[GENERATORS[i - 1].id] || 0)
                  const visible = owned > 0 || prevOwned > 0 ||
                    state.inspiration >= gen.baseCost * 0.5
                  if (!visible) return null
                  const cost = bulkCost(gen, owned, buyQty)
                  const afford = state.inspiration >= cost
                  return (
                    <button key={gen.id} className={`item ${afford ? '' : 'locked'}`}
                            onClick={() => buyGenerator(gen)}>
                      <span className="item-icon">{gen.icon}</span>
                      <span className="item-body">
                        <span className="item-name">{gen.name}
                          {owned > 0 && <em className="owned">{owned}</em>}
                        </span>
                        <span className="item-desc">{gen.desc}</span>
                        <span className="item-prod">+{fmt(gen.ips)}/sec elk</span>
                      </span>
                      <span className="item-cost">{fmt(cost)}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {tab === 'upgrades' && (
            <div className="list">
              {availableUpgrades.length === 0 && (
                <p className="empty">Geen upgrades beschikbaar. Koop meer producenten!</p>
              )}
              {availableUpgrades.map((up) => {
                const afford = state.inspiration >= up.cost
                return (
                  <button key={up.id} className={`item ${afford ? '' : 'locked'}`}
                          onClick={() => buyUpgrade(up)}>
                    <span className="item-icon">{up.icon}</span>
                    <span className="item-body">
                      <span className="item-name">{up.name}</span>
                      <span className="item-desc">{up.desc}</span>
                    </span>
                    <span className="item-cost">{fmt(up.cost)}</span>
                  </button>
                )
              })}
            </div>
          )}

          {tab === 'ach' && (
            <div className="list ach-list">
              {ACHIEVEMENTS.map((a) => {
                const got = !!state.achievements[a.id]
                return (
                  <div key={a.id} className={`item ach ${got ? 'got' : 'pending'}`}>
                    <span className="item-icon">{got ? a.icon : '🔒'}</span>
                    <span className="item-body">
                      <span className="item-name">{a.name}</span>
                      <span className="item-desc">{a.desc}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <footer className="footer">
        Voortgang wordt automatisch opgeslagen · gemaakt voor wie niet kan stoppen 😏
      </footer>
    </div>
  )
}
