/**
 * StadiumGate — Frontend v2.0 (App.js)
 * ======================================
 * Redesigned with a warm, human-crafted feel:
 *   - Rich amber/orange/cream colour palette (not the default dark-only tech look)
 *   - Interactive SVG venue seating maps for all 3 venue types
 *   - Live Database Inspector panel (toggle from header)
 *   - Smooth step transitions, hover effects, animated congestion bars
 *
 * Setup:
 *   1. npx create-react-app stadiumgate-frontend
 *   2. Replace src/App.js with this file
 *   3. Add to public/index.html <head>:
 *      <script src="https://cdn.tailwindcss.com"></script>
 *      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
 *   4. npm start
 */

import { useState, useEffect, useCallback, useRef } from "react";

const API = "https://stadiumgate.onrender.com/api";

// ─────────────────────────────────────────────────────────────────────────────
// 🎨 DESIGN TOKENS — warm amber/cream palette with teal accents
// ─────────────────────────────────────────────────────────────────────────────
const T = {
  bg:        "#0d0d0d",    // near-black base
  surface:   "#161616",    // card backgrounds
  surface2:  "#1f1f1f",    // inner cards
  border:    "#2a2a2a",    // subtle borders
  border2:   "#333333",    // medium borders
  amber:     "#f59e0b",    // primary accent — warm amber
  amberDim:  "#92400e",    // dim amber for backgrounds
  teal:      "#14b8a6",    // secondary accent
  rose:      "#f43f5e",    // danger / heavy
  cream:     "#fef3c7",    // very light amber text
  text1:     "#f5f5f5",    // primary text
  text2:     "#a3a3a3",    // secondary text
  text3:     "#737373",    // muted text
};

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY: traffic label → colour config
// ─────────────────────────────────────────────────────────────────────────────
function trafficConfig(label) {
  if (label === "Clear")    return { bg: "#052e16", border: "#16a34a", text: "#4ade80", bar: "#22c55e", icon: "🟢", badge: "bg-green-900/40 text-green-400 border-green-700" };
  if (label === "Moderate") return { bg: "#431407", border: "#d97706", text: "#fbbf24", bar: "#f59e0b", icon: "🟡", badge: "bg-amber-900/40 text-amber-400 border-amber-700" };
  return                           { bg: "#2d0a0a", border: "#dc2626", text: "#f87171", bar: "#ef4444", icon: "🔴", badge: "bg-red-900/40 text-red-400 border-red-700"   };
}

