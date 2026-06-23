/**
 * StadiumGate — Backend Server v2.0 (server.js)
 * ================================================
 * HOW TO ADD A NEW VENUE:
 *   1. Add a row to `venues` array with a unique id
 *   2. Add row(s) to `events` with venue_id matching that venue
 *   3. Add row(s) to `price_zones` with venue_id + list of allowed gate IDs
 *   4. Add row(s) to `outer_gates` with matching venue_id
 *   5. Add 2 rows to `internal_paths` for each gate you added
 *   That's it — the API auto-picks it up instantly.
 *
 * HOW TO VIEW THE DATABASE:
 *   Open http://localhost:4000/api/database in your browser
 *   — returns all 5 tables as formatted JSON you can read/inspect.
 *
 * Run: node server.js
 * Requires: npm install express cors
 */

const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

// ═══════════════════════════════════════════════════════════════════════════════
// 📦  DATABASE  — 5 tables, plain JS arrays, IDs act as foreign keys
// ═══════════════════════════════════════════════════════════════════════════════

// ── TABLE 1: venues ──────────────────────────────────────────────────────────
// id        : unique number (primary key)
// name      : display name
// type      : "Stadium" | "Concert" | "Auditorium" | "Arena" | "OpenAir"
// location  : city/area string
// capacity  : total seats (for display)
// emoji     : icon shown in UI
const venues = [
  { id: 1, name: "MA Chidambaram Stadium",                    type: "Stadium",    location: "Chepauk, Chennai",        capacity: 50000, emoji: "🏏" },
  { id: 2, name: "YMCA Grounds",                              type: "Concert",    location: "Nandanam, Chennai",       capacity: 15000, emoji: "🎵" },
  { id: 3, name: "Sir Mutha Venkatasubba Rao Concert Hall",   type: "Auditorium", location: "College Road, Chennai",   capacity: 1200,  emoji: "🎭" },
  { id: 4, name: "Jawaharlal Nehru Stadium",                  type: "Stadium",    location: "Periamet, Chennai",       capacity: 40000, emoji: "⚽" },
  { id: 5, name: "Chennai Trade Centre",                      type: "Arena",      location: "Nandambakkam, Chennai",   capacity: 8000,  emoji: "🎤" },
  { id: 6, name: "Marina Beach Grounds",                      type: "OpenAir",    location: "Marina, Chennai",         capacity: 100000,emoji: "🌊" },
];

// ── TABLE 2: events ──────────────────────────────────────────────────────────
// id        : unique number (primary key)
// venue_id  : FK → venues.id
// title     : event name shown to user
// date      : "YYYY-MM-DD"
// time      : "H:MM AM/PM" (gates open time)
// category  : for display badge
const events = [
  // MA Chidambaram Stadium (venue 1)
  { id: 101, venue_id: 1, title: "CSK vs MI – IPL 2025",              date: "2025-04-20", time: "7:30 PM", category: "Cricket"  },
  { id: 102, venue_id: 1, title: "CSK vs RCB – IPL 2025 Eliminator",  date: "2025-05-18", time: "7:30 PM", category: "Cricket"  },

  // YMCA Grounds (venue 2)
  { id: 103, venue_id: 2, title: "Chennai Music Fest 2025",            date: "2025-05-10", time: "5:00 PM", category: "Music"    },
  { id: 104, venue_id: 2, title: "AR Rahman – World Tour Chennai",     date: "2025-07-22", time: "6:30 PM", category: "Concert"  },

  // Sir Mutha Hall (venue 3)
  { id: 105, venue_id: 3, title: "Zakir Khan – Stand-up Comedy Night", date: "2025-06-14", time: "7:00 PM", category: "Comedy"   },
  { id: 106, venue_id: 3, title: "Kanan Gill Live",                    date: "2025-08-03", time: "7:00 PM", category: "Comedy"   },

  // JN Stadium (venue 4)
  { id: 107, venue_id: 4, title: "Chennaiyin FC vs Mumbai City",       date: "2025-09-12", time: "7:00 PM", category: "Football" },
  { id: 108, venue_id: 4, title: "India vs Bangladesh – U17 Match",    date: "2025-10-05", time: "5:30 PM", category: "Football" },

  // Chennai Trade Centre (venue 5)
  { id: 109, venue_id: 5, title: "Badshah – Unforgettable Tour",       date: "2025-11-15", time: "6:00 PM", category: "Concert"  },
  { id: 110, venue_id: 5, title: "EDM Night – Sunburn Chennai 2025",   date: "2025-12-20", time: "8:00 PM", category: "EDM"      },

  // Marina Beach Grounds (venue 6)
  { id: 111, venue_id: 6, title: "Pongal Cultural Fest 2026",          date: "2026-01-14", time: "4:00 PM", category: "Cultural" },
  { id: 112, venue_id: 6, title: "New Year Countdown 2026",            date: "2025-12-31", time: "9:00 PM", category: "Festival" },
];

