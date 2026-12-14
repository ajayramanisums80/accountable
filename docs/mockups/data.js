// Shared sample figures for the three mockups, so they can be compared fairly.
// Today is Dec 14, 2026. The figures are consistent with each other:
// 40 deals in all (22 open, 12 won, 6 lost).

const BRAND = {
  sea: "#06D6A0", marigold: "#FFC145", coral: "#F78C6B", cerulean: "#118AB2", raspberry: "#EF476F",
  midnight: "#073B4C", mist: "#CDD8DB", bg: "#F0F4F5", line: "#E3EAEC", muted: "#56737D", slate: "#9AABB1",
  seaText: "#05775A", marigoldText: "#8A5A00", coralText: "#A4471F", ceruleanText: "#0C6E8F", raspberryText: "#BE1E47",
};

const STAGES = [
  { key: "new", name: "New", prob: 10, color: BRAND.sea, ink: BRAND.midnight },
  { key: "qualified", name: "Qualified", prob: 25, color: BRAND.marigold, ink: BRAND.midnight },
  { key: "proposal", name: "Proposal", prob: 50, color: BRAND.coral, ink: BRAND.midnight },
  { key: "negotiation", name: "Negotiation", prob: 75, color: BRAND.cerulean, ink: "#FFFFFF" },
  { key: "won", name: "Won", prob: 100, color: BRAND.midnight, ink: "#FFFFFF" },
  { key: "lost", name: "Lost", prob: 0, color: BRAND.slate, ink: BRAND.midnight },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WON_REVENUE = [18500, 24000, 0, 31200, 52800, 27500, 16400, 44900, 0, 61300, 38750, 22600];
const WON_COUNT = [1, 1, 0, 1, 2, 1, 1, 1, 0, 2, 1, 1];
const LOST_COUNT = [0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0];

// Deals on the board, in their board order. late = open and close date before today.
const DEALS = {
  new: [
    { name: "Bluejay office fit-out", org: "Bluejay Software", contact: "Grace Kim", value: 27000, close: "Mar 18, 2027" },
    { name: "Store POS rollout", org: "Granite Peak Outfitters", contact: "Owen Fitzgerald", value: 22000, close: "Mar 3, 2027" },
    { name: "Smart locks pilot", org: "Pinecrest Property Management", contact: "Jordan Lee", value: 18000, close: "Feb 12, 2027" },
    { name: "Imaging upgrade", org: "Brightwater Dental Group", contact: "Elena Ortiz", value: 12000, close: "Feb 27, 2027" },
    { name: "Dockside Wi-Fi", org: "Saltmarsh Marine", contact: "Nina Sorensen", value: 8500, close: "Feb 20, 2027" },
    { name: "Plotter lease", org: "Lumen & Vale Architects", contact: "Hannah Brooks", value: 6500, close: "Jan 30, 2027" },
  ],
  qualified: [
    { name: "Guest Wi-Fi", org: "Copperleaf Hotels", contact: "Aisha Karim", value: 31000, close: "Feb 6, 2027" },
    { name: "Chromebook carts", org: "Summit Ridge Schools", contact: "Rachel Nguyen", value: 28000, close: "Jan 15, 2027" },
    { name: "Site tablets", org: "Fieldstone Construction", contact: "Ben Hartley", value: 24500, close: "Jan 22, 2027" },
    { name: "Shop floor sensors", org: "Halden Manufacturing", contact: "Tom Gallagher", value: 22500, close: "Feb 19, 2027" },
    { name: "Clinic scheduling", org: "Ravenna Health Clinics", contact: "Carlos Mendes", value: 19500, close: "Dec 10, 2026", late: 4 },
    { name: "Second site POS", org: "Orbital Coffee Roasters", contact: "Laura Whitfield", value: 13000, close: "Jan 28, 2027" },
  ],
  proposal: [
    { name: "Branch kiosks", org: "Tidewater Credit Union", contact: "Sam Okafor", value: 46000, close: "Jan 9, 2027" },
    { name: "Warehouse sensors", org: "Meridian Freight", contact: "David Chen", value: 38500, close: "Dec 5, 2026", late: 9 },
    { name: "Access control", org: "Pinecrest Property Management", contact: "Jordan Lee", value: 33000, close: "Feb 2, 2027" },
    { name: "Practice software", org: "Brightwater Dental Group", contact: "Elena Ortiz", value: 23000, close: "Dec 22, 2026" },
    { name: "Rendering workstations", org: "Lumen & Vale Architects", contact: "Hannah Brooks", value: 21500, close: "Jan 20, 2027" },
  ],
  negotiation: [
    { name: "Data platform licence", org: "Kestrel Analytics", contact: "Priya Raman", value: 52000, close: "Dec 31, 2026" },
    { name: "Keycard system", org: "Copperleaf Hotels", contact: "Aisha Karim", value: 36000, close: "Jan 12, 2027" },
    { name: "Annual service contract", org: "Halden Manufacturing", contact: "Tom Gallagher", value: 29500, close: "Dec 8, 2026", late: 6 },
    { name: "Inventory scanners", org: "Granite Peak Outfitters", contact: "Owen Fitzgerald", value: 17500, close: "Dec 20, 2026" },
    { name: "Fleet tracking", org: "Saltmarsh Marine", contact: "Marcus Bell", value: 13500, close: "Jan 6, 2027" },
  ],
  won: [
    { name: "POS refresh", org: "Orbital Coffee Roasters", contact: "Laura Whitfield", value: 22600, close: "Dec 13, 2026" },
    { name: "Dashboards pilot", org: "Kestrel Analytics", contact: "Priya Raman", value: 38750, close: "Nov 21, 2026" },
    { name: "ATM monitoring", org: "Tidewater Credit Union", contact: "Sam Okafor", value: 42100, close: "Oct 16, 2026" },
    { name: "Lobby displays", org: "Copperleaf Hotels", contact: "Aisha Karim", value: 19200, close: "Oct 2, 2026" },
  ],
  lost: [
    { name: "Telehealth carts", org: "Ravenna Health Clinics", contact: "Carlos Mendes", value: 38000, close: "Nov 4, 2026" },
    { name: "Phone system", org: "Bluejay Software", contact: "Grace Kim", value: 24500, close: "Sep 18, 2026" },
    { name: "Classroom projectors", org: "Summit Ridge Schools", contact: "Rachel Nguyen", value: 12000, close: "Aug 2, 2026" },
  ],
};
// Totals for every deal in a column, including closed deals not drawn above.
const COLUMN_TOTALS = {
  won: { count: 12, value: 337950 },
  lost: { count: 6, value: 146500 },
};

// Cumulative funnel, worked out from the deals above, the won deals and the stage each lost deal was lost from.
const FUNNEL = [
  { key: "new", name: "New", value: 1027450, count: 40 },
  { key: "qualified", name: "Qualified", value: 921450, count: 33 },
  { key: "proposal", name: "Proposal", value: 741950, count: 25 },
  { key: "negotiation", name: "Negotiation", value: 524450, count: 18 },
  { key: "won", name: "Won", value: 337950, count: 12 },
];

const FOLLOW_UPS = [
  { date: "Dec 5", text: "Chase the signed order form", about: "Warehouse sensors", kind: "deal", overdue: true },
  { date: "Dec 9", text: "Send revised pricing for a 3-year term", about: "Annual service contract", kind: "deal", overdue: true },
  { date: "Dec 11", text: "Call back about onboarding dates", about: "Aisha Karim", kind: "contact", overdue: true },
  { date: "Today", text: "Demo for the finance team", about: "Branch kiosks", kind: "deal" },
  { date: "Dec 15", text: "Intro call with the new IT lead", about: "Ben Hartley", kind: "contact" },
  { date: "Dec 17", text: "Send the hotel case study", about: "Grace Kim", kind: "contact" },
  { date: "Dec 19", text: "Check budget approval", about: "Clinic scheduling", kind: "deal" },
];

// type: note | call | email | stage | customer. The last two are the app's own entries.
const RECENT = [
  { when: "Today, 10:42 AM", type: "stage", text: "Moved from Proposal to Negotiation", about: "Data platform licence" },
  { when: "Today, 9:15 AM", type: "call", text: "Confirmed they want the 2-year term", about: "Priya Raman" },
  { when: "Yesterday, 4:30 PM", type: "stage", text: "Moved from Negotiation to Won", about: "POS refresh" },
  { when: "Yesterday, 4:30 PM", type: "customer", text: "Became a customer", about: "Laura Whitfield" },
  { when: "Yesterday, 11:05 AM", type: "email", text: "Sent the security questionnaire", about: "Marcus Bell" },
  { when: "Dec 11, 2:20 PM", type: "note", text: "Board meets Jan 8 to approve the budget", about: "Chromebook carts" },
  { when: "Dec 11, 9:40 AM", type: "call", text: "Wants a site visit before signing", about: "David Chen" },
  { when: "Dec 10, 3:00 PM", type: "email", text: "Sent proposal v2 with phased rollout", about: "Access control" },
];

// ---- figures ----
const OPEN_KEYS = ["new", "qualified", "proposal", "negotiation"];
function stage(key) { return STAGES.find((s) => s.key === key); }
function columnFigures(key) {
  if (COLUMN_TOTALS[key]) {
    const t = COLUMN_TOTALS[key];
    return { count: t.count, value: t.value, expected: Math.round(t.value * stage(key).prob / 100) };
  }
  const deals = DEALS[key];
  const value = deals.reduce((a, d) => a + d.value, 0);
  return { count: deals.length, value, expected: Math.round(value * stage(key).prob / 100) };
}
function openFigures() {
  return OPEN_KEYS.reduce((acc, k) => {
    const f = columnFigures(k);
    return { count: acc.count + f.count, value: acc.value + f.value, expected: acc.expected + f.expected };
  }, { count: 0, value: 0, expected: 0 });
}

// ---- formatting ----
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const shortMoney = (n) => n >= 1000000 ? "$" + (n / 1000000).toFixed(2).replace(/\.?0+$/, "") + "M"
  : n >= 1000 ? "$" + (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : "$" + n;

// ---- icons (Lucide-style outlines, 24 x 24) ----
const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  deals: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="7" rx="1"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  customer: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/><path d="m16 11 2 2 4-4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  arrowUp: '<path d="m5 12 7-7 7 7M12 19V5"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
};
function icon(name, size = 18, stroke = "currentColor", width = 2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}
const NAV = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard" },
  { key: "organizations", label: "Organizations", icon: "building" },
  { key: "contacts", label: "Contacts", icon: "users" },
  { key: "deals", label: "Deals", icon: "deals" },
  { key: "pipeline", label: "Pipeline", icon: "pipeline" },
];
function currentView() { return location.hash === "#pipeline" ? "pipeline" : "dashboard"; }