function getLabel(n) {
  if (n <= 40) return "Clear";
  if (n <= 75) return "Moderate";
  return "Heavy";
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: CongestionBar — animated fill bar
// ─────────────────────────────────────────────────────────────────────────────
function CongestionBar({ value, height = 6 }) {
  const cfg = trafficConfig(getLabel(value));
  return (
    <div style={{ height, borderRadius: 99, background: "#2a2a2a", overflow: "hidden", width: "100%" }}>
      <div style={{
        width: `${value}%`, height: "100%", borderRadius: 99,
        background: cfg.bar,
        transition: "width 0.8s cubic-bezier(.4,0,.2,1)",
        boxShadow: `0 0 8px ${cfg.bar}66`,
      }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: StepDots — minimal step indicator
// ─────────────────────────────────────────────────────────────────────────────
function StepDots({ current }) {
  const steps = ["Discover", "Select Seat", "Your Route"];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 32 }}>
      {steps.map((s, i) => {
        const n = i + 1;
        const done = current > n;
        const active = current === n;
        return (
          <div key={n} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{
                width: 34, height: 34, borderRadius: "50%",
                background: done ? T.amber : active ? T.amber : T.surface2,
                border: `2px solid ${done || active ? T.amber : T.border2}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 13,
                color: done || active ? "#000" : T.text3,
                boxShadow: active ? `0 0 16px ${T.amber}55` : "none",
                transition: "all .3s",
              }}>
                {done ? "✓" : n}
              </div>
              <span style={{ fontSize: 11, color: active ? T.amber : T.text3, fontWeight: active ? 600 : 400 }}>
                {s}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div style={{
                width: 60, height: 2, margin: "0 4px", marginBottom: 18,
                background: done ? T.amber : T.border,
                transition: "background .5s",
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: VenueMap — SVG seating diagram per venue type
// Selected zone is highlighted. Interactive zones are clickable.
// ─────────────────────────────────────────────────────────────────────────────
function VenueMap({ venueType, zones, selectedZoneId, onSelectZone }) {
  // Find the zone object and its colour
  function zoneColor(zoneId) {
    const z = zones.find(z => z.id === zoneId);
    return z ? z.color : "#475569";
  }
  function isSelected(zoneId) { return selectedZoneId === zoneId; }

  // ── STADIUM MAP (oval with pitch in centre, stands around) ───────────────
  if (venueType === "Stadium") {
    // Zone IDs from the zones array (first 3 of whichever venue)
    const [zA, zB, zC] = zones.map(z => z.id);
    const aCol = zoneColor(zA), bCol = zoneColor(zB), cCol = zoneColor(zC);

    return (
      <svg viewBox="0 0 400 320" style={{ width: "100%", maxWidth: 400, display: "block", margin: "0 auto" }}>
        {/* Outer ring — background */}
        <ellipse cx="200" cy="160" rx="190" ry="148" fill="#1a1a1a" stroke="#333" strokeWidth="1" />

        {/* Zone C — outer ring (Popular / General) — bottom & top arcs */}
        <ellipse cx="200" cy="160" rx="190" ry="148"
          fill={isSelected(zC) ? cCol : "#2a2a2a"}
          stroke={isSelected(zC) ? cCol : "#333"} strokeWidth={isSelected(zC) ? 3 : 1}
          style={{ cursor:"pointer", filter: isSelected(zC) ? `drop-shadow(0 0 10px ${cCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zC)} />
        {/* Zone B — middle ring */}
        <ellipse cx="200" cy="160" rx="148" ry="114"
          fill={isSelected(zB) ? bCol : "#222"}
          stroke={isSelected(zB) ? bCol : "#333"} strokeWidth={isSelected(zB) ? 3 : 1}
          style={{ cursor:"pointer", filter: isSelected(zB) ? `drop-shadow(0 0 10px ${bCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zB)} />
        {/* Zone A — inner ring (Premium) */}
        <ellipse cx="200" cy="160" rx="100" ry="76"
          fill={isSelected(zA) ? aCol : "#1a1a1a"}
          stroke={isSelected(zA) ? aCol : "#444"} strokeWidth={isSelected(zA) ? 3 : 1}
          style={{ cursor:"pointer", filter: isSelected(zA) ? `drop-shadow(0 0 14px ${aCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zA)} />
        {/* Pitch */}
        <ellipse cx="200" cy="160" rx="60" ry="44" fill="#15803d" stroke="#16a34a" strokeWidth="2" />
        <ellipse cx="200" cy="160" rx="60" ry="44" fill="none" stroke="#22c55e88" strokeWidth="1" strokeDasharray="6 4" />
        <line x1="200" y1="116" x2="200" y2="204" stroke="#22c55e88" strokeWidth="1" />
        <text x="200" y="164" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="700">PITCH</text>

        {/* Zone labels */}
        {zones[0] && <text x="200" y="98" textAnchor="middle" fill={isSelected(zA) ? aCol : "#888"} fontSize="10" fontWeight="600" style={{cursor:"pointer"}} onClick={()=>onSelectZone(zA)}>{zones[0].zone_name.split("–")[0].trim()}</text>}
        {zones[1] && <text x="200" y="52" textAnchor="middle" fill={isSelected(zB) ? bCol : "#888"} fontSize="10" fontWeight="600" style={{cursor:"pointer"}} onClick={()=>onSelectZone(zB)}>{zones[1].zone_name.split("–")[0].trim()}</text>}
        {zones[2] && <text x="200" y="20" textAnchor="middle" fill={isSelected(zC) ? cCol : "#777"} fontSize="10" fontWeight="600" style={{cursor:"pointer"}} onClick={()=>onSelectZone(zC)}>{zones[2].zone_name.split("–")[0].trim()}</text>}

        {/* Gate indicators */}
        {[0, 60, 120, 180, 240, 300].map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const x = 200 + 175 * Math.cos(rad), y = 160 + 135 * Math.sin(rad);
          return <circle key={i} cx={x} cy={y} r="7" fill="#f59e0b" stroke="#000" strokeWidth="1.5" />;
        })}
        <text x="200" y="302" textAnchor="middle" fill="#555" fontSize="10">● Gate entry points</text>
      </svg>
    );
  }

  // ── CONCERT MAP (stage at top, zones fanning downward) ───────────────────
  if (venueType === "Concert" || venueType === "OpenAir") {
    const [zA, zB, zC] = zones.map(z => z.id);
    const aCol = zoneColor(zA), bCol = zoneColor(zB), cCol = zoneColor(zC);
    return (
      <svg viewBox="0 0 360 320" style={{ width: "100%", maxWidth: 360, display: "block", margin: "0 auto" }}>
        {/* Stage */}
        <rect x="80" y="16" width="200" height="50" rx="6" fill="#7c3aed" stroke="#a78bfa" strokeWidth="2" />
        <text x="180" y="47" textAnchor="middle" fill="white" fontSize="14" fontWeight="800">🎤 STAGE</text>
        {/* Speaker lines */}
        <line x1="80" y1="66" x2="20" y2="120" stroke="#6d28d9" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="280" y1="66" x2="340" y2="120" stroke="#6d28d9" strokeWidth="1.5" strokeDasharray="4 3" />

        {/* Zone A — Fan Pit (closest to stage) */}
        <path d="M60,80 L300,80 L320,150 L40,150 Z"
          fill={isSelected(zA) ? aCol : "#222"}
          stroke={isSelected(zA) ? aCol : "#333"} strokeWidth={isSelected(zA) ? 2 : 1}
          style={{ cursor:"pointer", filter: isSelected(zA) ? `drop-shadow(0 0 10px ${aCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zA)} />
        {zones[0] && <text x="180" y="122" textAnchor="middle" fill={isSelected(zA) ? "#000" : "#888"} fontSize="11" fontWeight="700" style={{cursor:"pointer",pointerEvents:"none"}}>{zones[0].zone_name}</text>}

        {/* Zone B — VIP */}
        <path d="M40,156 L320,156 L346,230 L14,230 Z"
          fill={isSelected(zB) ? bCol : "#1e1e1e"}
          stroke={isSelected(zB) ? bCol : "#333"} strokeWidth={isSelected(zB) ? 2 : 1}
          style={{ cursor:"pointer", filter: isSelected(zB) ? `drop-shadow(0 0 10px ${bCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zB)} />
        {zones[1] && <text x="180" y="200" textAnchor="middle" fill={isSelected(zB) ? "#000" : "#888"} fontSize="11" fontWeight="700" style={{cursor:"pointer",pointerEvents:"none"}}>{zones[1].zone_name}</text>}

        {/* Zone C — General */}
        <path d="M14,236 L346,236 L360,305 L0,305 Z"
          fill={isSelected(zC) ? cCol : "#161616"}
          stroke={isSelected(zC) ? cCol : "#2a2a2a"} strokeWidth={isSelected(zC) ? 2 : 1}
          style={{ cursor:"pointer", filter: isSelected(zC) ? `drop-shadow(0 0 10px ${cCol})` : "none", transition:"all .3s" }}
          onClick={() => onSelectZone(zC)} />
        {zones[2] && <text x="180" y="278" textAnchor="middle" fill={isSelected(zC) ? "#000" : "#666"} fontSize="11" fontWeight="700" style={{cursor:"pointer",pointerEvents:"none"}}>{zones[2].zone_name}</text>}
      </svg>
    );
  }

  // ── AUDITORIUM MAP (theater-style rows) ──────────────────────────────────
  if (venueType === "Auditorium") {
    const [zA, zB] = zones.map(z => z.id);
    const aCol = zoneColor(zA), bCol = zoneColor(zB);

    // Generate seat rows for orchestra and balcony
    function SeatRow({ y, seats, col, zoneId }) {
      return Array.from({ length: seats }).map((_, i) => {
        const x = 40 + i * 22;
        return (
          <rect key={i} x={x} y={y} width="16" height="10" rx="3"
            fill={isSelected(zoneId) ? col : "#2a2a2a"}
            stroke={isSelected(zoneId) ? col : "#444"} strokeWidth="1"
            style={{ cursor:"pointer", transition:"fill .3s" }}
            onClick={() => onSelectZone(zoneId)}
          />
        );
      });
    }

    return (
      <svg viewBox="0 0 400 320" style={{ width: "100%", maxWidth: 400, display: "block", margin: "0 auto" }}>
        {/* Stage */}
        <rect x="60" y="10" width="280" height="36" rx="4" fill="#451a03" stroke="#f59e0b" strokeWidth="2" />
        <text x="200" y="33" textAnchor="middle" fill="#f59e0b" fontSize="13" fontWeight="800">🎭 STAGE</text>

        {/* Orchestra label */}
        <rect x="16" y="52" width="110" height="20" rx="4"
          fill={isSelected(zA) ? aCol : "#1e1e1e"}
          stroke={isSelected(zA) ? aCol : "#333"} strokeWidth="1.5" style={{cursor:"pointer"}} onClick={()=>onSelectZone(zA)} />
        <text x="71" y="66" textAnchor="middle" fill={isSelected(zA) ? "#000":"#888"} fontSize="10" fontWeight="700" style={{cursor:"pointer",pointerEvents:"none"}}>ORCHESTRA</text>

        {/* Orchestra rows (7 rows, 15 seats) */}
        {[80,96,112,128,144,160,176].map((y,ri) => (
          <g key={ri}>{SeatRow({ y, seats: 15, col: aCol, zoneId: zA })}</g>
        ))}
        {/* Row labels */}
        {["A","B","C","D","E","F","G"].map((l,i)=>(
          <text key={l} x="28" y={90+i*16} fill={isSelected(zA)?aCol:"#555"} fontSize="9" fontWeight="600">{l}</text>
        ))}

        {/* Divider */}
        <rect x="16" y="196" width="368" height="2" fill="#333" />
        <text x="200" y="212" textAnchor="middle" fill="#555" fontSize="9">── BALCONY LEVEL ──</text>

        {/* Balcony label */}
        <rect x="16" y="218" width="110" height="20" rx="4"
          fill={isSelected(zB) ? bCol : "#1e1e1e"}
          stroke={isSelected(zB) ? bCol : "#333"} strokeWidth="1.5" style={{cursor:"pointer"}} onClick={()=>onSelectZone(zB)} />
        <text x="71" y="233" textAnchor="middle" fill={isSelected(zB)?"#000":"#888"} fontSize="10" fontWeight="700" style={{cursor:"pointer",pointerEvents:"none"}}>BALCONY</text>

        {/* Balcony rows (3 rows, 15 seats) */}
        {[242,258,274].map((y,ri) => (
          <g key={ri}>{SeatRow({ y, seats: 15, col: bCol, zoneId: zB })}</g>
        ))}
        {["H","I","J"].map((l,i)=>(
          <text key={l} x="28" y={252+i*16} fill={isSelected(zB)?bCol:"#555"} fontSize="9" fontWeight="600">{l}</text>
        ))}

        {/* Legend */}
        <text x="200" y="308" textAnchor="middle" fill="#555" fontSize="9">Click a section to select your zone</text>
      </svg>
    );
  }

  // ── ARENA MAP ─────────────────────────────────────────────────────────────
  if (venueType === "Arena") {
    const [zA, zB, zC] = zones.map(z => z.id);
    const aCol = zoneColor(zA), bCol = zoneColor(zB), cCol = zoneColor(zC);
    return (
      <svg viewBox="0 0 360 320" style={{ width: "100%", maxWidth: 360, display: "block", margin: "0 auto" }}>
        {/* Outer gallery */}
        <rect x="10" y="10" width="340" height="300" rx="12"
          fill={isSelected(zC) ? cCol : "#1a1a1a"} stroke={isSelected(zC)?cCol:"#333"} strokeWidth={isSelected(zC)?2:1}
          style={{cursor:"pointer",transition:"all .3s"}} onClick={()=>onSelectZone(zC)} />
        {zones[2] && <text x="180" y="28" textAnchor="middle" fill={isSelected(zC)?"#000":"#777"} fontSize="10" fontWeight="600">{zones[2].zone_name}</text>}

        {/* VIP raised platform */}
        <rect x="60" y="55" width="240" height="190" rx="8"
          fill={isSelected(zB) ? bCol : "#222"} stroke={isSelected(zB)?bCol:"#444"} strokeWidth={isSelected(zB)?2:1}
          style={{cursor:"pointer",transition:"all .3s"}} onClick={()=>onSelectZone(zB)} />
        {zones[1] && <text x="180" y="74" textAnchor="middle" fill={isSelected(zB)?"#000":"#888"} fontSize="10" fontWeight="600">{zones[1].zone_name}</text>}

        {/* Floor / Mosh Pit */}
        <rect x="110" y="100" width="140" height="110" rx="6"
          fill={isSelected(zA) ? aCol : "#2a2a2a"} stroke={isSelected(zA)?aCol:"#555"} strokeWidth={isSelected(zA)?2:1}
          style={{cursor:"pointer",filter:isSelected(zA)?`drop-shadow(0 0 12px ${aCol})`:"none",transition:"all .3s"}} onClick={()=>onSelectZone(zA)} />
        {/* Stage within pit */}
        <rect x="140" y="116" width="80" height="30" rx="4" fill="#7c3aed" stroke="#a78bfa" strokeWidth="1.5" />
        <text x="180" y="136" textAnchor="middle" fill="white" fontSize="10" fontWeight="800">🎤 STAGE</text>
        {zones[0] && <text x="180" y="186" textAnchor="middle" fill={isSelected(zA)?"#000":"#888"} fontSize="10" fontWeight="700">{zones[0].zone_name}</text>}

        <text x="180" y="310" textAnchor="middle" fill="#555" fontSize="9">Click to select zone</text>
      </svg>
    );
  }

  // Fallback for any other type
  return (
    <div style={{ textAlign:"center", color: T.text3, padding: 40, fontSize: 13 }}>
      Seating map not available for this venue type.
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: DatabasePanel — live table browser overlay
// ─────────────────────────────────────────────────────────────────────────────
function DatabasePanel({ onClose }) {
  const [tab, setTab] = useState("venues");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/database?format=json`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const tables = {
    venues:         { label: "Venues",         keys: ["id","name","type","location","capacity"] },
    events:         { label: "Events",         keys: ["id","venue_id","title","date","time","category"] },
    price_zones:    { label: "Price Zones",    keys: ["id","venue_id","zone_name","ticket_price","allowed_outer_gates"] },
    outer_gates:    { label: "Outer Gates",    keys: ["id","venue_id","gate_name","current_congestion_count"] },
    internal_paths: { label: "Internal Paths", keys: ["id","parent_gate_id","path_name","current_congestion_count"] },
  };

  const rows = data ? data[tab] : [];

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:1000,
      background:"#000000cc", backdropFilter:"blur(6px)",
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:"16px",
    }} onClick={onClose}>
      <div style={{
        background:T.surface, border:`1px solid ${T.border2}`,
        borderRadius:16, width:"100%", maxWidth:860, maxHeight:"88vh",
        overflow:"hidden", display:"flex", flexDirection:"column",
        boxShadow:"0 32px 64px #00000088",
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:17, fontWeight:700, color:T.text1 }}>🗄️ Live Database Inspector</div>
            <div style={{ fontSize:12, color:T.text3, marginTop:2 }}>All 5 in-memory tables · refreshes on open · <a href={`${API}/database`} target="_blank" rel="noreferrer" style={{color:T.amber}}>Open HTML viewer ↗</a></div>
          </div>
          <button onClick={onClose} style={{ background:T.surface2, border:`1px solid ${T.border2}`, borderRadius:8, color:T.text2, padding:"6px 14px", cursor:"pointer", fontSize:13 }}>✕ Close</button>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:4, padding:"12px 20px", borderBottom:`1px solid ${T.border}`, overflowX:"auto" }}>
          {Object.entries(tables).map(([key, { label }]) => (
            <button key={key} onClick={() => setTab(key)} style={{
              padding:"6px 14px", borderRadius:8, border:"none", cursor:"pointer", fontSize:12, fontWeight:600, whiteSpace:"nowrap",
              background: tab === key ? T.amber : T.surface2,
              color: tab === key ? "#000" : T.text2,
              transition:"all .2s",
            }}>{label}</button>
          ))}
        </div>

        {/* Table content */}
        <div style={{ overflow:"auto", flex:1, padding:"16px 20px" }}>
          {loading && <div style={{ color:T.text3, textAlign:"center", padding:40 }}>Loading database…</div>}
          {!loading && !data && (
            <div style={{ color:"#f87171", textAlign:"center", padding:40 }}>
              Could not connect to server. Make sure server.js is running on port 4000.
            </div>
          )}
          {!loading && data && rows && (
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
              <thead>
                <tr>
                  {tables[tab].keys.map(k => (
                    <th key={k} style={{
                      padding:"8px 12px", textAlign:"left",
                      background:T.surface2, color:T.text3,
                      fontSize:10, textTransform:"uppercase", letterSpacing:"0.08em",
                      borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap",
                    }}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} style={{ background: i%2===0 ? "transparent" : T.surface2+"88" }}>
                    {tables[tab].keys.map(k => {
                      const val = Array.isArray(row[k]) ? row[k].join(", ") : row[k];
                      const isId = k === "id" || k.endsWith("_id");
                      const isCongestion = k === "current_congestion_count";
                      const label = isCongestion ? getLabel(val) : null;
                      const cfg = label ? trafficConfig(label) : null;
                      return (
                        <td key={k} style={{
                          padding:"8px 12px", borderBottom:`1px solid ${T.border}22`,
                          color: isId ? "#a78bfa" : isCongestion ? cfg.text : T.text1,
                          fontFamily: "monospace", whiteSpace:"nowrap",
                        }}>
                          {isCongestion ? `${val}% ${cfg.icon}` : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer hint */}
        <div style={{ padding:"12px 20px", borderTop:`1px solid ${T.border}`, background:T.surface2, fontSize:11, color:T.text3 }}>
          💡 To add venues/events: edit the arrays in <code style={{color:T.amber}}>server.js</code> then restart the server. IDs must be unique and foreign keys must match.
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: RouteCard — gate + path result card
// ─────────────────────────────────────────────────────────────────────────────
function RouteCard({ gate, entryWindow, congestionWarning, path, allPaths, instructions }) {
  const gateCfg = trafficConfig(gate.traffic_label);
  const pathCfg = trafficConfig(path.traffic_label);
  const [showAllPaths, setShowAllPaths] = useState(false);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

      {/* ── RECOMMENDED GATE ────────────────────────────────────────────── */}
      <div style={{
        borderRadius:14, border:`2px solid ${gateCfg.border}`,
        background: gateCfg.bg, padding:20, position:"relative", overflow:"hidden",
      }}>
        <div style={{ position:"absolute", top:0, right:0, width:120, height:120, borderRadius:"50%",
                      background:`${gateCfg.bar}11`, transform:"translate(30%,-30%)" }} />
        <div style={{ fontSize:10, color:gateCfg.text, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 }}>
          {gateCfg.icon} Recommended Entry Gate
        </div>
        <div style={{ fontSize:22, fontWeight:800, color:T.text1, marginBottom:8 }}>{gate.gate_name}</div>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
          <CongestionBar value={gate.current_congestion_count} height={8} />
          <span style={{ fontSize:13, fontWeight:700, color:gateCfg.text, whiteSpace:"nowrap" }}>
            {gate.current_congestion_count}%
          </span>
        </div>
        {entryWindow && (
          <div style={{ background:"#78350f44", border:"1px solid #d97706", borderRadius:10, padding:"12px 14px", marginTop:8 }}>
            <div style={{ fontSize:11, color:"#fbbf24", fontWeight:700, marginBottom:4 }}>⏰ TIME-PHASED ENTRY WINDOW</div>
            <div style={{ fontSize:20, fontWeight:800, color:"#fde68a" }}>{entryWindow}</div>
            <div style={{ fontSize:11, color:"#d97706", marginTop:4 }}>{congestionWarning}</div>
          </div>
        )}
        {!entryWindow && (
          <div style={{ background:"#052e1644", border:"1px solid #16a34a", borderRadius:10, padding:"10px 14px" }}>
            <div style={{ fontSize:12, color:"#4ade80" }}>✅ Gate traffic is clear — arrive at any time.</div>
          </div>
        )}
      </div>

      {/* ── RECOMMENDED INTERNAL PATH ────────────────────────────────────── */}
      <div style={{ borderRadius:14, border:`1px solid ${T.border2}`, background:T.surface, padding:20 }}>
        <div style={{ fontSize:10, color:T.amber, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:8 }}>
          Inner Navigation Route
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:T.text1 }}>✅ {path.path_name}</div>
            <div style={{ fontSize:12, color:T.text2, marginTop:2 }}>Lowest congestion from {gate.gate_name}</div>
          </div>
          <div style={{
            background: pathCfg.bg, border:`1px solid ${pathCfg.border}`,
            borderRadius:10, padding:"8px 14px", textAlign:"center", flexShrink:0,
          }}>
            <div style={{ fontSize:16, fontWeight:800, color:pathCfg.text }}>{path.current_congestion_count}%</div>
            <div style={{ fontSize:10, color:pathCfg.text }}>{path.traffic_label}</div>
          </div>
        </div>
        <CongestionBar value={path.current_congestion_count} height={6} />

        {/* All paths toggle */}
        {allPaths.length > 1 && (
          <div style={{ marginTop:14 }}>
            <button onClick={() => setShowAllPaths(p => !p)} style={{
              background:"none", border:`1px solid ${T.border2}`, borderRadius:8,
              color:T.text3, fontSize:11, padding:"5px 12px", cursor:"pointer", transition:"all .2s",
            }}>{showAllPaths ? "▲ Hide" : "▼ Compare all paths"}</button>
            {showAllPaths && (
              <div style={{ marginTop:12, display:"flex", flexDirection:"column", gap:8 }}>
                {[...allPaths].sort((a,b)=>a.current_congestion_count-b.current_congestion_count).map(p => {
                  const pc = trafficConfig(p.traffic_label);
                  const isBest = p.id === path.id;
                  return (
                    <div key={p.id} style={{
                      background: isBest ? `${pc.bg}` : T.surface2,
                      border:`1px solid ${isBest ? pc.border : T.border}`,
                      borderRadius:8, padding:"10px 14px",
                    }}>
                      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                        <span style={{ fontSize:12, color: isBest ? pc.text : T.text2, fontWeight: isBest ? 700 : 400 }}>
                          {isBest ? "✓ " : ""}{p.path_name}
                        </span>
                        <span style={{ fontSize:12, fontWeight:700, color:pc.text }}>{p.current_congestion_count}% {pc.icon}</span>
                      </div>
                      <CongestionBar value={p.current_congestion_count} height={4} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── WALKING INSTRUCTIONS ─────────────────────────────────────────── */}
      <div style={{ borderRadius:14, border:`1px solid ${T.border}`, background:T.surface, padding:20 }}>
        <div style={{ fontSize:10, color:T.teal, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
          Step-by-Step Navigation
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
          {instructions.map((step, i) => (
            <div key={i} style={{ display:"flex", gap:14 }}>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center" }}>
                <div style={{
                  width:28, height:28, borderRadius:"50%", flexShrink:0,
                  background:`${T.amber}22`, border:`2px solid ${T.amber}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:11, fontWeight:800, color:T.amber,
                }}>{i + 1}</div>
                {i < instructions.length - 1 && (
                  <div style={{ width:2, flex:1, background:T.border, margin:"4px 0", minHeight:12 }} />
                )}
              </div>
              <div style={{ paddingBottom:16, flex:1 }}>
                <p style={{ fontSize:13, color:T.text1, lineHeight:1.6, margin:0 }}>{step}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 🚀 MAIN APP
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  // ── State ─────────────────────────────────────────────────────────────────
  const [venues,   setVenues]   = useState([]);
  const [events,   setEvents]   = useState([]);
  const [zones,    setZones]    = useState([]);
  const [selVenue, setSelVenue] = useState("");    // venue id string
  const [selEvent, setSelEvent] = useState("");    // event id string
  const [selZone,  setSelZone]  = useState(null);  // zone id number
  const [seat,     setSeat]     = useState("");
  const [result,   setResult]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [step,     setStep]     = useState(1);
  const [showDB,   setShowDB]   = useState(false);
  const [liveStatus, setLiveStatus] = useState(null);
  const seatRef = useRef(null);

  const venueObj = venues.find(v => v.id === parseInt(selVenue)) || null;
  const eventObj = events.find(e => e.id === parseInt(selEvent)) || null;
  const zoneObj  = zones.find(z => z.id === selZone) || null;

  // ── Data fetching ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/venues`)
      .then(r => r.json()).then(setVenues)
      .catch(() => setError("Cannot reach server on port 4000. Run: node server.js"));
  }, []);

  useEffect(() => {
    if (!selVenue) { setEvents([]); setSelEvent(""); return; }
    fetch(`${API}/events?venue_id=${selVenue}`).then(r=>r.json()).then(setEvents).catch(()=>{});
    fetch(`${API}/zones?venue_id=${selVenue}`).then(r=>r.json()).then(setZones).catch(()=>{});
    setSelEvent(""); setSelZone(null); setSeat("");
  }, [selVenue]);

  // Live poll when on result screen
  const pollLive = useCallback(() => {
    fetch(`${API}/live-status`).then(r=>r.json()).then(setLiveStatus).catch(()=>{});
  }, []);
  useEffect(() => {
    if (step !== 3) return;
    pollLive();
    const t = setInterval(pollLive, 10000);
    return () => clearInterval(t);
  }, [step, pollLive]);

  // ── Actions ───────────────────────────────────────────────────────────────
  function goToStep2() {
    if (!selVenue || !selEvent) return;
    setStep(2); setResult(null); setError(null);
  }

  async function getRoute() {
    if (!selZone || !seat.trim()) return;
    setLoading(true); setError(null);
    try {
      const r = await fetch(`${API}/get-route`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ venue_id: parseInt(selVenue), event_id: parseInt(selEvent), zone_id: selZone, seat_number: seat.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setResult(d); setStep(3);
    } catch(e) {
      setError(e.message || "Server error");
    } finally { setLoading(false); }
  }

  function reset() {
    setStep(1); setSelVenue(""); setSelEvent(""); setSelZone(null);
    setSeat(""); setResult(null); setError(null); setLiveStatus(null);
    setEvents([]); setZones([]);
  }

  // ── CSS helpers ───────────────────────────────────────────────────────────
  const inputStyle = {
    width:"100%", background:T.surface2, border:`1.5px solid ${T.border2}`,
    borderRadius:10, padding:"11px 14px", color:T.text1, fontSize:14,
    outline:"none", transition:"border-color .2s",
    fontFamily:"inherit",
  };
  const labelStyle = {
    fontSize:10, fontWeight:700, color:T.text3,
    textTransform:"uppercase", letterSpacing:"0.1em",
    display:"block", marginBottom:6,
  };
  const cardStyle = {
    background:T.surface, border:`1px solid ${T.border}`,
    borderRadius:16, padding:"24px",
  };
  const btnPrimary = {
    width:"100%", padding:"14px", borderRadius:12, border:"none",
    background:`linear-gradient(135deg, ${T.amber}, #d97706)`,
    color:"#000", fontWeight:800, fontSize:14, cursor:"pointer",
    boxShadow:`0 4px 24px ${T.amber}44`, transition:"all .2s",
    fontFamily:"inherit", letterSpacing:"0.02em",
  };
  const btnSecondary = {
    padding:"8px 16px", borderRadius:8, border:`1px solid ${T.border2}`,
    background:"transparent", color:T.text2, cursor:"pointer",
    fontSize:12, fontFamily:"inherit", transition:"all .2s",
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      minHeight:"100vh", background:T.bg, color:T.text1,
      fontFamily:"'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    }}>

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div style={{
        borderBottom:`1px solid ${T.border}`, background:`${T.surface}cc`,
        backdropFilter:"blur(12px)", position:"sticky", top:0, zIndex:100,
      }}>
        <div style={{ maxWidth:960, margin:"0 auto", padding:"14px 24px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{
              width:38, height:38, borderRadius:10, background:T.amber,
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:18,
              boxShadow:`0 4px 12px ${T.amber}55`,
            }}>🏟️</div>
            <div>
              <div style={{ fontWeight:800, fontSize:16, color:T.text1, lineHeight:1 }}>StadiumGate</div>
              <div style={{ fontSize:11, color:T.text3, marginTop:2 }}>Crowd Logistics Engine</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            {step === 3 && (
              <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color:"#4ade80",
                            background:"#052e1622", border:"1px solid #16a34a44", borderRadius:99, padding:"5px 12px" }}>
                <span style={{ width:6, height:6, borderRadius:"50%", background:"#4ade80", display:"inline-block",
                               animation:"pulse 2s infinite" }} />
                Live · 10s refresh
              </div>
            )}
            <button onClick={() => setShowDB(true)} style={btnSecondary}>🗄️ Database</button>
            {step > 1 && <button onClick={reset} style={btnSecondary}>← New Search</button>}
          </div>
        </div>
      </div>

      {/* ── MAIN ─────────────────────────────────────────────────────────── */}
      <div style={{ maxWidth:960, margin:"0 auto", padding:"32px 24px" }}>
        <StepDots current={step} />

        {/* ─── STEP 1: DISCOVER ───────────────────────────────────────────── */}
        {step === 1 && (
          <div style={{ maxWidth:520, margin:"0 auto" }}>
            <div style={{ marginBottom:28 }}>
              <h2 style={{ fontSize:28, fontWeight:800, color:T.text1, margin:0, marginBottom:8 }}>Find your event</h2>
              <p style={{ fontSize:14, color:T.text2, margin:0 }}>Select a venue and event to get your personalized crowd-optimized entry route.</p>
            </div>

            {error && (
              <div style={{ background:"#2d0a0a", border:"1px solid #dc2626", borderRadius:10,
                            padding:"12px 16px", marginBottom:20, fontSize:13, color:"#f87171" }}>
                ⚠️ {error}
              </div>
            )}

            <div style={cardStyle}>
              {/* Venue select */}
              <div style={{ marginBottom:18 }}>
                <label style={labelStyle}>Venue</label>
                <select value={selVenue} onChange={e=>setSelVenue(e.target.value)} style={{...inputStyle, cursor:"pointer"}}>
                  <option value="">— Choose a venue —</option>
                  {venues.map(v => (
                    <option key={v.id} value={v.id}>{v.emoji} {v.name} ({v.type})</option>
                  ))}
                </select>
              </div>

              {/* Venue info card */}
              {venueObj && (
                <div style={{
                  background:T.surface2, border:`1px solid ${T.border2}`,
                  borderRadius:10, padding:"12px 16px", marginBottom:18,
                  display:"flex", gap:12, alignItems:"center",
                }}>
                  <div style={{ fontSize:30 }}>{venueObj.emoji}</div>
                  <div>
                    <div style={{ fontSize:14, fontWeight:700, color:T.text1 }}>{venueObj.name}</div>
                    <div style={{ fontSize:12, color:T.text3, marginTop:2 }}>
                      📍 {venueObj.location} · {venueObj.capacity.toLocaleString()} capacity · {venueObj.type}
                    </div>
                  </div>
                </div>
              )}

              {/* Event select */}
              <div style={{ marginBottom:20 }}>
                <label style={labelStyle}>Event</label>
                <select value={selEvent} onChange={e=>setSelEvent(e.target.value)} disabled={!selVenue}
                  style={{...inputStyle, cursor: selVenue ? "pointer":"not-allowed", opacity: selVenue?1:0.4}}>
                  <option value="">{selVenue ? "— Choose an event —" : "Select a venue first"}</option>
                  {events.map(e => (
                    <option key={e.id} value={e.id}>{e.title} — {e.date} at {e.time}</option>
                  ))}
                </select>
              </div>

              {/* Event info pill */}
              {eventObj && (
                <div style={{
                  display:"flex", alignItems:"center", gap:12,
                  background:T.surface2, borderRadius:10, padding:"12px 14px", marginBottom:20,
                }}>
                  <div style={{
                    background:`${T.amber}22`, border:`1px solid ${T.amber}44`,
                    borderRadius:8, padding:"4px 10px", fontSize:11, fontWeight:700, color:T.amber,
                  }}>{eventObj.category}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:T.text1 }}>{eventObj.title}</div>
                    <div style={{ fontSize:11, color:T.text3 }}>📅 {eventObj.date} · ⏰ {eventObj.time}</div>
                  </div>
                </div>
              )}

              <button onClick={goToStep2} disabled={!selVenue||!selEvent} style={{
                ...btnPrimary,
                opacity: (!selVenue||!selEvent) ? 0.35 : 1,
                cursor: (!selVenue||!selEvent) ? "not-allowed" : "pointer",
              }}>
                Continue to Seat Selection →
              </button>
            </div>

            {/* HOW TO ADD VENUES — quick guide */}
            <div style={{
              marginTop:24, background:T.surface2, border:`1px solid ${T.border}`,
              borderRadius:12, padding:"16px 18px",
            }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.amber, marginBottom:8 }}>
                ➕ How to add more venues & events
              </div>
              <div style={{ fontSize:12, color:T.text3, lineHeight:1.8 }}>
                Open <code style={{color:T.teal,background:"#0f2020",padding:"1px 5px",borderRadius:4}}>server.js</code> and edit the arrays at the top:<br/>
                1. Add to <code style={{color:"#a78bfa"}}>venues[]</code> — give it a unique <code style={{color:"#a78bfa"}}>id</code><br/>
                2. Add to <code style={{color:"#a78bfa"}}>events[]</code> — use matching <code style={{color:"#a78bfa"}}>venue_id</code><br/>
                3. Add to <code style={{color:"#a78bfa"}}>price_zones[]</code> — list gate IDs in <code style={{color:"#a78bfa"}}>allowed_outer_gates</code><br/>
                4. Add to <code style={{color:"#a78bfa"}}>outer_gates[]</code> + <code style={{color:"#a78bfa"}}>internal_paths[]</code><br/>
                Then restart: <code style={{color:T.teal}}>node server.js</code>
              </div>
            </div>
          </div>
        )}

        {/* ─── STEP 2: SEAT SELECTION ─────────────────────────────────────── */}
        {step === 2 && venueObj && (
          <div>
            {/* Page header */}
            <div style={{ marginBottom:24 }}>
              <h2 style={{ fontSize:24, fontWeight:800, color:T.text1, margin:0, marginBottom:6 }}>Select your zone & seat</h2>
              <p style={{ fontSize:13, color:T.text2, margin:0 }}>
                {eventObj?.title} · {venueObj.name}
              </p>
            </div>

            {error && (
              <div style={{ background:"#2d0a0a", border:"1px solid #dc2626", borderRadius:10,
                            padding:"12px 16px", marginBottom:16, fontSize:13, color:"#f87171" }}>
                ⚠️ {error}
              </div>
            )}

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>

              {/* Left: Zone picker + seat input */}
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                <div style={cardStyle}>
                  <div style={{ fontSize:10, color:T.text3, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
                    {venueObj.type === "Stadium" ? "🏟️ Stadium Sections" :
                     venueObj.type === "Concert" ? "🎵 Field Zones" :
                     venueObj.type === "Auditorium" ? "🎭 Auditorium Sections" :
                     "🎤 Venue Zones"}
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                    {zones.map(zone => {
                      const sel = selZone === zone.id;
                      return (
                        <button key={zone.id} onClick={() => setSelZone(zone.id)} style={{
                          width:"100%", textAlign:"left", padding:"14px 16px", borderRadius:12,
                          border:`2px solid ${sel ? zone.color : T.border2}`,
                          background: sel ? `${zone.color}18` : T.surface2,
                          cursor:"pointer", transition:"all .2s",
                          boxShadow: sel ? `0 0 20px ${zone.color}33` : "none",
                        }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                            <div>
                              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:2 }}>
                                <div style={{ width:10, height:10, borderRadius:"50%", background:zone.color, flexShrink:0 }} />
                                <span style={{ fontSize:13, fontWeight:700, color: sel ? T.text1 : T.text2 }}>
                                  {zone.zone_name}
                                </span>
                              </div>
                              <div style={{ fontSize:11, color:T.text3, paddingLeft:18 }}>
                                {zone.allowed_outer_gates.length} gate{zone.allowed_outer_gates.length > 1 ? "s" : ""} available
                              </div>
                            </div>
                            <div style={{
                              background: sel ? `${zone.color}33` : T.surface,
                              border:`1px solid ${sel ? zone.color : T.border}`,
                              borderRadius:8, padding:"4px 10px",
                              fontSize:12, fontWeight:800, color: sel ? zone.color : T.text2,
                              flexShrink:0,
                            }}>
                              ₹{zone.ticket_price.toLocaleString()}
                            </div>
                          </div>
                          {sel && <div style={{ fontSize:11, color:zone.color, marginTop:6, fontWeight:600 }}>✓ Selected</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Seat input */}
                <div style={cardStyle}>
                  <label style={labelStyle}>Your Seat Number</label>
                  <input
                    ref={seatRef}
                    type="text"
                    value={seat}
                    onChange={e => setSeat(e.target.value)}
                    placeholder={
                      venueObj.type === "Stadium" ? "e.g. B14 or 34" :
                      venueObj.type === "Concert" ? "e.g. PIT-07" :
                      venueObj.type === "Auditorium" ? "e.g. E8 or B22" : "e.g. A12"
                    }
                    style={{...inputStyle, marginBottom:8}}
                  />
                  <div style={{ fontSize:11, color:T.text3 }}>
                    Used to compute your personalised entry time window to avoid crowd peaks.
                  </div>
                </div>

                <button onClick={getRoute} disabled={!selZone || !seat.trim() || loading} style={{
                  ...btnPrimary,
                  opacity: (!selZone || !seat.trim() || loading) ? 0.35 : 1,
                  cursor: (!selZone || !seat.trim() || loading) ? "not-allowed" : "pointer",
                  display:"flex", alignItems:"center", justifyContent:"center", gap:8,
                }}>
                  {loading ? (
                    <>
                      <span style={{ width:16, height:16, borderRadius:"50%", border:"2px solid #00000044",
                                     borderTopColor:"#000", display:"inline-block", animation:"spin 0.7s linear infinite" }} />
                      Computing route…
                    </>
                  ) : "🚀 Get My Entry Route"}
                </button>
              </div>

              {/* Right: Interactive venue map */}
              <div style={cardStyle}>
                <div style={{ fontSize:10, color:T.text3, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:16 }}>
                  Interactive Seating Map
                </div>
                <VenueMap
                  venueType={venueObj.type}
                  zones={zones}
                  selectedZoneId={selZone}
                  onSelectZone={id => setSelZone(id)}
                />
                {zoneObj && (
                  <div style={{
                    marginTop:16, background:T.surface2, borderRadius:10, padding:"10px 14px",
                    border:`1px solid ${zoneObj.color}44`,
                    display:"flex", alignItems:"center", gap:10,
                  }}>
                    <div style={{ width:12, height:12, borderRadius:"50%", background:zoneObj.color, flexShrink:0 }} />
                    <div>
                      <div style={{ fontSize:12, fontWeight:700, color:T.text1 }}>{zoneObj.zone_name}</div>
                      <div style={{ fontSize:11, color:T.text3 }}>₹{zoneObj.ticket_price.toLocaleString()} · {zoneObj.allowed_outer_gates.length} gate(s)</div>
                    </div>
                  </div>
                )}
                <div style={{ marginTop:12, fontSize:11, color:T.text3, textAlign:"center" }}>
                  Tap any section on the map to select your zone
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── STEP 3: RESULTS DASHBOARD ──────────────────────────────────── */}
        {step === 3 && result && (
          <div>
            {/* Summary header */}
            <div style={{
              background:T.surface, border:`1px solid ${T.border}`,
              borderRadius:16, padding:"20px 24px", marginBottom:24,
              display:"flex", alignItems:"center", gap:16,
            }}>
              <div style={{ fontSize:36 }}>{result.venue.emoji}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:18, fontWeight:800, color:T.text1 }}>{result.event.title}</div>
                <div style={{ fontSize:13, color:T.text2, marginTop:2 }}>
                  {result.venue.name} · {result.event.date} · {result.event.time}
                </div>
                <div style={{ fontSize:12, color:T.amber, marginTop:4, fontWeight:600 }}>
                  {result.zone.zone_name}
                </div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:11, color:T.text3, textTransform:"uppercase", letterSpacing:"0.08em" }}>Seat</div>
                <div style={{ fontSize:28, fontWeight:900, color:T.amber }}>{seat}</div>
              </div>
            </div>

            {/* Two-column layout */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, alignItems:"start" }}>

              {/* Left: Route card */}
              <RouteCard
                gate={result.recommended_gate}
                entryWindow={result.entry_window}
                congestionWarning={result.congestion_warning}
                path={result.recommended_path}
                allPaths={result.all_paths}
                instructions={result.walking_instructions}
              />

              {/* Right: Live venue gate map */}
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                {/* All gates for this venue */}
                <div style={cardStyle}>
                  <div style={{ fontSize:10, color:T.text3, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
                    📡 Live Gate Status — {result.venue.name}
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                    {(liveStatus ? liveStatus.outer_gates : [result.recommended_gate, ...result.all_allowed_gates])
                      .filter(g => g.venue_id === result.venue.id)
                      .map(g => {
                        const cfg = trafficConfig(getLabel(g.current_congestion_count));
                        const isOurs = g.id === result.recommended_gate.id;
                        return (
                          <div key={g.id} style={{
                            background: isOurs ? cfg.bg : T.surface2,
                            border:`1.5px solid ${isOurs ? cfg.border : T.border}`,
                            borderRadius:10, padding:"10px 14px",
                          }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                                {isOurs && <span style={{ fontSize:10, background:`${T.amber}22`, color:T.amber,
                                                          border:`1px solid ${T.amber}44`, borderRadius:99, padding:"1px 8px", fontWeight:700 }}>YOUR GATE</span>}
                                <span style={{ fontSize:12, color: isOurs ? T.text1 : T.text2, fontWeight: isOurs ? 700 : 400 }}>{g.gate_name}</span>
                              </div>
                              <span style={{ fontSize:12, fontWeight:800, color:cfg.text }}>{g.current_congestion_count}% {cfg.icon}</span>
                            </div>
                            <CongestionBar value={g.current_congestion_count} height={4} />
                          </div>
                        );
                      })}
                  </div>
                  <div style={{ fontSize:10, color:T.text3, textAlign:"center", marginTop:12 }}>
                    Auto-refreshes every 10 seconds · Simulation running live
                  </div>
                </div>

                {/* Your allowed gates only */}
                {result.all_allowed_gates.length > 1 && (
                  <div style={cardStyle}>
                    <div style={{ fontSize:10, color:T.text3, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:12 }}>
                      Valid Gates for Your Zone
                    </div>
                    {[...result.all_allowed_gates].sort((a,b)=>a.current_congestion_count-b.current_congestion_count).map(g => {
                      const cfg = trafficConfig(g.traffic_label);
                      const isBest = g.id === result.recommended_gate.id;
                      return (
                        <div key={g.id} style={{ marginBottom:10 }}>
                          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                              <div style={{ width:8, height:8, borderRadius:"50%", background:cfg.bar, flexShrink:0 }} />
                              <span style={{ fontSize:12, color: isBest ? T.text1 : T.text2, fontWeight: isBest ? 700 : 400 }}>
                                {g.gate_name}
                              </span>
                              {isBest && <span style={{ fontSize:10, color:T.amber, fontWeight:700 }}>← Best</span>}
                            </div>
                            <span style={{ fontSize:12, fontWeight:700, color:cfg.text }}>{g.current_congestion_count}%</span>
                          </div>
                          <CongestionBar value={g.current_congestion_count} height={4} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick summary card */}
                <div style={{
                  background:`${T.amber}11`, border:`1px solid ${T.amber}33`,
                  borderRadius:14, padding:"16px 18px", textAlign:"center",
                }}>
                  <div style={{ fontSize:13, color:T.text2, marginBottom:4 }}>You're set for</div>
                  <div style={{ fontSize:15, fontWeight:800, color:T.text1 }}>{result.event.title}</div>
                  <div style={{ fontSize:12, color:T.amber, marginTop:8 }}>
                    Enter via <strong>{result.recommended_gate.gate_name}</strong>
                    {result.entry_window ? ` at ${result.entry_window}` : " — open entry"}
                  </div>
                  <div style={{ fontSize:12, color:T.teal, marginTop:4 }}>
                    Follow {result.recommended_path.path_name} to seat {seat}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── DATABASE PANEL ─────────────────────────────────────────────────── */}
      {showDB && <DatabasePanel onClose={() => setShowDB(false)} />}

      {/* ── KEYFRAMES ─────────────────────────────────────────────────────── */}
      <style>{`
        @keyframes spin  { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:.4;} }
        select option    { background: #1f1f1f; color: #f5f5f5; }
        input::placeholder { color: #525252; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height:6px; }
        ::-webkit-scrollbar-track { background: #161616; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 99px; }
        @media (max-width: 700px) {
          .two-col { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