// ── TABLE 3: price_zones ─────────────────────────────────────────────────────
// id                  : unique number (primary key)
// venue_id            : FK → venues.id
// zone_name           : human-readable tier label
// ticket_price        : INR
// allowed_outer_gates : array of gate IDs (FK → outer_gates.id)
//                       THIS IS THE KEY CONSTRAINT — only these gates accept this ticket
// color               : hex used for seating map rendering
const price_zones = [
  // ── MA Chidambaram Stadium ───────────────────────────────────────────────
  { id: 201, venue_id: 1, zone_name: "A – Premium Stand (Corporate Box)", ticket_price: 5000, allowed_outer_gates: [301, 302], color: "#f59e0b" },
  { id: 202, venue_id: 1, zone_name: "B – Covered Stand",                  ticket_price: 2500, allowed_outer_gates: [303, 304], color: "#3b82f6" },
  { id: 203, venue_id: 1, zone_name: "C – Uncovered Stand (Popular)",       ticket_price: 500,  allowed_outer_gates: [305, 306], color: "#10b981" },

  // ── YMCA Grounds ─────────────────────────────────────────────────────────
  { id: 204, venue_id: 2, zone_name: "Fan Pit (Front of Stage)",            ticket_price: 3000, allowed_outer_gates: [307],       color: "#ec4899" },
  { id: 205, venue_id: 2, zone_name: "VIP Lounge",                          ticket_price: 6000, allowed_outer_gates: [308],       color: "#f59e0b" },
  { id: 206, venue_id: 2, zone_name: "General Admission",                   ticket_price: 800,  allowed_outer_gates: [309, 310],  color: "#6366f1" },

  // ── Sir Mutha Hall ───────────────────────────────────────────────────────
  { id: 207, venue_id: 3, zone_name: "Orchestra (Ground Floor)",            ticket_price: 1500, allowed_outer_gates: [311],       color: "#8b5cf6" },
  { id: 208, venue_id: 3, zone_name: "Balcony (Upper Level)",               ticket_price: 1000, allowed_outer_gates: [312],       color: "#06b6d4" },

  // ── JN Stadium ───────────────────────────────────────────────────────────
  { id: 209, venue_id: 4, zone_name: "VIP Grandstand",                      ticket_price: 4000, allowed_outer_gates: [313, 314],  color: "#f59e0b" },
  { id: 210, venue_id: 4, zone_name: "East Stand",                          ticket_price: 1500, allowed_outer_gates: [315, 316],  color: "#3b82f6" },
  { id: 211, venue_id: 4, zone_name: "West Stand",                          ticket_price: 1500, allowed_outer_gates: [317, 318],  color: "#10b981" },
  { id: 212, venue_id: 4, zone_name: "North Terrace (Budget)",              ticket_price: 300,  allowed_outer_gates: [319],       color: "#64748b" },

  // ── Chennai Trade Centre ─────────────────────────────────────────────────
  { id: 213, venue_id: 5, zone_name: "Front Floor (Mosh Pit)",              ticket_price: 3500, allowed_outer_gates: [320],       color: "#ec4899" },
  { id: 214, venue_id: 5, zone_name: "VIP Raised Platform",                 ticket_price: 7500, allowed_outer_gates: [321],       color: "#f59e0b" },
  { id: 215, venue_id: 5, zone_name: "Gallery Seating",                     ticket_price: 1200, allowed_outer_gates: [322, 323],  color: "#6366f1" },

  // ── Marina Beach Grounds ─────────────────────────────────────────────────
  { id: 216, venue_id: 6, zone_name: "VIP Pavilion",                        ticket_price: 2000, allowed_outer_gates: [324],       color: "#f59e0b" },
  { id: 217, venue_id: 6, zone_name: "Central Lawn",                        ticket_price: 500,  allowed_outer_gates: [325, 326],  color: "#10b981" },
  { id: 218, venue_id: 6, zone_name: "General Open Grounds",                ticket_price: 100,  allowed_outer_gates: [327, 328],  color: "#64748b" },
];

