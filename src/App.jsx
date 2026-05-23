import { useState, useEffect, useRef, useCallback } from 'react';
import GardenCanvas from './components/GardenCanvas.jsx';
import { moodEmoji, moodLabel, moodPalette } from './flower.js';
import './App.css';

const STORAGE_KEY = 'memoria_entries_v2';

const PROMPTS = [
  "What made you smile today?",
  "What are you grateful for right now?",
  "What was the highlight of your day?",
  "How did you take care of yourself today?",
  "What's on your mind as the day ends?",
  "What surprised you today?",
  "What did you learn today?",
  "Who made a difference in your day?",
  "What would you like to remember from today?",
  "How did today shape you?",
];

function loadEntries() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveEntries(e) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(e)); } catch {}
}

const fmt = d => {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { weekday:'short', month:'long', day:'numeric', year:'numeric' });
};

export default function App() {
  const [entries, setEntries] = useState(() => loadEntries());
  const [mood, setMood] = useState(7);
  const [note, setNote] = useState('');
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('garden'); // garden | log | stats
  const [showForm, setShowForm] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [dims, setDims] = useState({ W: window.innerWidth, H: window.innerHeight });
  const promptRef = useRef(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);

  useEffect(() => {
    const onResize = () => setDims({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => { saveEntries(entries); }, [entries]);

  const addEntry = useCallback(() => {
    if (!note.trim()) return;
    const entry = {
      id: Date.now().toString(),
      mood,
      note: note.trim(),
      date: new Date().toISOString(),
      seed: Math.floor(Math.random() * 99999),
    };
    setEntries(prev => [...prev, entry]);
    setNote('');
    setMood(7);
    setShowForm(false);
    setJustSaved(true);
    promptRef.current = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    setTimeout(() => setJustSaved(false), 2500);
  }, [mood, note]);

  const deleteEntry = (id) => {
    setEntries(prev => prev.filter(e => e.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  // Stats
  const avgMood = entries.length ? (entries.reduce((a,e) => a + e.mood, 0) / entries.length).toFixed(1) : '—';
  const highestDay = entries.length ? entries.reduce((a,b) => a.mood > b.mood ? a : b) : null;
  const streak = (() => {
    if (!entries.length) return 0;
    const sorted = [...entries].sort((a,b) => new Date(b.date) - new Date(a.date));
    let s = 1, today = new Date(); today.setHours(0,0,0,0);
    const d0 = new Date(sorted[0].date); d0.setHours(0,0,0,0);
    if (Math.abs(today - d0) > 86400000) return 0;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i-1].date); prev.setHours(0,0,0,0);
      const curr = new Date(sorted[i].date); curr.setHours(0,0,0,0);
      if (prev - curr === 86400000) s++;
      else break;
    }
    return s;
  })();

  const pal = moodPalette(mood);

  return (
    <div className="app">
      {/* Garden canvas always visible behind */}
      {view === 'garden' && (
        <div className="garden-stage">
          <GardenCanvas entries={entries} selectedId={selected?.id} onClickFlower={setSelected} W={dims.W} H={dims.H} />
        </div>
      )}

      {/* Header */}
      <header className="hdr">
        <div className="hdr-left">
          <span className="brand-flower">✿</span>
          <div>
            <span className="brand-name">MEMORIA</span>
            <span className="brand-tagline">Your Memory Garden</span>
          </div>
        </div>
        <nav className="hdr-nav">
          {[['garden','Garden'],['log','Journal'],['stats','Insights']].map(([v,l]) => (
            <button key={v} className={`nav-btn${view===v?' active':''}`} onClick={() => setView(v)}>{l}</button>
          ))}
        </nav>
        <button className="add-btn" onClick={() => setShowForm(true)} title="Add today's memory">
          <span>＋</span> Today
        </button>
      </header>

      {/* Garden view overlays */}
      {view === 'garden' && (
        <>
          <div className="garden-legend">
            <div className="legend-title">Mood Garden</div>
            {entries.length > 0 && <div className="legend-count">{entries.length} {entries.length === 1 ? 'memory' : 'memories'} planted</div>}
            {entries.length === 0 && <div className="legend-empty">Click <strong>Today</strong> to plant your first memory</div>}
            <div className="legend-tip">Click a flower to read its memory</div>
          </div>

          {/* Selected flower popup */}
          {selected && (
            <div className="flower-popup" style={{ '--pc': pal.center }}>
              <button className="popup-close" onClick={() => setSelected(null)}>✕</button>
              <div className="popup-emoji">{moodEmoji(selected.mood)}</div>
              <div className="popup-mood-label">{moodLabel(selected.mood)}</div>
              <div className="popup-mood-num" style={{ color: moodPalette(selected.mood).petals[0] }}>{selected.mood}/10</div>
              <div className="popup-date">{fmt(selected.date)}</div>
              <p className="popup-note">{selected.note}</p>
              <button className="popup-delete" onClick={() => deleteEntry(selected.id)}>Remove memory</button>
            </div>
          )}

          {/* Saved toast */}
          {justSaved && (
            <div className="toast">🌱 Memory planted in your garden</div>
          )}
        </>
      )}

      {/* Journal log view */}
      {view === 'log' && (
        <div className="log-view">
          <div className="log-inner">
            <h2 className="view-title">Your Journal</h2>
            {entries.length === 0 && (
              <div className="empty-state">
                <div className="es-icon">📖</div>
                <p>No memories yet. Add your first one with the <strong>Today</strong> button.</p>
              </div>
            )}
            <div className="log-list">
              {[...entries].reverse().map(e => (
                <div key={e.id} className="log-entry" style={{ '--ec': moodPalette(e.mood).petals[0] }}>
                  <div className="le-left">
                    <span className="le-emoji">{moodEmoji(e.mood)}</span>
                    <div>
                      <div className="le-date">{fmt(e.date)}</div>
                      <div className="le-mood">{moodLabel(e.mood)} · {e.mood}/10</div>
                    </div>
                  </div>
                  <p className="le-note">{e.note}</p>
                  <button className="le-delete" onClick={() => deleteEntry(e.id)} title="Delete">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stats view */}
      {view === 'stats' && (
        <div className="stats-view">
          <div className="stats-inner">
            <h2 className="view-title">Your Insights</h2>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="sc-val">{entries.length}</div>
                <div className="sc-lbl">Total Memories</div>
              </div>
              <div className="stat-card">
                <div className="sc-val">{avgMood}</div>
                <div className="sc-lbl">Average Mood</div>
              </div>
              <div className="stat-card">
                <div className="sc-val">{streak}</div>
                <div className="sc-lbl">Day Streak 🔥</div>
              </div>
              {highestDay && (
                <div className="stat-card">
                  <div className="sc-val">{highestDay.mood}/10</div>
                  <div className="sc-lbl">Best Day</div>
                </div>
              )}
            </div>

            {entries.length > 0 && (
              <>
                <h3 className="section-h">Mood Timeline</h3>
                <div className="mood-timeline">
                  {[...entries].slice(-30).map((e, i) => (
                    <div key={e.id} className="mt-bar-wrap" title={`${fmt(e.date)}: ${e.mood}/10`}>
                      <div className="mt-bar" style={{
                        height: `${(e.mood / 10) * 100}%`,
                        background: moodPalette(e.mood).petals[0],
                        boxShadow: `0 0 6px ${moodPalette(e.mood).petals[0]}60`
                      }}/>
                    </div>
                  ))}
                </div>
                <div className="timeline-label">Last 30 entries · Hover for details</div>

                <h3 className="section-h">Mood Distribution</h3>
                <div className="mood-dist">
                  {[...Array(10)].map((_, i) => {
                    const m = i + 1;
                    const count = entries.filter(e => e.mood === m).length;
                    return (
                      <div key={m} className="md-item">
                        <div className="md-bar-wrap">
                          <div className="md-bar" style={{
                            height: entries.length ? `${(count / entries.length) * 100}%` : '0%',
                            background: moodPalette(m).petals[0]
                          }}/>
                        </div>
                        <span className="md-num">{m}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add memory modal */}
      {showForm && (
        <div className="modal-bg" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowForm(false)}>✕</button>
            <div className="modal-header">
              <div className="modal-emoji">{moodEmoji(mood)}</div>
              <h2 className="modal-title">Plant a Memory</h2>
              <p className="modal-date">{new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</p>
            </div>

            {/* Mood slider */}
            <div className="mood-section">
              <div className="mood-row">
                <span className="mood-label-text">How are you feeling?</span>
                <span className="mood-reading" style={{ color: pal.petals[0] }}>{mood} — {moodLabel(mood)}</span>
              </div>
              <div className="mood-slider-wrap">
                <input type="range" min="1" max="10" value={mood} className="mood-slider"
                  style={{ '--pct': `${(mood-1)/9*100}%`, '--col': pal.petals[0] }}
                  onChange={e => setMood(+e.target.value)} />
                <div className="mood-ticks">
                  {[1,2,3,4,5,6,7,8,9,10].map(n => (
                    <span key={n} className={`tick${mood===n?' active':''}`}
                      style={mood===n?{color:pal.petals[0]}:{}}
                      onClick={() => setMood(n)}>{n}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Flower preview */}
            <div className="flower-preview">
              <div className="fp-inner" style={{ background: `radial-gradient(circle,${pal.petals[0]}22,transparent)` }}>
                <div className="fp-petals">
                  {[...Array(5 + Math.floor((mood/10)*3))].map((_,i) => (
                    <div key={i} className="fp-petal" style={{
                      background: pal.petals[i%3],
                      transform: `rotate(${i * (360/(5+Math.floor((mood/10)*3)))}deg) translateY(-${12+mood}px)`,
                      width: 8 + mood * 0.8,
                      height: 12 + mood * 1.2,
                      borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                    }}/>
                  ))}
                  <div className="fp-center" style={{ background: pal.center }}/>
                </div>
              </div>
              <span className="fp-hint">Your flower shape</span>
            </div>

            {/* Note */}
            <div className="note-section">
              <label className="note-label">{promptRef.current}</label>
              <textarea className="note-input" value={note} onChange={e => setNote(e.target.value)}
                placeholder="Write anything…" rows={3} maxLength={300}
                onKeyDown={e => { if(e.key==='Enter'&&e.metaKey) addEntry(); }}
              />
              <span className="char-count">{note.length}/300</span>
            </div>

            <button className={`plant-btn${note.trim()?'':' disabled'}`} onClick={addEntry}
              style={{ background: `linear-gradient(135deg,${pal.petals[0]},${pal.petals[1]})` }}>
              🌱 Plant This Memory
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