// ── TABLE 4: outer_gates ─────────────────────────────────────────────────────
// id                      : unique number (PK)
// venue_id                : FK → venues.id
// gate_name               : label
// current_congestion_count: 0–100 (updated live by simulation)
const outer_gates = [
  // MA Chidambaram Stadium (venue 1)
  { id: 301, venue_id: 1, gate_name: "Gate 1 – North Entrance",    current_congestion_count: 45 },
  { id: 302, venue_id: 1, gate_name: "Gate 2 – VIP North",         current_congestion_count: 30 },
  { id: 303, venue_id: 1, gate_name: "Gate 3 – East Wing",         current_congestion_count: 78 },
  { id: 304, venue_id: 1, gate_name: "Gate 4 – East Overflow",     current_congestion_count: 60 },
  { id: 305, venue_id: 1, gate_name: "Gate 5 – South General",     current_congestion_count: 82 },
  { id: 306, venue_id: 1, gate_name: "Gate 6 – West General",      current_congestion_count: 55 },

  // YMCA Grounds (venue 2)
  { id: 307, venue_id: 2, gate_name: "Gate A – Fan Pit Entry",     current_congestion_count: 88 },
  { id: 308, venue_id: 2, gate_name: "Gate B – VIP Entrance",      current_congestion_count: 20 },
  { id: 309, venue_id: 2, gate_name: "Gate C – General North",     current_congestion_count: 65 },
  { id: 310, venue_id: 2, gate_name: "Gate D – General South",     current_congestion_count: 40 },

  // Sir Mutha Hall (venue 3)
  { id: 311, venue_id: 3, gate_name: "Main Lobby – Ground Floor",  current_congestion_count: 35 },
  { id: 312, venue_id: 3, gate_name: "Side Entrance – Balcony",    current_congestion_count: 50 },

  // JN Stadium (venue 4)
  { id: 313, venue_id: 4, gate_name: "Gate 1 – VIP West",          current_congestion_count: 25 },
  { id: 314, venue_id: 4, gate_name: "Gate 2 – VIP East",          current_congestion_count: 35 },
  { id: 315, venue_id: 4, gate_name: "Gate 3 – East Lower",        current_congestion_count: 70 },
  { id: 316, venue_id: 4, gate_name: "Gate 4 – East Upper",        current_congestion_count: 55 },
  { id: 317, venue_id: 4, gate_name: "Gate 5 – West Lower",        current_congestion_count: 65 },
  { id: 318, venue_id: 4, gate_name: "Gate 6 – West Upper",        current_congestion_count: 48 },
  { id: 319, venue_id: 4, gate_name: "Gate 7 – North Terrace",     current_congestion_count: 80 },

  // Chennai Trade Centre (venue 5)
  { id: 320, venue_id: 5, gate_name: "Entrance A – Floor Entry",   current_congestion_count: 90 },
  { id: 321, venue_id: 5, gate_name: "Entrance B – VIP Lounge",    current_congestion_count: 15 },
  { id: 322, venue_id: 5, gate_name: "Entrance C – Gallery N",     current_congestion_count: 55 },
  { id: 323, venue_id: 5, gate_name: "Entrance D – Gallery S",     current_congestion_count: 40 },

  // Marina Beach Grounds (venue 6)
  { id: 324, venue_id: 6, gate_name: "Pavilion Gate – VIP",        current_congestion_count: 20 },
  { id: 325, venue_id: 6, gate_name: "North Entry – Central Lawn", current_congestion_count: 60 },
  { id: 326, venue_id: 6, gate_name: "South Entry – Central Lawn", current_congestion_count: 75 },
  { id: 327, venue_id: 6, gate_name: "East Gate – General",        current_congestion_count: 85 },
  { id: 328, venue_id: 6, gate_name: "West Gate – General",        current_congestion_count: 70 },
];

// ── TABLE 5: internal_paths ──────────────────────────────────────────────────
// id                      : PK
// parent_gate_id          : FK → outer_gates.id
// path_name               : label
// current_congestion_count: 0–100 (live updated)
const internal_paths = [
  // Gate 1 (MA Chidambaram – North)
  { id: 401, parent_gate_id: 301, path_name: "North Ramp A",             current_congestion_count: 50 },
  { id: 402, parent_gate_id: 301, path_name: "North Stairwell B",        current_congestion_count: 80 },
  // Gate 2 (VIP North)
  { id: 403, parent_gate_id: 302, path_name: "VIP Elevator Lobby",       current_congestion_count: 15 },
  { id: 404, parent_gate_id: 302, path_name: "VIP Side Corridor",        current_congestion_count: 25 },
  // Gate 3
  { id: 405, parent_gate_id: 303, path_name: "East Corridor C",          current_congestion_count: 70 },
  { id: 406, parent_gate_id: 303, path_name: "East Stairwell D",         current_congestion_count: 45 },
  // Gate 4
  { id: 407, parent_gate_id: 304, path_name: "Overflow Ramp E",          current_congestion_count: 55 },
  { id: 408, parent_gate_id: 304, path_name: "East Inner Passage",       current_congestion_count: 30 },
  // Gate 5
  { id: 409, parent_gate_id: 305, path_name: "South Tunnel F",           current_congestion_count: 90 },
  { id: 410, parent_gate_id: 305, path_name: "South Ramp G",             current_congestion_count: 60 },
  // Gate 6
  { id: 411, parent_gate_id: 306, path_name: "West Corridor H",          current_congestion_count: 40 },
  { id: 412, parent_gate_id: 306, path_name: "West Stairwell I",         current_congestion_count: 65 },
  // Gate A (YMCA Fan Pit)
  { id: 413, parent_gate_id: 307, path_name: "Fan Pit Ramp 1",           current_congestion_count: 85 },
  { id: 414, parent_gate_id: 307, path_name: "Fan Pit Corridor 2",       current_congestion_count: 72 },
  // Gate B (YMCA VIP)
  { id: 415, parent_gate_id: 308, path_name: "VIP Garden Walk",          current_congestion_count: 10 },
  { id: 416, parent_gate_id: 308, path_name: "VIP Inner Hall",           current_congestion_count: 20 },
  // Gate C (YMCA General)
  { id: 417, parent_gate_id: 309, path_name: "General Walkway North",    current_congestion_count: 60 },
  { id: 418, parent_gate_id: 309, path_name: "General Ramp N2",          current_congestion_count: 35 },
  // Gate D (YMCA General)
  { id: 419, parent_gate_id: 310, path_name: "General Walkway South",    current_congestion_count: 45 },
  { id: 420, parent_gate_id: 310, path_name: "South Inner Passage",      current_congestion_count: 70 },
  // Main Lobby (Sir Mutha Hall)
  { id: 421, parent_gate_id: 311, path_name: "Ground Floor Aisle",       current_congestion_count: 30 },
  { id: 422, parent_gate_id: 311, path_name: "Central Lobby Path",       current_congestion_count: 55 },
  // Side Entrance (Sir Mutha Balcony)
  { id: 423, parent_gate_id: 312, path_name: "Balcony Staircase",        current_congestion_count: 50 },
  { id: 424, parent_gate_id: 312, path_name: "Balcony Lift Lobby",       current_congestion_count: 25 },
  // JN Stadium Gates
  { id: 425, parent_gate_id: 313, path_name: "VIP West Corridor",        current_congestion_count: 20 },
  { id: 426, parent_gate_id: 313, path_name: "VIP West Elevator",        current_congestion_count: 12 },
  { id: 427, parent_gate_id: 314, path_name: "VIP East Corridor",        current_congestion_count: 30 },
  { id: 428, parent_gate_id: 314, path_name: "VIP East Stairwell",       current_congestion_count: 22 },
  { id: 429, parent_gate_id: 315, path_name: "East Lower Ramp",          current_congestion_count: 65 },
  { id: 430, parent_gate_id: 315, path_name: "East Lower Aisle",         current_congestion_count: 75 },
  { id: 431, parent_gate_id: 316, path_name: "East Upper Stairwell",     current_congestion_count: 50 },
  { id: 432, parent_gate_id: 316, path_name: "East Upper Ramp",          current_congestion_count: 60 },
  { id: 433, parent_gate_id: 317, path_name: "West Lower Concourse",     current_congestion_count: 55 },
  { id: 434, parent_gate_id: 317, path_name: "West Lower Ramp",          current_congestion_count: 68 },
  { id: 435, parent_gate_id: 318, path_name: "West Upper Stairwell",     current_congestion_count: 40 },
  { id: 436, parent_gate_id: 318, path_name: "West Upper Corridor",      current_congestion_count: 52 },
  { id: 437, parent_gate_id: 319, path_name: "North Terrace Ramp",       current_congestion_count: 78 },
  { id: 438, parent_gate_id: 319, path_name: "North Terrace Stairwell",  current_congestion_count: 85 },
  // Chennai Trade Centre Gates
  { id: 439, parent_gate_id: 320, path_name: "Floor Entry Tunnel A",     current_congestion_count: 88 },
  { id: 440, parent_gate_id: 320, path_name: "Floor Entry Tunnel B",     current_congestion_count: 75 },
  { id: 441, parent_gate_id: 321, path_name: "VIP Lounge Corridor",      current_congestion_count: 10 },
  { id: 442, parent_gate_id: 321, path_name: "VIP Private Lift",         current_congestion_count: 8  },
  { id: 443, parent_gate_id: 322, path_name: "Gallery N Escalator",      current_congestion_count: 45 },
  { id: 444, parent_gate_id: 322, path_name: "Gallery N Stairwell",      current_congestion_count: 60 },
  { id: 445, parent_gate_id: 323, path_name: "Gallery S Escalator",      current_congestion_count: 35 },
  { id: 446, parent_gate_id: 323, path_name: "Gallery S Stairwell",      current_congestion_count: 50 },
  // Marina Beach Grounds Gates
  { id: 447, parent_gate_id: 324, path_name: "Pavilion VIP Walkway",     current_congestion_count: 15 },
  { id: 448, parent_gate_id: 324, path_name: "Pavilion Side Path",       current_congestion_count: 22 },
  { id: 449, parent_gate_id: 325, path_name: "North Lawn Path A",        current_congestion_count: 55 },
  { id: 450, parent_gate_id: 325, path_name: "North Lawn Path B",        current_congestion_count: 68 },
  { id: 451, parent_gate_id: 326, path_name: "South Lawn Path A",        current_congestion_count: 70 },
  { id: 452, parent_gate_id: 326, path_name: "South Lawn Path B",        current_congestion_count: 80 },
  { id: 453, parent_gate_id: 327, path_name: "East General Corridor",    current_congestion_count: 82 },
  { id: 454, parent_gate_id: 327, path_name: "East General Walkway",     current_congestion_count: 88 },
  { id: 455, parent_gate_id: 328, path_name: "West General Corridor",    current_congestion_count: 65 },
  { id: 456, parent_gate_id: 328, path_name: "West General Walkway",     current_congestion_count: 72 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// 🔄  LIVE CROWD SIMULATION
// Every 10 seconds, nudge all congestion values by ±12 (gates) / ±10 (paths).
// Clamped so values stay realistic between 5 and 98.
// ═══════════════════════════════════════════════════════════════════════════════
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function randomDelta(d) { return Math.floor(Math.random() * (d * 2 + 1)) - d; }

setInterval(() => {
  outer_gates.forEach(g  => { g.current_congestion_count  = clamp(g.current_congestion_count  + randomDelta(12), 5, 98); });
  internal_paths.forEach(p => { p.current_congestion_count = clamp(p.current_congestion_count + randomDelta(10), 5, 98); });
  console.log(`[${new Date().toLocaleTimeString()}] 🔄 Simulation tick`);
}, 10000);

// ═══════════════════════════════════════════════════════════════════════════════
// 🔧  HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════
function getTrafficLabel(n) {
  if (n <= 40) return "Clear";
  if (n <= 75) return "Moderate";
  return "Heavy";
}

function computeEntryWindow(eventTime, seatNumber) {
  const [timePart, meridian] = eventTime.split(" ");
  const [hStr, mStr] = timePart.split(":");
  let h = parseInt(hStr), m = parseInt(mStr);
  if (meridian === "PM" && h !== 12) h += 12;
  if (meridian === "AM" && h === 12) h = 0;
  const firstChar = seatNumber.trim()[0].toUpperCase();
  const rowOffset = (firstChar >= "A" && firstChar <= "Z")
    ? firstChar.charCodeAt(0) - 65
    : Math.floor(parseInt(seatNumber) / 10);
  const start = h * 60 + m - 45 + rowOffset * 2;
  const end   = start + 20;
  function fmt(mins) {
    let hh = Math.floor(mins / 60) % 24, mm = mins % 60;
    const p = hh >= 12 ? "PM" : "AM";
    if (hh > 12) hh -= 12; if (hh === 0) hh = 12;
    return `${hh}:${mm.toString().padStart(2,"0")} ${p}`;
  }
  return `${fmt(start)} – ${fmt(end)}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 📡  API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

// ── GET /api/venues ──────────────────────────────────────────────────────────
app.get("/api/venues", (req, res) => res.json(venues));

// ── GET /api/events?venue_id=1 ───────────────────────────────────────────────
app.get("/api/events", (req, res) => {
  const vid = parseInt(req.query.venue_id);
  if (!vid) return res.status(400).json({ error: "venue_id required" });
  res.json(events.filter(e => e.venue_id === vid));
});

// ── GET /api/zones?venue_id=1 ────────────────────────────────────────────────
app.get("/api/zones", (req, res) => {
  const vid = parseInt(req.query.venue_id);
  if (!vid) return res.status(400).json({ error: "venue_id required" });
  res.json(price_zones.filter(z => z.venue_id === vid));
});

// ── GET /api/live-status ─────────────────────────────────────────────────────
app.get("/api/live-status", (req, res) => {
  res.json({
    outer_gates: outer_gates.map(g => ({ ...g, traffic_label: getTrafficLabel(g.current_congestion_count) })),
    internal_paths: internal_paths.map(p => ({ ...p, traffic_label: getTrafficLabel(p.current_congestion_count) })),
  });
});

// ── GET /api/database ────────────────────────────────────────────────────────
// 🗄️ DATABASE VIEWER ENDPOINT
// Visit http://localhost:4000/api/database in your browser to see all 5 tables
// as a nicely formatted HTML page — great for learning and debugging!
app.get("/api/database", (req, res) => {
  const format = req.query.format; // ?format=json for raw JSON
  if (format === "json") {
    return res.json({ venues, events, price_zones, outer_gates, internal_paths });
  }

  // Return pretty HTML table view
  function tableHtml(title, rows, keys) {
    const headers = keys.map(k => `<th style="padding:8px 14px;background:#1e293b;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid #334155">${k}</th>`).join("");
    const bodyRows = rows.map((row, i) => {
      const cols = keys.map(k => {
        const v = Array.isArray(row[k]) ? row[k].join(", ") : row[k];
        const isId = k === "id" || k.endsWith("_id");
        return `<td style="padding:8px 14px;border-bottom:1px solid #1e293b;color:${isId ? "#a78bfa" : "#e2e8f0"};font-family:monospace">${v}</td>`;
      }).join("");
      return `<tr style="background:${i%2===0?"#0f172a":"#111827"}">${cols}</tr>`;
    }).join("");
    return `
      <div style="margin-bottom:32px">
        <h2 style="color:#f8fafc;font-size:18px;margin:0 0 10px;padding:0;display:flex;align-items:center;gap:8px">
          <span style="background:#7c3aed;color:white;border-radius:6px;padding:2px 10px;font-size:13px">${rows.length}</span>
          ${title}
        </h2>
        <div style="overflow-x:auto;border-radius:10px;border:1px solid #1e293b">
          <table style="border-collapse:collapse;width:100%;min-width:600px">
            <thead><tr>${headers}</tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
      </div>`;
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>StadiumGate — Database Viewer</title>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #020617; font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; padding: 32px 24px; min-height:100vh; }
    h1 { color: #f8fafc; font-size: 26px; margin-bottom: 6px; }
    .sub { color: #64748b; font-size:14px; margin-bottom:32px; }
    .badge { display:inline-block;background:#7c3aed22;color:#a78bfa;border:1px solid #7c3aed44;border-radius:20px;padding:4px 14px;font-size:13px;margin-right:8px;margin-bottom:24px;cursor:pointer;text-decoration:none }
    .badge:hover { background:#7c3aed44 }
    .note { background:#0f2027;border:1px solid #0ea5e955;border-radius:8px;padding:14px 18px;color:#67e8f9;font-size:13px;margin-bottom:28px;line-height:1.7 }
  </style>
</head>
<body>
  <h1>🗄️ StadiumGate — Live Database Viewer</h1>
  <p class="sub">All 5 in-memory tables. Congestion values update every 10s — refresh page to see new values.</p>
  <a href="/api/database?format=json" class="badge" target="_blank">📋 Raw JSON export</a>
  <a href="/api/live-status" class="badge" target="_blank">📡 Live Status Feed</a>
  <div class="note">
    <strong>How to add data:</strong> Open <code>server.js</code> and add rows to the arrays below the "DATABASE" comment.<br>
    • Add a <strong>venue</strong> → new row in <code>venues[]</code><br>
    • Add an <strong>event</strong> → new row in <code>events[]</code> with matching <code>venue_id</code><br>
    • Add <strong>zones</strong> → rows in <code>price_zones[]</code> with gate IDs in <code>allowed_outer_gates</code><br>
    • Add <strong>gates</strong> → rows in <code>outer_gates[]</code> • Add <strong>paths</strong> → rows in <code>internal_paths[]</code> with <code>parent_gate_id</code>
  </div>

  ${tableHtml("venues", venues, ["id","name","type","location","capacity","emoji"])}
  ${tableHtml("events", events, ["id","venue_id","title","date","time","category"])}
  ${tableHtml("price_zones", price_zones, ["id","venue_id","zone_name","ticket_price","allowed_outer_gates","color"])}
  ${tableHtml("outer_gates", outer_gates.map(g=>({...g,traffic:getTrafficLabel(g.current_congestion_count)})), ["id","venue_id","gate_name","current_congestion_count","traffic"])}
  ${tableHtml("internal_paths", internal_paths.map(p=>({...p,traffic:getTrafficLabel(p.current_congestion_count)})), ["id","parent_gate_id","path_name","current_congestion_count","traffic"])}
</body>
</html>`;
  res.send(html);
});

// ── POST /api/get-route ───────────────────────────────────────────────────────
// Core optimization engine — unchanged logic, now works for all 6 venues
app.post("/api/get-route", (req, res) => {
  const { venue_id, event_id, zone_id, seat_number } = req.body;
  if (!venue_id || !event_id || !zone_id || !seat_number)
    return res.status(400).json({ error: "Missing: venue_id, event_id, zone_id, seat_number" });

  const venue = venues.find(v => v.id === venue_id);
  const event = events.find(e => e.id === event_id && e.venue_id === venue_id);
  const zone  = price_zones.find(z => z.id === zone_id && z.venue_id === venue_id);

  if (!venue) return res.status(404).json({ error: `Venue ${venue_id} not found` });
  if (!event) return res.status(404).json({ error: `Event ${event_id} not found` });
  if (!zone)  return res.status(404).json({ error: `Zone ${zone_id} not found` });

  // Step A — filter legal gates for this zone
  const allowedGates = outer_gates
    .filter(g => zone.allowed_outer_gates.includes(g.id))
    .map(g => ({ ...g, traffic_label: getTrafficLabel(g.current_congestion_count) }));

  if (!allowedGates.length)
    return res.status(500).json({ error: "No gates configured for this zone" });

  // Step B — pick least-congested gate, compute entry window if heavy
  const [recommendedGate] = [...allowedGates].sort((a,b) => a.current_congestion_count - b.current_congestion_count);
  const entryWindow = recommendedGate.current_congestion_count > 75
    ? computeEntryWindow(event.time, seat_number) : null;
  const congestionWarning = entryWindow
    ? `${recommendedGate.gate_name} is at ${recommendedGate.current_congestion_count}% capacity. A time window has been assigned to flatten the entry rush.`
    : null;

  // Step C — pick best internal path from recommended gate
  const connectedPaths = internal_paths
    .filter(p => p.parent_gate_id === recommendedGate.id)
    .map(p => ({ ...p, traffic_label: getTrafficLabel(p.current_congestion_count) }));
  const [recommendedPath] = [...connectedPaths].sort((a,b) => a.current_congestion_count - b.current_congestion_count);
  const avoidedPath = connectedPaths.sort((a,b) => b.current_congestion_count - a.current_congestion_count)[0];

  const walkingInstructions = [
    `Head to ${recommendedGate.gate_name} — this is your only valid entry point for "${zone.zone_name}".`,
    entryWindow
      ? `⏰ Your time-phased entry window is ${entryWindow}. Arrive within this slot to avoid queues.`
      : `✅ No time restriction — gate congestion is manageable. Enter at your convenience.`,
    `Show your ticket QR code at the turnstile and proceed inside.`,
    connectedPaths.length > 1
      ? `Inside, avoid ${avoidedPath.path_name} (${avoidedPath.current_congestion_count}% congested).`
      : `Follow the directional signs inside.`,
    `Take ${recommendedPath.path_name} — currently the clearest internal route at ${recommendedPath.current_congestion_count}%.`,
    `Follow zone signs for "${zone.zone_name}" and locate seat ${seat_number}.`,
    `Event starts at ${event.time}. Gates open 90 minutes prior. Arrive early.`,
  ];

  res.json({
    venue, event, zone,
    recommended_gate: recommendedGate,
    all_allowed_gates: allowedGates,
    entry_window: entryWindow,
    congestion_warning: congestionWarning,
    recommended_path: recommendedPath,
    all_paths: connectedPaths,
    walking_instructions: walkingInstructions,
  });
});

// ── Start ────────────────────────────────────────────────────────────────────
const PORT = 4000;
app.listen(PORT, () => {
  console.log(`\n✅  StadiumGate API →  http://localhost:${PORT}`);
  console.log(`🗄️   Database viewer → http://localhost:${PORT}/api/database`);
  console.log(`📡   Live status     → http://localhost:${PORT}/api/live-status`);
  console.log(`🔄  Crowd simulation running every 10 seconds.\n`);
});
