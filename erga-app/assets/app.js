'use strict';
/* Έργα (κήποι και φυτοδοχεία Konipot): ημερολόγιο έργων για το κινητό. Όλα μένουν στη συσκευή:
   τα κείμενα στο localStorage, οι φωτογραφίες στο IndexedDB. */

const NATIVE = window.Android || null;
const KEY = 'erga.v1';

const STAGES = [
  ['Παραλαβή υλικού', 'ΑΥΤΟΜΑΤΑ'], ['Αποτύπωση DXF', 'ΕΛΕΓΧΟΣ'], ['Ιδέες / προσχέδιο', 'ΕΛΕΓΧΟΣ'],
  ['Master plan', 'ΕΛΕΓΧΟΣ'], ['Φυτευτικό / ταμπέλες / κατάλογος', 'ΕΛΕΓΧΟΣ'], ['Άρδευση', 'ΕΛΕΓΧΟΣ'],
  ['Φωτισμός', 'ΕΛΕΓΧΟΣ'], ['Αρχιτεκτονικά', 'ΕΛΕΓΧΟΣ'], ['Χάραξη', 'ΕΛΕΓΧΟΣ'], ['Rhino 3D', 'ΕΛΕΓΧΟΣ'],
  ['Παρουσίαση', 'ΕΛΕΓΧΟΣ'], ['Οδηγίες φροντίδας', 'ΕΛΕΓΧΟΣ'], ['Προϋπολογισμός / προσφορά', 'ΕΛΕΓΧΟΣ'],
];
const STATES = ['⬜', '🟡', '🟢', '⏭'];
// Φάσεις κατασκευής κήπου (όπως τις δουλεύει ο χρήστης). Οι εργασίες είναι μόνο επιλογές στο μενού, όχι υποχρεωτικές.
// cats: οι κατηγορίες εξόδων (Οικονομικά) που ανήκουν σε κάθε φάση, για το κόστος υλικών της.
const BUILD = [
  { k: 'prep', name: 'Προετοιμασία', icon: '🪓', tasks: ['Κλαδέματα', 'Χωματουργικά'], cats: [] },
  { k: 'irr', name: 'Αρδευτικά', icon: '💧', tasks: ['Υποδομή', 'ΦΕΑ', 'Πότισμα'], cats: ['Άρδευση'] },
  { k: 'plant', name: 'Φυτεύσεις', icon: '🌳', tasks: ['Δένδρα', 'Θάμνοι', 'Γκαζόν'], cats: ['Φυτά', 'Γκαζόν'] },
  { k: 'deco', name: 'Διακοσμητικά', icon: '🪨', tasks: ['Ψηφίδες', 'Άλλα διακοσμητικά'], cats: ['Ψηφίδα'] },
  { k: 'hand', name: 'Παράδοση', icon: '🤝', tasks: ['Καθαρισμός', 'Έλεγχος'], cats: [] },
];
const STATE_NAMES = { '⬜': 'δεν ξεκίνησε', '🟡': 'σε εξέλιξη', '🟢': 'ολοκληρώθηκε', '⏭': 'δεν χρειάζεται' };
const MODES = ['ΑΥΤΟΜΑΤΑ', 'ΕΛΕΓΧΟΣ', 'ΧΕΙΡΟΚΙΝΗΤΑ'];
const DIARY_TYPES = ['Ραντεβού', 'Επίσκεψη στο έργο', 'Τηλεφώνημα', 'Σημείωση'];
const CHANNELS = ['Viber', 'Email', 'Τηλέφωνο', 'SMS', 'WhatsApp', 'Συνάντηση', 'Άλλο'];
const DIRS = ['Από πελάτη', 'Προς πελάτη'];
const FIN_TYPES = ['Είσπραξη', 'Έξοδο'];
// Η προσφορά προς τον πελάτη χωρίζεται σε αυτές τις κατηγορίες (και στα υποέργα).
const OFFER_CATS = ['Φυτά', 'Άρδευση', 'Γκαζόν', 'Ψηφίδα', 'Φυτοδοχεία', 'Άλλα υλικά'];
const EXP_EXTRA = ['Εργατικά', 'Μικροέξοδα', 'Μεταφορικά', 'Άλλο'];
// Μικροέξοδα του έργου: ένα πάτημα και το ποσό.
const SMALL_KINDS = [['☕', 'Κολατσιό / καφές'], ['⛽', 'Βενζίνη'], ['🔩', 'Μικροϋλικά'], ['🅿️', 'Διόδια / πάρκινγκ'], ['🧾', 'Άλλο']];
// Υλικά που μετράει στο έργο. Πάχος / ειδ. βάρος μόνο όπου τα έδωσε ο χρήστης (ψηφίδα: 4 εκ., 1500 κιλά/m³).
const QTY_PRESETS = [
  { name: 'Ψηφίδα', cat: 'Ψηφίδα', unit: 'm²', thick: '4', dens: '1500' },
  { name: 'Γκαζόν', cat: 'Γκαζόν', unit: 'm²' },
  { name: 'Αρδευτικά', cat: 'Άρδευση', unit: 'λίστα' },
  { name: 'Φυτοδοχεία', cat: 'Φυτοδοχεία', unit: 'τεμ.' },
  { name: 'Χώμα', cat: 'Άλλα υλικά', unit: 'm²' },
  { name: 'Μπορντούρα', cat: 'Άλλα υλικά', unit: 'm' },
];
// «λίστα»: μόνο γραμμές, χωρίς υπολογισμό (π.χ. αρδευτικά, που είναι πολλά μικρά).
const QTY_UNITS = ['m²', 'm', 'τεμ.', 'λίστα'];
// Φυτοδοχεία Konipot, από το φύλλο «ΠΑΡΑΓΓΕΛΙΑ / ΤΕΧΝΙΚΕΣ ΠΡ. / ΠΡΟΣΦΟΡΑ» του χρήστη (καρτέλα ΔΕΔΟΜΕΝΑ).
// Είδος: «Αυτόματα» όπως στο φύλλο (κύβος, στήλη, ζαρντινιέρα, γωνιακό από τις διαστάσεις).
const POT_FORMS = ['Αυτόματα', 'Ζαρντινιέρα', 'Γλάστρα', 'Κύβος', 'Στήλη', 'Γωνιακό', 'Ειδική κατασκευή'];
const POT_SERIES = {
  PREMIUM: { desc: 'Πατητή τσιμεντοκονία λεπτής κοκκομετρίας', pal: 'Novamix', tex: ['Λεία'], cost: 100 },
  NATURAL: { desc: 'Φυσικό υλικό με φυσικές βαφές', pal: 'Φυσικές βαφές', tex: ['Λεία'], cost: 90 },
  ESSENTIAL: { desc: 'Πατητή τσιμεντοκονία ISOMAT (χονδρόκοκκη)', pal: 'ISOMAT', tex: ['Λεία', 'Πωρόλιθος', 'Γραμμική'], cost: 80 },
  'ΒΟΤΣΑΛΑΚΙ': { desc: 'Βοτσαλάκι', pal: 'ISOMAT', tex: ['Βοτσαλάκι'], cost: 80, check: true },
  'ΓΡΑΝΙΤΟΚΟΝΙΑ': { desc: 'Γρανιτοκονία', pal: 'ISOMAT', tex: ['Λεία'], cost: 80, check: true },
  'ΜΑΡΜΑΡΟΚΟΝΙΑ': { desc: 'Μαρμαροκονία', pal: 'ISOMAT', tex: ['Λεία'], cost: 80, check: true },
  'ΠΕΤΡΙΝΟ': { desc: 'Πέτρινο', pal: 'ISOMAT', tex: ['Ανάγλυφη'], cost: 80, check: true },
};
// Από το φύλλο «ΠΡΟΣΦΟΡΑ ΠΕΛΑΤΗ» του χρήστη: τεχνικά χαρακτηριστικά και όροι.
const POT_TERMS = {
  valid: '30 ημερολογιακές ημέρες',
  delivery: '25–35 εργάσιμες ημέρες από επιβεβαίωση παραγγελίας.',
  weight: 'Το βάρος υπολογίζεται ανά τεμάχιο και κοινοποιείται πριν την παράδοση. Στις τιμές περιλαμβάνονται τα μεταφορικά.',
  warranty: '5 χρόνια εγγύηση κατασκευαστικής αρτιότητας.',
  holes: 'Οπές αποστράγγισης κατεργασμένες εν εργοστασίω σε τυποποιημένες θέσεις (προαιρετικά αποστράγγιση με πλαστική γωνία).',
  drain: 'Πλαστική γωνία ενσωματωμένη στην οπή με έξοδο για λάστιχο Φ16 — επιπλέον χρέωση 4,00€ / τεμάχιο.',
  pay: '60% προκαταβολή κατά την επιβεβαίωση — 40% πριν την παράδοση.',
  changes: 'Τυχόν αλλαγές διαστάσεων ή ποσοτήτων γίνονται αποδεκτές εντός 5 εργασίμων από αποδοχή προσφοράς.',
};
const POT_STATES = ['Προσφορά', 'Παραγγελία', 'Σε παραγωγή', 'Έτοιμη', 'Παραδόθηκε', 'Ακυρώθηκε'];
const KINDS = { garden: ['🌿', 'Κήποι'], pot: ['🪴', 'Φυτοδοχεία'], study: ['📐', 'Μελέτες'] };
const PAY_CATS = ['Προκαταβολή', '1η δόση', '2η δόση', '3η δόση', '4η δόση', '5η δόση', 'Εξόφληση', 'Επιπλέον εργασίες', 'Άλλο'];
const OFFER_STATES = ['Δεν στάλθηκε', 'Στάλθηκε', 'Εγκρίθηκε', 'Απορρίφθηκε'];
const PHOTO_CATS = ['Πεδίο', 'Σχέδιο', 'Πριν', 'Κατά τη διάρκεια', 'Μετά', 'Φυτό', 'Έγγραφο'];
const PLANT_CATS = ['Δέντρο', 'Θάμνος', 'Πόα / πολυετές', 'Αναρριχώμενο', 'Χλοοτάπητας', 'Εδαφοκάλυψη', 'Άλλο'];
const SEED_LIBRARY = [
  ['Citrus limon', 'Λεμονιά', 'Δέντρο'], ['Ficus microcarpa', 'Φίκος', 'Δέντρο'],
  ['Erigeron karvinskianus', 'Εριγέρο', 'Πόα / πολυετές'], ['Pittosporum tobira', 'Πιττόσπορο', 'Θάμνος'],
  ['Lavandula angustifolia', 'Λεβάντα', 'Θάμνος'], ['Pistacia lentiscus', 'Σχίνος', 'Θάμνος'],
  ['Nandina domestica', 'Ναντίνα', 'Θάμνος'], ['Salvia microphylla', 'Σάλβια μικρόφυλλη', 'Θάμνος'],
  ['Myrtus communis', 'Μυρτιά', 'Θάμνος'], ["Photinia × fraseri 'Red Robin'", 'Φωτίνια', 'Θάμνος'],
  ['Hebe (Veronica) sp.', 'Βερόνικη', 'Θάμνος'],
];

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoDay(new Date());
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const money = v => new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' }).format(num(v));
const fmtN = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('el-GR', { maximumFractionDigits: d });
const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
function fmtDate(s, withDay) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  if (!d) return s;
  const out = `${d}/${m}/${y}`;
  return withDay ? `${DAYS[new Date(+y, +m - 1, +d).getDay()]} ${out}` : out;
}
const byDateDesc = (a, b) => ((b.date || '') + (b.time || '')).localeCompare((a.date || '') + (a.time || ''));
const byDateAsc = (a, b) => -byDateDesc(a, b);
function toast(m) { if (NATIVE) NATIVE.toast(m); else console.log(m); }
function slug(s) {
  const map = { α:'a',β:'v',γ:'g',δ:'d',ε:'e',ζ:'z',η:'i',θ:'th',ι:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o' };
  return String(s || 'ergo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[α-ω]/g, c => map[c] || c).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase() || 'ERGO';
}

const FIRST_NAMES = ('γιωργος γεωργιος κωνσταντινος κωστας νικολαος νικος ιωαννης γιαννης δημητρης δημητριος παναγιωτης '
  + 'βασιλης βασιλειος χρηστος χρηστος αθανασιος θανασης μιχαλης μιχαηλ ευαγγελος βαγγελης σπυρος σπυριδων αντωνης '
  + 'αντωνιος ανδρεας στελιος στυλιανος αλεξανδρος αλεξης πετρος παυλος θοδωρης θεοδωρος σταυρος μανος εμμανουηλ '
  + 'μανωλης ηλιας τασος αναστασιος φωτης γρηγορης λευτερης ελευθεριος αριστος στεφανος χαραλαμπος μπαμπης '
  + 'μαρια ελενη αικατερινη κατερινα βασιλικη σοφια αγγελικη γεωργια δημητρα ευαγγελια ιωαννα χριστινα αννα '
  + 'ειρηνη παναγιωτα δεσποινα φωτεινη ευγενια μαρινα κωνσταντινα νικολετα αλεξανδρα ελευθερια σταυρουλα '
  + 'χαρα ζωη αθηνα αργυρω ολγα τατιανα ροδουλα στελλα βαγγελιω πολυ λενα').split(/\s+/);
const plain = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// "Κωνσταντίνος Βερνέζος" or "Νανούρης Γιώργος" → { surname, first }
function splitName(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (w.length < 2) return { surname: w[0] || '', first: '' };
  if (FIRST_NAMES.includes(plain(w[0])) && !FIRST_NAMES.includes(plain(w[w.length - 1])))
    return { first: w[0], surname: w.slice(1).join(' ') };
  if (FIRST_NAMES.includes(plain(w[w.length - 1]))) return { surname: w.slice(0, -1).join(' '), first: w[w.length - 1] };
  return { first: w.slice(0, -1).join(' '), surname: w[w.length - 1] };
}
const projectTitle = p => [p.client.surname, p.location].filter(Boolean).join(' ') || p.client.name || 'Χωρίς όνομα';

/* ---------- data ---------- */
let db = load();
function load() {
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  if (!d) d = { projects: [], library: SEED_LIBRARY.map(([latin, greek, cat]) => ({ id: uid(), latin, greek, cat })), settings: { studio: 'greeNPhoria' } };
  d.projects ||= []; d.library ||= []; d.settings ||= {}; d.partners ||= [];
  d.projects.forEach(fixProject);
  // 1.19: κάθε εργαζόμενος έργου δένεται με συνεργάτη, για το συγκεντρωτικό ανά συνεργάτη.
  for (const p of d.projects) for (const w of p.finance.workers) {
    let pt = d.partners.find(x => x.id === w.pid) || d.partners.find(x => x.name === w.name);
    if (!pt && w.name) { pt = { id: uid(), name: w.name }; d.partners.push(pt); }
    if (pt) w.pid = pt.id;
  }
  // «Μισή μέρα» δεν υπάρχει πια: το μεροκάματο γράφεται με το ποσό του (μισό ποσό, φανερό και διορθώσιμο).
  for (const p of d.projects) for (const e of p.work || []) if (e.half) {
    e.wages ||= {};
    for (const id of e.who) { const w = p.finance.workers.find(x => x.id === id), r = num(e.wages[id] || w?.wage);
      if (r) e.wages[id] = String(Math.round(r * 50) / 100); }
    e.half = false;
  }
  return d;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { alert('Δεν χωράνε άλλα δεδομένα στη μνήμη της εφαρμογής. Κάνε εξαγωγή αντιγράφου και σβήσε παλιά έργα.'); }
}
function newProject(v = {}) {
  return fixProject({ id: uid(), created: today(), name: '', code: '', ...v });
}
function fixProject(p) {
  p.client ||= {};
  if (!p.client.surname && p.client.name) Object.assign(p.client, splitName(p.client.name));
  if (!p.client.surname && p.name && p.name !== 'Χωρίς όνομα') p.client.surname = p.name.replace(/^κήπος\s+/i, '').trim();
  if (p.client.surname) p.client.name = [p.client.first, p.client.surname].filter(Boolean).join(' ');
  p.name = projectTitle(p); p.brief ||= {}; p.site ||= {}; p.finance ||= { items: [] }; p.finance.items ||= []; p.finance.workers ||= [];
  p.stages ||= STAGES.map(([, mode]) => ({ state: '⬜', mode, files: '', note: '' }));
  while (p.stages.length < STAGES.length) p.stages.push({ state: '⬜', mode: STAGES[p.stages.length][1], files: '', note: '' });
  for (const k of ['diary', 'comms', 'plants', 'photos', 'todos', 'decisions', 'subs', 'quants']) p[k] ||= [];
  p.finance.lines ||= [];
  p.build ||= {}; p.work ||= [];
  p.kind ||= 'garden'; p.pots ||= []; p.potState ||= 'Προσφορά';
  p.potSpec ||= { series: 'NATURAL', tex: 'Λεία', color: '', feet: true, drain: true };
  // 1.7: η τιμή του υποέργου πάει στην προσφορά (Οικονομικά).
  for (const x of p.subs) if (x.price !== undefined) {
    if (num(x.price) && !p.finance.lines.some(l => l.sid === x.id)) p.finance.lines.push({ id: uid(), sid: x.id, amount: x.price });
    delete x.price;
  }
  return p;
}
const proj = id => db.projects.find(p => p.id === id);
function currentStage(p) { const i = p.stages.findIndex(s => s.state === '⬜' || s.state === '🟡'); return i < 0 ? null : i; }
function stageProgress(p) { const n = p.stages.filter(s => s.state === '🟢' || s.state === '⏭').length; return n / p.stages.length; }
function finance(p) {
  const f = p.finance;
  const inc = f.items.filter(i => i.type === 'Είσπραξη' && !i.planned).reduce((s, i) => s + num(i.amount), 0);
  const exp = f.items.filter(i => i.type === 'Έξοδο' && !i.planned).reduce((s, i) => s + num(i.amount), 0);
  const plannedInc = f.items.filter(i => i.type === 'Είσπραξη' && i.planned).reduce((s, i) => s + num(i.amount), 0);
  const offer = offerTotal(p);
  const agreed = num(f.agreed) || (f.offerState === 'Εγκρίθηκε' ? offer : 0);
  return { offer, agreed, inc, exp, plannedInc, due: agreed - inc, profit: (agreed || inc) - exp };
}
function offerTotal(p) {
  if (p.kind === 'pot') return num(p.finance.offer) || potPrice(p).final;
  if (p.kind === 'study') return num(p.finance.offer);
  // Το ποσό που έγραψες ως προσφορά στον πελάτη μετράει· αλλιώς το άθροισμα των κατηγοριών.
  return num(p.finance.offer) || linesTotal(p);
}
function linesTotal(p) { return (p.finance.lines ||= []).reduce((s, l) => s + num(l.amount), 0);
}

// Τα PDF βγαίνουν με το όνομα της δουλειάς: κήποι → Outdoor Design (με λογότυπο), φυτοδοχεία → KONIPOT.
function brand(p) {
  const s = db.settings;
  return p && p.kind === 'pot'
    ? { name: s.brandPot || 'KONIPOT', contact: s.contactPot || '' }
    : { name: s.brandGarden || 'Outdoor Design', contact: s.contact || '', logo: 'outdoor-design-logo.png' };
}
/* ---------- διεύθυνση / χάρτης ---------- */
const URL_RE = /https?:\/\/\S+/i;
const MAPS_RE = /https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+\/maps)\S*/i;
function addrText(a) { const t = String(a || '').replace(URL_RE, '').replace(/\s+/g, ' ').trim(); return t || (URL_RE.test(a || '') ? '📍 σημείο στο Google Maps' : ''); }
function mapHref(p) {
  const c = p.client, u = (c.address || '').match(URL_RE);
  if (u) return u[0];
  if (c.geo) return `geo:${c.geo}?q=${c.geo}`;
  return `geo:0,0?q=${encodeURIComponent(c.address || p.location || '')}`;
}
let formGeo = '', formCid = '';
window.onLocation = r => {
  const btn = $('#hereBtn'); if (btn) btn.textContent = '📍 Διεύθυνση: εδώ που είμαι';
  if (!r || r.error) {
    toast(r && r.error === 'denied' ? 'Χρειάζεται άδεια τοποθεσίας' : r && r.error === 'off' ? 'Άνοιξε την τοποθεσία (GPS) στο κινητό' : 'Δεν βρέθηκε θέση, δοκίμασε ξανά έξω');
    return;
  }
  formGeo = `${r.lat.toFixed(6)},${r.lng.toFixed(6)}`;
  const a = $('#frm [name=c_address]');
  if (a) {
    a.value = [r.street, r.area].filter(Boolean).join(', ') || r.line || formGeo;
    a.closest('details')?.setAttribute('open', ''); a.scrollIntoView({ block: 'center' });
  }
  const loc = $('#frm [name=location]'); if (loc && !loc.value && r.area) loc.value = r.area;
  toast(r.acc ? `Θέση με ακρίβεια ~${Math.round(r.acc)} μ.` : 'Θέση βρέθηκε');
};

/* ---------- φυτοδοχεία (Konipot) ---------- */
// Διαστάσεις σε εκ. Επιφάνεια όπως στο φύλλο: 4 πλευρές + πάτος, 2(Μ+Π)·Υ + Μ·Π, και το ίδιο για το 2ο σκέλος των γωνιακών.
// Όγκος Μ·Π·Υ (+ 2ο σκέλος) σε λίτρα.
function potCalc(x) {
  const cm = v => num(v) / 100;
  const L = cm(x.L), W = cm(x.W) || L, H = cm(x.H), q = num(x.qty) || 1;
  const L2 = cm(x.L2), W2 = cm(x.W2) || W, H2 = cm(x.H2) || H;
  const m2 = 2 * (L + W) * H + L * W + (L2 ? 2 * (L2 + W2) * H2 + L2 * W2 : 0);
  const lt = (L * W * H + (L2 ? L2 * W2 * H2 : 0)) * 1000;
  return { q, m2: m2 * q, lt: lt * q };
}
// Όπως η στήλη ΕΙΔΟΣ του φύλλου, όταν το είδος είναι «Αυτόματα».
function potKind(x) {
  if (x.form && x.form !== 'Αυτόματα') return x.form;
  const L = num(x.L), W = num(x.W) || L, H = num(x.H);
  if (num(x.L2)) return 'Γωνιακό';
  if (L === W && L === H) return 'Κύβος';
  if (L < H && W < H) return 'Στήλη';
  return 'Ζαρντινιέρα';
}
function potTotals(p) {
  return p.pots.reduce((t, x) => { const c = potCalc(x); t.q += c.q; t.m2 += c.m2; t.lt += c.lt; return t; }, { q: 0, m2: 0, lt: 0 });
}
function potCosts() {
  const c = db.settings.potCost ||= {};
  for (const [k, v] of Object.entries(POT_SERIES)) if (c[k] === undefined) c[k] = String(v.cost);
  c.coef ??= '4'; c.vat ??= '24';
  return c;
}
// Όπως το φύλλο ΤΙΜΟΛΟΓΗΣΗ: λιανική με ΦΠΑ = m² × κόστος σειράς × συντελεστής. Η έκπτωση πάνω στην καθαρή αξία.
// Ειδική κατασκευή: τιμή αποκοπής ανά τεμάχιο με ΦΠΑ· κόστος = τιμή / συντελεστή.
function potPrice(p, pots = p.pots, disc = p.finance.disc) {
  const c = potCosts(), coef = num(c.coef) || 4, vat = num(c.vat), d = num(disc);
  const lines = pots.map(x => {
    const k = potCalc(x);
    let cost, retail;
    if (potKind(x) === 'Ειδική κατασκευή' && num(x.lump)) { retail = num(x.lump) * k.q; cost = retail / coef; }
    else { cost = k.m2 * num(c[x.series]); retail = cost * coef; }
    return { x, q: k.q, m2: k.m2, cost, retail, unit: retail / k.q, final: retail * (1 - d / 100) };
  });
  const sum = k => lines.reduce((s, l) => s + l[k], 0);
  const cost = sum('cost'), retail = sum('retail'), final = retail * (1 - d / 100);
  const net = retail / (1 + vat / 100), netAfter = final / (1 + vat / 100);
  return { lines, cost, retail, final, disc: d, net, netAfter, vat, profit: netAfter - cost };
}
function potDims(x) { return [x.L, x.W || x.L, x.H].map(v => v || '?').join('×') + (num(x.L2) ? ` + ${[x.L2, x.W2 || x.W || x.L, x.H2 || x.H].join('×')}` : ''); }
// Γραμμή «120x40x50 x2» (εκ.): μήκος, πλάτος, ύψος, τεμάχια. Με 2 αριθμούς: γλάστρα Μ×Μ×Υ. Κάτω από 10 = μέτρα.
function parsePotLine(t) {
  const n = (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(num);
  if (n.length < 2) return null;
  let [L, W, H, q] = n.length === 2 ? [n[0], n[0], n[1], 1] : [n[0], n[1], n[2], n[3] || 1];
  if (Math.max(L, W, H) < 10) { L *= 100; W *= 100; H *= 100; }
  const r = v => String(Math.round(v * 10) / 10);
  return { L: r(L), W: r(W), H: r(H), qty: String(q) };
}
function potSpecText(x) {
  return [x.series, x.tex, x.color, x.feet ? 'ποδαράκια' : 'χωρίς ποδαράκια', x.drain ? 'αποχέτευση' : 'χωρίς αποχέτευση'].filter(Boolean).join(' · ');
}
function potSummary(p) {
  const t = potTotals(p);
  return t.q ? `${fmtN(t.q, 0)} τεμ. · ${fmtN(t.m2)} m² · ${fmtN(t.lt, 0)} lt` : '';
}
function potsSec(p) {
  const sp = p.potSpec, t = potTotals(p);
  return `<div class="card"><h3><span class="sp">⚙️ Γενικές προδιαγραφές</span><button class="act" data-a="editPotSpec">✎</button></h3>
    <div>${esc(potSpecText(sp)) || '—'}</div><div class="mute small">${esc(POT_SERIES[sp.series]?.pal || '')}</div></div>
    <div class="btns"><button class="btn sm" data-a="addPot">＋ Φυτοδοχείο</button></div>
    ${p.pots.map((x, i) => { const c = potCalc(x); return `<div class="item" data-a="editPot" data-id="${x.id}">
      <div class="row wrap"><div class="grow" style="font-weight:600">${i + 1}. ${esc(potKind(x))} ${esc(potDims(x))}</div><div class="t">× ${esc(x.qty || '1')}</div></div>
      <div class="mute small">${esc(potSpecText(x))}</div>
      ${x.notes ? `<div class="mute small" style="white-space:pre-wrap">${esc(x.notes)}</div>` : ''}
      <div style="margin-top:4px">${fmtN(c.m2)} m² · ${fmtN(c.lt, 0)} lt</div></div>`; }).join('')
    || '<div class="empty">Γράψε τα φυτοδοχεία της παραγγελίας: είδος, διαστάσεις σε εκ., τεμάχια.</div>'}
    ${t.q ? `<div class="qtot"><b>${fmtN(t.q, 0)} τεμ.</b><span><b>${fmtN(t.m2)} m²</b> επιφάνεια</span><span><b>${fmtN(t.lt, 0)} lt</b> όγκος (χώμα)</span></div>` : ''}`;
}
function potForm(p, x) {
  const isNew = !x, sp = p.potSpec;
  x ||= { id: uid(), form: 'Αυτόματα', qty: '1', series: sp.series, tex: sp.tex, color: sp.color, feet: sp.feet, drain: sp.drain };
  if (!POT_FORMS.includes(x.form)) x.form = 'Αυτόματα';
  form({ title: isNew ? 'Νέο φυτοδοχείο' : `${potKind(x)} ${potDims(x)}`,
    fields: [[{ k: 'L', label: 'Μήκος (εκ.)', type: 'decimal' }, { k: 'W', label: 'Πλάτος (εκ.)', type: 'decimal' }],
      [{ k: 'H', label: 'Ύψος (εκ.)', type: 'decimal' }, { k: 'qty', label: 'Τεμάχια', type: 'decimal' }],
      { k: 'form', label: 'Είδος', type: 'select', options: POT_FORMS, more: true },
      [{ k: 'series', label: 'Σειρά', type: 'select', options: Object.keys(POT_SERIES), more: true }, { k: 'tex', label: 'Υφή', type: 'select', options: POT_SERIES[x.series]?.tex || ['Λεία'], more: true }],
      { k: 'color', label: 'Χρώμα / RAL', more: true },
      { k: 'feet', label: 'Ποδαράκια', type: 'check', more: true }, { k: 'drain', label: 'Αποχέτευση', type: 'check', more: true },
      [{ k: 'L2', label: 'Γωνιακό: 2ο σκέλος μήκος', type: 'decimal', more: true }, { k: 'W2', label: 'πλάτος (κενό = ίδιο)', type: 'decimal', more: true }],
      [{ k: 'H2', label: 'ύψος (κενό = ίδιο)', type: 'decimal', more: true }, { k: 'lump', label: 'Ειδική κατασκευή: € / τεμ. με ΦΠΑ', type: 'money', more: true }],
      { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
    value: x, extra: `<div class="mute small">Γλάστρα: αν δεν γράψεις πλάτος, παίρνει το μήκος. Το είδος βγαίνει μόνο του από τις διαστάσεις.</div>`,
    onSave: d => {
      if (!num(d.L) || !num(d.H)) { alert('Γράψε τουλάχιστον μήκος και ύψος.'); return false; }
      Object.assign(x, d); if (isNew) p.pots.push(x);
    },
    onDelete: isNew ? null : () => { if (!confirmDel('το φυτοδοχείο')) return false; p.pots = p.pots.filter(y => y !== x); } });
  seriesSync();
  if (isNew) setTimeout(() => $('#frm [name=L]')?.focus(), 200);
}
// Η υφή ακολουθεί τη σειρά (ESSENTIAL: λεία, πωρόλιθος, γραμμική· ΒΟΤΣΑΛΑΚΙ: βοτσαλάκι).
function seriesSync() {
  const s = $('#frm [name=series]'), t = $('#frm [name=tex]'); if (!s || !t) return;
  s.addEventListener('change', () => {
    const opts = POT_SERIES[s.value]?.tex || ['Λεία'], v = t.value;
    t.innerHTML = opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
  });
}
function potSpecForm(p) {
  const sp = p.potSpec;
  form({ title: 'Γενικές προδιαγραφές',
    fields: [[{ k: 'series', label: 'Σειρά', type: 'select', options: Object.keys(POT_SERIES) }, { k: 'tex', label: 'Υφή', type: 'select', options: POT_SERIES[sp.series]?.tex || ['Λεία'] }],
      { k: 'color', label: 'Χρώμα / RAL', ph: 'π.χ. Ε1' }, { k: 'feet', label: 'Ποδαράκια', type: 'check' }, { k: 'drain', label: 'Αποχέτευση', type: 'check' }],
    value: sp, extra: `<div class="mute small">Ισχύουν για τα νέα φυτοδοχεία. Αν αλλάξεις κάτι, ρωτάω αν θα αλλάξει και στα ήδη γραμμένα.</div>`,
    onSave: d => {
      const changed = Object.keys(d).filter(k => d[k] !== sp[k]);
      if (changed.length && p.pots.length && confirm('Να αλλάξουν αυτά και στα φυτοδοχεία που ήδη γράφτηκαν;'))
        p.pots.forEach(x => changed.forEach(k => { x[k] = d[k]; }));
      Object.assign(sp, d);
    } });
  seriesSync();
}
function potOfferText(p, pots = p.pots, disc = p.finance.disc) {
  const pr = potPrice(p, pots, disc), b = brand({ kind: 'pot' });
  const L = [`${b.name} · Προσφορά φυτοδοχείων${p && p.code ? ' αρ. ' + p.code : ''}`, ''];
  pr.lines.forEach((l, i) => L.push(`${i + 1}. ${potKind(l.x)} ${potDims(l.x)} εκ. · ${fmtN(l.q, 0)} τεμ. · ${[l.x.series, l.x.tex].filter(Boolean).join(' ')}: ${money(l.retail)}`));
  L.push('', `Σύνολο με ΦΠΑ: ${money(pr.retail)}`);
  if (pr.disc) L.push(`Έκπτωση ${fmtN(pr.disc)}%: −${money(pr.retail - pr.final)}`, `Τελικό με ΦΠΑ: ${money(pr.final)}`);
  L.push('', `Ισχύς προσφοράς ${POT_TERMS.valid}. Παράδοση ${POT_TERMS.delivery.replace(/\.$/, '')}. Στις τιμές περιλαμβάνονται τα μεταφορικά.`);
  if (b.contact) L.push('', b.contact);
  return L.join('\n');
}
// «Στο πόδι»: γραμμές διαστάσεων, σειρά, έκπτωση → τιμή αμέσως. Αποθηκεύεται ως παραγγελία ή στέλνεται με Viber.
function quickPotOffer() {
  const q = db.settings.quickPot ||= { series: 'ESSENTIAL', tex: 'Λεία', disc: '', lines: '' };
  const opts = (list, v) => list.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
  openSheet(`<h2><span>⚡ Γρήγορη προσφορά</span><button data-a="close">✕</button></h2>
    <label class="f"><span>Ένα φυτοδοχείο ανά γραμμή: μήκος x πλάτος x ύψος (εκ.) x τεμάχια</span>
      <textarea id="qpLines" class="big" style="min-height:7em" placeholder="120x40x50 x2&#10;60x60x60">${esc(q.lines)}</textarea></label>
    <div class="two"><label class="f"><span>Σειρά</span><select id="qpSeries">${opts(Object.keys(POT_SERIES), q.series)}</select></label>
      <label class="f"><span>Υφή</span><select id="qpTex">${opts(POT_SERIES[q.series]?.tex || ['Λεία'], q.tex)}</select></label></div>
    <label class="f"><span>Έκπτωση %</span><input id="qpDisc" inputmode="decimal" value="${esc(q.disc)}" placeholder="0"></label>
    <div id="qpOut"></div>
    <div class="formbtns"><button type="button" class="btn alt" data-a="qpShare">💬 Στείλε</button><button type="button" class="btn" data-a="qpSave">Κράτα ως παραγγελία</button></div>`);
  const upd = () => {
    q.lines = $('#qpLines').value; q.series = $('#qpSeries').value; q.tex = $('#qpTex').value; q.disc = $('#qpDisc').value; save();
    const pots = quickPots(), pr = potPrice(null, pots, q.disc);
    $('#qpOut').innerHTML = pots.length ? `<div class="card">${pr.lines.map((l, i) => `<div class="frow"><div class="row wrap"><div class="grow">${i + 1}. ${esc(potKind(l.x))} ${esc(potDims(l.x))} × ${fmtN(l.q, 0)}</div><div class="fa">${money(l.retail)}</div></div>
      <div class="mute small">${fmtN(l.m2)} m² · ${money(l.unit)} / τεμ.</div></div>`).join('')}
      <div class="frow tot"><div class="row wrap"><div class="grow">${pr.disc ? 'Τελικό με ΦΠΑ' : 'Σύνολο με ΦΠΑ'}</div><div class="fa">${money(pr.final)}</div></div>
      ${pr.disc ? `<div class="mute small">πριν την έκπτωση ${money(pr.retail)} · έκπτωση ${fmtN(pr.disc)}% −${money(pr.retail - pr.final)}</div>` : ''}
      ${POT_SERIES[q.series]?.check ? `<div class="mute small">⚠ ${esc(q.series)}: επιβεβαίωσε τιμή και χρωματολόγιο</div>` : ''}</div>` : '<div class="mute small" style="margin:6px 2px">Γράψε π.χ. 120x40x50 x2</div>';
  };
  $('#qpSeries').addEventListener('change', e => { $('#qpTex').innerHTML = opts(POT_SERIES[e.target.value]?.tex || ['Λεία'], $('#qpTex').value); upd(); });
  for (const id of ['#qpLines', '#qpTex', '#qpDisc']) $(id).addEventListener('input', upd);
  upd();
  setTimeout(() => { const t = $('#qpLines'); if (!t) return; t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 200);
}
function quickPots() {
  const q = db.settings.quickPot;
  return q.lines.split('\n').map(parsePotLine).filter(Boolean)
    .map(d => ({ id: uid(), form: 'Αυτόματα', series: q.series, tex: q.tex, color: '', feet: true, drain: true, ...d }));
}
function potMarkdown(p, opts = {}) {
  const sp = p.potSpec, L = [`# ΠΑΡΑΓΓΕΛΙΑ ΦΥΤΟΔΟΧΕΙΩΝ: ${p.name || ''} / ${p.code || ''}`, ''];
  const line = (k, v) => v && L.push(`- **${k}:** ${v}`);
  line('Πελάτης', p.client.name); line('Τηλέφωνο', p.client.phone); line('Email', p.client.email); line('Διεύθυνση', p.client.address || p.location);
  line('Ημερομηνία', p.start); line('Παράδοση', p.due); line('Κατάσταση', p.potState);
  line('Γενικές προδιαγραφές', potSpecText(sp) + (POT_SERIES[sp.series] ? ` (χρωματολόγιο ${POT_SERIES[sp.series].pal})` : ''));
  L.push('', '## Φυτοδοχεία', '| Α/Α | Είδος | Μ×Π×Υ (εκ.) | Τεμ. | Σειρά | Υφή | Χρώμα | Ποδαράκια | Αποχέτευση | m² | lt | Σημειώσεις |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  p.pots.forEach((x, i) => { const c = potCalc(x); L.push(`| ${[i + 1, potKind(x), potDims(x), x.qty || 1, x.series, x.tex, x.color, x.feet ? 'Ναι' : 'Όχι', x.drain ? 'Ναι' : 'Όχι', fmtN(c.m2), fmtN(c.lt, 0), (x.notes || '').replace(/\n/g, ' ')].map(v => String(v ?? '').replace(/\|/g, '/')).join(' | ')} |`); });
  L.push(`**Σύνολο: ${potSummary(p)}**`);
  if (opts.finance !== false) {
    const pr = potPrice(p), f = finance(p);
    L.push('', '## Οικονομικά', `- Κόστος παραγωγής: ${fmtN(pr.cost)} € · Λιανική με ΦΠΑ (υπολογισμός): ${fmtN(pr.retail)} €${pr.disc ? ` · έκπτωση ${pr.disc}% → ${fmtN(pr.final)} €` : ''}`,
      `- Προσφορά: ${f.offer || ''} € (${p.finance.offerState || 'Δεν στάλθηκε'}) · Εισπράχθηκαν: ${f.inc} € · Υπόλοιπο: ${f.due} €`);
  }
  if (opts.comms !== false && p.comms.length) {
    L.push('', '## Επικοινωνία με τον πελάτη');
    [...p.comms].sort(byDateAsc).forEach(m => L.push('', `### ${m.date} ${m.time || ''} · ${m.channel} · ${m.dir}`, '', m.text));
  }
  return L.join('\n') + '\n';
}

/* ---------- ποσότητες (επιμετρήσεις) ---------- */
// «Διάδρομοι 16τρ x 70εκ», «Πλατεία 4x4», «3+4,5 x 0,7»: μέτρα (εκ/cm → /100, mm → /1000).
// Αριθμοί με + προστίθενται, οι υπόλοιποι πολλαπλασιάζονται. Ένας αριθμός μόνος του είναι η ίδια η τιμή.
function measure(text) {
  const re = /(\d+(?:[.,]\d+)?)(?:\s*(εκ|cm|mm|χιλ|μ|m|τρ)\.?(?!\p{L}))?/giu;
  const groups = []; let last = -1, m;
  while ((m = re.exec(text))) {
    const u = (m[2] || '').toLowerCase();
    const n = num(m[1]) / (u === 'εκ' || u === 'cm' ? 100 : u === 'mm' || u === 'χιλ' ? 1000 : 1);
    if (last >= 0 && /^\s*\+\s*$/.test(text.slice(last, m.index))) groups[groups.length - 1].push(n); else groups.push([n]);
    last = m.index + m[0].length;
  }
  if (!groups.length) return { val: 0, expr: '' };
  const val = groups.map(g => g.reduce((a, b) => a + b, 0)).reduce((a, b) => a * b, 1);
  const expr = groups.map(g => g.length > 1 ? `(${g.map(x => fmtN(x, 3)).join(' + ')})` : fmtN(g[0], 3)).join(' × ');
  return { val, expr };
}
function fixQuant(q) { q.lines ||= []; q.unit ||= 'm²'; return q; }
function quantTotals(q) {
  fixQuant(q);
  if (q.unit === 'λίστα') return { tot: q.lines.length, vol: 0, kg: 0 };
  const tot = q.lines.reduce((s, l) => s + measure(l.text).val, 0);
  const vol = q.unit === 'm²' && num(q.thick) ? tot * num(q.thick) / 100 : 0;
  return { tot, vol, kg: vol * num(q.dens) };
}
function quantSummary(q) {
  const { tot, vol, kg } = quantTotals(q);
  if (q.unit === 'λίστα') return `${tot} ${tot === 1 ? 'είδος' : 'είδη'}`;
  return [`${fmtN(tot)} ${q.unit}`, vol && `${fmtN(vol, 3)} m³`, kg && `${fmtN(kg / 1000)} τόνοι`].filter(Boolean).join(' · ');
}
function quantCard(p, q, inSub) {
  const { tot, vol, kg } = quantTotals(q);
  const sub = !inSub && q.sid && p.subs.find(s => s.id === q.sid);
  const info = [q.cat !== q.name && q.cat, sub && '🧱 ' + sub.title, vol && `πάχος ${q.thick} εκ.`, kg && `ειδ. βάρος ${q.dens}`].filter(Boolean).join(' · ');
  return `<div class="card"><h3><span class="sp">📏 ${esc(q.name)}</span><button class="act" data-a="editQuant" data-q="${q.id}">✎</button></h3>
    ${info ? `<div class="mute small">${esc(info)}</div>` : ''}
    ${q.lines.map(l => { const m = measure(l.text); if (q.unit === 'λίστα') return `<div class="qline" data-a="editQLine" data-q="${q.id}" data-id="${l.id}"><div class="grow">• ${esc(l.text)}</div></div>`;
      return `<div class="qline" data-a="editQLine" data-q="${q.id}" data-id="${l.id}">
      <div class="grow">${esc(l.text)}</div><div class="qv">${m.expr ? `${m.expr.includes('×') ? m.expr + ' = ' : ''}<b>${fmtN(m.val)}</b>` : '<span class="badge warn">χωρίς αριθμό</span>'}</div></div>`; }).join('')}
    <div class="addline"><input id="ql_${q.id}" data-qadd="${q.id}" placeholder="${q.unit === 'm²' ? 'π.χ. Πλατεία 4x4' : q.unit === 'm' ? 'π.χ. Γραμμή 1: 25' : q.unit === 'λίστα' ? 'π.χ. Σωλήνας Φ16 200μ' : 'π.χ. Βεράντα 6'}" enterkeyhint="done"><button class="btn sm" data-a="addQLine" data-q="${q.id}">＋</button></div>
    ${q.lines.length && q.unit !== 'λίστα' ? `<div class="qtot"><b>${fmtN(tot)} ${q.unit}</b>${vol ? `<span>${fmtN(vol, 3)} m³</span>` : ''}${kg ? `<span><b>${fmtN(kg / 1000)} τόνοι</b> (${fmtN(kg, 0)} κιλά)</span>` : ''}</div>` : ''}
    ${q.notes ? `<div class="mute" style="margin-top:8px;white-space:pre-wrap">${esc(q.notes)}</div>` : ''}</div>`;
}
function newQuantMenu(sid) {
  openSheet(`<h2><span>Τι μετράς;</span><button data-a="close">✕</button></h2><div class="menu">
    ${QTY_PRESETS.map((x, i) => `<button data-a="newQuantKind" data-i="${i}" data-sid="${sid || ''}">${esc(x.name)} <span class="mute small">${x.unit}${x.thick ? ` · ${x.thick} εκ. × ${x.dens}` : ''}</span></button>`).join('')}
    <button data-a="newQuantKind" data-i="" data-sid="${sid || ''}">✎ Άλλο υλικό…</button></div>`);
}
function addQuant(p, preset, sid, lines = []) {
  const q = fixQuant({ id: uid(), ...preset, sid: sid || '', lines: lines.map(text => ({ id: uid(), text })) });
  p.quants.push(q); touch(p);
  setTimeout(() => { const i = $('#ql_' + q.id); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } }, 150);
  return q;
}
function quantForm(p, q, sid) {
  const isNew = !q;
  q ||= fixQuant({ id: uid(), sid: sid || '' });
  const subs = p.subs.map(x => x.title);
  const val = { ...q, sub: (p.subs.find(x => x.id === q.sid) || {}).title || '' };
  form({ title: isNew ? 'Νέο υλικό' : q.name,
    fields: [{ k: 'name', label: 'Υλικό', list: 'qtyNames' }, [{ k: 'unit', label: 'Μονάδα', type: 'select', options: QTY_UNITS }, { k: 'cat', label: 'Κατηγορία', list: 'offerCats' }],
      [{ k: 'thick', label: 'Πάχος (εκ.)', type: 'decimal' }, { k: 'dens', label: 'Ειδ. βάρος (κιλά/m³)', type: 'decimal' }],
      ...(subs.length ? [{ k: 'sub', label: 'Υποέργο', type: 'select', options: ['', ...subs], more: true }] : []),
      { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
    value: val,
    extra: `<datalist id="qtyNames">${QTY_PRESETS.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <datalist id="offerCats">${OFFER_CATS.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <div class="mute small">Το πάχος και το ειδ. βάρος χρειάζονται μόνο για m³ και τόνους (μονάδα m²).</div>`,
    onSave: d => {
      if (!d.name) { alert('Γράψε το υλικό.'); return false; }
      const s = p.subs.find(x => x.title === d.sub); delete d.sub;
      Object.assign(q, d, { sid: s ? s.id : '' });
      if (isNew) { p.quants.push(q); setTimeout(() => $('#ql_' + q.id)?.focus(), 250); }
    },
    onDelete: isNew ? null : () => { if (!confirmDel(`το υλικό «${q.name}» με τις μετρήσεις του`)) return false; p.quants = p.quants.filter(y => y !== q); } });
  if (isNew) $('#frm [name=name]').addEventListener('change', e => {
    const pr = QTY_PRESETS.find(x => plain(x.name) === plain(e.target.value)); if (!pr) return;
    for (const k of ['unit', 'cat', 'thick', 'dens']) { const el = $(`#frm [name=${k}]`); if (el && !el.value) el.value = pr[k] || ''; }
    $('#frm [name=unit]').value = pr.unit;
  });
}
function plantsTotal(p) { return p.plants.reduce((s, x) => s + num(x.qty) * num(x.price), 0); }
function nextAppointment(p) {
  const t = today();
  return p.diary.filter(d => d.type !== 'Σημείωση' && (d.date || '') >= t && !d.done).sort(byDateAsc)[0];
}

/* ---------- photos (IndexedDB) ---------- */
const idb = new Promise((res, rej) => {
  const r = indexedDB.open('erga', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function photoStore(mode) { return (await idb).transaction('photos', mode).objectStore('photos'); }
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function putPhoto(id, data) { return req((await photoStore('readwrite')).put(data, id)); }
async function getPhoto(id) { return req((await photoStore('readonly')).get(id)); }
async function delPhoto(id) { return req((await photoStore('readwrite')).delete(id)); }
const thumbs = new Map();
async function fillPhotos(root = document) {
  for (const img of root.querySelectorAll('img[data-photo]')) {
    const id = img.dataset.photo;
    if (!thumbs.has(id)) thumbs.set(id, await getPhoto(id) || '');
    img.src = thumbs.get(id);
  }
}
function readFileAsDataURL(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
}
async function shrinkImage(file, max = 1800) {
  const url = await readFileAsDataURL(file);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

/* ---------- file picking ---------- */
function pickFiles({ accept = '*/*', multiple = false, capture = false } = {}) {
  return new Promise(res => {
    const old = $('#filePick');
    const inp = old.cloneNode(); old.replaceWith(inp);
    inp.accept = accept; inp.multiple = multiple;
    if (capture) inp.setAttribute('capture', 'environment'); else inp.removeAttribute('capture');
    inp.onchange = () => res([...inp.files]);
    inp.click();
  });
}
async function readText(file) {
  const buf = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
  catch (e) { return new TextDecoder('windows-1253').decode(buf); } // Greek Excel CSV
}
function saveFile(name, mime, text) {
  if (NATIVE) return NATIVE.saveFile(name, mime, text);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click();
}

/* ---------- navigation ---------- */
let stack = [{ view: 'home', tab: 'projects' }];
let ui = { kind: 'garden', q: '', libq: '', calAll: false, archive: false, openMsg: new Set() };
const cur = () => stack[stack.length - 1];
function go(v) { stack.push(v); render(true); }
function replace(v) { stack[stack.length - 1] = v; render(true); }
window.goBack = function () {
  if ($('.viewer')) { $('.viewer').remove(); return true; }
  if (!$('#sheet').hidden) { closeSheet(); return true; }
  if (stack.length > 1) { stack.pop(); render(true); return true; }
  if (cur().tab !== 'projects') { replace({ view: 'home', tab: 'projects' }); return true; }
  return false;
};

/* ---------- rendering ---------- */
function render(scrollTop) {
  const v = cur();
  const html = v.view === 'sub' ? subView(v) : v.view === 'partners' ? partnersView() : v.view === 'overview' ? overviewView() : v.view === 'partner' ? partnerView(v) : v.view === 'project' ? projectView(v) : homeView(v);
  $('#app').innerHTML = html;
  // The bottom tabs grow with the phone's font size: keep the ＋ button and the last item above them.
  const tabs = $('.tabs');
  document.documentElement.style.setProperty('--tabh', (tabs ? tabs.offsetHeight : 0) + 'px');
  if (scrollTop) window.scrollTo(0, 0);
  fillPhotos($('#app'));
  // Οι τρεις κατηγορίες στην κορυφή: αν τα γράμματα του κινητού είναι πολύ μεγάλα, μικραίνουν λίγο αντί να κόβονται.
  const seg = [...document.querySelectorAll('.seg button')];
  for (let fs = 0.9; fs > 0.7 && seg.some(b => b.scrollWidth > b.clientWidth + 1); fs -= 0.05) seg.forEach(b => { b.style.fontSize = fs.toFixed(2) + 'rem'; });
  const chip = $('.chip.on'); if (chip) chip.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function homeView(v) {
  const tabs = [['projects', '🌿', 'Έργα'], ['calendar', '📅', 'Ραντεβού'], ['library', '🌱', 'Φυτολόγιο'], ['settings', '⚙️', 'Δεδομένα']];
  const body = { projects: projectsTab, calendar: calendarTab, library: libraryTab, settings: settingsTab }[v.tab]();
  const title = { calendar: 'Ραντεβού', library: 'Φυτολόγιο', settings: 'Δεδομένα & ρυθμίσεις' }[v.tab];
  const kindN = k => db.projects.filter(p => p.kind === k && !p.archived).length;
  const head = v.tab === 'projects'
    ? `<div class="seg">${Object.entries(KINDS).map(([k, [i, l]]) => `<button class="${ui.kind === k ? 'on' : ''}" data-a="kind" data-k="${k}">${l}<span>${kindN(k) || ''}</span></button>`).join('')}</div>`
    : `<h1>${title}<small>${esc(brand({ kind: ui.kind }).name)}</small></h1>`;
  return `<header class="top">${head}</header>
  <main>${body}</main>
  ${v.tab === 'projects' && !ui.archive ? '<button class="fab" data-a="newProject" aria-label="Νέο"></button>' : ''}
  ${v.tab === 'library' ? '<button class="fab" data-a="editLib" aria-label="Νέο"></button>' : ''}
  <nav class="tabs">${tabs.map(([k, i, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}"><b>${i}</b>${l}</button>`).join('')}</nav>`;
}

function projectsTab() {
  const q = ui.q.toLowerCase();
  const mine = db.projects.filter(p => p.kind === ui.kind);
  const inArchive = mine.filter(p => p.archived).length;
  const list = mine.filter(p => !!p.archived === ui.archive)
    .filter(p => !q || plain([p.name, p.code, p.client.name, p.location].join(' ')).includes(plain(q)))
    .sort((a, b) => (a.client.surname || a.name).localeCompare(b.client.surname || b.name, 'el', { sensitivity: 'base' })
      || (a.location || '').localeCompare(b.location || '', 'el'));
  const items = list.map(p => {
    if (p.kind === 'pot') return potItem(p);
    if (p.kind === 'study') return studyItem(p);
    const na = nextAppointment(p);
    const open = p.todos.filter(t => !t.done).length;
    return `<div class="item" data-a="open" data-id="${p.id}">
      <div class="t">${esc(p.name)}</div>
      <div class="mute" style="overflow-wrap:anywhere">${esc([p.client.first, p.client.phone].filter(Boolean).join(' · '))}</div>
      ${p.client.email ? `<div class="mute" style="overflow-wrap:anywhere">✉️ ${esc(p.client.email)}</div>` : ''}
      ${p.archived ? '<div style="margin-top:6px"><span class="badge grey">αρχείο</span></div>' : ''}
      <div class="mute small">${[na ? `📅 ${fmtDate(na.date)} ${esc(na.time || '')} ${esc(na.title || na.type)}` : '',
        open ? `☐ ${open} εκκρεμ.` : ''].filter(Boolean).join(' &nbsp; ')}</div>
    </div>`;
  }).join('');
  const archBtn = ui.archive
    ? `<button class="btn alt sm" data-a="archive" data-v="0">← Ενεργά έργα</button>`
    : inArchive ? `<button class="btn alt sm" data-a="archive" data-v="1">🗄 Αρχείο (${inArchive})</button>` : '';
  return `<input class="search" placeholder="Αναζήτηση πελάτη, περιοχής…" value="${esc(ui.q)}" data-in="q">
    ${ui.archive ? '<div class="group">Αρχείο · ολοκληρωμένα έργα</div>' : ''}
    ${ui.kind === 'pot' && !ui.archive ? '<div class="btns"><button class="btn" data-a="quickPot">⚡ Γρήγορη προσφορά</button></div>' : ''}
    ${ui.kind === 'garden' && !ui.archive && mine.length ? '<div class="btns"><button class="btn alt" data-a="overview">📊 Μέρες & εργάτες (συγκεντρωτικό)</button></div>' : ''}
    ${items || (ui.archive ? '<div class="empty">Το αρχείο είναι άδειο.</div>' : '') || (ui.kind === 'pot'
      ? `<div class="empty">Καμία παραγγελία φυτοδοχείων.<br><br><button class="btn" data-a="newProject">＋ Νέα παραγγελία</button></div>`
      : ui.kind === 'study' ? `<div class="empty">Καμία μελέτη.<br><br><button class="btn" data-a="newProject">＋ Νέα μελέτη</button></div>`
      : `<div class="empty">Δεν υπάρχουν έργα ακόμη.<br><br><button class="btn" data-a="newProject">＋ Νέο έργο</button><br><br>
    <button class="btn alt sm" data-a="importMd">Εισαγωγή ΕΡΓΟ.md από το NAS</button></div>`)}
    <div class="btns" style="justify-content:center;margin-top:16px">${archBtn}</div>`;
}

function potBadge(st) {
  const cls = st === 'Ακυρώθηκε' ? 'grey' : st === 'Προσφορά' ? 'warn' : '';
  return `<span class="badge ${cls}">${esc(st)}</span>`;
}
function potItem(p) {
  const na = nextAppointment(p);
  return `<div class="item" data-a="open" data-id="${p.id}">
    <div class="t">${esc(p.name)}</div>
    <div class="mute" style="overflow-wrap:anywhere">${esc([p.code, p.client.first, p.client.phone].filter(Boolean).join(' · '))}</div>
    <div style="margin-top:6px">${p.archived ? '<span class="badge grey">αρχείο</span>' : potBadge(p.potState)}</div>
    <div class="mute small" style="margin-top:4px">${[potSummary(p), p.due ? `🚚 ${fmtDate(p.due)}` : '', na ? `📅 ${fmtDate(na.date)} ${esc(na.time || '')}` : ''].filter(Boolean).join(' &nbsp; ')}</div></div>`;
}

function studyItem(p) {
  const st = p.finance.offerState || 'Δεν στάλθηκε';
  return `<div class="item" data-a="open" data-id="${p.id}">
    <div class="t">${esc(p.name)}</div>
    <div class="mute" style="overflow-wrap:anywhere">${esc([p.client.first, p.client.phone].filter(Boolean).join(' · '))}</div>
    ${p.client.email ? `<div class="mute" style="overflow-wrap:anywhere">✉️ ${esc(p.client.email)}</div>` : ''}
    ${p.what ? `<div class="mute small">📐 ${esc(p.what)}</div>` : ''}
    <div style="margin-top:6px">${p.archived ? '<span class="badge grey">αρχείο</span>' : `<span class="badge ${st === 'Εγκρίθηκε' ? '' : st === 'Απορρίφθηκε' ? 'grey' : 'warn'}">προσφορά: ${esc(st.toLowerCase())}</span>`}</div></div>`;
}

function allAppointments() {
  const out = [];
  for (const p of db.projects) if (!p.archived || ui.calAll) for (const d of p.diary) out.push({ ...d, p });
  return out;
}
function calendarTab() {
  const t = today();
  let list = allAppointments().filter(d => ui.calAll || ((d.date || '') >= t && d.type !== 'Σημείωση'));
  list.sort(ui.calAll ? byDateDesc : byDateAsc);
  let last = '', html = '';
  for (const d of list) {
    if (d.date !== last) { html += `<div class="group">${d.date === t ? 'Σήμερα · ' : ''}${fmtDate(d.date, true)}</div>`; last = d.date; }
    html += diaryItem(d, d.p, true);
  }
  return `<div class="btns"><button class="btn sm ${ui.calAll ? 'alt' : ''}" data-a="calAll" data-v="0">Επερχόμενα</button>
    <button class="btn sm ${ui.calAll ? '' : 'alt'}" data-a="calAll" data-v="1">Όλες οι εγγραφές</button></div>
    ${html || '<div class="empty">Δεν υπάρχουν προγραμματισμένα ραντεβού.<br>Πρόσθεσέ τα από το «Ημερολόγιο» κάθε έργου.</div>'}`;
}

function libraryTab() {
  const q = ui.libq.toLowerCase();
  const list = db.library.filter(x => !q || [x.latin, x.greek, x.cat, x.code].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (a.latin || '').localeCompare(b.latin || ''));
  return `<input class="search" placeholder="Αναζήτηση φυτού…" value="${esc(ui.libq)}" data-in="libq">
    <div class="btns"><button class="btn alt sm" data-a="importCsv" data-to="lib">⬆ Εισαγωγή Excel / CSV</button>
    <button class="btn alt sm" data-a="exportCsv" data-to="lib">⬇ Εξαγωγή CSV</button></div>
    <div class="mute small" style="margin:0 2px 8px">${db.library.length} φυτά. Το CSV μπορεί να έρθει από το NAS (π.χ. τη βάση φυτών) και διαβάζει στήλες όπως: Κωδικός, Λατινικό, Κοινό όνομα, Κατηγορία, Ύψος, Πλάτος, Γλάστρα/Μέγεθος, Νερό, Έκθεση, Τιμή.</div>
    ${list.map(x => `<div class="item" data-a="editLib" data-id="${x.id}">
      <div class="t lat">${esc(x.latin)}</div>
      <div class="mute">${esc([x.greek, x.cat, x.size && 'μέγεθος ' + x.size, x.height && 'ύψος ' + x.height].filter(Boolean).join(' · '))}</div></div>`).join('')
    || '<div class="empty">Κανένα φυτό.</div>'}`;
}

function settingsTab() {
  const n = db.projects.length, used = Math.round((localStorage.getItem(KEY) || '').length / 1024);
  return `<div class="card" data-a="partners"><h3><span class="sp">👷 Συνεργάτες</span><span class="badge">${db.partners.length}</span></h3>
    <div class="mute">Μαραγκοί, σιδεράδες, μάρμαρα… Για τις προσφορές των υποέργων.</div></div>
  <div class="card" data-a="editPotCost"><h3><span class="sp">🪴 Konipot: κόστος παραγωγής</span><span class="act">✎</span></h3>
    <div class="mute">${Object.keys(POT_SERIES).map(k => `${esc(k)} ${esc(potCosts()[k])} €/m²`).join(' · ')}<br>συντελεστής λιανικής ${esc(potCosts().coef)} · ΦΠΑ ${esc(potCosts().vat)}%</div></div>
  ${NATIVE ? `<div class="card"><h3>📇 Επαφές</h3><div class="mute">Άλλαξες τηλέφωνο, email ή διεύθυνση σε επαφή της ετικέτας «${esc(db.settings.contactGroup || 'Πελάτες')}»; Πάτα για να περάσουν στα έργα.</div>
    <div class="btns"><button class="btn sm" data-a="syncContacts">🔄 Ενημέρωση από τις επαφές</button></div></div>` : ''}
  <div class="card"><h3>Γραφείο</h3>
    <div class="kv"><dt>Κήποι: όνομα στα PDF</dt><dd>${esc(brand().name)} <span class="mute small">(με λογότυπο)</span></dd>
    <dt>Κήποι: στοιχεία επικοινωνίας</dt><dd>${esc(db.settings.contact || '—')}</dd>
    <dt>Φυτοδοχεία: όνομα στα PDF</dt><dd>${esc(brand({ kind: 'pot' }).name)}</dd>
    <dt>Φυτοδοχεία: στοιχεία επικοινωνίας</dt><dd>${esc(db.settings.contactPot || '—')}</dd>
    <dt>Ετικέτα πελατών</dt><dd>${esc(db.settings.contactGroup || 'Πελάτες')}</dd></div>
    <div class="btns"><button class="btn alt sm" data-a="editSettings">Αλλαγή</button></div></div>
  <div class="card"><h3>Αντίγραφο ασφαλείας</h3>
    <div class="mute">Τα δεδομένα ζουν μόνο σε αυτό το κινητό. Κάνε συχνά εξαγωγή και βάλε το αρχείο στο NAS.</div>
    <div class="btns"><button class="btn sm" data-a="backup" data-photos="1">⬇ Πλήρες (με φωτογραφίες)</button>
    <button class="btn alt sm" data-a="backup">⬇ Χωρίς φωτογραφίες</button>
    <button class="btn alt sm" data-a="restore">⬆ Επαναφορά</button></div>
    <div class="mute small">${n} έργα · ${used} KB κείμενα</div></div>
  <div class="card"><h3>Εισαγωγή από NAS / Claude</h3>
    <div class="mute">Άνοιξε ένα <b>ΕΡΓΟ.md</b> (από το NAS ή από τον Claude): αν ο κωδικός υπάρχει, το έργο ενημερώνεται· αλλιώς φτιάχνεται νέο.</div>
    <div class="btns"><button class="btn alt sm" data-a="importMd">⬆ Εισαγωγή ΕΡΓΟ.md</button></div></div>
  <div class="card"><h3>Πώς δουλεύει με τον Claude</h3><div class="mute">
    1. Στο έργο, ✦ → «Στείλε στο Claude». Γράφεις τι θέλεις (π.χ. «φτιάξε προσχέδιο») και επιλέγεις την εφαρμογή Claude. Πάνε μαζί τα στιγμιότυπα και το γενικό σχέδιο.<br>
    2. Μοιράσου κείμενο ή στιγμιότυπα από Viber/Gmail/συλλογή προς «Έργα» και μπαίνουν στην «Επικοινωνία» του έργου.<br>
    Αν συνδέσεις το Gmail στην εφαρμογή Claude, ο Claude μπορεί να ψάξει και μόνος του τα email του πελάτη.<br>
    3. Όταν ο Claude δώσει ενημερωμένο ΕΡΓΟ.md, το εισάγεις από εδώ.</div></div>
  <div class="mute small" style="text-align:center">Έργα 1.24</div>`;
}

/* ---------- project ---------- */
// Μελέτες: απλές· η επικοινωνία και τα σχέδια γίνονται σε project του Claude.
const STUDY_SECTIONS = [['info', 'Στοιχεία'], ['finance', 'Οικονομικά']];

const POT_SECTIONS = [['info', 'Στοιχεία'], ['pots', 'Φυτοδοχεία'], ['diary', 'Ημερολόγιο'], ['comms', 'Επικοινωνία'],
  ['photos', 'Φωτογραφίες'], ['finance', 'Οικονομικά']];

function sectionsOf(p) { return p.kind === 'pot' ? POT_SECTIONS : p.kind === 'study' ? STUDY_SECTIONS : GARDEN_SECTIONS; }
function projectView(v) {
  const p = proj(v.id);
  if (!p) { stack.pop(); return homeView(cur()); }
  const secs = sectionsOf(p), garden = p.kind === 'garden';
  let sec = v.sec || 'info';
  if (garden) sec = SEC_MAP[sec] || sec;   // παλιές σελίδες (Κατασκευή, Φυτά…) → οι 4 νέες
  if (!secs.some(s => s[0] === sec)) sec = 'info';
  v.sec = sec;
  const body = garden ? { info: infoSecGarden, log: logSec, plan: planSec, finance: moneySecGarden }[sec](p)
    : { info: p.kind === 'pot' ? potInfoSec : studyInfoSec, pots: potsSec, diary: diarySec, comms: commsSec, finance: financeSec, photos: photosSec }[sec](p);
  const fab = garden ? (sec === 'log' ? 'addNote' : '') : { pots: 'addPot', diary: 'addDiary', comms: 'addComm', finance: 'expSheet', photos: 'addPhoto' }[sec];
  return `<div class="stick"><header class="top"><button class="ib" data-a="back">←</button>
    <h1>${esc(p.name)}<small>${esc([p.client.name, p.archived ? 'στο αρχείο' : ''].filter(Boolean).join(' · '))}</small></h1>
    <button class="ib" data-a="claude" title="Claude">✦</button><button class="ib" data-a="projMenu">⋮</button></header>
  <nav class="chips">${secs.map(([k, l]) => `<button class="chip ${k === sec ? 'on' : ''}" data-a="sec" data-k="${k}">${l}${badgeCount(p, k)}</button>`).join('')}</nav></div>
  <main>${body}</main>${fab ? `<button class="fab" data-a="${fab}" aria-label="Νέο"></button>` : ''}`;
}
function badgeCount(p, k) {
  const n = { build: p.work.length, pots: p.pots.length, quants: p.quants.length, subs: p.subs.length, comms: p.comms.length, plants: p.plants.length, photos: p.photos.length, todos: p.todos.filter(t => !t.done).length }[k];
  return n ? ` <span class="mute small">${n}</span>` : '';
}

function telLink(phone) { return 'tel:' + phone.replace(/[^\d+]/g, ''); }
function intlPhone(phone) {
  let n = String(phone || '').replace(/[^\d+]/g, '');
  if (/^(69|2)\d{8}$/.test(n)) n = '+30' + n;
  if (n.startsWith('00')) n = '+' + n.slice(2);
  return n;
}
function viberLink(phone) { return 'viber://chat?number=' + encodeURIComponent(intlPhone(phone)); }
function waLink(phone) { return 'https://wa.me/' + intlPhone(phone).replace(/\D/g, ''); }
function clientActions(p) {
  const c = p.client;
  return [
    c.phone && `<a class="act" href="${esc(telLink(c.phone))}">📞 Κλήση</a>`,
    c.phone && `<a class="act" href="${esc(viberLink(c.phone))}">💬 Viber</a>`,
    c.phone && `<a class="act" href="${esc(waLink(c.phone))}">🟢 WhatsApp</a>`,
    c.email && `<a class="act" href="mailto:${esc(c.email)}">✉️ Email</a>`,
    (c.address || c.geo || p.location) && `<a class="act" href="${esc(mapHref(p))}">📍 Χάρτης</a>`,
  ].filter(Boolean).join('');
}
/* ---------- 1.18: ο κήπος σε 4 σελίδες: Έργο · Ημερολόγιο · Σχέδιο · Χρήματα ---------- */
// Κάθε έξοδο έχει μία ταξινόμηση: τη φάση (ή «Γενικά»). Τα παλιά έξοδα βρίσκουν τη φάση τους από την κατηγορία ή τη μέρα εργασίας.
const GARDEN_SECTIONS = [['info', 'Έργο'], ['log', 'Ημερολόγιο'], ['plan', 'Σχέδιο'], ['finance', 'Χρήματα']];
const GEN = { k: 'gen', icon: '🧾', name: 'Γενικά', tasks: [], cats: [] };
const PHASES = [...BUILD, GEN];
const SEC_MAP = { build: 'log', diary: 'log', comms: 'log', photos: 'log', plants: 'plan', quants: 'plan', subs: 'plan', todos: 'plan', stages: 'info' };
const QUICK_EXP = [['☕', 'Καφέδες', 'Καφέδες / κολατσιό'], ['⛽', 'Βενζίνη', 'Βενζίνη'], ['🚚', 'Μεταφορά', 'Μεταφορικά'], ['🔩', 'Βίδες κ.λπ.', 'Μικροϋλικά']];
const phaseBy = k => PHASES.find(b => b.k === k) || GEN;
function phaseOf(p, i) {
  if (i.phase && PHASES.some(b => b.k === i.phase)) return i.phase;
  const b = BUILD.find(x => x.cats.includes(i.cat)); if (b) return b.k;
  if (i.wk) { const e = p.work.find(x => x.id === i.wk); if (e && BUILD.some(x => x.k === e.stage)) return e.stage; }
  return 'gen';
}
// Έξοδα ανά φάση: υλικά / έξοδα (ό,τι πληρώθηκε) και εργατικά (τα μεροκάματα που αναλογούν, πληρωμένα ή όχι).
function costSummary(p) {
  const rows = PHASES.map(b => ({ b, lab: 0, mat: 0, items: [], days: new Set() })), R = k => rows.find(r => r.b.k === k);
  for (const i of p.finance.items) {
    if (i.type !== 'Έξοδο' || i.planned || i.wid) continue;
    const r = R(phaseOf(p, i)); r.mat += num(i.amount); r.items.push(i);
  }
  for (const w of p.finance.workers) for (const l of workerLedger(p, w)) R(l.src === 'work' && BUILD.some(b => b.k === l.stage) ? l.stage : 'gen').lab += l.cost;
  for (const e of p.work) { const r = R(BUILD.some(b => b.k === e.stage) ? e.stage : 'gen'); e.dates.forEach(d => r.days.add(d)); }
  const total = rows.reduce((s, r) => s + r.lab + r.mat, 0);
  return { rows, total };
}
function gardenMoney(p) {
  const f = finance(p), c = costSummary(p), fin = p.finance;
  const deal = num(fin.agreed) || f.offer;
  const owed = fin.workers.reduce((s, w) => s + Math.max(0, workerCalc(p, w).owed), 0);
  return { f, c, deal, dealIsOffer: !num(fin.agreed) && fin.offerState !== 'Εγκρίθηκε', inc: f.inc, spent: c.total, toGet: deal - f.inc, owed, result: deal - c.total };
}
function quickAdd() {
  return `<div class="quick">
    <button class="btn" data-a="gExp"><b>💸</b>Έξοδο</button><button class="btn" data-a="wages"><b>👷</b>Μεροκάματα</button>
    <button class="btn alt" data-a="addFin" data-type="Είσπραξη"><b>💶</b>Είσπραξη</button><button class="btn alt" data-a="addNote"><b>📝</b>Σημείωση / 📷</button></div>`;
}
function addMenu() {
  openSheet(`<h2><span>Τι να γράψω;</span><button data-a="close">✕</button></h2>${quickAdd()}`);
}
// Έργο: καταχώριση και εικόνα της δουλειάς. Χρήματα δεν φαίνονται εδώ· είναι όλα στη σελίδα «Χρήματα».
function infoSecGarden(p) {
  const c = p.client, na = nextAppointment(p), now = buildNow(p), actions = clientActions(p);
  const open = p.todos.filter(t => !t.done).length, st = costSummary(p);
  return `${quickAdd()}
    <div class="card"><h3><span class="sp">🛠 Φάσεις</span></h3>
      ${BUILD.map(b => { const s = p.build[b.k]?.state || '⬜', r = st.rows.find(x => x.b === b);
        return `<div class="prow ${b === now ? 'now' : ''}" data-a="cycleBuild" data-k="${b.k}">
          <button class="st bst" data-a="cycleBuild" data-k="${b.k}" title="${STATE_NAMES[s]}">${s}</button>
          <div class="grow"><div class="t">${b.icon} ${esc(b.name)}</div><div class="mute small">${r.days.size ? dayN(r.days.size) + ' δουλειάς' : STATE_NAMES[s]}</div></div></div>`; }).join('')}
      <div class="mute small" style="margin-top:6px">Πάτα τη φάση για να αλλάξει η κατάσταση (⬜ → 🟡 → 🟢).</div></div>
    <div class="card"><h3><span class="sp">👤 ${esc(c.name || 'Πελάτης')}</span>${NATIVE ? '<button class="act" data-a="syncContacts">🔄</button>' : ''}<button class="act" data-a="editInfo">✎</button></h3>
      <div class="mute">${esc([c.phone, p.location, addrText(c.address)].filter(Boolean).join(' · ') || '—')}</div>
      ${actions ? `<div class="btns" style="margin-bottom:0">${actions}</div>` : ''}</div>
    ${na || open ? `<div class="card" data-a="sec" data-k="${na ? 'log' : 'plan'}">${na ? `<div>📅 <b>${fmtDate(na.date, true)} ${esc(na.time || '')}</b> ${esc(na.title || na.type)}</div>` : ''}
      ${open ? `<div>☐ ${open} ${open === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}</div>` : ''}</div>` : ''}`;
}

/* Ημερολόγιο: όλα μαζί με τη σειρά των ημερομηνιών. */
function logEntries(p) {
  const E = [];
  for (const e of p.work) E.push({ date: e.dates[e.dates.length - 1] || '', kind: 'work', phase: e.stage, e });
  for (const i of p.finance.items) {
    if (i.planned || i.wk) continue;   // ό,τι γράφτηκε μέσα σε μέρα δουλειάς φαίνεται μέσα σε αυτήν
    if (i.type === 'Είσπραξη') E.push({ date: i.date, kind: 'inc', i });
    else E.push({ date: i.date, kind: i.wid ? 'pay' : 'exp', phase: i.wid ? '' : phaseOf(p, i), i });
  }
  for (const d of p.diary) E.push({ date: d.date, time: d.time, kind: 'note', d });
  for (const m of p.comms) E.push({ date: m.date, time: m.time, kind: 'comm', m });
  for (const w of p.finance.workers) for (const d of w.days) E.push({ date: d.date, kind: 'wday', w, d });
  const loose = {};
  for (const x of p.photos) if (!x.nid && !['Σχέδιο', 'Έγγραφο'].includes(x.cat)) (loose[x.date || ''] ||= []).push(x);
  for (const [date, list] of Object.entries(loose)) E.push({ date, kind: 'photos', list });
  return E;
}
// Ημερολόγιο: τι έγινε (μέρες δουλειάς, σημειώσεις, μηνύματα, φωτογραφίες). Τα ποσά είναι στα «Χρήματα».
// Μεροκάματα και ποσά δεν φαίνονται εδώ: τα μεροκάματα έχουν δική τους σελίδα (👷), τα ποσά είναι στα «Χρήματα».
const LOG_KINDS = ['note', 'comm', 'photos'];
function logItem(p, x) {
  if (x.kind === 'work') {
    const e = x.e, b = phaseBy(e.stage);
    const who = e.who.map(id => workerOf(p, id)?.name).filter(Boolean);
    return `<div class="item log" data-a="editWork" data-id="${e.id}">
      <div class="t">${b.icon} ${esc(b.name)}${e.task ? ' · ' + esc(e.task) : ''}</div>
      ${e.dates.length > 1 || e.half ? `<div class="mute small">${e.dates.map(d => fmtDate(d).slice(0, 5)).join(', ')}${e.half ? ' · μισή μέρα' : ''}</div>` : ''}
      <div class="small">👷 ${who.length ? esc(who.join(', ')) : 'μόνος'}</div>
      ${e.note ? `<div class="mute small">${esc(e.note)}</div>` : ''}</div>`;
  }
  if (x.kind === 'note') { const d = x.d, ph = p.photos.filter(y => y.nid === d.id);
    const icon = { 'Ραντεβού': '📅', 'Επίσκεψη στο έργο': '🚶', 'Τηλεφώνημα': '📞' }[d.type] || '📝';
    return `<div class="item log" data-a="editNote" data-id="${d.id}"><div class="row"><div class="grow">
      <div class="clip short"><b>${icon}</b> ${esc(d.title || d.type)}</div>${d.text ? `<div class="clip short small">${esc(d.text)}</div>` : ''}
      ${d.time && d.type !== 'Σημείωση' ? `<div class="mute small">${esc(d.time)}${d.place ? ' · ' + esc(d.place) : ''}</div>` : ''}</div>
      ${d.type !== 'Σημείωση' && d.time ? `<button class="act" data-a="toCal" data-pid="${p.id}" data-id="${d.id}" title="Στο ημερολόγιο του κινητού">＋📆</button>` : ''}</div>
      ${ph.length ? `<div class="grid" style="margin-top:6px">${ph.map(y => `<button class="ph" data-a="viewPhoto" data-id="${y.id}"><img data-photo="${y.id}" alt=""></button>`).join('')}</div>` : ''}</div>`; }
  if (x.kind === 'comm') { const m = x.m;
    return `<div class="item log" data-a="editComm" data-id="${m.id}"><div class="mute small">💬 ${esc(m.channel)} · ${m.dir === 'Προς πελάτη' ? '→ πελάτη' : '← πελάτη'}</div>
      ${m.subject ? `<div class="t">${esc(m.subject)}</div>` : ''}${m.text ? `<div class="clip short">${esc(m.text)}</div>` : ''}
      ${(m.images || []).length ? `<div class="grid" style="margin-top:6px">${m.images.map(id => `<button class="ph" data-a="msgImg" data-id="${id}"><img data-photo="${id}" alt=""></button>`).join('')}</div>` : ''}</div>`; }
  if (x.kind === 'wday') return `<div class="item log" data-a="editWorkDay" data-w="${x.w.id}" data-id="${x.d.id}"><div class="t">👷 ${esc(x.w.name)}</div>
      ${x.d.note ? `<div class="mute small">${esc(x.d.note)}</div>` : ''}</div>`;
  if (x.kind === 'photos') return `<div class="grid log">${x.list.map(y => `<button class="ph" data-a="viewPhoto" data-id="${y.id}"><img data-photo="${y.id}" alt=""></button>`).join('')}</div>`;
  return '';
}
function logSec(p) {
  const t = today();
  let E = logEntries(p).filter(x => LOG_KINDS.includes(x.kind));
  const up = E.filter(x => x.kind === 'note' && x.d.type !== 'Σημείωση' && !x.d.done && (x.date || '') > t).sort(byDateAsc);
  E = E.filter(x => !up.includes(x)).sort(byDateDesc);
  const days = []; for (const x of E) { const g = days[days.length - 1]; if (g && g.date === x.date) g.list.push(x); else days.push({ date: x.date, list: [x] }); }
  return `${up.length ? `<div class="group">Επερχόμενα</div>${up.map(x => `<div class="dayg"><div class="dh">${fmtDate(x.date, true)}</div>${logItem(p, x)}</div>`).join('')}` : ''}
    ${days.map(g => `<div class="dayg"><div class="dh">${g.date ? fmtDate(g.date, true) : 'Χωρίς ημερομηνία'}</div>${g.list.map(x => logItem(p, x)).join('')}</div>`).join('')
      || '<div class="empty">Το ημερολόγιο του έργου είναι άδειο.<br>Εδώ μπαίνουν σημειώσεις, φωτογραφίες, ραντεβού και μηνύματα του πελάτη.</div>'}`;
}

/* Σχέδιο: τι πάμε να κάνουμε. */
function planSec(p) {
  const plan = p.photos.find(x => x.cat === 'Σχέδιο'), docs = p.photos.filter(x => x.cat === 'Έγγραφο');
  const kv = rows => rows.filter(r => r[1]).map(([k, v]) => `<div><span class="mute">${k}:</span> <span style="white-space:pre-wrap">${esc(v)}</span></div>`).join('');
  const wants = kv([['Επιθυμίες', p.brief.wishes], ['Σημειώσεις', p.client.notes], ['Χρήσεις', p.brief.uses], ['Στυλ', p.brief.style], ['Συντήρηση', p.brief.care], ['Budget', p.brief.budget],
    ['Ηλιασμός', p.site.sun], ['Νερό', p.site.water], ['Έδαφος', p.site.soil], ['Ρεύμα', p.site.power], ['Υπάρχουσα βλάστηση', p.site.existing]]);
  const list = [...p.plants].sort((a, b) => (a.code || '~').localeCompare(b.code || '~', 'el', { numeric: true }) || (a.latin || '').localeCompare(b.latin || ''));
  const qty = p.plants.reduce((s, x) => s + num(x.qty), 0);
  const open = p.todos.filter(t => !t.done), done = p.todos.filter(t => t.done);
  const todo = t => `<div class="chk ${t.done ? 'done' : ''}"><input type="checkbox" data-a="toggleTodo" data-id="${t.id}" ${t.done ? 'checked' : ''}>
    <div class="grow" data-a="editTodo" data-id="${t.id}">${esc(t.text)}${t.due ? `<div class="mute small">έως ${fmtDate(t.due)}</div>` : ''}</div></div>`;
  p.subs.forEach(fixSub);
  return `<div class="card"><h3><span class="sp">🗺 Σχέδιο</span><button class="act" data-a="addPlan">${plan ? 'Αλλαγή' : '＋'}</button></h3>
      ${plan ? `<div class="plan"><img data-photo="${plan.id}" data-a="viewPhoto" data-id="${plan.id}" alt=""></div>${plan.caption ? `<div class="mute small">${esc(plan.caption)}</div>` : ''}`
        : '<div class="mute">Το σχέδιο του κήπου (εικόνα ή φωτογραφία).</div>'}
      ${docs.length ? `<div class="grid" style="margin-top:8px">${docs.map(x => `<button class="ph" data-a="viewPhoto" data-id="${x.id}"><img data-photo="${x.id}" alt=""></button>`).join('')}</div>` : ''}
      <div class="btns" style="margin-bottom:0"><button class="btn alt sm" data-a="addDoc">＋ Άλλη εικόνα / έγγραφο</button></div></div>
    <div class="card"><h3><span class="sp">📝 Τι θέλει ο πελάτης</span><button class="act" data-a="editBrief">✎</button></h3>
      ${wants || '<div class="mute">Επιθυμίες και παρατηρήσεις του πελάτη.</div>'}</div>
    <div class="card"><h3><span class="sp">🌱 Φυτά</span>${qty ? `<span class="badge">${fmtN(qty, 0)} τεμ. · ${p.plants.length} είδη</span>` : ''}</h3>
      ${list.map(x => `<div class="item plant" data-a="editPlant" data-id="${x.id}">
        <div class="code">${esc(x.code || '·')}</div>
        <div><div class="lat">${esc(x.latin || '')}</div><div class="mute small">${esc([x.greek, x.size, x.height && 'Υ ' + x.height].filter(Boolean).join(' · '))}</div></div>
        <div class="q">${esc(x.qty || '')}</div></div>`).join('') || '<div class="mute">Καμία λίστα ακόμη. Φέρε το Excel ή στείλ\' το με «Κοινοποίηση» → «Έργα».</div>'}
      <div class="btns" style="margin-bottom:0"><button class="btn sm" data-a="addPlant">＋ Φυτό</button><button class="btn alt sm" data-a="importCsv" data-to="proj">⬆ Excel / CSV</button>
        <button class="btn alt sm" data-a="fromLib">📚 Φυτολόγιο</button>${p.plants.length ? '<button class="btn alt sm" data-a="exportCsv" data-to="proj">⬇ CSV</button>' : ''}</div></div>
    <div class="card"><h3>☐ Εκκρεμότητες</h3>
      <div class="addline"><input id="newTodo" placeholder="Τι μένει να γίνει…" enterkeyhint="done"><button class="btn sm" data-a="addTodo">＋</button></div>
      ${open.map(todo).join('')}${done.length ? `<div class="group">Έγιναν</div>${done.map(todo).join('')}` : ''}
      ${p.decisions.length ? `<div class="group">Αποφάσεις</div>${[...p.decisions].sort(byDateDesc).map(d => `<div class="chk" data-a="editDecision" data-id="${d.id}"><div class="grow">✔ ${esc(d.text)}<div class="mute small">${fmtDate(d.date)}</div></div></div>`).join('')}` : ''}</div>
    <div class="card"><h3><span class="sp">🏗 Υποέργα</span><button class="act" data-a="subNote">＋</button></h3>
      ${p.subs.map(x => { const ch = x.offers.find(o => o.chosen);
        return `<div class="item" data-a="subNote" data-id="${x.id}"><div class="t">${esc(x.title)}</div>
          ${x.notes ? `<div class="clip small">${esc(x.notes)}</div>` : ''}${x.reqs.map(r => `<div class="small">• ${esc(r.text)}</div>`).join('')}
          ${ch ? `<div class="mute small">${esc(ch.partner || 'συνεργάτης')}${ch.amount ? ' · ' + money(ch.amount) : ''}</div>` : ''}</div>`; }).join('')
        || '<div class="mute">Πέργκολα, κουζίνα… με τις σημειώσεις τους.</div>'}</div>
    <div class="group">📏 Ποσότητες</div>
    ${p.quants.map(q => quantCard(p, q)).join('')}
    <div class="btns"><button class="btn alt sm" data-a="newQuant">＋ Μέτρηση (m², m³, τόνοι)</button></div>`;
}
function subNoteForm(p, x) {
  const isNew = !x;
  x ||= fixSub({ id: uid(), title: '', state: 'Ζητήθηκε', created: today() });
  form({ title: isNew ? 'Νέο υποέργο' : x.title, fields: [{ k: 'title', label: 'Τι', list: 'subKinds' }, { k: 'notes', label: 'Σημειώσεις (διαστάσεις, υλικά, ποιος το φτιάχνει, τιμή)', type: 'big' }],
    value: { ...x, notes: [x.notes, ...x.reqs.map(r => '• ' + r.text)].filter(Boolean).join('\n') },
    extra: `<datalist id="subKinds">${SUB_KINDS.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`,
    onSave: d => { if (!d.title) { alert('Γράψε τι είναι.'); return false; } Object.assign(x, d, { reqs: [] }); if (isNew) p.subs.push(x); },
    onDelete: isNew ? null : () => { if (!confirmDel(`το «${x.title}»`)) return false; [...x.images, ...x.offers.flatMap(o => o.images || [])].forEach(id => delPhoto(id));
      p.subs = p.subs.filter(y => y !== x); p.finance.lines = p.finance.lines.filter(l => l.sid !== x.id); p.quants.forEach(q => { if (q.sid === x.id) q.sid = ''; }); } });
}

// Χρήματα: το ΜΟΝΟ σημείο με ποσά. Συγκεντρωτικό, εργάτες (τι κόστισε ο καθένας, τι οφείλω), υλικά & έξοδα, εισπράξεις.
function moneySecGarden(p) {
  const m = gardenMoney(p), fin = p.finance;
  const lab = m.c.rows.reduce((s, r) => s + r.lab, 0), mat = m.c.rows.reduce((s, r) => s + r.mat, 0);
  const recv = fin.items.filter(i => i.type === 'Είσπραξη' && !i.planned).sort(byDateDesc), plan = fin.items.filter(i => i.planned).sort(byDateAsc);
  const line = (l, v, st = '') => `<div class="mrow"><div class="grow">${l}</div><div class="fa" style="${st}">${v}</div></div>`;
  const inc = i => `<div class="item" data-a="editFin" data-id="${i.id}" style="padding:8px 10px"><div class="row wrap"><div class="grow"><div>${esc(i.cat || 'Είσπραξη')}${i.desc ? ' · ' + esc(i.desc) : ''}</div>
    <div class="mute small">${i.planned ? 'αναμένεται ' : ''}${fmtDate(i.date)}${i.method ? ' · ' + esc(i.method) : ''}</div></div>
    ${i.planned ? `<button class="act" data-a="paidFin" data-id="${i.id}">✓ Πήρα</button>` : ''}<div class="t" style="color:${i.planned ? 'var(--mute)' : 'var(--ok)'}">${money(i.amount)}</div></div></div>`;
  const matRow = r => { const k = r.b.k, open = ui.openCat === 'ph:' + k;
    return `<div class="frow"><div class="row wrap" data-a="toggleCat" data-k="ph:${k}"><div class="grow">${r.b.icon} ${esc(r.b.name)}</div><div class="fa">${money(r.mat)} ${open ? '▴' : '▾'}</div></div>
      ${open ? `<div style="margin-top:6px">${[...r.items].sort(byDateDesc).map(i => `<div class="item" data-a="editFin" data-id="${i.id}" style="padding:8px 10px"><div class="row wrap"><div class="grow">
          <div>${esc(i.desc || i.small || i.cat || 'Έξοδο')}</div><div class="mute small">${fmtDate(i.date)}${i.wk ? ' · μέρα δουλειάς' : ''}</div>
          ${i.note ? `<div class="small clip">📝 ${esc(i.note)}</div>` : ''}</div><div class="t">${money(i.amount)}</div></div></div>`).join('')}</div>` : ''}</div>`; };
  const mats = m.c.rows.filter(r => r.items.length);
  return `<div class="card"><h3><span class="sp">📊 Συγκεντρωτικό</span><button class="act" data-a="editOffer">✎</button></h3>
      ${line(m.dealIsOffer && m.deal ? 'Προσφορά' : 'Συμφωνία', m.deal ? money(m.deal) : '<button class="act" data-a="editOffer">＋ ποσό</button>')}
      ${line('Εισπράχθηκαν', money(m.inc), 'color:var(--ok)')}
      ${m.deal ? line('Μένει να πάρω', money(m.toGet), m.toGet > 0.005 ? 'color:var(--warn)' : '') : ''}
      <div class="msep"></div>
      ${line('👷 Εργατικά', money(lab))}
      ${line('🧱 Υλικά & έξοδα', money(mat))}
      ${line('<b>Σύνολο εξόδων</b>', `<b>${money(m.spent)}</b>`)}
      ${m.deal ? line('<b>Κέρδος</b>', `<b>${money(m.result)}</b>`, `color:${m.result < 0 ? 'var(--warn)' : 'var(--ok)'}`) : ''}
      ${m.owed > 0.005 ? `<div style="margin-top:8px"><span class="badge warn wrap">οφείλω σε εργάτες ${money(m.owed)}</span></div>` : ''}
      ${fin.notes ? `<div class="mute small" style="white-space:pre-wrap;margin-top:6px">${esc(fin.notes)}</div>` : ''}</div>
    ${gWorkersCard(p)}
    <div class="card"><h3><span class="sp">🧱 Υλικά & έξοδα</span><span class="badge">${money(mat)}</span></h3>
      ${mats.map(matRow).join('') || '<div class="mute">Καμία αγορά ακόμη. Γράφονται από το «💸 Έξοδο».</div>'}</div>
    <div class="card"><h3><span class="sp">💶 Εισπράξεις</span><span class="badge">${money(m.inc)}</span></h3>
      ${recv.map(inc).join('') || '<div class="mute">Καμία ακόμη.</div>'}
      ${plan.length ? `<div class="group">Αναμένονται</div>${plan.map(inc).join('')}` : ''}
      <div class="btns" style="margin:8px 0 0"><button class="btn alt sm" data-a="addFin" data-type="Είσπραξη" data-planned="1">＋ Δόση που αναμένεται</button></div></div>`;
}
// Ο κάθε εργάτης: μέρες, πόσο κόστισε, πληρώθηκε ή τι του χρωστάω. Πατώντας ανοίγουν οι μέρες και οι πληρωμές του.
// Χρήματα · Εργάτες: ΜΟΝΟ προβολή. Καταχώριση και πληρωμές γίνονται στο «👷 Μεροκάματα».
function gWorkersCard(p) {
  const ws = p.finance.workers.map(w => ({ w, c: workerCalc(p, w) })).filter(x => x.c.n || x.c.paid);
  const tot = ws.reduce((a, x) => { a.n += x.c.n; a.due += x.c.due; a.paid += x.c.paid; a.owed += Math.max(0, x.c.owed); return a; }, { n: 0, due: 0, paid: 0, owed: 0 });
  const one = ({ w, c }) => {
    const open = ui.openCat === 'w:' + w.id, pays = p.finance.items.filter(i => i.wid === w.id && !i.planned);
    const ev = [...c.L.map(d => ({ date: d.date, d })), ...pays.filter(i => !i.wk).map(i => ({ date: i.date, i }))].sort(byDateDesc);
    const ew = id => p.work.find(y => y.id === id);
    return `<div class="frow"><div data-a="toggleCat" data-k="w:${w.id}">
        <div class="row"><div class="grow"><b>${esc(w.name)}</b></div><div>${open ? '▴' : '▾'}</div></div>
        <div class="mrow small"><div class="grow">${wageN(c.n)}</div><div class="fa">${money(c.due)}</div></div>
        <div class="mrow small"><div class="grow">Πληρώθηκε</div><div class="fa" style="color:var(--ok)">${money(c.paid)}</div></div>
        <div class="mrow small"><div class="grow">Χρωστάω</div><div class="fa" style="color:${c.owed > 0.005 ? 'var(--warn)' : 'var(--mute)'}">${c.owed > 0.005 ? money(c.owed) : '—'}</div></div></div>
      ${open ? `<div style="margin-top:6px">${ev.map(r => r.i
          ? `<div class="hrow pay"><span>${shortDate(r.date)}</span><span class="grow">💶 πληρωμή</span><b>${money(r.i.amount)}</b></div>`
          : (() => { const d = r.d, e = d.src === 'work' ? ew(d.id) : null, b = e ? phaseBy(d.stage) : null;
              return `<div class="hrow"><span>${shortDate(d.date)}</span>
                <span class="grow">${esc(d.task || (b ? b.name : d.note || 'μεροκάματο'))}${d.share < 1 ? ' · ½' : ''}${e && (e.paid || []).includes(w.id) ? ' ✓' : ''}</span><span>${money(d.cost)}</span></div>`; })()).join('')}</div>` : ''}</div>`;
  };
  return `<div class="card"><h3><span class="sp">👷 Εργάτες</span></h3>
    ${ws.map(one).join('') || '<div class="mute">Κανένα μεροκάματο ακόμη.</div>'}
    ${ws.length > 1 ? `<div class="frow tot"><div class="mrow"><div class="grow">Σύνολο · ${wageN(tot.n)}</div><div class="fa">${money(tot.due)}</div></div>
      ${tot.owed > 0.005 ? `<div class="mrow"><div class="grow">Χρωστάω</div><div class="fa" style="color:var(--warn)">${money(tot.owed)}</div></div>` : ''}</div>` : ''}
    <div class="mute small" style="margin-top:6px">Πάτα έναν εργάτη για τις μέρες του. Καταχώριση και πληρωμή: Έργο → «👷 Μεροκάματα».</div></div>`;
}
const f0 = v => Math.round(num(v) * 100);

// Έξοδο: ποσό, τι ήταν, φάση. Η ημερομηνία (σήμερα) αλλάζει στα «Περισσότερα».
// Συνεργάτης που αναφέρεται σε κείμενο (π.χ. «μεροκάματο Βασιλικής» → Βασιλική).
function partnerIn(text) {
  const words = plain(text).split(/[^a-zα-ω0-9]+/).filter(Boolean);
  return db.partners.find(x => { const f = plain(x.name).split(/\s+/)[0]; return f.length >= 3 && words.some(w => w.startsWith(f.slice(0, Math.max(3, f.length - 1)))); });
}
function gExpForm(p, item, phase) {
  const x = item || { id: uid(), type: 'Έξοδο', date: today() };
  let ph = item ? phaseOf(p, item) : phase || ui.lastPhase || (buildNow(p) || BUILD[0]).k;
  const descs = [...new Set(db.projects.flatMap(q => q.finance.items.filter(i => i.type === 'Έξοδο' && !i.wid).map(i => i.desc)).filter(Boolean))].slice(-80);
  form({ title: item ? '💸 Έξοδο' : '💸 Νέο έξοδο', saveLabel: item ? 'Αποθήκευση' : 'Καταχώριση',
    fields: [{ k: 'amount', label: 'Ποσό €', type: 'money' }, { k: 'desc', label: 'Τι ήταν', ph: 'π.χ. χώμα 3 κυβικά', list: 'expDescs' }],
    value: { amount: x.amount || '', desc: x.desc || x.small || x.cat || '' },
    extra: `<datalist id="expDescs">${descs.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
      <div class="qchips">${QUICK_EXP.map(([i, l, v]) => `<button type="button" class="chip" data-q="${esc(v)}">${i} ${esc(l)}</button>`).join('')}
        ${item ? '<button type="button" class="chip" data-wk="1">👷 Ήταν μεροκάματο</button>' : ''}</div>
      <div class="f"><span>Φάση</span><div class="ptiles">${PHASES.map(b => `<button type="button" class="ptile ${b.k === ph ? 'on' : ''}" data-k="${b.k}"><b>${b.icon}</b>${esc(b.name)}</button>`).join('')}</div></div>
      <details class="more" ${x.note ? 'open' : ''}><summary>Περισσότερα (σημειώσεις, ημερομηνία)</summary>
        <label class="f"><span>Σημειώσεις</span><textarea id="gxNote" placeholder="π.χ. από ποιον, τιμή μονάδας, τι έμεινε">${esc(x.note || '')}</textarea></label>
        <label class="f"><span>Ημερομηνία</span><input type="date" id="gxDate" value="${esc(x.date || today())}"></label>
        ${x.wk ? '' : `<label class="f"><span>Έργο</span><select id="gxProj">${projChoices(p).names.map(n => `<option>${esc(n)}</option>`).join('')}</select></label>`}</details>`,
    onSave: d => {
      if (!num(d.amount)) { alert('Γράψε το ποσό.'); return false; }
      // Μεροκάματο γραμμένο ως έξοδο → στα μεροκάματα, για να φαίνεται ο εργάτης και τι του οφείλω.
      const pt = partnerIn(d.desc);
      if ((pt || /μεροκ[αά]ματ|ημερομ[ιί]σθ/i.test(d.desc)) && confirm(`Είναι μεροκάματο${pt ? ' (' + pt.name + ')' : ''};\n\nΟΚ = γράφεται στα «👷 Μεροκάματα», μαζί με το αν πληρώθηκε, ώστε να ξέρεις τι χρωστάς.\nΆκυρο = μένει απλό έξοδο.`)) {
        const pre = { pid: pt?.id, wage: d.amount, date: $('#gxDate').value || x.date, paid: !!item, replace: item?.id };
        setTimeout(() => workForm(p, null, BUILD.some(b => b.k === ph) ? ph : undefined, pre), 60); return;
      }
      Object.assign(x, { amount: d.amount, desc: d.desc, date: $('#gxDate').value || x.date || today(), phase: ph, note: $('#gxNote').value.trim() });
      if (!x.note) delete x.note;
      if (!item) p.finance.items.push(x);
      const pc = projChoices(p), tg = $('#gxProj') && pc.list[pc.names.indexOf($('#gxProj').value)];
      if (moveItem(p, x, tg)) return;
      ui.lastPhase = ph; toast(`✓ ${money(d.amount)} · ${phaseBy(ph).name}`);
    },
    onDelete: item ? () => { if (!confirmDel('το έξοδο')) return false; p.finance.items = p.finance.items.filter(y => y !== item); } : null });
  const tiles = $('#frm .ptiles');
  tiles.addEventListener('click', e => { const b = e.target.closest('.ptile'); if (!b) return; ph = b.dataset.k; tiles.querySelectorAll('.ptile').forEach(y => y.classList.toggle('on', y === b)); });
  $('#frm .qchips').addEventListener('click', e => {
    if (e.target.closest('[data-wk]')) { const a = $('#frm [name=amount]').value, pt = partnerIn($('#frm [name=desc]').value); closeSheet();
      workForm(p, null, BUILD.some(y => y.k === ph) ? ph : undefined, item ? { pid: pt?.id, wage: item.amount, date: item.date, paid: true, replace: item.id } : { pid: pt?.id, wage: a }); return; }
    const b = e.target.closest('[data-q]'); if (!b) return;
    $('#frm [name=desc]').value = b.dataset.q; ph = 'gen'; tiles.querySelectorAll('.ptile').forEach(y => y.classList.toggle('on', y.dataset.k === 'gen')); $('#frm [name=amount]').focus(); });
  if (!item) setTimeout(() => $('#frm [name=amount]')?.focus(), 200);
}
// Σημείωση: κείμενο και φωτογραφίες· στα «Περισσότερα» ημερομηνία και αν είναι ραντεβού / επίσκεψη.
function noteForm(p, d) {
  const isNew = !d;
  d ||= { id: uid(), type: 'Σημείωση', date: today(), time: nowTime(), dur: '60' };
  const mine = p.photos.filter(x => x.nid === d.id).map(x => x.id);
  formImages = [...mine];
  form({ title: isNew ? '📝 Σημείωση' : { 'Ραντεβού': '📅 Ραντεβού', 'Επίσκεψη στο έργο': '🚶 Επίσκεψη', 'Τηλεφώνημα': '📞 Τηλεφώνημα' }[d.type] || '📝 Σημείωση',
    fields: [{ k: 'title', label: 'Τι έγινε / τι είπε ο πελάτης', type: 'textarea' },
      [{ k: 'date', label: 'Ημερομηνία', type: 'date', more: true }, { k: 'time', label: 'Ώρα', type: 'time', more: true }],
      { k: 'type', label: 'Είδος', type: 'select', options: DIARY_TYPES, more: true }, { k: 'text', label: 'Περισσότερο κείμενο', type: 'textarea', more: true },
      { k: 'place', label: 'Τόπος (για ραντεβού)', more: true }, { k: 'done', label: 'Έγινε (για ραντεβού)', type: 'check', more: true }],
    value: d,
    extra: `<div class="f"><span>Φωτογραφίες</span><div id="formImgs" class="grid"></div>
      <div class="btns" style="margin:6px 0 0"><button type="button" class="btn alt sm" data-a="formImgAdd" data-cam="1">📷 Κάμερα</button><button type="button" class="btn alt sm" data-a="formImgAdd">🖼 Συλλογή</button></div></div>`,
    onSave: v => {
      if (!v.title && !v.text && !formImages.length) { alert('Γράψε κάτι ή βάλε φωτογραφία.'); return false; }
      Object.assign(d, v);
      if (isNew) p.diary.push(d);
      for (const id of mine.filter(id => !formImages.includes(id))) { p.photos = p.photos.filter(x => x.id !== id); delPhoto(id); thumbs.delete(id); }
      for (const id of formImages.filter(id => !mine.includes(id))) p.photos.push({ id, date: d.date || today(), cat: 'Πεδίο', caption: (v.title || '').slice(0, 80), nid: d.id });
    },
    onDelete: isNew ? null : () => { if (!confirmDel('η σημείωση με τις φωτογραφίες της')) return false;
      for (const id of mine) { delPhoto(id); thumbs.delete(id); } p.photos = p.photos.filter(x => x.nid !== d.id); p.diary = p.diary.filter(x => x !== d); } });
  showFormImages();
}

function studyInfoSec(p) {
  const c = p.client, f = finance(p), actions = clientActions(p);
  const kv = rows => `<dl class="kv">${rows.filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') || '<dd class="mute">—</dd>'}</dl>`;
  return `<div class="card"><h3><span class="sp">👤 Πελάτης</span>${NATIVE ? '<button class="act" data-a="syncContacts">🔄</button>' : ''}<button class="act" data-a="editInfo">✎</button></h3>
      <div class="t">${esc(c.name || '—')}</div>
      ${kv([['Τηλέφωνο', c.phone], ['Email', c.email], ['Διεύθυνση', addrText(c.address)]])}
      ${actions ? `<div class="btns">${actions}</div>` : ''}</div>
    <div class="card"><h3><span class="sp">📐 Μελέτη</span><button class="act" data-a="editInfo">✎</button></h3>
      ${kv([['Τι περιλαμβάνει', p.what], ['Περιοχή', p.location], ['Κωδικός', p.code], ['Ημ. έναρξης', fmtDate(p.start)], ['Φάκελος NAS', p.nas]])}
      <div class="btns"><button class="btn alt sm" data-a="sec" data-k="finance">💶 Προσφορά & πληρωμές${f.offer ? ' · ' + esc(p.finance.offerState || 'Δεν στάλθηκε').toLowerCase() : ''}</button></div></div>
    <div class="card"><h3><span class="sp">📝 Παρατηρήσεις</span><button class="act" data-a="editInfo">✎</button></h3>
      ${p.notes ? `<div style="white-space:pre-wrap">${esc(p.notes)}</div>` : '<div class="mute">—</div>'}</div>`;
}
function potInfoSec(p) {
  const c = p.client, na = nextAppointment(p), t = potTotals(p);
  const actions = [
    c.phone && `<a class="act" href="${esc(telLink(c.phone))}">📞 Κλήση</a>`,
    c.phone && `<a class="act" href="${esc(viberLink(c.phone))}">💬 Viber</a>`,
    c.phone && `<a class="act" href="${esc(waLink(c.phone))}">🟢 WhatsApp</a>`,
    c.email && `<a class="act" href="mailto:${esc(c.email)}">✉️ Email</a>`,
    (c.address || c.geo || p.location) && `<a class="act" href="${esc(mapHref(p))}">📍 Χάρτης</a>`,
  ].filter(Boolean).join('');
  const kv = rows => `<dl class="kv">${rows.filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') || '<dd class="mute">—</dd>'}</dl>`;
  return `<div class="chips" style="position:static;border:0;padding:0 0 10px;background:none;flex-wrap:wrap">${POT_STATES.map(st =>
      `<button class="chip ${p.potState === st ? 'on' : ''}" data-a="potState" data-k="${st}">${st}</button>`).join('')}</div>
    <div class="stats">
      <div class="stat" data-a="sec" data-k="pots"><div class="n">${fmtN(t.q, 0)}</div><div class="l">Τεμάχια</div></div>
      <div class="stat" data-a="sec" data-k="pots"><div class="n">${fmtN(t.m2)}</div><div class="l">m² επιφάνεια</div></div>
      <div class="stat" data-a="sec" data-k="pots"><div class="n">${fmtN(t.lt, 0)}</div><div class="l">lt όγκος</div></div>
      <div class="stat"><div class="n">${p.due ? fmtDate(p.due).slice(0, 5) : na ? fmtDate(na.date).slice(0, 5) : '—'}</div><div class="l">${p.due ? 'Παράδοση' : na ? esc(na.title || na.type) : 'Χωρίς ημ. παράδοσης'}</div></div></div>
    <div class="card"><h3><span class="sp">👤 Πελάτης</span>${NATIVE ? '<button class="act" data-a="syncContacts">🔄</button>' : ''}<button class="act" data-a="editInfo">✎</button></h3>
      <div class="t">${esc(c.name || '—')}</div>
      ${kv([['Τηλέφωνο', c.phone], ['Email', c.email], ['Διεύθυνση', addrText(c.address)], ['Σημειώσεις', c.notes]])}
      ${actions ? `<div class="btns">${actions}</div>` : ''}</div>
    <div class="card"><h3><span class="sp">🪴 Παραγγελία</span><button class="act" data-a="editInfo">✎</button></h3>
      ${kv([['Κωδικός', p.code], ['Ημερομηνία', fmtDate(p.start)], ['Έργο / περιοχή', p.location], ['Παράδοση', fmtDate(p.due)], ['Φάκελος NAS', p.nas]])}</div>`;
}

function diaryItem(d, p, showProject) {
  const icon = { 'Ραντεβού': '📅', 'Επίσκεψη στο έργο': '🚶', 'Τηλεφώνημα': '📞', 'Σημείωση': '📝' }[d.type] || '•';
  return `<div class="item" data-a="editDiary" data-pid="${p.id}" data-id="${d.id}">
    <div class="row"><div class="grow"><div class="t">${icon} ${esc(d.title || d.type)}</div>
      <div class="mute">${showProject ? `<b>${esc(p.name)}</b> · ` : ''}${fmtDate(d.date)} ${esc(d.time || '')}${d.place ? ' · ' + esc(d.place) : ''}</div></div>
      ${d.done ? '<span class="badge grey">έγινε</span>' : ''}
      ${d.type !== 'Σημείωση' && d.time ? `<button class="act" data-a="toCal" data-pid="${p.id}" data-id="${d.id}" title="Στο ημερολόγιο του κινητού">＋📆</button>` : ''}</div>
    ${d.text ? `<div class="clip short small" style="margin-top:4px">${esc(d.text)}</div>` : ''}</div>`;
}
function diarySec(p) {
  const t = today();
  const up = p.diary.filter(d => (d.date || '') >= t && d.type !== 'Σημείωση' && !d.done).sort(byDateAsc);
  const rest = p.diary.filter(d => !up.includes(d)).sort(byDateDesc);
  return `<div class="addline"><input id="quickNote" placeholder="Γρήγορη σημείωση…" enterkeyhint="done"><button class="btn sm" data-a="quickNote">＋</button></div>
    <div class="btns"><button class="btn sm" data-a="addDiary" data-type="Ραντεβού">＋ Ραντεβού</button>
    <button class="btn alt sm" data-a="addDiary" data-type="Σημείωση">＋ Σημείωση</button>
    <button class="btn alt sm" data-a="addDiary" data-type="Επίσκεψη στο έργο">＋ Επίσκεψη</button></div>
    ${up.length ? `<div class="group">Επερχόμενα</div>${up.map(d => diaryItem(d, p)).join('')}` : ''}
    ${rest.length ? `<div class="group">Ιστορικό</div>${rest.map(d => diaryItem(d, p)).join('')}` : ''}
    ${p.diary.length ? '' : '<div class="empty">Το ημερολόγιο του έργου είναι άδειο.</div>'}`;
}

function commsSec(p) {
  const list = [...p.comms].sort(byDateDesc);
  return `<div class="card" style="background:var(--leaf);border-color:#cfe0b8"><div class="small">
    Στιγμιότυπα ή κείμενο από τον πελάτη. Ή από το Viber: Κοινοποίηση → «Έργα».</div>
    <div class="btns" style="margin-bottom:0"><button class="btn sm" data-a="quickShot">📷 Στιγμιότυπο</button><button class="btn sm" data-a="addComm">＋ Κείμενο</button><button class="btn alt sm" data-a="claude">✦ Claude</button></div></div>
    ${list.map(m => `<div class="item" data-a="editComm" data-id="${m.id}">
      <div class="row"><div class="grow"><span class="badge ${m.dir === 'Προς πελάτη' ? 'grey' : ''}">${esc(m.channel)} · ${m.dir === 'Προς πελάτη' ? '→ πελάτη' : '← πελάτη'}</span>
      <span class="mute small"> ${fmtDate(m.date)} ${esc(m.time || '')}</span></div>
      <button class="act" data-a="toggleMsg" data-id="${m.id}">${ui.openMsg.has(m.id) ? '▴' : '▾'}</button></div>
      ${m.subject ? `<div class="t" style="margin-top:4px">${esc(m.subject)}</div>` : ''}
      ${m.text ? `<div class="clip ${ui.openMsg.has(m.id) ? '' : 'short'}" style="margin-top:4px">${esc(m.text)}</div>` : ''}
      ${(m.images || []).length ? `<div class="grid" style="margin-top:6px">${m.images.map(id => `<button class="ph" data-a="msgImg" data-id="${id}"><img data-photo="${id}" alt=""></button>`).join('')}</div>` : ''}</div>`).join('')
    || '<div class="empty">Καμία καταγεγραμμένη επικοινωνία.</div>'}`;
}

/* ---------- κατασκευή: φάσεις και μέρες εργασίας ---------- */
// Μέρα εργασίας: { id, dates: [...], stage, task, who: [workerId], half, note }. Οι εργαζόμενοι είναι οι «Έκτακτοι» των Οικονομικών,
// οπότε κάθε μέρα εργασίας μετράει αυτόματα στο μεροκάματό τους.
function buildNow(p) { return BUILD.find(b => !['🟢', '⏭'].includes(p.build[b.k]?.state)) || null; }
function dayN(n) { return `${fmtN(n, Number.isInteger(n) ? 0 : 1)} ${n === 1 ? 'μέρα' : 'μέρες'}`; }
function workerOf(p, id) { return p.finance.workers.find(w => w.id === id); }
function buildStats(p) {
  const out = {};
  for (const b of BUILD) out[b.k] = { dates: new Set(), tasks: {}, people: new Set(), cost: 0, entries: [], day: 0 };
  for (const e of p.work) {
    const o = out[e.stage]; if (!o) continue;
    o.entries.push(e); e.dates.forEach(d => o.dates.add(d));
    if (e.task) { const t = (o.tasks[e.task] ||= new Set()); e.dates.forEach(d => t.add(d)); }
    e.who.forEach(id => { const w = workerOf(p, id); if (w) o.people.add(w.name); });
  }
  for (const w of p.finance.workers) for (const r of workerLedger(p, w)) if (r.src === 'work' && out[r.stage]) out[r.stage].cost += r.cost;
  const exps = p.finance.items.filter(i => i.type === 'Έξοδο' && !i.planned && !i.wid);
  for (const b of BUILD) {
    const o = out[b.k], ids = new Set(o.entries.map(e => e.id));
    o.mat = exps.filter(i => b.cats.includes(i.cat)).reduce((s, i) => s + num(i.amount), 0);
    // Έξοδα που γράφτηκαν μέσα σε μέρα εργασίας (καφέδες, βενζίνη…) και δεν είναι ήδη στα υλικά της φάσης.
    o.day = exps.filter(i => ids.has(i.wk) && !b.cats.includes(i.cat)).reduce((s, i) => s + num(i.amount), 0);
  }
  return out;
}
function workExpenses(p, e) { return p.finance.items.filter(i => i.wk === e.id && !i.wid && i.type === 'Έξοδο'); }
// Μέρα εργασίας: φάση, εργασία, ημερομηνίες, με ποιους (μεροκάματο και αν πληρώθηκαν) και τα έξοδα της μέρας.
// Τα έξοδα γράφονται στα Οικονομικά με wk = id της μέρας· οι πληρωμές με wid + wk.
// Το μεροκάματο που πήρε τελευταία φορά ο συνεργάτης, σε οποιοδήποτε έργο.
function lastWage(pid) {
  let best = null;
  for (const q of db.projects) for (const w of q.finance.workers) if (w.pid === pid && num(w.wage)) {
    const d = workerLedger(q, w).at(-1)?.date || '';
    if (!best || d > best.d) best = { d, wage: w.wage };
  }
  return best ? best.wage : '';
}
// Μεροκάματα: το ΜΟΝΟ σημείο όπου γράφονται και διορθώνονται μεροκάματα και πληρωμές εργατών.
// Τα «Χρήματα» τα δείχνουν μόνο (συγκεντρωτικά ανά εργάτη).
const wageN = n => { const t = String(Math.round(n * 100) / 100).replace('.', ','); return n === 1 ? '1 μεροκάματο' : t + ' μεροκάματα'; };
function wageRows(p) {
  const R = [];
  for (const w of p.finance.workers) for (const r of workerLedger(p, w)) {
    const e = r.src === 'work' ? p.work.find(y => y.id === r.id) : null;
    R.push({ date: r.date, w, r, e, paid: e ? (e.paid || []).includes(w.id) : false });
  }
  return R.sort(byDateDesc);
}
function wagesSheet(p) {
  const owe = p.finance.workers.map(w => ({ w, c: workerCalc(p, w) })).filter(x => x.c.owed > 0.005);
  const rows = wageRows(p), pays = p.finance.items.filter(i => i.wid && !i.wk && !i.planned).sort(byDateDesc);
  openSheet(`<h2><span>👷 Μεροκάματα</span><button data-a="close">✕</button></h2>
    <button class="btn" data-a="addWork" style="width:100%;padding:14px;font-size:1.15rem">＋ Νέο μεροκάματο</button>
    ${owe.length ? `<div class="group">Χρωστάω</div>${owe.map(({ w, c }) => `<div class="item"><div class="row wrap"><div class="grow"><b>${esc(w.name)}</b>
        <div class="mute small">${wageN(c.n)} · ${money(c.due)} · πληρώθηκαν ${money(c.paid)}</div></div>
        <button class="btn sm owe" data-a="payWorker" data-w="${w.id}">Οφειλή ${money(c.owed)}</button></div></div>`).join('')}` : ''}
    ${rows.length ? `<div class="group">Όλα · πάτα για αλλαγή</div>${rows.map(x => `<div class="item" ${x.e ? `data-a="editWork" data-id="${x.e.id}"` : `data-a="editWorkDay" data-w="${x.w.id}" data-id="${x.r.id}"`} style="padding:8px 10px">
        <div class="row"><div class="grow"><b>${esc(x.w.name)}</b> <span class="mute">${shortDate(x.date)}</span></div><div class="t">${money(x.r.cost)}</div></div>
        <div class="small"><span class="mute">${esc(x.r.task || (x.e ? phaseBy(x.e.stage).name : x.r.note) || '')}${x.r.share < 1 ? ' · ½' : ''}</span>
          ${x.paid ? ' <span style="color:var(--ok)">✓ πληρώθηκε</span>' : ''}</div></div>`).join('')}`
      : '<div class="empty">Κανένα μεροκάματο ακόμη.<br>Πάτα «＋ Νέο μεροκάματο»: ημέρα, εργάτης, πόσο, εργασία.</div>'}
    ${pays.length ? `<div class="group">Πληρωμές</div>${pays.map(i => `<div class="hrow pay" data-a="editFin" data-id="${i.id}"><span>${shortDate(i.date)}</span><span class="grow">💶 ${esc(workerOf(p, i.wid)?.name || i.desc || '')}</span><b>${money(i.amount)}</b></div>`).join('')}` : ''}`);
}
// Νέο / αλλαγή μεροκάματου: Ημέρα · Εργάτης (πόσο, πληρώθηκε) · Εργασία. Φάση, άλλες μέρες, σημείωση στα «Περισσότερα».
// preset (από έξοδο που ήταν μεροκάματο): { pid, wage, date, paid, replace: id εξόδου που αντικαθίσταται }
function workForm(p, e, stageK, preset) {
  const isNew = !e;
  e ||= { id: uid(), dates: [preset?.date || today()], stage: stageK || (buildNow(p) || BUILD[0]).k, task: '', who: [], wages: {}, paid: [], half: false, note: '' };
  e.wages ||= {}; e.paid ||= [];
  const sb = BUILD.find(b => b.k === e.stage) || BUILD[0];
  const people = [...p.finance.workers.map(w => ({ v: w.id, pid: w.pid, name: w.name, wage: e.wages[w.id] || w.wage || lastWage(w.pid) || '' })),
    ...db.partners.filter(x => !p.finance.workers.some(w => w.pid === x.id || w.name === x.name)).map(x => ({ v: 'p:' + x.id, pid: x.id, name: x.name, wage: lastWage(x.id) }))]
    .sort((a, b) => a.name.localeCompare(b.name, 'el'));
  if (preset?.pid) { const x = people.find(y => y.pid === preset.pid);
    if (x) { e.who = [x.v]; if (preset.wage) x.wage = preset.wage; if (preset.paid) e.paid = [x.v]; } }
  const tasks = [...new Set([...BUILD.flatMap(b => b.tasks), ...db.projects.flatMap(q => (q.work || []).map(y => y.task))].filter(Boolean))];
  const dateRow = d => `<div class="row" style="margin-bottom:6px"><input type="date" class="wdate" value="${esc(d)}" style="flex:1"><button type="button" class="act wdel" aria-label="Αφαίρεση">✕</button></div>`;
  const personRow = x => { const on = e.who.includes(x.v);
    return `<div class="person"><label class="pk"><input type="checkbox" value="${esc(x.v)}" ${on ? 'checked' : ''}><span>${esc(x.name)}</span></label>
      <div class="pwage" ${on ? '' : 'hidden'}><input class="wwage" inputmode="decimal" placeholder="πόσο €" value="${esc(x.wage)}"><span>€</span>
        <label class="cb"><input type="checkbox" class="wpaid" ${e.paid.includes(x.v) ? 'checked' : ''}><span>πληρώθηκε</span></label></div></div>`; };
  const stLabel = b => `${b.icon} ${b.name}`;
  form({ title: isNew ? '👷 Νέο μεροκάματο' : '👷 Μεροκάματο',
    fields: [{ k: 'task', label: 'Εργασία', ph: 'π.χ. κλαδέματα, φύτευση', list: 'wTasks' },
      { k: 'stage', label: 'Φάση', type: 'select', options: BUILD.map(stLabel), more: true }],
    value: { stage: stLabel(sb), task: e.task },
    top: `<div class="f"><span>Ημέρα</span><div id="wdates">${e.dates.map(dateRow).join('')}</div></div>
      <div class="f"><span>Εργάτης · πόσο · πληρώθηκε;</span><div id="wwho">${people.map(personRow).join('') || '<div class="mute small">Κανένας συνεργάτης ακόμη.</div>'}</div>
        <button type="button" class="btn alt sm" id="wpNew">＋ Άλλος</button>
        <div class="mute small" style="margin-top:4px">Αν δεν τσεκάρεις «πληρώθηκε», τα Χρήματα δείχνουν ότι του χρωστάς.</div></div>`,
    extra: `<datalist id="wTasks">${tasks.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <div id="wmoreX"><button type="button" class="btn alt sm" id="wdAdd">＋ Ίδια δουλειά και άλλη μέρα</button>
        <label class="f"><span>Σημείωση</span><textarea id="wnote">${esc(e.note || '')}</textarea></label></div>`,
    onSave: d => {
      const dates = [...new Set([...document.querySelectorAll('#wdates .wdate')].map(x => x.value).filter(Boolean))].sort();
      if (!dates.length) { alert('Βάλε την ημέρα.'); return false; }
      const checked = [...document.querySelectorAll('#wwho .person')].filter(r => r.querySelector('.pk input').checked);
      if (!checked.length) { alert('Διάλεξε τον εργάτη.'); return false; }
      const noWage = checked.filter(r => !num(r.querySelector('.wwage').value.replace(',', '.')));
      if (noWage.length) { alert(`Γράψε πόσο: ${noWage.map(r => r.querySelector('.pk span').textContent).join(', ')}`); noWage[0].querySelector('.wwage').focus(); return false; }
      // Φάση: αν δεν την άλλαξες, βγαίνει από την εργασία (π.χ. «Κλαδέματα» → Προετοιμασία).
      let nb = BUILD.find(b => stLabel(b) === d.stage) || sb;
      const task = (d.task || '').trim();
      if (nb === sb && task) nb = BUILD.find(b => b.tasks.some(t => plain(t) === plain(task))) || nb;
      const half = false, n = dates.length;
      const who = [], wages = {}, paid = [];
      for (const row of checked) {
        let id = row.querySelector('.pk input').value; const wage = row.querySelector('.wwage').value.trim().replace(',', '.');
        if (id.startsWith('p:')) {
          const pt = db.partners.find(x => x.id === id.slice(2)); if (!pt) continue;
          const w = { id: uid(), name: pt.name, pid: pt.id, wage, notes: '', days: [] }; p.finance.workers.push(w); id = w.id;
        }
        const w = workerOf(p, id); if (!w.wage && wage) w.wage = wage;   // το πρώτο μεροκάματο γίνεται το συνηθισμένο του
        who.push(id); if (wage && num(wage) !== num(w.wage)) wages[id] = wage;
        if (row.querySelector('.wpaid').checked) paid.push(id);
      }
      Object.assign(e, { dates, stage: nb.k, task, who, wages, paid, half, note: $('#wnote').value.trim() });
      if (isNew) p.work.push(e);
      if (preset?.replace) p.finance.items = p.finance.items.filter(i => i.id !== preset.replace);   // το έξοδο έγινε μεροκάματο
      // Οι πληρωμές της μέρας ξαναγράφονται από τη φόρμα (τα παλιά «έξοδα της μέρας» μένουν όπως είναι).
      const day = dates[dates.length - 1];
      p.finance.items = p.finance.items.filter(i => !(i.wk === e.id && i.wid));
      for (const id of paid) { const w = workerOf(p, id), rate = num(wages[id] || w.wage);
        if (rate) p.finance.items.push({ id: uid(), type: 'Έξοδο', cat: 'Εργατικά', desc: w.name, wid: id, wk: e.id, amount: String(Math.round(rate * n * 100) / 100), date: day }); }
      const bs = (p.build[nb.k] ||= {}); if (!bs.state || bs.state === '⬜') bs.state = '🟡';
      toast(`✓ ${who.map(id => workerOf(p, id).name).join(', ')} · ${shortDate(day)}${paid.length < who.length ? ' · οφείλω' : ' · πληρώθηκε'}`);
    },
    onDelete: isNew ? null : () => { if (!confirmDel('το μεροκάματο μαζί με την πληρωμή του')) return false;
      p.work = p.work.filter(x => x !== e); p.finance.items = p.finance.items.filter(i => !(i.wk === e.id && i.wid));
      for (const i of p.finance.items) if (i.wk === e.id) delete i.wk; } });
  const md = $('#frm details.more'), mx = $('#wmoreX'); if (md) { md.append(...mx.children); mx.remove(); }   // ένα μόνο «Περισσότερα»
  const box = $('#wdates');
  $('#wdAdd').addEventListener('click', () => {
    const ds = [...box.querySelectorAll('.wdate')].map(x => x.value).filter(Boolean).sort();
    const n = ds.length ? new Date(ds[ds.length - 1] + 'T12:00') : new Date(); if (ds.length) n.setDate(n.getDate() + 1);
    box.insertAdjacentHTML('beforeend', dateRow(n.toISOString().slice(0, 10)));
  });
  box.addEventListener('click', ev => { const b = ev.target.closest('.wdel'); if (b && box.querySelectorAll('.wdate').length > 1) b.closest('.row').remove(); });
  const whoBox = $('#wwho');
  let carry = preset && !e.who.length ? preset.wage || '' : '', carryPaid = !!preset?.paid;
  whoBox.addEventListener('change', ev => { const cb = ev.target.closest('.pk input'); if (!cb) return;
    const pw = cb.closest('.person').querySelector('.pwage'), ww = pw.querySelector('.wwage'); pw.hidden = !cb.checked;
    if (cb.checked && carry) { ww.value = String(carry).replace('.', ','); carry = '';
      const wp = cb.closest('.person').querySelector('.wpaid'); if (wp && carryPaid) wp.checked = true; }   // το ποσό που γράφτηκε στο «Έξοδο»
    if (cb.checked && !ww.value) ww.focus(); });
  $('#wpNew').addEventListener('click', () => {
    const n = (prompt('Όνομα (μπαίνει και στους Συνεργάτες):') || '').trim(); if (!n) return;
    let pt = db.partners.find(x => x.name === n); if (!pt) { pt = { id: uid(), name: n }; db.partners.push(pt); save(); }
    whoBox.insertAdjacentHTML('beforeend', personRow({ v: 'p:' + pt.id, name: n, wage: '' }).replace('type="checkbox" value', 'type="checkbox" checked value').replace('class="pwage" hidden', 'class="pwage"'));
  });
}
function askArchiveBuild(p) {
  if (p.archived || buildNow(p)) return;
  setTimeout(() => {
    if (!confirm(`Όλες οι φάσεις του «${p.name}» ολοκληρώθηκαν. Να πάει το έργο στο αρχείο;`)) return;
    p.archived = true; p.finished = today(); save(); stack = [stack[0]]; render(true); toast('Το έργο πήγε στο αρχείο');
  }, 50);
}

function costCats(p) { return [...new Set([...OFFER_CATS, ...p.subs.filter(x => !OFFER_CATS.some(c => plain(c) === plain(x.title))).map(x => x.title), ...EXP_EXTRA])]; }
function offerRows(p) {
  const fin = p.finance, lines = (fin.lines ||= []);
  const rows = OFFER_CATS.map(c => ({ key: c, label: c, cat: c }));
  for (const c of new Set(lines.filter(l => !l.sid && l.cat && !OFFER_CATS.includes(l.cat)).map(l => l.cat))) rows.push({ key: c, label: c, cat: c });
  for (const x of p.subs) {
    // Υποέργο με όνομα κατηγορίας (π.χ. «Ψηφίδα»): μία γραμμή, όχι δύο.
    const base = rows.find(r => !r.own && plain(r.cat) === plain(x.title));
    if (base) { (base.subs ||= []).push(x); continue; }
    if (x.state !== 'Ακυρώθηκε' || lines.some(l => l.sid === x.id)) rows.push({ key: 'sub:' + x.id, label: '🧱 ' + x.title, cat: x.title, subs: [x], own: true });
  }
  const exps = fin.items.filter(i => i.type === 'Έξοδο' && !i.planned);
  // Εργατικά: πάντα (μεροκάματα + άλλα έξοδα εργασίας). Μεταφορικά, Άλλο κ.λπ. μόνο όταν έχουν έξοδα.
  if (!rows.some(r => r.cat === 'Εργατικά')) rows.push({ key: 'Εργατικά', label: '👷 Εργατικά', cat: 'Εργατικά' });
  for (const c of new Set(exps.map(i => i.cat || ''))) if (!rows.some(r => !r.own && r.cat === c))
    rows.push(c ? { key: c, label: c, cat: c } : { key: '∅', label: 'Χωρίς κατηγορία', cat: '', noLine: true });
  for (const r of rows) {
    r.subs ||= [];
    r.line = r.noLine ? null : r.own ? lines.find(l => l.sid === r.subs[0].id)
      : lines.find(l => !l.sid && l.cat === r.cat) || lines.find(l => r.subs.some(x => l.sid === x.id));
    r.labour = r.cat === 'Εργατικά';
    r.buys = exps.filter(i => (i.cat || '') === r.cat && !(r.labour && i.wid)).sort(byDateAsc);
    r.days = r.labour ? fin.workers.reduce((t, w) => { const c = workerCalc(p, w); t.n += c.n; t.due += c.due; return t; }, { n: 0, due: 0 }) : null;
    r.exp = r.buys.reduce((s, i) => s + num(i.amount), 0) + (r.days ? r.days.due : 0);
    r.partner = r.subs.reduce((s, x) => s + subCost(fixSub(x)), 0);
    r.done = (fin.doneCats || []).includes(r.key);
  }
  return rows;
}
function finRow(i) {
  return `<div class="item" data-a="editFin" data-id="${i.id}"><div class="row wrap"><div class="grow">
    <div class="t">${esc([i.cat, i.desc].filter(Boolean).join(' · ') || i.type)}</div><div class="mute small">${i.planned ? 'έως ' : ''}${fmtDate(i.date)} · ${esc(i.type)}${i.method ? ' · ' + esc(i.method) : ''}</div></div>
    ${i.planned ? `<button class="act" data-a="paidFin" data-id="${i.id}">✓ Πληρώθηκε</button>` : ''}
    <div class="t" style="color:${i.planned ? 'var(--mute)' : i.type === 'Είσπραξη' ? 'var(--ok)' : 'var(--warn)'}">${i.type === 'Είσπραξη' ? '+' : '−'}${money(i.amount)}</div></div></div>`;
}
function paymentsHtml(p, study) {
  const f = finance(p), fin = p.finance;
  const list = fin.items.filter(i => !i.planned).sort(byDateDesc), plan = fin.items.filter(i => i.planned).sort(byDateAsc);
  const paid = fin.items.filter(i => i.type === 'Είσπραξη').map(i => i.cat);
  return `<div class="group">Πληρωμές</div>
  <div class="btns"><button class="btn alt sm" data-a="addFin" data-type="Είσπραξη" data-planned="1">＋ Δόση στο πρόγραμμα</button></div>
  ${plan.length ? `<div class="group">Πρόγραμμα πληρωμών · αναμένονται ${money(f.plannedInc)}</div>${plan.map(finRow).join('')}` : ''}
  ${list.length ? `<div class="group">Κινήσεις</div>${list.map(finRow).join('')}` : '<div class="empty">Καμία κίνηση.</div>'}`;
}
function studyFinanceSec(p) {
  const f = finance(p), fin = p.finance;
  return `${finTopBtns(p)}<div class="stats">
    <div class="stat"><div class="n">${f.offer ? money(f.offer) : '—'}</div><div class="l">Προσφορά</div></div>
    <div class="stat"><div class="n pos">${money(f.inc)}</div><div class="l">Εισπράχθηκαν</div></div>
    <div class="stat"><div class="n ${f.due > 0 ? 'neg' : ''}">${f.agreed ? money(f.due) : '—'}</div><div class="l">Υπόλοιπο πελάτη</div></div></div>
  <div class="card"><h3><span class="sp">📄 Προσφορά</span><button class="act" data-a="editOffer">✎</button></h3>
    <div class="frow tot" data-a="editOffer" style="border-top:0;margin-top:0"><div class="row wrap"><div class="grow">${esc(fin.offerState || 'Δεν στάλθηκε')}${fin.offerDate ? ' · ' + fmtDate(fin.offerDate) : ''}</div>
      <div class="fa">${f.offer ? money(f.offer) : '<span class="mute">＋ ποσό</span>'}</div></div>
      ${num(fin.agreed) ? `<div class="mute small">συμφωνήθηκαν ${money(fin.agreed)}</div>` : ''}</div>
    ${fin.notes ? `<div class="mute" style="white-space:pre-wrap">${esc(fin.notes)}</div>` : ''}</div>
  ${smallCard(p)}
  ${paymentsHtml(p, true)}`;
}
function financeSec(p) { return p.kind === 'pot' ? potFinanceSec(p) : studyFinanceSec(p); }
function potFinanceSec(p) {
  const f = finance(p), fin = p.finance, pr = potPrice(p), c = potCosts();
  const list = fin.items.filter(i => !i.planned).sort(byDateDesc), plan = fin.items.filter(i => i.planned).sort(byDateAsc);
  const row = i => `<div class="item" data-a="editFin" data-id="${i.id}"><div class="row wrap"><div class="grow">
    <div class="t">${esc([i.cat, i.desc].filter(Boolean).join(' · ') || i.type)}</div><div class="mute small">${i.planned ? 'έως ' : ''}${fmtDate(i.date)} · ${esc(i.type)}</div></div>
    ${i.planned ? `<button class="act" data-a="paidFin" data-id="${i.id}">✓ Πληρώθηκε</button>` : ''}
    <div class="t" style="color:${i.planned ? 'var(--mute)' : i.type === 'Είσπραξη' ? 'var(--ok)' : 'var(--warn)'}">${i.type === 'Είσπραξη' ? '+' : '−'}${money(i.amount)}</div></div></div>`;
  return `${finTopBtns(p)}<div class="stats">
    <div class="stat"><div class="n">${f.offer ? money(f.offer) : '—'}</div><div class="l">Προσφορά</div></div>
    <div class="stat"><div class="n pos">${money(f.inc)}</div><div class="l">Εισπράχθηκαν</div></div>
    <div class="stat"><div class="n ${f.due > 0 ? 'neg' : ''}">${f.agreed ? money(f.due) : '—'}</div><div class="l">Υπόλοιπο πελάτη</div></div></div>
  <div class="card"><h3><span class="sp">📄 Τιμολόγηση</span><button class="act" data-a="editOffer">✎</button></h3>
    <div class="mute small">${esc(fin.offerState || 'Δεν στάλθηκε')}${fin.offerDate ? ' · ' + fmtDate(fin.offerDate) : ''} · συντελεστής λιανικής ${esc(c.coef)} · ΦΠΑ ${esc(c.vat)}%${pr.disc ? ` · έκπτωση ${esc(fin.disc)}%` : ''}</div>
    ${pr.lines.map((l, i) => `<div class="frow"><div class="row wrap"><div class="grow">${i + 1}. ${esc(potKind(l.x))} ${esc(potDims(l.x))} × ${esc(l.x.qty || '1')}</div><div class="fa">${money(l.retail)}</div></div>
      <div class="mute small">${potKind(l.x) === 'Ειδική κατασκευή' && num(l.x.lump) ? `τιμή αποκοπής ${money(l.x.lump)} / τεμ.` : `${esc(l.x.series)} · ${fmtN(l.m2)} m² × ${money(c[l.x.series])}`} = παραγωγή ${money(l.cost)}</div></div>`).join('') || '<div class="mute">Γράψε πρώτα τα φυτοδοχεία.</div>'}
    <div class="frow tot"><div class="row wrap"><div class="grow">${pr.disc ? 'Τελικό με ΦΠΑ' : 'Λιανική με ΦΠΑ'}</div><div class="fa">${money(pr.final)}</div></div>
      ${pr.disc ? `<div class="mute small">πριν την έκπτωση ${money(pr.retail)} · έκπτωση ${fmtN(pr.disc)}% −${money(pr.retail - pr.final)}</div>` : ''}
      <div class="mute small">καθαρή αξία ${money(pr.netAfter)} · κόστος παραγωγής ${money(pr.cost)} · κέρδος ${money(pr.profit)}${pr.netAfter ? ` (${fmtN(pr.profit / pr.netAfter * 100, 0)}%)` : ''}</div>
      ${num(fin.offer) ? `<div class="mute small">Η προσφορά που έδωσες: <b>${money(fin.offer)}</b></div>` : ''}</div>
    ${fin.notes ? `<div class="mute" style="margin-top:8px;white-space:pre-wrap">${esc(fin.notes)}</div>` : ''}
    ${p.pots.length ? `<div class="btns"><button class="btn sm" data-a="potShare">💬 Στείλε προσφορά</button><button class="btn alt sm" data-a="pdf">📄 PDF προσφοράς</button></div>` : ''}</div>
  ${workersCard(p)}
  ${smallCard(p)}
  ${paymentsHtml(p)}`;
}
/* ---------- έκτακτοι εργαζόμενοι (μεροκάματα) ---------- */
// Ένας εργαζόμενος ανά έργο: από τους «Συνεργάτες», ημερομίσθιο, μέρες (η καθεμιά μπορεί να έχει δικό της ποσό), παρατηρήσεις.
// Οι πληρωμές του είναι έξοδα «Εργατικά» με wid, οπότε φαίνονται και στις Κινήσεις.
// Κάθε ημερομηνία πληρώνεται μία φορά (ή μισή), είτε γράφτηκε στον εργαζόμενο είτε σε μέρα εργασίας της Κατασκευής.
// Κάθε μεροκάματο μετράει μόνο του, με το ποσό που γράφτηκε (δεν ενώνονται μεροκάματα της ίδιας μέρας).
function workerLedger(p, w) {
  const out = w.days.map(d => ({ date: d.date, frac: 1, share: 1, wage: d.wage, id: d.id, src: 'day', note: d.note, cost: num(d.wage) || num(w.wage) }));
  for (const e of p.work || []) if (e.who.includes(w.id)) for (const dt of e.dates) {
    const frac = e.half ? 0.5 : 1, rate = (e.wages || {})[w.id];
    out.push({ date: dt, frac, share: frac, id: e.id, src: 'work', stage: e.stage, task: e.task, rate, cost: num(rate || w.wage) * frac });
  }
  return out.sort(byDateAsc);
}
function workerCalc(p, w) {
  const L = workerLedger(p, w);
  const due = L.reduce((s, r) => s + r.cost, 0), n = L.reduce((s, r) => s + r.share, 0);
  const paid = p.finance.items.filter(i => i.wid === w.id && !i.planned).reduce((s, i) => s + num(i.amount), 0);
  return { n, due, paid, owed: due - paid, L };
}
function workerPartner(w) { return db.partners.find(x => x.id === w.pid) || db.partners.find(x => x.name === w.name) || {}; }
function workersCard(p, inBuild) {
  const ws = p.finance.workers;
  const tot = ws.reduce((t, w) => { const c = workerCalc(p, w); t.n += c.n; t.due += c.due; t.owed += c.owed; return t; }, { n: 0, due: 0, owed: 0 });
  return `<div class="card"><h3><span class="sp">👷 Έκτακτοι εργαζόμενοι</span><button class="act" data-a="partners">Όλοι</button></h3>
    ${ws.map(w => {
      const c = workerCalc(p, w), pt = workerPartner(w);
      const days = c.L;
      return `<div class="item">
        <div class="row wrap"><div class="grow"><div class="t">${esc(w.name || 'Εργαζόμενος')}</div>
          <div class="mute small">${esc([pt.trade, pt.phone].filter(Boolean).join(' · '))}${w.wage ? `${pt.trade || pt.phone ? ' · ' : ''}ημερομίσθιο ${money(w.wage)}` : ''}</div></div>
          ${pt.phone ? `<a class="act" href="${esc(telLink(pt.phone))}">📞</a>` : ''}<button class="act" data-a="editWorker" data-id="${w.id}">✎</button></div>
        ${pt.id ? (() => { const a = partnerWork(pt).t; return `<button class="act" style="margin-top:6px" data-a="partner" data-id="${pt.id}">📋 Ιστορικό σε όλα τα έργα${a.owed > 0.005 ? ` · οφείλω ${money(a.owed)}` : ''}</button>`; })() : ''}
        <div class="chips" style="position:static;border:0;padding:8px 0 0;background:none;flex-wrap:wrap">${days.map(d => d.src === 'work'
          ? `<button class="chip" data-a="editWork" data-id="${d.id}">${fmtDate(d.date).slice(0, 5)} ${(BUILD.find(b => b.k === d.stage) || {}).icon || ''}${d.share < 1 ? ' · ½' : ''}</button>`
          : `<button class="chip" data-a="editWorkDay" data-w="${w.id}" data-id="${d.id}">${fmtDate(d.date).slice(0, 5)}${d.wage && num(d.wage) !== num(w.wage) ? ` · ${money(d.wage)}` : ''}${d.note ? ' ✎' : ''}</button>`).join('')
          || '<span class="mute small">Καμία μέρα ακόμη.</span>'}</div>
        <div style="margin-top:6px"><b>${dayN(c.n)} · ${money(c.due)}</b>${c.paid ? ` <span class="mute small">πληρώθηκαν ${money(c.paid)}</span>` : ''}
          ${c.owed > 0.005 ? ` <span class="badge warn">οφείλονται ${money(c.owed)}</span>` : c.n ? ' <span class="badge">✓ εξοφλήθηκε</span>' : ''}</div>
        ${w.notes ? `<div class="mute small" style="white-space:pre-wrap;margin-top:4px">${esc(w.notes)}</div>` : ''}
        ${inBuild ? (c.owed > 0.005 ? `<div class="btns" style="margin:8px 0 0"><button class="btn alt sm" data-a="payWorker" data-w="${w.id}">💶 Πληρωμή</button></div>` : '') + '</div>'
        : `<div class="btns" style="margin:8px 0 0"><button class="btn sm" data-a="workToday" data-w="${w.id}">＋ Σήμερα</button>
          <button class="btn alt sm" data-a="addWorkDay" data-w="${w.id}">＋ Μέρα</button>
          ${c.owed > 0.005 ? `<button class="btn alt sm" data-a="payWorker" data-w="${w.id}">💶 Πληρωμή</button>` : ''}</div></div>`}`;
    }).join('') || `<div class="mute">${inBuild ? 'Μπαίνουν μόνοι τους από τις μέρες εργασίας.' : 'Όποιος δουλεύει με μεροκάματο: ποιες μέρες ήρθε και πόσο πήρε.'}</div>`}
    ${ws.length ? `<div class="frow tot"><div class="row wrap"><div class="grow">Σύνολο εργατικών · ${dayN(tot.n)}</div><div class="fa">${money(tot.due)}</div></div>
      ${tot.owed > 0.005 ? `<div class="mute small">οφείλονται ${money(tot.owed)}</div>` : ''}</div>` : ''}
    <div class="btns"><button class="btn sm" data-a="addWorker">＋ Εργαζόμενος</button>${NATIVE ? '<button class="btn alt sm" data-a="workerContacts">📇 Από «Συνεργάτες»</button>' : ''}</div></div>`;
}
/* ---------- έξοδα: μεγάλα εικονίδια, λίγα πεδία ---------- */
const TILE_ICONS = { 'Φυτά': '🌿', 'Άρδευση': '💧', 'Γκαζόν': '🌱', 'Ψηφίδα': '🪨', 'Φυτοδοχεία': '🪴', 'Άλλα υλικά': '🧱', 'Εργατικά': '👷', 'Μεταφορικά': '🚚', 'Άλλο': '🧾' };
function expTiles(p) {
  const T = [], seen = new Set();
  const add = (label, cat, small = '') => {
    const key = small ? 's:' + small : 'c:' + cat; if (seen.has(key)) return; seen.add(key);
    const icon = small ? (SMALL_KINDS.find(x => x[1] === small) || ['🧾'])[0] : TILE_ICONS[cat] || (p.subs.some(x => x.title === cat) ? '🏗️' : '📦');
    T.push({ key, icon, label, cat, small });
  };
  if (p.kind === 'pot') add('Υλικά', 'Άλλα υλικά');
  else if (p.kind !== 'study') for (const r of offerRows(p)) if (!r.noLine && !EXP_EXTRA.includes(r.cat)) add(r.label.replace('🧱 ', ''), r.cat);
  if (p.kind !== 'study') add('Εργατικά', 'Εργατικά');
  for (const [, k] of SMALL_KINDS) if (k !== 'Άλλο') add(k, 'Μικροέξοδα', k);
  if (p.kind !== 'study') add('Μεταφορικά', 'Μεταφορικά');
  add('Άλλο', 'Άλλο');
  const exps = p.finance.items.filter(i => i.type === 'Έξοδο' && !i.planned);
  for (const t of T) t.sum = exps.filter(i => (i.cat || '') === t.cat && (!t.small || (i.small || 'Άλλο') === t.small)).reduce((s, i) => s + num(i.amount), 0);
  return T;
}
function expSheet(p) {
  openSheet(`<h2><span>💸 Νέο έξοδο</span><button data-a="close">✕</button></h2>
    <div class="mute" style="margin-bottom:10px">Πάτα τι πλήρωσες.</div>
    <div class="tiles">${expTiles(p).map(t => `<button class="tile" data-a="expTile" data-k="${esc(t.key)}"><b>${t.icon}</b>${esc(t.label)}${t.sum ? `<small>${money(t.sum)}</small>` : ''}</button>`).join('')}</div>`);
}
// Ποσό και (προαιρετικά) από πού / τι. Η ημερομηνία είναι η σημερινή, αλλάζει στα «Περισσότερα».
function expenseForm(p, t, item) {
  const T = expTiles(p), lab = y => y.icon + ' ' + y.label;
  t ||= T.find(y => y.cat === (item.cat || '') && (y.small || '') === (item.cat === 'Μικροέξοδα' ? item.small || 'Άλλο' : ''))
    || { key: 'x', icon: '🧾', label: item.cat || 'Χωρίς κατηγορία', cat: item.cat || '', small: item.small || '' };
  const x = item || { id: uid(), type: 'Έξοδο', date: today() };
  const what = t.small ? 'Σημείωση (αν θέλεις)' : t.cat === 'Άλλο' ? 'Τι ήταν' : t.cat === 'Εργατικά' ? 'Ποιος / τι δουλειά (αν θέλεις)' : 'Από πού / τι (αν θέλεις)';
  form({ title: lab(t), saveLabel: item ? 'Αποθήκευση' : 'Καταχώριση',
    fields: [{ k: 'amount', label: 'Ποσό €', type: 'money' }, { k: 'desc', label: what }, { k: 'date', label: 'Ημερομηνία', type: 'date', more: true },
      ...(item ? [{ k: 'tile', label: 'Κατηγορία', type: 'select', options: [...new Set([lab(t), ...T.map(lab)])], more: true }] : []),
      ...(projChoices(p).list.length > 1 && !x.wk ? [{ k: 'mv', label: 'Έργο', type: 'select', options: projChoices(p).names, more: true }] : [])],
    value: { ...x, desc: x.desc === t.small ? '' : x.desc, tile: lab(t) },
    onSave: d => {
      if (!num(d.amount)) { alert('Γράψε το ποσό.'); return false; }
      const nt = (d.tile && T.find(y => lab(y) === d.tile)) || t;
      Object.assign(x, { amount: d.amount, date: d.date || x.date || today(), desc: d.desc || nt.small || '', cat: nt.cat });
      if (nt.small) x.small = nt.small; else delete x.small;
      if (!item) p.finance.items.push(x);
      const pc = projChoices(p); if (d.mv && moveItem(p, x, pc.list[pc.names.indexOf(d.mv)])) return;
      toast(`✓ ${money(d.amount)} · ${nt.label}`);
    },
    onDelete: item ? () => { if (!confirmDel('το έξοδο')) return false; p.finance.items = p.finance.items.filter(y => y !== item); } : null });
}
function finTopBtns(p) {
  const adv = p.kind === 'study' && !p.finance.items.some(i => i.type === 'Είσπραξη' && i.cat === 'Προκαταβολή');
  return `<div class="btns bigbtns"><button class="btn" data-a="expSheet">💸 Έξοδο</button><button class="btn alt" data-a="addFin" data-type="Είσπραξη">💶 ${adv ? 'Προκαταβολή' : 'Είσπραξη'}</button></div>`;
}
function smallCard(p) {
  const items = p.finance.items.filter(i => i.cat === 'Μικροέξοδα' && !i.planned).sort(byDateDesc);
  const tot = items.reduce((s, i) => s + num(i.amount), 0), open = ui.openCat === '__small';
  const groups = SMALL_KINDS.map(([ic, k]) => { const g = items.filter(i => (i.small || 'Άλλο') === k); return g.length ? `${ic} ${esc(k)}: ${g.length} · ${money(g.reduce((s, i) => s + num(i.amount), 0))}` : ''; }).filter(Boolean);
  return `<div class="card"><h3><span class="sp">🧾 Μικροέξοδα</span>${tot ? `<span class="badge">${money(tot)}</span>` : ''}</h3>
    ${groups.length ? `<div class="small" style="margin-top:4px">${groups.join('<br>')}</div>
      <div class="frow tot"><div class="row wrap"><div class="grow">Σύνολο μικροεξόδων</div><div class="fa">${money(tot)}</div></div></div>
      <div class="btns" style="margin:4px 0 0"><button class="act" data-a="toggleCat" data-k="__small">${items.length} ${items.length === 1 ? 'έξοδο' : 'έξοδα'} ${open ? '▴' : '▾'}</button></div>
      ${open ? items.map(i => `<div class="item" data-a="editFin" data-id="${i.id}" style="padding:8px 10px"><div class="row wrap"><div class="grow">
        <div>${esc((SMALL_KINDS.find(x => x[1] === i.small) || ['🧾'])[0])} ${esc(i.desc || i.small || 'Μικροέξοδο')}</div><div class="mute small">${fmtDate(i.date)}</div></div><div class="t">${money(i.amount)}</div></div></div>`).join('') : ''}`
    : '<div class="mute small">Καφέδες και κολατσιό των εργατών, βενζίνες, βίδες… Γράφονται από το «💸 Έξοδο» πάνω πάνω.</div>'}</div>`;
}
function workerForm(p, w, name = '') {
  const isNew = !w;
  w ||= { id: uid(), name, wage: '', notes: '', days: [] };
  const names = partnerNames();
  if (w.name && !names.includes(w.name)) names.unshift(w.name);
  form({ title: isNew ? 'Νέος εργαζόμενος' : w.name,
    fields: [{ k: 'name', label: 'Ποιος (από τους Συνεργάτες)', type: 'select', options: ['', ...names, '＋ Νέος συνεργάτης…'] },
      { k: 'wage', label: 'Ημερομίσθιο €', type: 'money' }, { k: 'notes', label: 'Παρατηρήσεις', type: 'textarea' }],
    value: w,
    extra: '<div class="mute small">Τα στοιχεία του (τηλέφωνο, ειδικότητα) έρχονται από τους Συνεργάτες, δηλαδή από την ετικέτα επαφών «Συνεργάτες».</div>',
    onSave: d => {
      if (!d.name || d.name === '＋ Νέος συνεργάτης…') { alert('Διάλεξε ποιος δούλεψε.'); return false; }
      Object.assign(w, d, { pid: (db.partners.find(x => x.name === d.name) || {}).id || '' });
      if (isNew) p.finance.workers.push(w);
    },
    onDelete: isNew ? null : () => {
      if (!confirmDel(`ο «${w.name}» με τις μέρες του (οι πληρωμές μένουν στις κινήσεις)`)) return false;
      p.finance.workers = p.finance.workers.filter(y => y !== w);
      for (const e of p.work) { e.who = e.who.filter(id => id !== w.id); e.paid = (e.paid || []).filter(id => id !== w.id); if (e.wages) delete e.wages[w.id]; }
    } });
  const sel = $('#frm [name=name]');
  sel.addEventListener('change', () => {
    if (sel.value !== '＋ Νέος συνεργάτης…') return;
    const n = (prompt('Όνομα (και ειδικότητα, π.χ. «Γιάννης εργάτης»):') || '').trim();
    if (!n) { sel.value = ''; return; }
    db.partners.push({ id: uid(), name: n }); save();
    sel.insertAdjacentHTML('afterbegin', `<option>${esc(n)}</option>`); sel.value = n;
  });
}
function workDayForm(p, w, d) {
  const isNew = !d;
  d ||= { id: uid(), date: today(), wage: '', note: '' };
  form({ title: `${w.name} · ${isNew ? 'νέα μέρα' : fmtDate(d.date)}`,
    fields: [{ k: 'date', label: 'Ημερομηνία', type: 'date' }, { k: 'wage', label: `Ποσό € (κενό = ημερομίσθιο ${w.wage ? money(w.wage) : ''})`, type: 'money' },
      { k: 'note', label: 'Σημείωση (π.χ. μισή μέρα, τι έκανε)', type: 'textarea' }],
    value: d,
    onSave: x => {
      if (!x.date) return false;
      if (isNew && w.days.some(y => y.date === x.date) && !confirm('Αυτή η μέρα είναι ήδη γραμμένη. Να μπει ξανά;')) return false;
      Object.assign(d, x); if (isNew) w.days.push(d);
    },
    onDelete: isNew ? null : () => { w.days = w.days.filter(y => y !== d); } });
}
function lineForm(p, key) {
  const rows = offerRows(p), r = rows.find(x => x.key === key);
  const isNew = !r || !r.line;
  const sid = key.startsWith('sub:') ? key.slice(4) : '';
  const line = (r && r.line) || { id: uid(), cat: key === '+' ? '' : sid ? '' : key, sid, amount: '' };
  const custom = key === '+';
  form({ title: custom ? 'Άλλη κατηγορία' : (r ? r.label.replace('🧱 ', '') : key) + ' · προσφορά',
    fields: [...(custom ? [{ k: 'cat', label: 'Κατηγορία', ph: 'π.χ. Εργασία' }] : []), { k: 'amount', label: 'Ποσό προς τον πελάτη €', type: 'money' },
      { k: 'desc', label: 'Ανάλυση (π.χ. 27 m² × …)', type: 'textarea', more: true }],
    value: line,
    onSave: d => {
      if (custom && !d.cat) return false;
      Object.assign(line, d);
      if (!num(line.amount) && !line.desc) { p.finance.lines = p.finance.lines.filter(l => l !== line); return; }
      if (isNew) p.finance.lines.push(line);
    },
    onDelete: isNew ? null : () => { p.finance.lines = p.finance.lines.filter(l => l !== line); } });
  if (!custom) setTimeout(() => { const i = $('#frm [name=amount]'); if (i) { i.focus(); i.select(); } }, 200);
}

function photosSec(p) {
  const cats = PHOTO_CATS.filter(c => p.photos.some(x => x.cat === c));
  return `<div class="btns"><button class="btn sm" data-a="addPhoto" data-cam="1">📷 Κάμερα</button><button class="btn alt sm" data-a="addPhoto">🖼 Από συλλογή / NAS</button></div>
  ${cats.map(c => `<div class="group">${esc(c)}</div><div class="grid">${p.photos.filter(x => x.cat === c).sort(byDateDesc).map(x =>
    `<button class="ph" data-a="viewPhoto" data-id="${x.id}"><img data-photo="${x.id}" alt=""><span>${fmtDate(x.date).slice(0, 5)}</span></button>`).join('')}</div>`).join('')
  || '<div class="empty">Καμία φωτογραφία.</div>'}`;
}

/* ---------- sub-projects (υποέργα) ---------- */
const SUB_KINDS = ['Εξωτερική κουζίνα', 'Πέργκολα', 'Έπιπλα', 'Φυτοδοχεία', 'Πλακόστρωση', 'Φωτισμός', 'Περίφραξη', 'Ξύλινο deck', 'Σιντριβάνι / νερό'];
const SUB_STATES = ['Ζητήθηκε', 'Σε προσφορές', 'Εγκρίθηκε', 'Σε κατασκευή', 'Παραδόθηκε', 'Ακυρώθηκε'];
function fixSub(x) { x.reqs ||= []; x.images ||= []; x.offers ||= []; x.state ||= 'Ζητήθηκε'; return x; }
function subCost(x) {
  const chosen = x.offers.filter(o => o.chosen);
  return chosen.reduce((s, o) => s + num(o.amount), 0);
}
function subBadge(state) {
  const cls = state === 'Παραδόθηκε' ? '' : state === 'Ακυρώθηκε' ? 'grey' : state === 'Ζητήθηκε' || state === 'Σε προσφορές' ? 'warn' : '';
  return `<span class="badge ${cls}">${esc(state)}</span>`;
}
function subView(v) {
  const p = proj(v.id), x = p && p.subs.find(s => s.id === v.sid);
  if (!x) { stack.pop(); return cur().view === 'project' ? projectView(cur()) : homeView(cur()); }
  fixSub(x);
  const qs = p.quants.filter(q => q.sid === x.id);
  const reqNums = x.reqs.filter(r => /\d/.test(r.text));
  return `<div class="stick"><header class="top"><button class="ib" data-a="back">←</button>
    <h1>${esc(x.title)}<small>${esc(p.name)}</small></h1><button class="ib" data-a="editSub">✎</button></header></div>
  <main>
    <div class="chips" style="position:static;border:0;padding:0 0 10px;background:none;flex-wrap:wrap">${SUB_STATES.map(st =>
      `<button class="chip ${x.state === st ? 'on' : ''}" data-a="subState" data-k="${st}">${st}</button>`).join('')}</div>
    <div class="card"><h3>📝 Ζητούμενα πελάτη</h3>
      <div class="addline"><input id="newReq" placeholder="π.χ. πάγκος γρανίτης 2,5μ" enterkeyhint="done"><button class="btn sm" data-a="addReq">＋</button></div>
      ${x.reqs.map(r => `<div class="chk" data-a="editReq" data-id="${r.id}"><div class="grow">• ${esc(r.text)}</div></div>`).join('') || '<div class="mute">Γράψε τι ζήτησε ο πελάτης.</div>'}
      ${x.notes ? `<div class="mute" style="margin-top:8px;white-space:pre-wrap">${esc(x.notes)}</div>` : ''}
      <div class="grid" style="margin-top:10px">${x.images.map(id => `<button class="ph" data-a="subImg" data-id="${id}"><img data-photo="${id}" alt=""></button>`).join('')}</div>
      <div class="btns"><button class="btn alt sm" data-a="subAddImg" data-cam="1">📷 Φωτό</button><button class="btn alt sm" data-a="subAddImg">🖼 Σχέδιο / αναφορά</button></div></div>
    <div class="card"><h3>📏 Ποσότητες</h3>
      ${qs.length ? '' : `<div class="mute">Γράψε διαστάσεις και η εφαρμογή βγάζει m², m³ και τόνους.</div>`}
      <div class="btns">${!qs.length && reqNums.length ? `<button class="btn sm" data-a="quantFromReqs">📏 Μέτρα από τα ζητούμενα</button>` : ''}
        <button class="btn ${!qs.length && reqNums.length ? 'alt ' : ''}sm" data-a="newQuant" data-sid="${x.id}">＋ Μέτρηση</button></div></div>
    ${qs.map(q => quantCard(p, q, true)).join('')}
    <div class="card"><h3>🤝 Συνεργάτες</h3>
      ${x.offers.map(o => `<div>• ${esc(o.partner || 'Συνεργάτης')} <span class="mute small">${o.chosen ? '✓ επιλέχθηκε' : o.amount ? 'ήρθε η προσφορά' : 'αναμένεται'}</span></div>`).join('')
        || '<div class="mute">Με το «Ζήτα προσφορά» στέλνεις τα ζητούμενα και τις εικόνες σε συνεργάτη (Viber ή email).</div>'}
      <div class="btns"><button class="btn sm" data-a="askOffer">📨 Ζήτα προσφορά</button>${x.offers.length ? '<button class="btn alt sm" data-a="toFinance">Ποσά → Οικονομικά</button>' : ''}</div></div>
  </main>`;
}
function subForm(p, x) {
  const isNew = !x;
  x ||= fixSub({ id: uid(), title: '', state: 'Ζητήθηκε', created: today() });
  form({ title: isNew ? 'Νέο υποέργο' : 'Υποέργο',
    fields: [{ k: 'title', label: 'Τι', list: 'subKinds' },
      { k: 'notes', label: 'Σημειώσεις / διαστάσεις', type: 'textarea', more: true }, { k: 'state', label: 'Κατάσταση', type: 'select', options: SUB_STATES, more: true },
      { k: 'nas', label: 'Φάκελος σχεδίων (NAS)', more: true }],
    value: x, extra: `<datalist id="subKinds">${SUB_KINDS.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`,
    onSave: d => {
      if (!d.title) { alert('Γράψε τι είναι το υποέργο.'); return false; }
      Object.assign(x, d);
      if (isNew) { p.subs.push(x); save(); closeSheet(); go({ view: 'sub', id: p.id, sid: x.id }); return false; }
    },
    onDelete: isNew ? null : () => {
      if (!confirmDel(`το υποέργο «${x.title}» με τις προσφορές του`)) return false;
      [...x.images, ...x.offers.flatMap(o => o.images || [])].forEach(id => delPhoto(id));
      p.subs = p.subs.filter(y => y !== x); p.finance.lines = p.finance.lines.filter(l => l.sid !== x.id);
      p.quants.forEach(q => { if (q.sid === x.id) q.sid = ''; }); save(); closeSheet(); stack.pop(); render(true); return false;
    } });
}
function newSubMenu(p) {
  openSheet(`<h2><span>Νέο υποέργο</span><button data-a="close">✕</button></h2><div class="menu">
    ${SUB_KINDS.map(k => `<button data-a="newSubKind" data-k="${esc(k)}">${esc(k)}</button>`).join('')}
    <button data-a="newSubKind" data-k="">✎ Άλλο…</button></div>`);
}
function partnerNames() { return db.partners.map(x => x.name).sort((a, b) => a.localeCompare(b, 'el')); }
function offerForm(p, x, o) {
  const isNew = !o;
  o ||= { id: uid(), date: today(), images: [] };
  formImages = [...(o.images || [])];
  const before = new Set(formImages);
  const names = partnerNames();
  form({ title: isNew ? 'Νέα προσφορά' : 'Προσφορά',
    fields: [{ k: 'partner', label: 'Συνεργάτης', type: 'select', options: ['', ...names, '＋ Νέος συνεργάτης…'] }, { k: 'amount', label: 'Ποσό €', type: 'money' },
      { k: 'what', label: 'Τι περιλαμβάνει', more: true }, { k: 'date', label: 'Ημερομηνία', type: 'date', more: true },
      { k: 'note', label: 'Σημειώσεις', type: 'textarea', more: true }, { k: 'chosen', label: 'Επιλεγμένη (αυτή μετράει ως κόστος)', type: 'check', more: true }],
    value: o, extra: imagesField.replace('Στιγμιότυπα συνομιλίας', 'Η προσφορά (φωτογραφία / στιγμιότυπο)'),
    onSave: d => {
      if (d.partner === '＋ Νέος συνεργάτης…') d.partner = '';
      [...before].filter(id => !formImages.includes(id)).forEach(id => delPhoto(id));
      Object.assign(o, d, { images: formImages });
      if (o.chosen) x.offers.forEach(y => { if (y !== o) y.chosen = false; });
      if (isNew) x.offers.push(o);
      if (o.chosen && x.state === 'Σε προσφορές') x.state = 'Εγκρίθηκε';
    },
    onDelete: isNew ? null : () => { if (!confirmDel('η προσφορά')) return false; (o.images || []).forEach(id => delPhoto(id)); x.offers = x.offers.filter(y => y !== o); } });
  const sel = $('#frm [name=partner]');
  sel.addEventListener('change', () => {
    if (sel.value !== '＋ Νέος συνεργάτης…') return;
    const n = (prompt('Όνομα συνεργάτη (και ειδικότητα, π.χ. «Παπάς μαραγκός»):') || '').trim();
    if (!n) { sel.value = ''; return; }
    db.partners.push({ id: uid(), name: n }); save();
    sel.insertAdjacentHTML('afterbegin', `<option>${esc(n)}</option>`); sel.value = n;
  });
  showFormImages();
}
function offerRequestText(p, x, partner) {
  return `Καλησπέρα,\nθα ήθελα προσφορά για: ${x.title}${p.location ? ' (' + p.location + ')' : ''}.\n`
    + (x.reqs.length ? `\nΖητούμενα:\n${x.reqs.map(r => '• ' + r.text).join('\n')}\n` : '')
    + (x.notes ? `\n${x.notes}\n` : '')
    + (x.images.length ? `\nΣας στέλνω και ${x.images.length === 1 ? 'μία εικόνα' : x.images.length + ' εικόνες'}.\n` : '')
    + `\nΕυχαριστώ,\n${brand().name}`;
}
async function askOffer(p, x) {
  const names = partnerNames();
  form({ title: '📨 Ζήτα προσφορά', saveLabel: 'Αποστολή',
    fields: [{ k: 'partner', label: 'Σε ποιον', type: 'select', options: ['', ...names] }, { k: 'pics', label: 'Μαζί οι εικόνες', type: 'check', def: true }],
    extra: `<div class="mute small">Ανοίγει η κοινοποίηση: διάλεξε Viber, WhatsApp ή email. Η εφαρμογή σημειώνει ότι η προσφορά αναμένεται.</div>`,
    onSave: d => {
      const text = offerRequestText(p, x, d.partner);
      x.offers.push({ id: uid(), partner: d.partner, date: today(), amount: '', images: [], what: '' });
      if (x.state === 'Ζητήθηκε') x.state = 'Σε προσφορές';
      (async () => {
        if (!NATIVE) { console.log(text); return; }
        NATIVE.shareStart();
        if (d.pics) { let n = 0; for (const id of x.images) { const data = await getPhoto(id); if (data) NATIVE.shareAdd(`${slug(x.title)}_${++n}.jpg`, 'image/jpeg', data.split(',')[1], false); } }
        NATIVE.shareSend(`Προσφορά: ${x.title}`, text);
      })();
    } });
}

/* ---------- partners (συνεργάτες) ---------- */
/* ---------- 1.19: ο συνεργάτης σε όλα τα έργα ---------- */
// Κάθε έργο έχει τους δικούς του εργαζόμενους (μέρες, μεροκάματο)· εδώ μαζεύονται ανά συνεργάτη: πού πήγαμε, πότε πληρώθηκε, τι οφείλω.
const shortDate = d => d ? fmtDate(d).slice(0, 5) : '';
function partnerWork(pt) {
  const out = [];
  for (const p of db.projects) for (const w of p.finance.workers) {
    if (workerPartner(w) !== pt) continue;
    const c = workerCalc(p, w), pays = p.finance.items.filter(i => i.wid === w.id && !i.planned);
    if (c.n || pays.length) out.push({ p, w, c, pays });
  }
  const t = out.reduce((a, x) => { a.n += x.c.n; a.due += x.c.due; a.paid += x.c.paid; return a; }, { n: 0, due: 0, paid: 0 });
  t.owed = t.due - t.paid;
  return { list: out, t };
}
function partnerView(v) {
  const pt = db.partners.find(x => x.id === v.id);
  if (!pt) { stack.pop(); return homeView(cur()); }
  const { list, t } = partnerWork(pt);
  const proj1 = x => {
    const ev = [...x.c.L.map(d => ({ date: d.date, day: d })), ...x.pays.map(i => ({ date: i.date, pay: i }))].sort(byDateDesc);
    const e = id => x.p.work.find(y => y.id === id);
    return `<div class="card"><h3><span class="sp" data-a="openFin" data-id="${x.p.id}">${KINDS[x.p.kind][0]} ${esc(x.p.name)}${x.p.archived ? ' <span class="badge grey">αρχείο</span>' : ''}</span></h3>
      <div><b>${dayN(x.c.n)} · ${money(x.c.due)}</b> <span class="mute small">πληρώθηκαν ${money(x.c.paid)}</span>
        ${x.c.owed > 0.005 ? ` <span class="badge warn wrap">οφείλω ${money(x.c.owed)}</span>` : ' <span class="badge">✓ εξοφλήθηκε</span>'}</div>
      ${ev.map(r => r.pay ? `<div class="hrow pay" data-a="pWages" data-id="${x.p.id}"><span>${shortDate(r.date)}</span><span class="grow">💶 Πληρωμή${r.pay.method ? ' · ' + esc(r.pay.method) : ''}</span><b>${money(r.pay.amount)}</b></div>`
        : (() => { const d = r.day, b = d.src === 'work' ? phaseBy(d.stage) : null, we = d.src === 'work' ? e(d.id) : null;
          return `<div class="hrow" data-a="pWages" data-id="${x.p.id}"><span>${shortDate(r.date)}</span><span class="grow">${b ? `${b.icon} ${esc(d.task || b.name)}` : '👷 μεροκάματο'}${d.share < 1 ? ' · ½' : ''}${we && (we.paid || []).includes(x.w.id) ? ' ✓' : ''}</span><span>${money(d.cost)}</span></div>`; })()).join('')}
      ${x.c.owed > 0.005 ? `<div class="btns" style="margin:8px 0 0"><button class="btn sm owe" data-a="payWorker" data-pid="${x.p.id}" data-w="${x.w.id}">Οφειλή ${money(x.c.owed)}</button></div>` : ''}
      <div class="mute small" style="margin-top:6px">Πάτα μια γραμμή για αλλαγή (ανοίγουν τα Μεροκάματα του έργου).</div></div>`;
  };
  return `<div class="stick"><header class="top"><button class="ib" data-a="back">←</button><h1>${esc(pt.name)}<small>${esc([pt.trade, pt.phone].filter(Boolean).join(' · '))}</small></h1>
    <button class="ib" data-a="editPartner" data-id="${pt.id}">✎</button></header></div>
  <main>
    ${pt.phone ? `<div class="btns"><a class="act" href="${esc(telLink(pt.phone))}">📞 Κλήση</a><a class="act" href="${esc(viberLink(pt.phone))}">💬 Viber</a><a class="act" href="${esc(waLink(pt.phone))}">🟢 WhatsApp</a></div>` : ''}
    <div class="stats s4"><div class="stat"><div class="n">${fmtN(t.n, Number.isInteger(t.n) ? 0 : 1)}</div><div class="l">Μέρες</div></div>
      <div class="stat"><div class="n">${money(t.due)}</div><div class="l">Μεροκάματα</div></div>
      <div class="stat"><div class="n pos">${money(t.paid)}</div><div class="l">Πληρώθηκαν</div></div>
      <div class="stat"><div class="n ${t.owed > 0.005 ? 'neg' : ''}">${money(t.owed)}</div><div class="l">Οφείλω</div></div></div>
    ${pt.notes ? `<div class="card mute" style="white-space:pre-wrap">${esc(pt.notes)}</div>` : ''}
    ${list.sort((a, b) => (b.c.owed > 0.005) - (a.c.owed > 0.005) || ((b.c.L.at(-1) || {}).date || '').localeCompare((a.c.L.at(-1) || {}).date || '')).map(proj1).join('')
      || '<div class="empty">Δεν έχει δουλέψει ακόμη σε έργο.<br>Μπαίνει από τη «Μέρα δουλειάς».</div>'}
  </main>`;
}
// Συγκεντρωτικό ενεργών έργων: μέρες δουλειάς ανά κήπο, εργάτες με μεροκάματα, κόστος, οφειλή.
const m0 = v => Math.round(v * 100) % 100 ? money(v) : fmtN(v, 0) + ' €';
function overviewData() {
  const active = db.projects.filter(p => !p.archived);
  const projs = [], people = new Map();
  for (const p of active) {
    const dates = new Set(), row = { p, days: 0, n: 0, cost: 0, owed: 0 };
    for (const w of p.finance.workers) {
      const c = workerCalc(p, w); if (!c.n && !c.paid) continue;
      c.L.forEach(r => dates.add(r.date)); row.n += c.n; row.cost += c.due; row.owed += Math.max(0, c.owed);
      const pt = workerPartner(w), key = pt.id || 'n:' + w.name;
      const x = people.get(key) || { key, pt, name: pt.name || w.name, n: 0, due: 0, paid: 0, projs: new Set() };
      x.n += c.n; x.due += c.due; x.paid += c.paid; if (c.n) x.projs.add(p.id); people.set(key, x);
    }
    for (const e of p.work || []) e.dates.forEach(d => dates.add(d));   // και μέρες χωρίς εργάτη
    row.days = dates.size;
    if (p.kind === 'garden' || row.days) projs.push(row);
  }
  projs.sort((a, b) => b.days - a.days || a.p.name.localeCompare(b.p.name, 'el'));
  const ws = [...people.values()].map(x => ({ ...x, owed: x.due - x.paid })).sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, 'el'));
  const sum = (L, k) => L.reduce((s, x) => s + x[k], 0);
  return { projs, ws, tp: { days: sum(projs, 'days'), n: sum(projs, 'n'), cost: sum(projs, 'cost') },
    tw: { n: sum(ws, 'n'), due: sum(ws, 'due'), paid: sum(ws, 'paid'), owed: ws.reduce((s, x) => s + Math.max(0, x.owed), 0) } };
}
function overviewView() {
  const { projs, ws, tp, tw } = overviewData();
  const nn = n => fmtN(n, Number.isInteger(n) ? 0 : 1);
  const owe = v => v > 0.005 ? `<span style="color:var(--warn);font-weight:700">${m0(v)}</span>` : '<span class="mute">—</span>';
  return `<div class="stick"><header class="top"><button class="ib" data-a="back">←</button><h1>Συγκεντρωτικό<small>ενεργά έργα</small></h1></header></div>
  <main>
    <div class="card"><h3><span class="sp">🌿 Μέρες ανά κήπο</span></h3>
      <div class="tbl t3 th"><span></span><span>Μέρες</span><span>Μεροκ.</span><span>Κόστος</span></div>
      ${projs.map(r => `<div class="tbl t3 tr" data-a="pWages" data-id="${r.p.id}"><b class="nm">${KINDS[r.p.kind][0]} ${esc(r.p.name)}</b>
          <span>${r.days || '—'}</span><span>${r.n ? nn(r.n) : '—'}</span><span>${r.cost ? m0(r.cost) : '—'}</span>
          ${r.owed > 0.005 ? `<span class="nm small" style="color:var(--warn)">οφειλή σε εργάτες ${m0(r.owed)}</span>` : ''}</div>`).join('')
        || '<div class="mute">Κανένα ενεργό έργο.</div>'}
      ${projs.length > 1 ? `<div class="tbl t3 tr tot"><b class="nm">Σύνολο</b><span>${tp.days}</span><span>${nn(tp.n)}</span><span>${m0(tp.cost)}</span></div>` : ''}
      <div class="mute small" style="margin-top:6px">Μέρες = διαφορετικές ημερομηνίες με δουλειά. Πάτα έναν κήπο για τα μεροκάματά του.</div></div>
    <div class="card"><h3><span class="sp">👷 Εργάτες</span></h3>
      <div class="tbl t3 th"><span></span><span>Μεροκ.</span><span>Κόστος</span><span>Οφειλή</span></div>
      ${ws.map(x => `<div class="tbl t3 tr" ${x.pt.id ? `data-a="partner" data-id="${x.pt.id}"` : ''}><b class="nm">${esc(x.name)}</b>
          <span>${nn(x.n)}</span><span>${m0(x.due)}</span>${owe(x.owed)}
          <span class="nm small mute">${x.projs.size} ${x.projs.size === 1 ? 'έργο' : 'έργα'} · πληρώθηκαν ${m0(x.paid)}</span></div>`).join('')
        || '<div class="mute">Κανένα μεροκάματο σε ενεργό έργο.</div>'}
      ${ws.length > 1 ? `<div class="tbl t3 tr tot"><b class="nm">Σύνολο</b><span>${nn(tw.n)}</span><span>${m0(tw.due)}</span>${owe(tw.owed)}</div>` : ''}
      <div class="mute small" style="margin-top:6px">Πάτα έναν εργάτη για όλο το ιστορικό του.</div></div>
  </main>`;
}
function partnersView() {
  const rows = db.partners.map(x => ({ x, ...partnerWork(x).t })).sort((a, b) => (b.owed > 0.005) - (a.owed > 0.005) || a.x.name.localeCompare(b.x.name, 'el'));
  const owed = rows.reduce((s, r) => s + Math.max(0, r.owed), 0);
  return `<div class="stick"><header class="top"><button class="ib" data-a="back">←</button><h1>Συνεργάτες</h1></header></div>
  <main>${owed > 0.005 ? `<div class="card"><div class="row wrap"><div class="grow"><b>Οφείλω συνολικά</b></div><div class="fa" style="font-weight:700;color:var(--warn)">${money(owed)}</div></div>
      <div class="mute small">${rows.filter(r => r.owed > 0.005).map(r => `${esc(r.x.name)} ${money(r.owed)}`).join(' · ')}</div></div>` : ''}
    <div class="btns"><button class="btn sm" data-a="editPartner">＋ Νέος</button>${NATIVE ? '<button class="btn alt sm" data-a="partnerContacts">📇 Από επαφές</button>' : ''}</div>
  ${rows.map(({ x, n, due, owed }) => `<div class="item" data-a="partner" data-id="${x.id}"><div class="row"><div class="grow">
    <div class="t">${esc(x.name)}</div><div class="mute small">${esc([x.trade, x.phone].filter(Boolean).join(' · '))}</div>
    ${n ? `<div class="small">${dayN(n)} · ${money(due)}${owed > 0.005 ? ` <span class="badge warn wrap">οφείλω ${money(owed)}</span>` : ' <span class="badge">✓</span>'}</div>` : ''}</div>
    ${x.phone ? `<a class="act" href="${esc(telLink(x.phone))}">📞</a>` : ''}</div></div>`).join('')
  || '<div class="empty">Κανένας συνεργάτης. Πρόσθεσέ τους ή φέρε τους από την ετικέτα επαφών «Συνεργάτες».</div>'}</main>`;
}
// Για μετακίνηση εξόδου / είσπραξης σε άλλο έργο: το τρέχον πρώτο, μετά τα ενεργά, με την κατηγορία τους.
function projChoices(p) {
  const list = [p, ...db.projects.filter(x => x !== p && !x.archived).sort((a, b) => a.name.localeCompare(b.name, 'el'))];
  return { list, names: list.map(x => `${KINDS[x.kind][0]} ${x.name}`) };
}
function moveItem(p, item, target) {
  if (!target || target === p) return false;
  p.finance.items = p.finance.items.filter(i => i !== item);
  if (target.kind === 'garden' && item.type === 'Έξοδο' && !item.phase) item.phase = phaseOf(target, item);
  target.finance.items.push(item); target.updated = new Date().toISOString();
  toast(`→ ${target.name}`); return true;
}
function partnerContacts(r) {
  const has = n => db.partners.some(x => x.name === n);
  const pick = ui.pickWorker;
  const el = overlay(`<div class="card small">${pick ? 'Πάτα ποιος δούλεψε.' : 'Πάτα όσους θέλεις να μπουν στους συνεργάτες.'}</div>
    <div id="clist">${r.contacts.map((c, i) => `<div class="item" data-i="${i}"><div class="t">${has(c.name) ? '✓ ' : ''}${esc(c.name)}</div>
      <div class="mute small">${esc([c.company, ...(c.phones || [])].filter(Boolean).join(' · '))}</div></div>`).join('') || '<div class="empty">Η ετικέτα δεν έχει επαφές.</div>'}</div>`);
  el.addEventListener('click', e => {
    const it = e.target.closest('[data-i]'); if (!it) return;
    const c = r.contacts[+it.dataset.i];
    const old = db.partners.find(x => x.name === c.name);
    const v = { name: c.name, phone: (c.phones || [])[0] || '', email: (c.emails || [])[0] || '', trade: c.company || c.note || '' };
    // Τηλέφωνο και email από την επαφή (αν άλλαξαν εκεί)· η ειδικότητα μένει όπως τη γράφεις στην εφαρμογή.
    if (old) Object.keys(v).forEach(k => { if (v[k] && (k !== 'trade' || !old[k])) old[k] = v[k]; }); else db.partners.push({ id: uid(), ...v });
    save(); it.querySelector('.t').textContent = '✓ ' + c.name;
    if (pick) { ui.pickWorker = false; el.remove(); const p = proj(cur().id); if (p) workerForm(p, null, c.name); return; }
    if (cur().view === 'partners') render();
  });
}

/* ---------- generic form sheet ---------- */
let sheetSubmit = null;
function openSheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="panel">${html}</div>`; s.hidden = false; }
function closeSheet() { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; sheetSubmit = null; }
function field(f, val) {
  const v = val ?? f.def ?? '';
  const attrs = `name="${f.k}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.list ? `list="${f.list}"` : ''}`;
  let input;
  if (f.type === 'textarea' || f.type === 'big') input = `<textarea ${attrs} class="${f.type === 'big' ? 'big' : ''}">${esc(v)}</textarea>`;
  else if (f.type === 'select') input = `<select ${attrs}>${f.options.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else if (f.type === 'check') return `<label class="f cb"><input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}><span>${esc(f.label)}</span></label>`;
  else input = `<input ${attrs} type="${f.type === 'money' ? 'text' : f.type || 'text'}" ${f.type === 'money' || f.type === 'decimal' ? 'inputmode="decimal"' : ''} value="${esc(v)}">`;
  return `<label class="f"><span>${esc(f.label)}</span>${input}</label>`;
}
function form({ title, fields, value = {}, onSave, onDelete, saveLabel = 'Αποθήκευση', extra = '', top = '' }) {
  const html = list => list.map(f => Array.isArray(f) ? `<div class="two">${f.map(x => field(x, value[x.k])).join('')}</div>` : field(f, value[f.k])).join('');
  const isMore = f => (Array.isArray(f) ? f[0] : f).more;
  const main = fields.filter(f => !isMore(f)), more = fields.filter(isMore);
  const rows = html(main) + (more.length ? `<details class="more"><summary>Περισσότερα</summary>${html(more)}</details>` : '');
  openSheet(`<h2><span>${esc(title)}</span><button data-a="close">✕</button></h2><form id="frm">${top}${rows}${extra}
    <div class="formbtns">${onDelete ? '<button type="button" class="btn danger" data-a="formDelete">Διαγραφή</button>' : ''}<button class="btn">${esc(saveLabel)}</button></div></form>`);
  sheetSubmit = { fields: fields.flat(), onSave, onDelete };
  // A new entry: start typing at once in the first text field.
  if (!onDelete) setTimeout(() => { const f = $('#frm input:not([type=date]):not([type=time]):not([type=checkbox]), #frm textarea'); if (f && !f.value) f.focus(); }, 200);
}
function readForm() {
  const out = {};
  for (const f of sheetSubmit.fields) {
    const el = $(`#frm [name="${f.k}"]`);
    if (!el) continue;
    out[f.k] = f.type === 'check' ? el.checked : el.value.trim();
  }
  return out;
}
function touch(p) { p.updated = new Date().toISOString(); save(); render(); }
function el$(sel, fn) { const e = $(sel); if (e) fn(e); }
function confirmDel(what) { return confirm(`Να διαγραφεί ${what};`); }

/* ---------- forms ---------- */
// Fields with more: true sit under «Περισσότερα», so a quick entry needs only the first few.
const F = {
  info: [[{ k: 'c_surname', label: 'Επώνυμο' }, { k: 'c_first', label: 'Όνομα' }],
    [{ k: 'location', label: 'Περιοχή' }, { k: 'c_phone', label: 'Τηλέφωνο', type: 'tel' }],
    [{ k: 'code', label: 'Κωδικός', ph: 'αυτόματα', more: true }, { k: 'area', label: 'Έκταση (m²)', type: 'decimal', more: true }],
    { k: 'c_email', label: 'Email', type: 'email', more: true }, { k: 'c_address', label: 'Διεύθυνση', more: true },
    [{ k: 'start', label: 'Ημ. έναρξης', type: 'date', more: true }, { k: 'nas', label: 'Φάκελος NAS', ph: 'ΕΡΓΑ/…', more: true }],
    { k: 'c_notes', label: 'Σημειώσεις πελάτη', type: 'textarea', more: true }, { k: 'archived', label: 'Στο αρχείο (ολοκληρωμένο)', type: 'check', more: true }],
  studyInfo: [[{ k: 'c_surname', label: 'Επώνυμο' }, { k: 'c_first', label: 'Όνομα' }],
    [{ k: 'location', label: 'Περιοχή' }, { k: 'c_phone', label: 'Τηλέφωνο', type: 'tel' }],
    { k: 'what', label: 'Τι μελέτη (π.χ. master plan, φυτευτικό)' }, { k: 'notes', label: 'Παρατηρήσεις', type: 'textarea' },
    { k: 'c_email', label: 'Email', type: 'email', more: true }, { k: 'c_address', label: 'Διεύθυνση', more: true },
    [{ k: 'code', label: 'Κωδικός', ph: 'αυτόματα', more: true }, { k: 'start', label: 'Ημ. έναρξης', type: 'date', more: true }],
    { k: 'nas', label: 'Φάκελος NAS', ph: 'ΕΡΓΑ/…', more: true }, { k: 'archived', label: 'Στο αρχείο (ολοκληρώθηκε)', type: 'check', more: true }],
  potInfo: [[{ k: 'c_surname', label: 'Επώνυμο / επωνυμία' }, { k: 'c_first', label: 'Όνομα' }],
    [{ k: 'location', label: 'Περιοχή / έργο' }, { k: 'c_phone', label: 'Τηλέφωνο', type: 'tel' }],
    [{ k: 'start', label: 'Ημερομηνία', type: 'date', more: true }, { k: 'due', label: 'Παράδοση', type: 'date', more: true }],
    [{ k: 'code', label: 'Κωδ. παραγγελίας', ph: 'αυτόματα', more: true }, { k: 'nas', label: 'Φάκελος NAS', more: true }],
    { k: 'c_email', label: 'Email', type: 'email', more: true }, { k: 'c_address', label: 'Διεύθυνση', more: true },
    { k: 'c_notes', label: 'Σημειώσεις πελάτη', type: 'textarea', more: true }, { k: 'archived', label: 'Στο αρχείο (παραδόθηκε)', type: 'check', more: true }],
  brief: [{ k: 'wishes', label: 'Επιθυμίες', type: 'textarea' }, { k: 'budget', label: 'Budget-στόχος' },
    { k: 'uses', label: 'Χρήσεις (παιδιά, κατοικίδια, πισίνα…)', type: 'textarea', more: true },
    { k: 'style', label: 'Στυλ / αναφορές', type: 'textarea', more: true }, { k: 'care', label: 'Συντήρηση (πόσο χρόνο θέλει)', more: true }],
  site: [{ k: 'sun', label: 'Προσανατολισμός / ηλιασμός' }, { k: 'water', label: 'Νερό (παροχή, πίεση, γεώτρηση)' },
    { k: 'soil', label: 'Έδαφος', more: true }, { k: 'power', label: 'Ρεύμα (παροχές έξω)', more: true },
    { k: 'existing', label: 'Υπάρχουσα βλάστηση που μένει', type: 'textarea', more: true }],
  diary: [{ k: 'title', label: 'Τι', ph: 'π.χ. Παρουσίαση προσχεδίου' }, [{ k: 'date', label: 'Ημερομηνία', type: 'date' }, { k: 'time', label: 'Ώρα', type: 'time' }],
    { k: 'text', label: 'Σημειώσεις', type: 'textarea', more: true }, { k: 'type', label: 'Τύπος', type: 'select', options: DIARY_TYPES, more: true },
    [{ k: 'dur', label: 'Διάρκεια (λεπτά)', type: 'number', def: '60', more: true }, { k: 'place', label: 'Τόπος', more: true }],
    { k: 'done', label: 'Έγινε', type: 'check', more: true }],
  comm: [{ k: 'text', label: 'Μήνυμα (επικόλληση)', type: 'big' }, { k: 'channel', label: 'Από', type: 'select', options: CHANNELS },
    { k: 'dir', label: 'Κατεύθυνση', type: 'select', options: DIRS, more: true },
    [{ k: 'date', label: 'Ημερομηνία', type: 'date', more: true }, { k: 'time', label: 'Ώρα', type: 'time', more: true }],
    { k: 'subject', label: 'Θέμα', more: true }],
  stage: [{ k: 'state', label: 'Κατάσταση', type: 'select', options: STATES.map(s => `${s} ${STATE_NAMES[s]}`) },
    { k: 'note', label: 'Σημειώσεις', type: 'textarea' }, { k: 'files', label: 'Αρχεία εξόδου', more: true },
    { k: 'mode', label: 'Τρόπος', type: 'select', options: MODES, more: true }],
  plant: [{ k: 'latin', label: 'Φυτό (λατινικό ή από τη λίστα)', list: 'libLatin' }, [{ k: 'qty', label: 'Ποσότητα', type: 'decimal' }, { k: 'size', label: 'Μέγεθος', ph: 'π.χ. 3lt' }],
    [{ k: 'greek', label: 'Κοινό όνομα', more: true }, { k: 'code', label: 'Κωδικός', ph: 'ΘΑ-01', more: true }],
    { k: 'cat', label: 'Κατηγορία', type: 'select', options: ['', ...PLANT_CATS], more: true },
    [{ k: 'height', label: 'Ύψος', more: true }, { k: 'width', label: 'Πλάτος', more: true }], { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
  lib: [{ k: 'latin', label: 'Λατινικό όνομα' }, [{ k: 'greek', label: 'Κοινό όνομα' }, { k: 'size', label: 'Μέγεθος' }],
    [{ k: 'code', label: 'Κωδικός', more: true }, { k: 'cat', label: 'Κατηγορία', type: 'select', options: ['', ...PLANT_CATS], more: true }],
    [{ k: 'height', label: 'Ύψος ωρίμανσης', more: true }, { k: 'width', label: 'Πλάτος ωρίμανσης', more: true }],
    [{ k: 'water', label: 'Νερό', more: true }, { k: 'sun', label: 'Έκθεση', more: true }],
    { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
  fin: [{ k: 'amount', label: 'Ποσό €', type: 'money' }, [{ k: 'cat', label: 'Δόση / κατηγορία', type: 'select', options: [''] }, { k: 'date', label: 'Ημερομηνία', type: 'date' }],
    { k: 'desc', label: 'Περιγραφή', more: true }, [{ k: 'type', label: 'Τύπος', type: 'select', options: FIN_TYPES, more: true }, { k: 'method', label: 'Τρόπος', ph: 'μετρητά, τράπεζα…', more: true }],
    { k: 'planned', label: 'Δεν πληρώθηκε ακόμη (πρόγραμμα πληρωμών)', type: 'check', more: true }],
  offer: [{ k: 'offer', label: 'Ποσό προσφοράς στον πελάτη € (κενό = άθροισμα κατηγοριών)', type: 'money' }, { k: 'offerState', label: 'Κατάσταση', type: 'select', options: OFFER_STATES },
    { k: 'agreed', label: 'Συμφωνημένο ποσό € (αν διαφέρει)', type: 'money', more: true }, { k: 'offerDate', label: 'Ημ. αποστολής', type: 'date', more: true }, { k: 'notes', label: 'Σημειώσεις (ΦΠΑ, όροι πληρωμής…)', type: 'textarea', more: true }],
};
function libDatalist() {
  return `<datalist id="libLatin">${db.library.map(x => `<option value="${esc(x.latin)}">${esc(x.greek || '')}</option>`
    + (x.greek ? `<option value="${esc(x.greek)}">${esc(x.latin)}</option>` : '')).join('')}</datalist>`;
}

function editInfo(p, isNew) {
  formGeo = ''; formCid = '';
  const v = { ...p, ...Object.fromEntries(Object.entries(p.client).map(([k, x]) => ['c_' + k, x])) };
  const pot = p.kind === 'pot', study = p.kind === 'study';
  form({ title: isNew ? (pot ? 'Νέα παραγγελία φυτοδοχείων' : study ? 'Νέα μελέτη' : 'Νέο έργο') : pot ? 'Στοιχεία παραγγελίας' : study ? 'Στοιχεία μελέτης' : 'Στοιχεία έργου',
    fields: pot ? F.potInfo : study ? F.studyInfo : F.info, value: v,
    top: NATIVE ? `<button type="button" class="btn alt" style="width:100%;margin-bottom:12px" data-a="fromContacts">📇 Πελάτης από τις επαφές «${esc(db.settings.contactGroup || 'Πελάτες')}»</button>
      <button type="button" id="hereBtn" class="btn alt" style="width:100%;margin-bottom:12px" data-a="hereLoc">📍 Διεύθυνση: εδώ που είμαι</button>` : '',
    extra: '<div class="mute small">Στη διεύθυνση μπορείς να επικολλήσεις και σύνδεσμο από το Google Maps (Κοινοποίηση → Αντιγραφή).</div>',
    onSave: d => {
      if (!d.c_surname) { alert('Γράψε το επώνυμο του πελάτη.'); return false; }
      for (const k of ['code', 'area', 'location', 'start', 'due', 'nas', 'archived', 'what', 'notes']) if (k in d) p[k] = d[k];
      if (formCid) p.client.cid = formCid;
      if (formGeo) p.client.geo = formGeo; else if (d.c_address !== (p.client.address || '')) delete p.client.geo;
      for (const k of ['surname', 'first', 'phone', 'email', 'address', 'notes']) if ('c_' + k in d) p.client[k] = d['c_' + k];
      p.client.name = [p.client.first, p.client.surname].filter(Boolean).join(' ');
      p.name = projectTitle(p);
      if (!p.code && pot) {
        // Όπως στο φύλλο: έτος + μήνας + αύξων αριθμός (π.χ. 26062).
        const pre = today().slice(2, 4) + today().slice(5, 7);
        const n = db.projects.filter(x => x.kind === 'pot' && String(x.code || '').startsWith(pre)).length + 1;
        p.code = pre + n;
      }
      if (!p.code) p.code = slug(p.client.surname).split('_')[0].slice(0, 10) + String(new Date().getFullYear()).slice(2);
      if (isNew) { db.projects.push(p); save(); closeSheet(); go({ view: 'project', id: p.id, sec: 'info' }); return false; }
    },
    onDelete: isNew ? null : () => {
      if (!confirm(`Να διαγραφεί ΟΡΙΣΤΙΚΑ το έργο «${p.name}» με όλα τα δεδομένα και τις φωτογραφίες του;`)) return false;
      p.photos.forEach(x => delPhoto(x.id));
      db.projects = db.projects.filter(x => x !== p); save(); closeSheet(); stack.pop(); render(true); return false;
    } });
}
function editList(p, listName, fields, item, title, defaults) {
  const isNew = !item;
  item ||= { id: uid(), ...defaults };
  form({ title, fields, value: item, extra: listName === 'plants' ? libDatalist() : '',
    onSave: d => { Object.assign(item, d); if (isNew) p[listName].push(item); },
    onDelete: isNew ? null : () => { if (!confirmDel('η εγγραφή')) return false; p[listName] = p[listName].filter(x => x !== item); } });
  if (listName === 'plants') {
    $('#frm [name=latin]').addEventListener('change', e => {
      const v = e.target.value.trim().toLowerCase();
      const L = db.library.find(x => (x.latin || '').toLowerCase() === v || (x.greek || '').toLowerCase() === v); if (!L) return;
      e.target.value = L.latin;
      const g = $('#frm [name=greek]'); if (g && !g.value) g.value = L.greek || '';
      for (const k of ['greek', 'cat', 'size', 'height', 'width', 'price', 'code']) {
        const el = $(`#frm [name=${k}]`); if (el && !el.value && L[k]) el.value = L[k];
      }
    });
  }
}

/* ---------- CSV ---------- */
function parseCSV(text) {
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const COLS = {
  code: /^(κωδ|code|id$|α\/α)/i, latin: /(λατιν|latin|botan|επιστημ|species|είδος)/i, greek: /(κοιν|ελλην|greek|common|όνομα|name)/i,
  cat: /(κατηγ|categ|τύπος|type)/i, height: /(ύψος|υψος|height)/i, width: /(πλάτ|πλατ|width|spread)/i,
  size: /(γλάστ|γλαστ|μέγεθ|μεγεθ|size|pot|container|lt\b)/i, water: /(νερ|water|άρδευ)/i, sun: /(έκθεσ|εκθεσ|ήλι|ηλι|sun|expos)/i,
  price: /(τιμ|price|κόστ|κοστ|€|eur)/i, qty: /(ποσότ|ποσοτ|τεμ|qty|quant|count|αριθ)/i, notes: /(σημει|σχόλ|note|comment|παρατ)/i,
};
function mapHeader(h) {
  const used = new Set(), map = {};
  const order = ['qty', 'price', 'code', 'latin', 'cat', 'height', 'width', 'size', 'water', 'sun', 'notes', 'greek'];
  for (const k of order) {
    const i = h.findIndex((x, j) => !used.has(j) && COLS[k].test(x.trim()));
    if (i >= 0) { map[k] = i; used.add(i); }
  }
  return map;
}
function csvToPlants(text) { return rowsToPlants(parseCSV(text)); }
// Η γραμμή με τις επικεφαλίδες μπορεί να μην είναι η πρώτη (π.χ. τίτλος «ΦΥΤΑ ΜΑΝΙΚΑ» από πάνω).
function rowsToPlants(rows) {
  let h = -1, map = null;
  for (let i = 0; i < Math.min(rows.length, 15); i++) { const m = mapHeader(rows[i].map(x => String(x ?? ''))); if (m.latin != null || m.greek != null) { h = i; map = m; break; } }
  if (h < 0) throw new Error('Δεν βρέθηκε στήλη με όνομα φυτού (π.χ. «Λατινικό» ή «Όνομα»).');
  return rows.slice(h + 1).map(r => {
    const o = { id: uid() };
    for (const [k, i] of Object.entries(map)) { const v = String(r[i] ?? '').trim(); if (v) o[k] = v; }
    return o;
  }).filter(o => o.latin || o.greek);
}
function decodeBytes(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, ''); }
  catch (e) { return new TextDecoder('windows-1253').decode(bytes); }
}
// Ελάχιστος αναγνώστης .xlsx (zip + XML), χωρίς βιβλιοθήκες.
async function unzip(bytes, want) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), dec = new TextDecoder();
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Το αρχείο δεν είναι κανονικό Excel (.xlsx).');
  const n = dv.getUint16(eocd + 10, true); let off = dv.getUint32(eocd + 16, true);
  const out = {};
  for (let k = 0; k < n && dv.getUint32(off, true) === 0x02014b50; k++) {
    const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true);
    const nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lho = dv.getUint32(off + 42, true);
    const name = dec.decode(bytes.subarray(off + 46, off + 46 + nl));
    off += 46 + nl + el + cl;
    if (!want(name)) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true), data = bytes.subarray(start, start + csize);
    out[name] = method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  return out;
}
async function xlsxSheets(bytes) {
  const z = await unzip(bytes, n => /^xl\/(sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(n));
  const dec = new TextDecoder(), xml = n => z[n] ? new DOMParser().parseFromString(dec.decode(z[n]), 'application/xml') : null;
  const ss = xml('xl/sharedStrings.xml');
  const strings = ss ? [...ss.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = xml('xl/workbook.xml'), rels = xml('xl/_rels/workbook.xml.rels'), relMap = {};
  if (rels) for (const r of rels.getElementsByTagName('Relationship')) relMap[r.getAttribute('Id')] = r.getAttribute('Target');
  let list = [];
  if (wb) for (const sh of wb.getElementsByTagName('sheet')) {
    const t = relMap[sh.getAttribute('r:id')]; if (t) list.push({ name: sh.getAttribute('name'), file: t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^xl\//, '') });
  }
  if (!list.length) list = Object.keys(z).filter(f => f.startsWith('xl/worksheets/')).sort().map(f => ({ name: f, file: f }));
  return list.filter(x => z[x.file]).map(x => ({ name: x.name, rows: sheetRows(xml(x.file), strings) }));
}
function sheetRows(doc, strings) {
  const col = ref => { let n = 0; for (const ch of ref.replace(/[0-9]/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const rows = [];
  for (const r of doc.getElementsByTagName('row')) {
    const row = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let val = t === 's' ? strings[+(v ? v.textContent : -1)] ?? '' : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : v ? v.textContent : '';
      if (/^-?\d+\.\d{6,}$/.test(val)) val = String(+(+val).toFixed(4));   // 0.30000000000000004 → 0.3
      row[c.getAttribute('r') ? col(c.getAttribute('r')) : row.length] = val;
    }
    rows.push(Array.from(row, x => x ?? ''));
  }
  return rows.filter(r => r.some(x => String(x).trim()));
}
async function plantsFromBytes(name, bytes) {
  const n = (name || '').toLowerCase();
  if (n.endsWith('.xls') || n.endsWith('.ods') || (bytes[0] === 0xD0 && bytes[1] === 0xCF))
    throw new Error('Αυτή η μορφή (.xls / .ods) δεν διαβάζεται. Άνοιξέ το στο Excel και κάνε «Αποθήκευση ως» .xlsx ή CSV.');
  if (n.endsWith('.xlsx') || (bytes[0] === 0x50 && bytes[1] === 0x4B)) {
    let err = null;
    for (const sh of await xlsxSheets(bytes)) { try { const l = rowsToPlants(sh.rows); if (l.length) return l; } catch (e) { err = e; } }
    if (err) throw err; return [];
  }
  return rowsToPlants(parseCSV(decodeBytes(bytes)));
}
// Φυτά στο έργο (ή στο φυτολόγιο). Ίδιο λατινικό ή κωδικός → ενημέρωση, αλλιώς νέο.
function importPlants(list, p) {
  const target = p ? p.plants : db.library; let added = 0, updated = 0;
  for (const o of list) {
    const old = target.find(x => (o.code && x.code === o.code) || (o.latin && x.latin && x.latin.toLowerCase() === o.latin.toLowerCase()));
    if (old) { Object.assign(old, { ...o, id: old.id }); updated++; } else { target.push(o); added++; }
    if (p && o.latin && !db.library.some(x => x.latin === o.latin)) { const { qty, ...l } = o; db.library.push({ ...l, id: uid() }); }
  }
  return { added, updated };
}
// Αρχείο από «Κοινοποίηση» ή «Άνοιγμα με».
async function sharedFile(f) {
  if (!f.data) { alert(`Το «${f.name || 'αρχείο'}» δεν το διαβάζω. Δέχομαι λίστες φυτών σε Excel (.xlsx) ή CSV, φωτογραφίες και κείμενα.`); return; }
  const bytes = Uint8Array.from(atob(f.data), c => c.charCodeAt(0));
  let list;
  try { list = await plantsFromBytes(f.name, bytes); } catch (e) { alert(`«${f.name}»: ${e.message}`); return; }
  if (!list.length) { alert(`Δεν βρέθηκαν φυτά στο «${f.name}».`); return; }
  const gardens = db.projects.filter(p => !p.archived && p.kind !== 'pot' && p.kind !== 'study');
  const LIB = '📚 Φυτολόγιο (γενική λίστα)', names = [...gardens.map(p => p.name), LIB];
  const v = cur(), curP = v.view === 'project' ? proj(v.id) : null, fn = plain(f.name || '');
  const guess = (gardens.includes(curP) && curP) || gardens.find(p => p.client.surname && fn.includes(plain(p.client.surname))) || gardens[0];
  const qty = list.reduce((s, x) => s + num(x.qty), 0);
  form({ title: '🌱 Φυτά από αρχείο', saveLabel: 'Εισαγωγή',
    fields: [{ k: 'to', label: 'Σε ποιο έργο', type: 'select', options: names }], value: { to: guess ? guess.name : LIB },
    top: `<div class="card"><div>Βρέθηκαν <b>${list.length}</b> φυτά${qty ? ` (${fmtN(qty, 0)} τεμάχια)` : ''} στο «${esc(f.name || '')}»:</div>
      <div class="mute small lat" style="margin-top:4px">${esc(list.slice(0, 6).map(x => x.latin || x.greek).join(', '))}${list.length > 6 ? '…' : ''}</div></div>`,
    onSave: d => {
      const p = d.to === LIB ? null : gardens[names.indexOf(d.to)];
      const r = importPlants(list, p); save(); closeSheet();
      if (p) go({ view: 'project', id: p.id, sec: 'plants' }); else replace({ view: 'home', tab: 'library' });
      setTimeout(() => alert(`Εισαγωγή στο «${p ? p.name : 'Φυτολόγιο'}»: ${r.added} νέα, ${r.updated} ενημερώθηκαν.`), 300);
      return false;
    } });
}
function toCSV(rows, cols) {
  const q = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [cols.map(c => c[1]).join(';'), ...rows.map(r => cols.map(c => q(r[c[0]])).join(';'))].join('\r\n');
}
const PLANT_COLS = [['code', 'Κωδικός'], ['latin', 'Λατινικό'], ['greek', 'Κοινό όνομα'], ['cat', 'Κατηγορία'], ['size', 'Μέγεθος/Γλάστρα'],
  ['height', 'Ύψος'], ['width', 'Πλάτος'], ['qty', 'Ποσότητα'], ['price', 'Τιμή'], ['water', 'Νερό'], ['sun', 'Έκθεση'], ['notes', 'Σημειώσεις']];

/* ---------- ΕΡΓΟ.md export / import ---------- */
function studyMarkdown(p) {
  const f = finance(p), fin = p.finance, L = [`# ΜΕΛΕΤΗ: ${p.name || ''} / ${p.code || ''}`, ''];
  const line = (k, v) => L.push(`- **${k}:** ${v ?? ''}`);
  line('Πελάτης', p.client.name); line('Τηλέφωνο', p.client.phone); line('Email', p.client.email); line('Διεύθυνση', p.client.address);
  line('Περιοχή', p.location); line('Μελέτη', p.what); line('Ημ. έναρξης', p.start); line('Φάκελος NAS', p.nas);
  if (p.notes) L.push('', '## Παρατηρήσεις', p.notes);
  L.push('', '## Οικονομικά', `- Προσφορά: ${f.offer || ''} € (${fin.offerState || 'Δεν στάλθηκε'}${fin.offerDate ? ', ' + fin.offerDate : ''})`,
    `- Συμφωνημένο: ${f.agreed} € · Εισπράχθηκαν: ${f.inc} € · Υπόλοιπο: ${f.due} €`);
  if (fin.notes) L.push(`- Σημειώσεις: ${fin.notes.replace(/\n/g, ' ')}`);
  [...fin.items].sort(byDateAsc).forEach(i => L.push(`- ${i.date} ${i.planned ? 'αναμένεται ' : ''}${i.type} ${i.amount} €${i.cat ? ' · ' + i.cat : ''}${i.desc ? ' · ' + i.desc : ''}`));
  return L.join('\n') + '\n';
}
function projectMarkdown(p, opts = {}) {
  if (p.kind === 'pot') return potMarkdown(p, opts);
  if (p.kind === 'study') return studyMarkdown(p);
  const L = [];
  const line = (k, v) => L.push(`- **${k}:** ${v ?? ''}`);
  L.push(`# ΕΡΓΟ: ${p.name || ''} / ${p.code || ''}`, '');
  line('Πελάτης', p.client.name); line('Τηλέφωνο', p.client.phone); line('Email', p.client.email); line('Διεύθυνση', p.client.address);
  line('Τοποθεσία', p.location); line('Έκταση κήπου (m²)', p.area); line('Ημ. έναρξης', p.start); line('Φάκελος NAS', p.nas);
  const si = currentStage(p); line('Τρέχον στάδιο', si === null ? 'όλα ολοκληρώθηκαν' : si);
  if (p.client.notes) line('Σημειώσεις πελάτη', p.client.notes.replace(/\n/g, ' '));
  L.push('', '## Κατάσταση σταδίων', 'Τρόπος λειτουργίας: ΑΥΤΟΜΑΤΑ / ΕΛΕΓΧΟΣ / ΧΕΙΡΟΚΙΝΗΤΑ. Κατάσταση: ⬜ δεν ξεκίνησε · 🟡 σε εξέλιξη ·',
    '🟢 ολοκληρώθηκε · ⏭ δεν χρειάζεται.', '', '| # | Στάδιο | Κατάσταση | Τρόπος | Αρχεία εξόδου |', '|---|--------|-----------|--------|---------------|');
  p.stages.forEach((s, i) => L.push(`| ${i} | ${STAGES[i][0]} | ${s.state} | ${s.mode} | ${[s.files, s.note].filter(Boolean).join(' — ').replace(/\|/g, '/').replace(/\n/g, ' ')} |`));
  const b = p.brief, t = p.site;
  if (p.work.length || BUILD.some(b => p.build[b.k]?.state)) {
    const st = buildStats(p);
    L.push('', '## Κατασκευή');
    for (const b of BUILD) {
      const o = st[b.k]; L.push(`- ${p.build[b.k]?.state || '⬜'} ${b.name}: ${dayN(o.dates.size)}${o.people.size ? ' με ' + [...o.people].join(', ') : ''}${o.cost ? ' · εργατικά ' + fmtN(o.cost) + ' €' : ''}`);
      [...o.entries].sort((x, y) => (x.dates[0] || '').localeCompare(y.dates[0] || '')).forEach(e => L.push(`  - ${e.dates.join(', ')}${e.half ? ' (μισή)' : ''}${e.task ? ' · ' + e.task : ''} · ${e.who.map(id => workerOf(p, id)?.name).filter(Boolean).join(', ') || 'μόνος'}${e.note ? ' · ' + e.note.replace(/\n/g, ' ') : ''}`));
    }
  }
  L.push('', '## Brief πελάτη', `- Επιθυμίες: ${b.wishes || ''}`, `- Χρήσεις (παιδιά, κατοικίδια, μαγείρεμα, πισίνα…): ${b.uses || ''}`, `- Στυλ / αναφορές: ${b.style || ''}`,
    `- Συντήρηση (πόσο χρόνο θέλει να διαθέτει): ${b.care || ''}`, `- Budget-στόχος: ${b.budget || ''}`);
  L.push('', '## Δεδομένα τόπου', `- Προσανατολισμός / ηλιασμός: ${t.sun || ''}`, `- Έδαφος: ${t.soil || ''}`, `- Νερό (παροχή, πίεση, γεώτρηση): ${t.water || ''}`,
    `- Ρεύμα (παροχές έξω): ${t.power || ''}`, `- Υπάρχουσα βλάστηση που μένει: ${t.existing || ''}`);
  L.push('', '## Αποφάσεις (με ημερομηνία)');
  [...p.decisions].sort(byDateAsc).forEach(d => L.push(`- ${d.date}: ${d.text.replace(/\n/g, ' ')}`));
  if (!p.decisions.length) L.push('- ');
  L.push('', '## Εκκρεμότητες');
  p.todos.forEach(x => L.push(`- [${x.done ? 'x' : ' '}] ${x.text.replace(/\n/g, ' ')}${x.due ? ` (έως ${x.due})` : ''}`));
  if (!p.todos.length) L.push('- [ ] ');
  if (opts.plants !== false && p.plants.length) {
    L.push('', '## Φυτά', '| Κωδικός | Λατινικό | Κοινό όνομα | Κατηγορία | Μέγεθος | Ύψος | Πλάτος | Ποσότητα |', '|---|---|---|---|---|---|---|---|');
    p.plants.forEach(x => L.push(`| ${[x.code, x.latin, x.greek, x.cat, x.size, x.height, x.width, x.qty].map(v => String(v || '').replace(/\|/g, '/')).join(' | ')} |`));
  }
  if (opts.quants !== false && p.quants.length) {
    L.push('', '## Ποσότητες (επιμετρήσεις)');
    for (const q of p.quants) {
      const sub = q.sid && p.subs.find(x => x.id === q.sid);
      L.push('', `### ${q.name}${sub ? ' (υποέργο ' + sub.title + ')' : ''}`);
      if (q.unit === 'm²' && q.thick) L.push(`Πάχος ${q.thick} εκ.${q.dens ? ' · ειδ. βάρος ' + q.dens + ' κιλά/m³' : ''}`);
      q.lines.forEach(l => { const m = measure(l.text); L.push(q.unit === 'λίστα' ? `- ${l.text}` : `- ${l.text}: ${m.expr}${m.expr.includes('×') ? ' = ' + fmtN(m.val) : ''} ${q.unit}`); });
      L.push(`**Σύνολο: ${quantSummary(q)}**`);
      if (q.notes) L.push(q.notes);
    }
  }
  if (opts.diary !== false && p.diary.length) {
    L.push('', '## Ημερολόγιο έργου');
    [...p.diary].sort(byDateAsc).forEach(d => L.push(`- ${d.date} ${d.time || ''} · ${d.type}${d.title ? ': ' + d.title : ''}${d.place ? ' @ ' + d.place : ''}${d.done ? ' ✓' : ''}${d.text ? '\n  ' + d.text.replace(/\n/g, '\n  ') : ''}`));
  }
  const f0 = finance(p);
  if (opts.finance !== false && (p.finance.items.length || p.finance.agreed || f0.offer)) {
    const f = finance(p), fin = p.finance;
    L.push('', '## Οικονομικά', `- Προσφορά: ${f.offer || ''} € (${fin.offerState || 'Δεν στάλθηκε'}${fin.offerDate ? ', ' + fin.offerDate : ''})`,
      `- Συμφωνημένο: ${f.agreed} € · Εισπράχθηκαν: ${f.inc} € · Υπόλοιπο: ${f.due} € · Έξοδα: ${f.exp} €`);
    const rr = offerRows(p);
    rr.filter(r => r.line).forEach(r => L.push(`- Προσφορά · ${r.cat}: ${r.line.amount || 0} €${r.line.desc ? ' (' + r.line.desc.replace(/\n/g, ' ') + ')' : ''}`));
    rr.filter(r => r.exp).forEach(r => L.push(`- Κόστος ${r.done ? 'τελικό' : 'μέχρι τώρα'} · ${r.cat || 'χωρίς κατηγορία'}: ${fmtN(r.exp)} €${r.buys.length ? ` (${r.buys.length} ${r.buys.length === 1 ? 'αγορά' : 'αγορές'})` : ''}${r.days && r.days.n ? ` (μεροκάματα ${r.days.n} μέρες ${fmtN(r.days.due)} €)` : ''}`));
    if (fin.notes) L.push(`- Σημειώσεις: ${fin.notes.replace(/\n/g, ' ')}`);
    [...fin.items].sort(byDateAsc).forEach(i => L.push(`- ${i.date} ${i.type} ${i.amount} €${i.cat ? ' · ' + i.cat : ''}${i.desc ? ' · ' + i.desc : ''}`));
    for (const w of fin.workers || []) { const c = workerCalc(p, w); L.push(`- Εργαζόμενος ${w.name}: ${dayN(c.n)} (${c.L.map(d => d.date + (d.share < 1 ? ' μισή' : '') + (d.wage ? ' ' + d.wage + ' €' : '') + (d.note ? ' ' + d.note : '') + (d.task ? ' ' + d.task : '')).join(', ')}) × ${w.wage || '—'} € = ${fmtN(c.due)} € · πληρώθηκαν ${fmtN(c.paid)} €${w.notes ? ' · ' + w.notes.replace(/\n/g, ' ') : ''}`); }
  }
  if (opts.comms !== false && p.comms.length) {
    L.push('', '## Επικοινωνία με τον πελάτη');
    [...p.comms].sort(byDateAsc).forEach(m => L.push('', `### ${m.date} ${m.time || ''} · ${m.channel} · ${m.dir}${m.subject ? ' · ' + m.subject : ''}`, '', m.text));
  }
  if (opts.subs !== false && p.subs.length) {
    L.push('', '## Υποέργα');
    for (const x of p.subs) {
      const c = subCost(x), ln = p.finance.lines.find(l => l.sid === x.id);
      L.push('', `### ${x.title} (${x.state})`);
      if (x.reqs.length) { L.push('Ζητούμενα πελάτη:'); x.reqs.forEach(r => L.push(`- ${r.text}`)); }
      if (x.notes) L.push(`Σημειώσεις: ${x.notes.replace(/\n/g, ' ')}`);
      if (opts.finance !== false) {
        x.offers.forEach(o => L.push(`- Προσφορά ${o.partner || '—'}: ${o.amount ? o.amount + ' €' : 'αναμένεται'}${o.what ? ' · ' + o.what : ''}${o.chosen ? ' ✓ επιλέχθηκε' : ''}`));
        L.push(`Τιμή πελάτη: ${ln ? ln.amount : '—'} € · Κόστος: ${c || '—'} €`);
      }
    }
  }
  if (p.photos.length) {
    L.push('', '## Φωτογραφίες στο κινητό');
    p.photos.forEach(x => L.push(`- ${x.date} · ${x.cat}${x.caption ? ' · ' + x.caption : ''}`));
  }
  return L.join('\n') + '\n';
}

function importMarkdown(text) {
  const get = k => { const m = text.match(new RegExp(`^- \\*\\*${k}[^*]*:\\*\\*[ \\t]*(.*)$`, 'm')); return m ? m[1].trim() : undefined; };
  const head = (text.match(/^# ΕΡΓΟ:\s*(.*)$/m) || [])[1] || '';
  let [name, code] = head.split(' / ').map(s => s && s.trim());
  if (!code && /^[A-Z0-9_]+$/.test(name || '')) { code = name; }
  let p = db.projects.find(x => code && x.code === code) || db.projects.find(x => name && x.name === name);
  const isNew = !p;
  if (isNew) p = newProject({ name: name || code || 'Εισαγωγή', code: code || '' });
  const set = (obj, k, v) => { if (v !== undefined && v !== '' && v !== '<όνομα / κωδικός>') obj[k] = v; };
  set(p.client, 'name', get('Πελάτης')); set(p.client, 'phone', get('Τηλέφωνο')); set(p.client, 'email', get('Email')); set(p.client, 'address', get('Διεύθυνση'));
  set(p, 'location', get('Τοποθεσία')); set(p, 'area', get('Έκταση')); set(p, 'start', get('Ημ\\. έναρξης')); set(p, 'nas', get('Φάκελος NAS'));
  for (const m of text.matchAll(/^\|\s*(\d+)\s*\|[^|]*\|\s*(⬜|🟡|🟢|⏭)\s*\|\s*([^|]*)\|\s*([^|]*)\|/gmu)) {
    const s = p.stages[+m[1]]; if (!s) continue;
    s.state = m[2]; if (MODES.includes(m[3].trim())) s.mode = m[3].trim(); s.files = m[4].trim();
  }
  const sec = h => { const m = text.match(new RegExp(`^## ${h}[^\\n]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm')); return m ? m[1] : ''; };
  const val = (block, label) => { const m = block.match(new RegExp(`^- ${label}[^:\\n]*:[ \\t]*(.*)$`, 'm')); return m ? m[1].trim() : undefined; };
  const br = sec('Brief'), si = sec('Δεδομένα τόπου');
  set(p.brief, 'wishes', val(br, 'Επιθυμίες')); set(p.brief, 'uses', val(br, 'Χρήσεις')); set(p.brief, 'style', val(br, 'Στυλ'));
  set(p.brief, 'care', val(br, 'Συντήρηση')); set(p.brief, 'budget', val(br, 'Budget'));
  set(p.site, 'sun', val(si, 'Προσανατολισμός')); set(p.site, 'soil', val(si, 'Έδαφος')); set(p.site, 'water', val(si, 'Νερό'));
  set(p.site, 'power', val(si, 'Ρεύμα')); set(p.site, 'existing', val(si, 'Υπάρχουσα'));
  for (const m of sec('Αποφάσεις').matchAll(/^- (?:(\d{4}-\d{2}-\d{2})[: ]+)?(.+)$/gm)) {
    const t = m[2].trim(); if (!t || p.decisions.some(d => d.text === t)) continue;
    p.decisions.push({ id: uid(), date: m[1] || today(), text: t });
  }
  for (const m of sec('Εκκρεμότητες').matchAll(/^- \[( |x|X)\] (.+)$/gm)) {
    const t = m[2].trim(); if (!t) continue;
    const old = p.todos.find(x => x.text === t);
    if (old) old.done = m[1] !== ' '; else p.todos.push({ id: uid(), text: t, done: m[1] !== ' ' });
  }
  const pl = sec('Φυτά');
  if (pl) {
    const rows = pl.split('\n').filter(l => l.startsWith('|') && !/^\|\s*-/.test(l)).map(l => l.split('|').slice(1, -1).map(s => s.trim()));
    if (rows.length > 1) {
      const map = mapHeader(rows[0]);
      for (const r of rows.slice(1)) {
        const o = {}; for (const [k, i] of Object.entries(map)) if (r[i]) o[k] = r[i];
        if (!o.latin && !o.greek) continue;
        const old = p.plants.find(x => (o.code && x.code === o.code) || (o.latin && x.latin === o.latin));
        if (old) Object.assign(old, o); else p.plants.push({ id: uid(), ...o });
      }
    }
  }
  if (isNew) db.projects.push(p);
  p.updated = new Date().toISOString();
  save();
  return { p, isNew };
}

/* ---------- Claude ---------- */
function claudeSheet(p) {
  form({ title: '✦ Στείλε στο Claude', saveLabel: 'Αποστολή ως κείμενο',
    fields: [{ k: 'ask', label: 'Τι θέλεις να κάνει ο Claude;', type: 'big', ph: 'π.χ. Με βάση την επικοινωνία, φτιάξε προσχέδιο και λίστα φυτών για το στάδιο 2.' },
      { k: 'comms', label: 'Μαζί η επικοινωνία με τον πελάτη', type: 'check', def: true }, { k: 'diary', label: 'Μαζί το ημερολόγιο', type: 'check', def: true },
      { k: 'plants', label: 'Μαζί η λίστα φυτών', type: 'check', def: true }, { k: 'finance', label: 'Μαζί τα οικονομικά', type: 'check', def: false },
      { k: 'shots', label: 'Μαζί τα στιγμιότυπα και οι εικόνες υποέργων', type: 'check', def: true }, { k: 'plan', label: 'Μαζί το γενικό σχέδιο', type: 'check', def: true }],
    extra: `<button type="button" class="btn alt" style="width:100%;margin-top:4px" data-a="claudeFile">Αποστολή ως αρχείο ΕΡΓΟ.md</button>
      <div class="mute small" style="margin-top:8px">Στο παράθυρο που ανοίγει διάλεξε την εφαρμογή Claude. Αν η εφαρμογή κρατήσει μόνο τις εικόνες χωρίς το κείμενο, στείλε «ως αρχείο».</div>`,
    onSave: d => { claudeSend(p, d, false); } });
}
async function claudeSend(p, d, asFile) {
  const text = claudeText(p, d);
  if (!NATIVE) { console.log(text); return; }
  const ids = [];
  if (d.plan) { const pl = p.photos.find(x => x.cat === 'Σχέδιο'); if (pl) ids.push(pl.id); }
  if (d.shots && d.comms) for (const m of [...p.comms].sort(byDateAsc)) ids.push(...(m.images || []));
  if (d.shots) for (const x of p.subs) ids.push(...x.images);
  NATIVE.shareStart();
  if (asFile) NATIVE.shareAdd(`ΕΡΓΟ_${p.code || slug(p.name)}.md`, 'text/markdown', text, true);
  let n = 0;
  for (const id of ids.slice(0, 20)) {
    const data = await getPhoto(id); if (!data) continue;
    NATIVE.shareAdd(`${p.code || 'ergo'}_${String(++n).padStart(2, '0')}.jpg`, 'image/jpeg', data.split(',')[1], false);
  }
  NATIVE.shareSend(`ΕΡΓΟ ${p.code}`, asFile ? `ΕΡΓΟ ${p.code}: ${d.ask || 'δες το συνημμένο ΕΡΓΟ.md'}` : text);
}
function claudeText(p, d) {
  return (p.kind === 'pot' ? `Παραγγελία φυτοδοχείων Konipot από την εφαρμογή «Έργα».\n` : p.kind === 'study' ? `Μελέτη από την εφαρμογή «Έργα».\n` : `Έργο κήπου από την εφαρμογή «Έργα». Χρησιμοποίησε το skill landscape-workflow.\n`) +
    `Αίτημα: ${d.ask || 'Διάβασε το έργο και πες μου σε ποιο στάδιο είμαστε και τι ακολουθεί.'}\n` +
    `Όταν τελειώσεις, δώσε μου ενημερωμένο ΕΡΓΟ.md (ίδια μορφή) για να το εισάγω στην εφαρμογή.\n\n---\n\n` + projectMarkdown(p, d);
}

/* ---------- PDF ---------- */
function pdfSheet(p) {
  if (p.kind === 'pot') {
    form({ title: '📄 Εξαγωγή PDF', saveLabel: 'Δημιουργία PDF',
      fields: [{ k: 'kind', label: 'Τύπος', type: 'select', options: ['Προσφορά πελάτη', 'Δελτίο παραγγελίας / παραγωγής'] },
        { k: 'photos', label: 'Φωτογραφίες (στο δελτίο)', type: 'check', def: false }, { k: 'comms', label: 'Επικοινωνία (στο δελτίο)', type: 'check', def: false }],
      onSave: d => {
        if (d.kind === 'Προσφορά πελάτη') { if (!p.finance.offerDate) p.finance.offerDate = today(); printPotOffer(p); }
        else printProject(p, { info: true, pots: true, finance: false, photos: d.photos, comms: d.comms });
      } });
    return;
  }
  if (p.kind === 'study') {
    form({ title: '📄 Εξαγωγή PDF', saveLabel: 'Δημιουργία PDF',
      fields: [{ k: 'finance', label: 'Οικονομικά (προσφορά, πληρωμές)', type: 'check', def: true }],
      onSave: d => { printProject(p, { info: true, finance: d.finance }); } });
    return;
  }
  if (p.kind === 'garden') {
    form({ title: '📄 Αναφορά έργου', saveLabel: 'Δημιουργία PDF',
      fields: [{ k: 'kind', label: 'Για ποιον', type: 'select', options: ['Για μένα: όλα, με τα χρήματα', 'Για τον πελάτη: χωρίς χρήματα'] },
        { k: 'photos', label: 'Με φωτογραφίες', type: 'check', def: false }],
      onSave: d => { printGarden(p, { client: d.kind.startsWith('Για τον πελάτη'), photos: d.photos }); } });
    return;
  }
  form({ title: '📄 Εξαγωγή PDF', saveLabel: 'Δημιουργία PDF',
    fields: [{ k: 'kind', label: 'Τύπος', type: 'select', options: ['Πλήρης αναφορά (εσωτερική)', 'Για τον πελάτη'] },
      { k: 'info', label: 'Στοιχεία έργου & πελάτη', type: 'check', def: true }, { k: 'plan', label: 'Γενικό σχέδιο', type: 'check', def: true },
      { k: 'brief', label: 'Brief & δεδομένα τόπου', type: 'check', def: true }, { k: 'stages', label: 'Κατασκευή (φάσεις, μέρες εργασίας)', type: 'check', def: true },
      { k: 'plants', label: 'Λίστα φυτών', type: 'check', def: true }, { k: 'quants', label: 'Ποσότητες', type: 'check', def: true },
      { k: 'diary', label: 'Ημερολόγιο', type: 'check', def: true }, { k: 'todos', label: 'Εκκρεμότητες & αποφάσεις', type: 'check', def: true },
      { k: 'finance', label: 'Οικονομικά', type: 'check', def: false }, { k: 'comms', label: 'Επικοινωνία', type: 'check', def: false },
      { k: 'subs', label: 'Υποέργα', type: 'check', def: true }, { k: 'photos', label: 'Φωτογραφίες', type: 'check', def: false }],
    onSave: d => { printProject(p, d); } });
  $('#frm [name=kind]').addEventListener('change', e => {
    const client = e.target.value === 'Για τον πελάτη';
    for (const k of ['finance', 'comms', 'todos', 'diary']) $(`#frm [name=${k}]`).checked = !client && k !== 'finance' && k !== 'comms';
    $('#frm [name=stages]').checked = !client;
  });
}
function brandHead(p) {
  const b = brand(p);
  return `<div style="text-align:right">${b.logo ? `<img class="brandlogo" src="${b.logo}" alt="${esc(b.name)}">` : `<div class="brandname">${esc(b.name)}</div>`}
    ${b.contact ? `<div class="pre" style="font-size:8.5pt">${esc(b.contact)}</div>` : ''}<div style="font-size:9pt">${fmtDate(today())}</div></div>`;
}
// Η «ΠΡΟΣΦΟΡΑ ΠΕΛΑΤΗ» του φύλλου Konipot.
async function printPotOffer(p) {
  const pr = potPrice(p), sp = p.potSpec, b = brand(p), ser = POT_SERIES[sp.series] || {}, t = potTotals(p);
  const m = v => fmtN(num(v) / 100, 2);
  const dims = x => `${m(x.L)} × ${m(x.W || x.L)} × ${m(x.H)} m${num(x.L2) ? ` + ${m(x.L2)} × ${m(x.W2 || x.W || x.L)} × ${m(x.H2 || x.H)} m` : ''}`;
  const yn = v => v ? 'Ναι' : 'Όχι';
  const T = rows => rows.map(([k, v]) => `<tr><th style="width:30%">${k}</th><td class="pre">${esc(v)}</td></tr>`).join('');
  let h = `<div class="head"><div><h1>ΟΙΚΟΝΟΜΙΚΗ ΠΡΟΣΦΟΡΑ</h1><div>ΦΥΤΟΔΟΧΕΙΑ — ΖΑΡΝΤΙΝΙΕΡΕΣ ΕΞΩΤΕΡΙΚΟΥ ΧΩΡΟΥ</div></div>${brandHead(p)}</div>
  <table><tr><th>Αρ. Προσφοράς</th><td>${esc(p.code || '')}</td><th>Πελάτης</th><td>${esc(p.client.name || '—')}</td></tr>
    <tr><th>Ημερομηνία</th><td>${fmtDate(p.finance.offerDate || today())}</td><th>Έργο</th><td>${esc([p.location, addrText(p.client.address)].filter(Boolean).join(', ') || '—')}</td></tr>
    <tr><th>Ισχύς Προσφοράς</th><td>${POT_TERMS.valid}</td><th>Χρήση</th><td>Εξωτερικός Χώρος</td></tr></table>
  <h2>1. Αναλυτικός πίνακας φυτοδοχείων</h2>
  <table><tr><th>Α/Α</th><th>Είδος / σειρά</th><th>Διαστάσεις (Μ×Π×Υ)</th><th class="num">Ποσ.</th><th>Υφή</th><th>Χρώμα</th><th>Ποδ.</th><th>Αποχ.</th><th class="num">Τιμή (με ΦΠΑ)</th></tr>
    ${pr.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(potKind(l.x))}<br>${esc(l.x.series || '')}</td><td>${dims(l.x)}</td><td class="num">${fmtN(l.q, 0)}</td>
      <td>${esc(l.x.tex || '')}</td><td>${esc(l.x.color || '')}${POT_SERIES[l.x.series] ? ` (${esc(POT_SERIES[l.x.series].pal)})` : ''}</td><td>${yn(l.x.feet)}</td><td>${yn(l.x.drain)}</td><td class="num">${money(l.retail)}</td></tr>`).join('')}</table>
  <h2>2. Οικονομική σύνοψη</h2>
  <table><tr><th>Σύνολο λιανικής (με ΦΠΑ)</th><td class="num">${money(pr.retail)}</td></tr>
    ${pr.disc ? `<tr><th>Έκπτωση (${fmtN(pr.disc)}%)</th><td class="num">−${money(pr.retail - pr.final)}</td></tr>` : ''}
    <tr><th style="font-size:11pt">ΤΕΛΙΚΟ ΣΥΝΟΛΟ ΜΕ ΦΠΑ</th><td class="num" style="font-size:12pt"><b>${money(pr.final)}</b></td></tr></table>
  ${pr.disc ? `<h2>3. Ανάλυση τιμής ανά τεμάχιο (με ΦΠΑ, μετά την έκπτωση)</h2>
  <table><tr><th>Α/Α</th><th>Είδος / σειρά</th><th class="num">Ποσ.</th><th class="num">Τιμή μον. πριν</th><th class="num">Τιμή μον. μετά</th><th class="num">Σύνολο</th></tr>
    ${pr.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(potKind(l.x))} · ${esc(l.x.series || '')}</td><td class="num">${fmtN(l.q, 0)}</td><td class="num">${money(l.unit)}</td><td class="num">${money(l.unit * (1 - pr.disc / 100))}</td><td class="num">${money(l.final)}</td></tr>`).join('')}
    <tr><th colspan="2">Σύνολο</th><th class="num">${fmtN(t.q, 0)}</th><th></th><th></th><th class="num">${money(pr.final)}</th></tr></table>` : ''}
  <h2>${pr.disc ? 4 : 3}. Τεχνικά χαρακτηριστικά & παρατηρήσεις</h2>
  <table>${T([['Υλικό κατασκευής', `Υψηλής αντοχής ${(ser.desc || '').replace(/^./, c => c.toLowerCase())} — κατάλληλο για εξωτερικούς χώρους, ανθεκτικό σε παγετό και UV ακτινοβολία.`],
    ['Επιφάνεια', `${sp.tex || ''} — Χρώμα κατόπιν επιλογής σας.`], ['Ποδαράκια', sp.feet ? 'Συμπεριλαμβάνονται.' : 'Χωρίς ποδαράκια.'],
    ['Αποστράγγιση', POT_TERMS.holes], ['Βάρος & μεταφορά', POT_TERMS.weight], ['Χρόνος παράδοσης', POT_TERMS.delivery],
    ['Εγγύηση', POT_TERMS.warranty], ['Σύστημα αποχέτευσης', POT_TERMS.drain]])}</table>
  <h2>${pr.disc ? 5 : 4}. Όροι προσφοράς</h2>
  <table>${T([['Τρόπος πληρωμής', POT_TERMS.pay], ['Παράδοση', [p.location, addrText(p.client.address)].filter(Boolean).join(', ') || '(διεύθυνση έργου)'],
    ['Τροποποιήσεις', POT_TERMS.changes], ...(pr.disc ? [['Έκπτωση', `Η έκπτωση ${fmtN(pr.disc)}% ισχύει αποκλειστικά για την παρούσα προσφορά και το αναφερόμενο τεχνικό έργο.`]] : []),
    ['Σειρά & υλικό', `Σειρά ${sp.series} — τελική υφή ${sp.tex || ''}, ${ser.desc || ''}. Όπου στον πίνακα αναφέρεται διαφορετική σειρά ανά είδος, ισχύει εκείνη.`],
    ['Κωδικός χρώματος', `Σύμφωνα με το χρωματολόγιο ${ser.pal || ''}.`], ['Σύνολο τεμαχίων', `${fmtN(t.q, 0)} τεμάχια`]])}</table>
  <div style="margin-top:10pt">Για αποδοχή προσφοράς, παρακαλούμε επιστρέψτε υπογεγραμμένο αντίγραφο.</div>
  <table style="margin-top:22pt"><tr><td style="width:50%;border:0"><b>${esc(b.name)}</b><br><br><br>Υπογραφή & σφραγίδα</td><td style="border:0"><b>ΠΕΛΑΤΗΣ</b><br>${esc(p.client.name || '')}<br><br>Υπογραφή</td></tr></table>
  <div class="foot">© ${new Date().getFullYear()} ${esc(b.name)} · Αρ. Προσφοράς: ${esc(p.code || '')}</div>`;
  const el = $('#print'); el.innerHTML = h;
  await Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  if (NATIVE) NATIVE.printPdf(`Prosfora_${p.code || slug(p.name)}`); else window.print();
}
// Αναφορά κήπου: σύνοψη, χρήματα ανά φάση, ημερολόγιο, φυτά. «Για τον πελάτη»: χωρίς χρήματα και μεροκάματα.
async function printGarden(p, o) {
  const client = !!o.client, T = rows => rows.filter(r => r[1]).map(([k, v]) => `<tr><th style="width:32%">${k}</th><td class="pre">${esc(v)}</td></tr>`).join('');
  const plan = p.photos.find(x => x.cat === 'Σχέδιο'), m = gardenMoney(p), st = costSummary(p);
  const span = [...p.work.flatMap(e => e.dates), ...p.finance.items.filter(i => !i.planned).map(i => i.date), ...p.diary.map(d => d.date)].filter(Boolean).sort();
  let h = `<div class="head"><div><h1>${esc(p.name)}</h1><div>${client ? 'Πορεία έργου' : 'Αναφορά έργου'}${span.length ? ` · ${fmtDate(span[0])} – ${fmtDate(span[span.length - 1])}` : ''}</div></div>${brandHead(p)}</div>
    <table>${T([['Πελάτης', p.client.name], ['Τηλέφωνο', !client && p.client.phone], ['Διεύθυνση', addrText(p.client.address) || p.location], ['Έκταση', p.area && p.area + ' m²'], ['Κωδικός', p.code]])}</table>`;
  if (plan) h += `<h2>Σχέδιο</h2><img class="planimg" data-photo="${plan.id}">${plan.caption ? `<div>${esc(plan.caption)}</div>` : ''}`;
  h += `<h2>Φάσεις</h2><table><tr><th>Φάση</th><th>Κατάσταση</th><th class="num">Μέρες</th>${client ? '' : '<th class="num">Υλικά / έξοδα</th><th class="num">Εργατικά</th><th class="num">Σύνολο</th>'}</tr>
    ${st.rows.filter(r => r.b !== GEN || r.lab + r.mat).map(r => { const s = p.build[r.b.k]?.state || '⬜';
      return `<tr><td>${esc(r.b.name)}</td><td>${r.b === GEN ? '' : `${s} ${STATE_NAMES[s]}`}</td><td class="num">${r.days.size || ''}</td>${client ? '' : `<td class="num">${r.mat ? money(r.mat) : ''}</td><td class="num">${r.lab ? money(r.lab) : ''}</td><td class="num">${r.lab + r.mat ? money(r.lab + r.mat) : ''}</td>`}</tr>`; }).join('')}
    ${client ? '' : `<tr><th colspan="5">Σύνολο εξόδων</th><th class="num">${money(m.spent)}</th></tr>`}</table>`;
  if (!client) {
    h += `<h2>Οικονομικά</h2><table>${T([[m.dealIsOffer ? 'Προσφορά' : 'Συμφωνία', m.deal && money(m.deal)], ['Εισπράχθηκαν', money(m.inc)], ['Μένει να εισπραχθεί', m.deal && money(m.toGet)],
      ['Έξοδα', money(m.spent)], ['Κέρδος (συμφωνία − έξοδα)', m.deal && money(m.result)], ['Οφείλονται σε εργάτες', m.owed > 0.005 && money(m.owed)], ['Σημειώσεις', p.finance.notes]])}</table>`;
    const inc = p.finance.items.filter(i => i.type === 'Είσπραξη').sort(byDateAsc);
    if (inc.length) h += `<table><tr><th>Ημερομηνία</th><th>Είσπραξη</th><th class="num">Ποσό</th></tr>${inc.map(i => `<tr><td>${fmtDate(i.date)}${i.planned ? ' (αναμένεται)' : ''}</td><td>${esc([i.cat, i.desc].filter(Boolean).join(' · '))}</td><td class="num">${money(i.amount)}</td></tr>`).join('')}</table>`;
    if (p.finance.workers.length) h += `<table><tr><th>Εργαζόμενος</th><th>Μέρες</th><th class="num">Ποσό</th><th class="num">Πληρώθηκαν</th></tr>${p.finance.workers.map(w => { const c = workerCalc(p, w);
      return `<tr><td>${esc(w.name)}</td><td>${fmtN(c.n, Number.isInteger(c.n) ? 0 : 1)}: ${c.L.map(d => fmtDate(d.date).slice(0, 5)).join(', ')}</td><td class="num">${money(c.due)}</td><td class="num">${money(c.paid)}</td></tr>`; }).join('')}</table>`;
  }
  // Ημερολόγιο: από την αρχή προς το τέλος.
  const E = logEntries(p).filter(x => client ? x.kind === 'work' || (x.kind === 'note' && x.d.type === 'Επίσκεψη στο έργο') : x.kind !== 'photos').sort(byDateAsc);
  const line = x => {
    if (x.kind === 'work') { const e = x.e, b = phaseBy(e.stage), n = e.dates.length * (e.half ? 0.5 : 1);
      const who = e.who.map(id => { const w = workerOf(p, id); if (!w) return ''; const r = num((e.wages || {})[id] || w.wage); return client ? w.name : `${w.name}${r ? ' ' + money(r * n) : ''}${(e.paid || []).includes(id) ? ' ✓' : ''}`; }).filter(Boolean);
      const ex = client ? [] : workExpenses(p, e);
      return [`${b.name}${e.task ? ' · ' + e.task : ''}${e.dates.length > 1 ? ` (${e.dates.map(d => fmtDate(d).slice(0, 5)).join(', ')})` : ''}${e.half ? ' · μισή μέρα' : ''}`,
        [who.length ? 'με: ' + who.join(', ') : '', ...ex.map(i => `${i.desc || i.cat || 'έξοδο'} ${money(i.amount)}`), e.note].filter(Boolean).join('\n'),
        client ? '' : '−' + money(ex.reduce((s, i) => s + num(i.amount), 0) + e.who.reduce((s, id) => { const w = workerOf(p, id); return s + (w ? num((e.wages || {})[id] || w.wage) * n : 0); }, 0))]; }
    if (x.kind === 'exp') return [`Έξοδο · ${phaseBy(x.phase).name}`, [x.i.desc || x.i.cat || '', x.i.note].filter(Boolean).join(' — '), '−' + money(x.i.amount)];
    if (x.kind === 'pay') return ['Πληρωμή εργάτη', x.i.desc || '', money(x.i.amount)];
    if (x.kind === 'inc') return [`Είσπραξη · ${x.i.cat || ''}`, x.i.desc || '', '+' + money(x.i.amount)];
    if (x.kind === 'note') return [x.d.type, [x.d.title, x.d.text].filter(Boolean).join('\n'), ''];
    if (x.kind === 'comm') return [`${x.m.channel} · ${x.m.dir}`, [x.m.subject, x.m.text].filter(Boolean).join('\n'), ''];
    if (x.kind === 'wday') return [`Μεροκάματο · ${x.w.name}`, x.d.note || '', x.d.wage ? money(x.d.wage) : ''];
    return ['', '', ''];
  };
  if (E.length) h += `<h2>Ημερολόγιο</h2><table><tr><th style="width:16%">Ημερομηνία</th><th>Τι</th>${client ? '' : '<th class="num">€</th>'}</tr>${E.map(x => { const [a, b, c] = line(x);
    return `<tr><td>${fmtDate(x.date)}</td><td class="pre"><b>${esc(a)}</b>${b ? '\n' + esc(b) : ''}</td>${client ? '' : `<td class="num" style="white-space:nowrap">${esc(c)}</td>`}</tr>`; }).join('')}</table>`;
  if (p.plants.length) h += `<h2>Φυτά</h2><table><tr><th>Κωδ.</th><th>Λατινικό</th><th>Κοινό όνομα</th><th>Μέγεθος</th><th class="num">Τεμ.</th></tr>
    ${p.plants.map(x => `<tr><td>${esc(x.code)}</td><td><i>${esc(x.latin)}</i></td><td>${esc(x.greek)}</td><td>${esc(x.size)}</td><td class="num">${esc(x.qty)}</td></tr>`).join('')}
    <tr><th colspan="4">Σύνολο</th><th class="num">${p.plants.reduce((s, x) => s + num(x.qty), 0)}</th></tr></table>`;
  if (!client) {
    const wants = T([['Επιθυμίες', p.brief.wishes], ['Σημειώσεις πελάτη', p.client.notes], ['Χρήσεις', p.brief.uses], ['Στυλ', p.brief.style], ['Συντήρηση', p.brief.care]]);
    if (wants) h += `<h2>Τι θέλει ο πελάτης</h2><table>${wants}</table>`;
    if (p.subs.length) h += `<h2>Υποέργα</h2><table>${p.subs.map(x => `<tr><th style="width:32%">${esc(x.title)}</th><td class="pre">${esc([x.notes, ...x.reqs.map(r => '• ' + r.text)].filter(Boolean).join('\n'))}</td></tr>`).join('')}</table>`;
    const td = p.todos.filter(t => !t.done);
    if (td.length) h += `<h2>Εκκρεμότητες</h2><table>${td.map(t => `<tr><td style="width:8%">☐</td><td>${esc(t.text)}</td></tr>`).join('')}</table>`;
  }
  if (o.photos) {
    const ph = p.photos.filter(x => x.cat !== 'Σχέδιο' && x.cat !== 'Έγγραφο').sort(byDateAsc);
    if (ph.length) h += `<h2>Φωτογραφίες</h2><div class="pgrid">${ph.map(x => `<figure><img data-photo="${x.id}"><figcaption>${fmtDate(x.date)}${x.caption ? ' · ' + esc(x.caption) : ''}</figcaption></figure>`).join('')}</div>`;
  }
  h += `<div class="foot">${esc(brand(p).name)} · ${esc(p.code || '')} · ${fmtDate(today())}</div>`;
  const pr = $('#print'); pr.innerHTML = h;
  await fillPhotos(pr);
  await Promise.all([...pr.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  const name = `${p.code || slug(p.name)}_${client ? 'poreia' : 'anafora'}_${today()}`;
  if (NATIVE) NATIVE.printPdf(name); else window.print();
}
async function printProject(p, o) {
  const T = (rows) => rows.filter(r => r[1]).map(([k, v]) => `<tr><th style="width:32%">${k}</th><td class="pre">${esc(v)}</td></tr>`).join('');
  const plan = p.photos.find(x => x.cat === 'Σχέδιο');
  let h = `<div class="head"><div><h1>${esc(p.name)}</h1><div>${esc([p.code, p.location, p.area && p.area + ' m²'].filter(Boolean).join(' · '))}</div></div>
    ${brandHead(p)}</div>`;
  if (p.kind === 'pot') {
    const sp = p.potSpec;
    if (o.info) h += `<h2>Στοιχεία παραγγελίας</h2><table>${T([['Κωδικός', p.code], ['Ημερομηνία', fmtDate(p.start)], ['Πελάτης', p.client.name], ['Τηλέφωνο', p.client.phone],
      ['Email', p.client.email], ['Έργο / διεύθυνση', [p.location, p.client.address].filter(Boolean).join(', ')], ['Παράδοση', fmtDate(p.due)],
      ['Προδιαγραφές', potSpecText(sp) + (POT_SERIES[sp.series] ? ` (${POT_SERIES[sp.series].pal})` : '')]])}</table>`;
    if (o.pots && p.pots.length) {
      const t = potTotals(p);
      h += `<h2>Φυτοδοχεία</h2><table><tr><th>#</th><th>Είδος</th><th>Μ×Π×Υ εκ.</th><th class="num">Τεμ.</th><th>Σειρά / υφή / χρώμα</th><th>Ποδ.</th><th>Αποχ.</th><th class="num">m²</th><th class="num">lt</th></tr>
        ${p.pots.map((x, i) => { const c = potCalc(x); return `<tr><td>${i + 1}</td><td>${esc(potKind(x))}${x.notes ? `<div style="font-size:8.5pt">${esc(x.notes)}</div>` : ''}</td><td style="white-space:nowrap">${esc(potDims(x))}</td><td class="num">${esc(x.qty || '1')}</td>
          <td>${esc([x.series, x.tex, x.color].filter(Boolean).join(' · '))}</td><td>${x.feet ? 'Ναι' : 'Όχι'}</td><td>${x.drain ? 'Ναι' : 'Όχι'}</td><td class="num">${fmtN(c.m2)}</td><td class="num">${fmtN(c.lt, 0)}</td></tr>`; }).join('')}
        <tr><th colspan="3">Σύνολο</th><th class="num">${fmtN(t.q, 0)}</th><th colspan="3"></th><th class="num">${fmtN(t.m2)}</th><th class="num">${fmtN(t.lt, 0)}</th></tr></table>`;
    }
    if (o.pots && p.pots.length) {
      const pr = potPrice(p), t = potTotals(p);
      h += `<table>${T([['Σύνολο τεμαχίων', fmtN(t.q, 0)], ['Συνολική επιφάνεια', fmtN(t.m2) + ' m²'], ['Μέση τιμή παραγωγής ανά m²', t.m2 ? money(pr.cost / t.m2) : ''], ['Συνολικό κόστος παραγωγής', money(pr.cost)]])}</table>
        <div style="margin-top:18pt">Τεχνικός: ____________________ &nbsp; Ημ/νία κατασκευής: ______________ &nbsp; Υπογραφή: ____________________</div>`;
    }
    if (o.finance) {
      const f = finance(p), pr = potPrice(p);
      h += `<h2>Τιμές</h2><table>${pr.lines.map((l, i) => `<tr><td>${i + 1}. ${esc(potKind(l.x))} ${esc(potDims(l.x))} × ${esc(l.x.qty || '1')}</td><td class="num">${money(l.retail)}</td></tr>`).join('')}
        <tr><th>Σύνολο με ΦΠΑ</th><th class="num">${money(f.offer)}</th></tr></table>`;
    }
    o = { comms: o.comms, photos: o.photos };
  }
  if (o.info) h += `<h2>Στοιχεία</h2><table>${T([['Πελάτης', p.client.name], ['Τηλέφωνο', p.client.phone], ['Email', p.client.email], ['Διεύθυνση', p.client.address],
    ['Τοποθεσία', p.location], ['Έκταση', p.area && p.area + ' m²'], ['Μελέτη', p.what], ['Έναρξη', fmtDate(p.start)], ['Παρατηρήσεις', p.kind === 'study' && p.notes]])}</table>`;
  if (o.plan && plan) h += `<h2>Γενικό σχέδιο</h2><img class="planimg" data-photo="${plan.id}">${plan.caption ? `<div>${esc(plan.caption)}</div>` : ''}`;
  const briefRows = T([['Επιθυμίες', p.brief.wishes], ['Χρήσεις', p.brief.uses], ['Στυλ', p.brief.style],
    ['Συντήρηση', p.brief.care], ['Budget-στόχος', p.brief.budget], ['Ηλιασμός', p.site.sun], ['Έδαφος', p.site.soil], ['Νερό', p.site.water],
    ['Ρεύμα', p.site.power], ['Υπάρχουσα βλάστηση', p.site.existing]]);
  if (o.brief && briefRows) h += `<h2>Brief & δεδομένα τόπου</h2><table>${briefRows}</table>`;
  if (o.stages) { const st = buildStats(p);
    h += `<h2>Κατασκευή</h2><table><tr><th>Φάση</th><th>Κατάσταση</th><th>Μέρες</th><th>Εργασίες / με ποιους</th></tr>${BUILD.map(b => { const x = st[b.k], s = p.build[b.k]?.state || '⬜';
      return `<tr><td>${b.name}</td><td style="white-space:nowrap">${s} ${STATE_NAMES[s]}</td><td class="num">${x.dates.size || ''}</td><td>${esc([Object.entries(x.tasks).map(([t, d]) => t + ' ' + d.size).join(', '), [...x.people].join(', ')].filter(Boolean).join(' · '))}</td></tr>`; }).join('')}</table>`;
    if (p.work.length) h += `<table><tr><th>Ημερομηνίες</th><th>Φάση / εργασία</th><th>Με ποιους</th></tr>${[...p.work].sort((x, y) => (x.dates[0] || '').localeCompare(y.dates[0] || '')).map(e =>
      `<tr><td>${e.dates.map(d => fmtDate(d).slice(0, 5)).join(', ')}${e.half ? ' (μισή)' : ''}</td><td>${esc([(BUILD.find(b => b.k === e.stage) || {}).name, e.task].filter(Boolean).join(' · '))}${e.note ? `<div style="font-size:8.5pt">${esc(e.note)}</div>` : ''}</td><td>${esc(e.who.map(id => workerOf(p, id)?.name).filter(Boolean).join(', ') || '—')}</td></tr>`).join('')}</table>`; }
  if (o.plants && p.plants.length) {
    h += `<h2>Φυτά</h2><table><tr><th>Κωδ.</th><th>Λατινικό</th><th>Κοινό όνομα</th><th>Μέγεθος</th><th>Ύψος</th><th class="num">Τεμ.</th></tr>
      ${p.plants.map(x => `<tr><td>${esc(x.code)}</td><td><i>${esc(x.latin)}</i></td><td>${esc(x.greek)}</td><td>${esc(x.size)}</td><td>${esc(x.height)}</td><td class="num">${esc(x.qty)}</td></tr>`).join('')}
      <tr><th colspan="5">Σύνολο</th><th class="num">${p.plants.reduce((s, x) => s + num(x.qty), 0)}</th></tr></table>`;
  }
  if (o.quants && p.quants.length) {
    h += `<h2>Ποσότητες</h2>` + p.quants.map(q => {
      const sub = q.sid && p.subs.find(x => x.id === q.sid);
      return `<h3 style="margin:8pt 0 2pt">${esc(q.name)}${sub ? ` <span style="font-weight:400;font-size:9pt">· ${esc(sub.title)}</span>` : ''}</h3>
      <table>${q.lines.map(l => { const m = measure(l.text); if (q.unit === 'λίστα') return `<tr><td colspan="2">${esc(l.text)}</td></tr>`; return `<tr><td>${esc(l.text)}</td><td class="num" style="white-space:nowrap">${m.expr.includes('×') ? esc(m.expr) + ' = ' : ''}${fmtN(m.val)} ${q.unit}</td></tr>`; }).join('')}
      <tr><th>Σύνολο${q.unit === 'm²' && q.thick ? ` (πάχος ${esc(q.thick)} εκ.${q.dens ? ', ' + esc(q.dens) + ' κιλά/m³' : ''})` : ''}</th><th class="num">${esc(quantSummary(q))}</th></tr></table>`;
    }).join('');
  }
  if (o.diary && p.diary.length) h += `<h2>Ημερολόγιο</h2><table><tr><th>Ημερομηνία</th><th>Τύπος</th><th>Περιγραφή</th></tr>${[...p.diary].sort(byDateAsc).map(d =>
    `<tr><td>${fmtDate(d.date)} ${esc(d.time || '')}</td><td>${esc(d.type)}</td><td class="pre"><b>${esc(d.title || '')}</b>${d.place ? ' · ' + esc(d.place) : ''}${d.text ? '\n' + esc(d.text) : ''}</td></tr>`).join('')}</table>`;
  if (o.todos && (p.todos.length || p.decisions.length)) h += `<h2>Εκκρεμότητες & αποφάσεις</h2><table>${p.todos.map(t => `<tr><td style="width:8%">${t.done ? '☑' : '☐'}</td><td>${esc(t.text)}</td></tr>`).join('')}
    ${[...p.decisions].sort(byDateAsc).map(d => `<tr><td>${fmtDate(d.date)}</td><td>✔ ${esc(d.text)}</td></tr>`).join('')}</table>`;
  if (o.finance) {
    const f = finance(p);
    const ol = offerRows(p).filter(r => (r.line && num(r.line.amount)) || r.exp);
    h += `<h2>Οικονομικά</h2><table>${T([['Προσφορά', f.offer && `${money(f.offer)} (${p.finance.offerState || 'Δεν στάλθηκε'})`], ['Συμφωνημένο', f.agreed && money(f.agreed)],
      ['Εισπράχθηκαν', money(f.inc)], ['Υπόλοιπο', money(f.due)], ['Έξοδα', money(f.exp)], ['Σημειώσεις', p.finance.notes]])}</table>
      ${ol.length ? `<table><tr><th>Κατηγορία</th><th class="num">Προσφορά</th><th class="num">Κόστος</th></tr>${ol.map(r => `<tr><td>${esc(r.cat || 'Χωρίς κατηγορία')}${r.line && r.line.desc ? `<div style="font-size:8.5pt">${esc(r.line.desc)}</div>` : ''}${r.buys.length ? `<div style="font-size:8.5pt">${r.buys.length} ${r.buys.length === 1 ? 'αγορά' : 'αγορές'}${r.done ? ' · τελικό' : ''}</div>` : ''}</td><td class="num">${r.line && num(r.line.amount) ? money(r.line.amount) : ''}</td><td class="num">${r.exp ? money(r.exp) : ''}</td></tr>`).join('')}
        <tr><th>Σύνολο</th><th class="num">${money(f.offer)}</th><th class="num">${money(ol.reduce((s, r) => s + r.exp, 0))}</th></tr></table>` : ''}
      ${p.finance.workers.length ? `<table><tr><th>Εργαζόμενος</th><th>Μέρες</th><th class="num">Ποσό</th><th class="num">Πληρώθηκαν</th></tr>${p.finance.workers.map(w => { const c = workerCalc(p, w);
        return `<tr><td>${esc(w.name)}${w.notes ? `<div style="font-size:8.5pt">${esc(w.notes)}</div>` : ''}</td><td>${fmtN(c.n, Number.isInteger(c.n) ? 0 : 1)}: ${c.L.map(d => fmtDate(d.date).slice(0, 5)).join(', ')}</td><td class="num">${money(c.due)}</td><td class="num">${money(c.paid)}</td></tr>`; }).join('')}</table>` : ''}
      ${p.finance.items.length ? `<table><tr><th>Ημερομηνία</th><th>Τύπος</th><th>Περιγραφή</th><th class="num">Ποσό</th></tr>${[...p.finance.items].sort(byDateAsc).map(i =>
        `<tr><td>${fmtDate(i.date)}</td><td>${esc(i.type)}${i.planned ? ' (αναμένεται)' : ''}</td><td>${esc([i.cat, i.desc].filter(Boolean).join(' · '))}</td><td class="num">${money(i.amount)}</td></tr>`).join('')}</table>` : ''}`;
  }
  if (o.comms && p.comms.length) h += `<h2>Επικοινωνία</h2><table>${[...p.comms].sort(byDateAsc).map(m =>
    `<tr><td style="width:24%">${fmtDate(m.date)} ${esc(m.time || '')}<br>${esc(m.channel)} · ${esc(m.dir)}</td><td class="pre">${m.subject ? `<b>${esc(m.subject)}</b>\n` : ''}${esc(m.text)}</td></tr>`).join('')}</table>`;
  if (o.subs && p.subs.length) {
    h += `<h2>Υποέργα</h2>` + p.subs.map(x => `<h3 style="margin:8pt 0 2pt">${esc(x.title)} <span style="font-weight:400;font-size:9pt">· ${esc(x.state)}</span></h3>
      ${x.reqs.length ? `<ul style="margin:2pt 0 4pt">${x.reqs.map(r => `<li>${esc(r.text)}</li>`).join('')}</ul>` : ''}${x.notes ? `<div class="pre">${esc(x.notes)}</div>` : ''}
      ${o.finance && x.offers.length ? `<table><tr><th>Συνεργάτης</th><th>Τι</th><th class="num">Ποσό</th></tr>${x.offers.map(f => `<tr><td>${f.chosen ? '✓ ' : ''}${esc(f.partner || '')}</td><td>${esc(f.what || '')}</td><td class="num">${f.amount ? money(f.amount) : 'αναμένεται'}</td></tr>`).join('')}</table>` : ''}`).join('');
  }
  if (o.photos) {
    const ph = p.photos.filter(x => x.cat !== 'Σχέδιο' && x.cat !== 'Έγγραφο');
    if (ph.length) h += `<h2>Φωτογραφίες</h2><div class="pgrid">${ph.map(x => `<figure><img data-photo="${x.id}"><figcaption>${fmtDate(x.date)} · ${esc(x.cat)}${x.caption ? ' · ' + esc(x.caption) : ''}</figcaption></figure>`).join('')}</div>`;
  }
  h += `<div class="foot">${esc(brand(p).name)} · ${esc(p.code || '')} · ${fmtDate(today())}</div>`;
  const pr = $('#print'); pr.innerHTML = h;
  await fillPhotos(pr);
  await Promise.all([...pr.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  const name = `${p.code || slug(p.name)}_${today()}`;
  if (NATIVE) NATIVE.printPdf(name); else window.print();
}

/* ---------- phone contacts ("Πελάτες" label) ---------- */
function overlay(html) {
  const el = document.createElement('div'); el.className = 'viewer'; el.style.background = 'var(--bg)';
  el.innerHTML = `<header class="top"><button class="ib" data-a="ovClose">✕</button><h1>Επαφές</h1></header><main style="overflow-y:auto;flex:1;width:100%">${html}</main>`;
  el.addEventListener('click', e => { if (e.target.closest('[data-a="ovClose"]')) el.remove(); });
  document.body.appendChild(el); return el;
}
let contactsMode = 'client';
function loadContacts(mode) {
  contactsMode = mode;
  NATIVE.loadContacts(mode === 'partner' ? db.settings.partnerGroup || 'Συνεργάτες' : db.settings.contactGroup || 'Πελάτες');
}
// Τα έργα παίρνουν τις αλλαγές των επαφών: ίδια επαφή (αν διαλέχτηκε από τις επαφές), ίδιο τηλέφωνο ή ίδιο ονοματεπώνυμο.
function syncContacts(r) {
  const dg = v => String(v || '').replace(/\D/g, '').slice(-10);
  const nameOf = x => x.family ? { surname: x.family, first: x.given || '' } : splitName(x.name);
  const out = [];
  for (const p of db.projects) {
    const c = p.client;
    let k = c.cid && r.contacts.find(x => String(x.id) === String(c.cid));
    if (!k && dg(c.phone)) k = r.contacts.find(x => (x.phones || []).some(ph => dg(ph) === dg(c.phone)));
    if (!k && c.surname) {
      const m = r.contacts.filter(x => { const n = nameOf(x); return plain(n.surname) === plain(c.surname) && (!c.first || !n.first || plain(n.first) === plain(c.first)); });
      if (m.length === 1) k = m[0];
    }
    if (!k) continue;
    const ch = {}, phones = k.phones || [], emails = k.emails || [];
    if (phones.length && !phones.some(ph => dg(ph) === dg(c.phone))) ch.phone = phones[0];
    if (emails.length && !emails.some(e => plain(e) === plain(c.email))) ch.email = emails[0];
    if (k.address && !c.address) ch.address = k.address;
    if (Object.keys(ch).length) out.push({ p, k, ch });
    else if (!c.cid) c.cid = String(k.id || '');
  }
  save();
  if (!out.length) { alert('Τα έργα έχουν ήδη τα στοιχεία των επαφών.'); return; }
  const lbl = { phone: 'τηλ.', email: 'email', address: 'διεύθ.' };
  const list = out.map(o => `• ${o.p.name}: ${Object.entries(o.ch).map(([f, v]) => `${lbl[f]} ${v}`).join(', ')}`).join('\n');
  if (!confirm(`Από τις επαφές:\n\n${list}\n\nΝα περάσουν στα έργα;`)) return;
  for (const o of out) { Object.assign(o.p.client, o.ch); o.p.client.cid = String(o.k.id || ''); o.p.updated = new Date().toISOString(); }
  save(); render(); toast(`Ενημερώθηκαν ${out.length} ${out.length === 1 ? 'έργο' : 'έργα'}`);
}
window.onContacts = function (r) {
  if (contactsMode === 'sync' && r.found) return syncContacts(r);
  const partner = contactsMode === 'partner';
  const group = partner ? db.settings.partnerGroup || 'Συνεργάτες' : db.settings.contactGroup || 'Πελάτες';
  if (r.denied) { alert('Χωρίς άδεια για τις επαφές δεν μπορώ να τις διαβάσω. Μπορείς να τη δώσεις από Ρυθμίσεις → Εφαρμογές → Έργα → Άδειες.'); return; }
  if (r.error) { alert('Σφάλμα επαφών: ' + r.error); return; }
  if (!r.found) {
    const el = overlay(`<div class="card">Δεν βρέθηκε ετικέτα «${esc(group)}» στις επαφές. Διάλεξε ποια ετικέτα έχει τους ${partner ? 'συνεργάτες' : 'πελάτες'} σου:</div>
      ${r.groups.map(g => `<div class="item" data-g="${esc(g)}">${esc(g)}</div>`).join('') || '<div class="empty">Δεν υπάρχουν ετικέτες. Φτιάξε μία «${esc(group)}» στις Επαφές.</div>'}`);
    el.addEventListener('click', e => {
      const g = e.target.closest('[data-g]'); if (!g) return;
      db.settings[partner ? 'partnerGroup' : 'contactGroup'] = g.dataset.g; save(); el.remove(); loadContacts(contactsMode);
    });
    return;
  }
  if (partner) return partnerContacts(r);
  const used = new Set(db.projects.map(p => p.client.name));
  const el = overlay(`<input class="search" placeholder="Αναζήτηση…" id="cq">
    <div id="clist">${r.contacts.map((c, i) => `<div class="item" data-i="${i}"><div class="t">${esc(c.name)} ${used.has(c.name) ? '<span class="badge grey">έχει έργο</span>' : ''}</div>
      <div class="mute small">${esc([...(c.phones || []), ...(c.emails || []), c.address].filter(Boolean).join(' · '))}</div></div>`).join('') || '<div class="empty">Η ετικέτα δεν έχει επαφές.</div>'}</div>`);
  el.querySelector('#cq').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    el.querySelectorAll('#clist .item').forEach(it => { it.hidden = !it.textContent.toLowerCase().includes(q); });
  });
  el.addEventListener('click', e => {
    const it = e.target.closest('[data-i]'); if (!it) return;
    const c = r.contacts[+it.dataset.i];
    formCid = String(c.id || '');
    const set = (k, v) => { const f = $(`#frm [name=${k}]`); if (f && v) f.value = v; };
    const nm = c.family ? { surname: c.family, first: c.given || '' } : splitName(c.name);
    const sn = $('#frm [name=c_surname]'), fn = $('#frm [name=c_first]');
    if (sn) sn.value = nm.surname; if (fn) fn.value = nm.first;
    set('c_phone', (c.phones || [])[0]); set('c_email', (c.emails || [])[0]); set('c_address', c.address);
    const extra = [(c.phones || []).slice(1).join(', '), (c.emails || []).slice(1).join(', '), c.company, c.note].filter(Boolean).join('\n');
    const notes = $('#frm [name=c_notes]'); if (notes && extra && !notes.value.includes(extra)) notes.value = [notes.value, extra].filter(Boolean).join('\n');
    const loc = $('#frm [name=location]'); if (loc && !loc.value && c.address) loc.value = c.address.split(/[,\n]/)[0];
    el.remove();
  });
};

/* ---------- client messages (text and screenshots) ---------- */
let formImages = [];
function showFormImages() {
  const box = $('#formImgs'); if (!box) return;
  box.innerHTML = formImages.map(id => `<button type="button" class="ph" data-a="formImgDel" data-id="${id}"><img data-photo="${id}" alt=""><span>✕</span></button>`).join('');
  fillPhotos(box);
}
const imagesField = `<div class="f"><span>Στιγμιότυπα συνομιλίας</span><div id="formImgs" class="grid"></div>
  <button type="button" class="btn alt sm" style="margin-top:6px" data-a="formImgAdd">＋ Στιγμιότυπο / εικόνα</button></div>`;
function commForm(p, item, extraFields = [], preset = {}) {
  const isNew = !item;
  item ||= { id: uid(), channel: 'Viber', dir: 'Από πελάτη', date: today(), time: nowTime(), images: [], ...preset };
  formImages = [...(item.images || [])];
  const before = new Set(formImages);
  form({ title: isNew ? 'Νέο μήνυμα πελάτη' : 'Μήνυμα', fields: [...extraFields, ...F.comm], value: item, extra: imagesField,
    onSave: d => {
      let target = p;
      if (d.proj !== undefined) { target = extraFields[0].projects[extraFields[0].options.indexOf(d.proj)]; delete d.proj; }
      if (!d.text && !formImages.length) { alert('Γράψε κείμενο ή βάλε στιγμιότυπο.'); return false; }
      [...before].filter(id => !formImages.includes(id)).forEach(id => delPhoto(id));
      Object.assign(item, d, { images: formImages });
      if (isNew) target.comms.push(item);
      if (target !== p || d.proj !== undefined || extraFields.length) {
        target.updated = new Date().toISOString(); save(); closeSheet();
        stack = [stack[0], { view: 'project', id: target.id, sec: 'comms' }]; render(true); return false;
      }
    },
    onDelete: isNew ? null : () => { if (!confirmDel('το μήνυμα')) return false; (item.images || []).forEach(id => delPhoto(id)); p.comms = p.comms.filter(x => x !== item); } });
  showFormImages();
}

/* ---------- text and screenshots shared from other apps ---------- */
window.onShared = async function (sh) {
  if (!sh) return;
  if ((sh.files || []).length) { for (const f of sh.files) await sharedFile(f); return; }
  const text = sh.text || '';
  if (MAPS_RE.test(text) && !(sh.images || []).length) return mapsToProject(text);
  const active = db.projects.filter(p => !p.archived);
  if (!active.length) { alert('Φτιάξε πρώτα ένα έργο για να αποθηκεύσεις το μήνυμα.'); return; }
  const v = cur();
  const guess = /whatsapp/i.test(text) ? 'WhatsApp' : /viber/i.test(text) ? 'Viber' : /@|^(from|από|subject|θέμα):/im.test(text) ? 'Email' : 'Viber';
  // Εξαγωγή συνομιλίας WhatsApp: «Συνομιλία WhatsApp με Βερνέζος…» → το έργο του Βερνέζου.
  const head = plain(text.slice(0, 400));
  const byName = active.find(p => p.client.surname && head.includes(plain(p.client.surname)));
  const names = active.map(p => `${p.name} (${p.code})`);
  const curP = v.view === 'project' ? proj(v.id) : null;
  const images = [];
  for (const url of sh.images || []) {
    try { const id = uid(); await putPhoto(id, await shrinkImage(await (await fetch(url)).blob(), 2000)); images.push(id); } catch (e) { }
  }
  commForm(curP || active[0], null, [{ k: 'proj', label: 'Έργο', type: 'select', options: names, projects: active }],
    { proj: (x => `${x.name} (${x.code})`)(curP || byName || active[0]), channel: guess, text, images });
};

// Κοινοποίηση από Google Maps → διεύθυνση έργου.
function mapsToProject(text) {
  const active = db.projects.filter(p => !p.archived);
  if (!active.length) { alert('Φτιάξε πρώτα ένα έργο.'); return; }
  const v = cur(), curP = v.view === 'project' ? proj(v.id) : null;
  const names = active.map(p => p.name);
  const addr = text.replace(/\s+/g, ' ').trim();
  form({ title: '📍 Τοποθεσία από Google Maps', saveLabel: 'Βάλε ως διεύθυνση',
    fields: [{ k: 'proj', label: 'Έργο', type: 'select', options: names }, { k: 'addr', label: 'Διεύθυνση', type: 'textarea' }],
    value: { proj: (curP || active[0]).name, addr },
    onSave: d => {
      const p = active[names.indexOf(d.proj)]; if (!p) return false;
      p.client.address = d.addr; delete p.client.geo; touch(p); toast(`Η διεύθυνση μπήκε στο «${p.name}»`);
    } });
}

/* ---------- photo viewer ---------- */
async function viewPhoto(p, x, readonly) {
  const el = document.createElement('div'); el.className = 'viewer';
  el.innerHTML = `<div class="bar"><button class="act" data-a="vclose">✕</button><div class="grow small">${fmtDate(x.date)} · ${esc(x.cat)}<br>${esc(x.caption || '')}</div>
    ${readonly ? '' : '<button class="act" data-a="vedit">✎</button>'}</div><img alt="">`;
  document.body.appendChild(el);
  el.querySelector('img').src = await getPhoto(x.id);
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'vclose') el.remove();
    if (a === 'vedit') { el.remove(); editPhoto(p, x); }
  };
}
function editPhoto(p, x) {
  form({ title: 'Φωτογραφία', fields: [{ k: 'cat', label: 'Κατηγορία', type: 'select', options: PHOTO_CATS }, { k: 'date', label: 'Ημερομηνία', type: 'date' }, { k: 'caption', label: 'Λεζάντα', type: 'textarea' }],
    value: x, onSave: d => { Object.assign(x, d); },
    onDelete: () => { if (!confirmDel('η φωτογραφία')) return false; p.photos = p.photos.filter(y => y !== x); delPhoto(x.id); thumbs.delete(x.id); } });
}
async function addPhotos(p, cam, cat) {
  const files = await pickFiles({ accept: 'image/*', multiple: !cam && !cat, capture: cam });
  if (!files.length) return;
  toast('Αποθήκευση φωτογραφιών…');
  let added = 0;
  for (const f of files) {
    try {
      const data = await shrinkImage(f, cat === 'Σχέδιο' ? 2600 : 1800);
      const x = { id: uid(), date: today(), cat: cat || (cam ? 'Πεδίο' : 'Πεδίο'), caption: '' };
      await putPhoto(x.id, data);
      if (cat === 'Σχέδιο') p.photos.filter(y => y.cat === 'Σχέδιο').forEach(y => { y.cat = 'Έγγραφο'; });
      p.photos.push(x); added++;
    } catch (e) { toast('Μία εικόνα δεν διαβάστηκε'); }
  }
  touch(p);
  if (added === 1 && !cat) editPhoto(p, p.photos[p.photos.length - 1]);
}

/* ---------- backup ---------- */
async function backup(withPhotos) {
  const out = { app: 'erga-kipou', version: 1, date: new Date().toISOString(), data: db };
  if (withPhotos) {
    out.photos = {};
    for (const p of db.projects) for (const x of p.photos) out.photos[x.id] = await getPhoto(x.id);
  }
  saveFile(`erga_kipou_${today()}${withPhotos ? '_full' : ''}.json`, 'application/json', JSON.stringify(out));
}
async function restore() {
  const [file] = await pickFiles({ accept: 'application/json,.json,text/plain,application/octet-stream' });
  if (!file) return;
  let b;
  try { b = JSON.parse(await readText(file)); } catch (e) { alert('Το αρχείο δεν είναι αντίγραφο της εφαρμογής.'); return; }
  if (b.app !== 'erga-kipou' || !b.data) { alert('Το αρχείο δεν είναι αντίγραφο της εφαρμογής.'); return; }
  const merge = confirm('ΟΚ = συγχώνευση με τα τωρινά έργα (κρατά και τα δύο).\nΆκυρο = διάβασε παρακάτω.');
  if (!merge && !confirm('Να ΑΝΤΙΚΑΤΑΣΤΑΘΟΥΝ όλα τα τωρινά δεδομένα από το αντίγραφο;')) return;
  if (merge) {
    for (const p of b.data.projects) { const i = db.projects.findIndex(x => x.id === p.id); if (i >= 0) db.projects[i] = fixProject(p); else db.projects.push(fixProject(p)); }
    for (const l of b.data.library || []) if (!db.library.some(x => x.latin === l.latin)) db.library.push(l);
    for (const x of b.data.partners || []) if (!db.partners.some(y => y.name === x.name)) db.partners.push(x);
  } else db = { ...b.data, projects: b.data.projects.map(fixProject) };
  for (const [id, data] of Object.entries(b.photos || {})) if (data) await putPhoto(id, data);
  thumbs.clear(); save(); render(true); toast('Η επαναφορά ολοκληρώθηκε');
}

/* ---------- events ---------- */
document.addEventListener('input', e => {
  const k = e.target.dataset.in; if (!k) return;
  ui[k] = e.target.value;
  const pos = e.target.selectionStart; render();
  const inp = $(`[data-in="${k}"]`); inp.focus(); inp.setSelectionRange(pos, pos);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'newTodo') { e.preventDefault(); act('addTodo'); }
  if (e.target.id === 'newDecision') { e.preventDefault(); act('addDecision'); }
  if (e.target.id === 'quickNote') { e.preventDefault(); act('quickNote'); }
  if (e.target.id === 'newReq') { e.preventDefault(); act('addReq'); }
  if (e.target.dataset.qadd) { e.preventDefault(); act('addQLine', { q: e.target.dataset.qadd }); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (!sheetSubmit) return;
  const v = cur(), p = v.id ? proj(v.id) : null;
  const r = sheetSubmit.onSave(readForm());
  if (r === false) return;
  closeSheet();
  if (p) touch(p); else { save(); render(); }
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.tagName === 'A') return;
  if (['cycleStage', 'cycleBuild', 'editWork', 'addWork', 'toCal', 'toggleMsg', 'paidFin', 'workToday', 'payWorker', 'addWorkDay', 'editWorkDay', 'msgImg', 'subImg', 'offerImg', 'chooseOffer'].includes(el.dataset.a)) e.stopPropagation();
  if (el.type === 'checkbox' && el.dataset.a !== 'toggleTodo') return;
  act(el.dataset.a, el.dataset);
});
function keepVisible() {
  const el = document.activeElement;
  if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
document.addEventListener('focusin', () => setTimeout(keepVisible, 350));
window.addEventListener('resize', () => setTimeout(keepVisible, 100));
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

function act(a, ds = {}) {
  const v = cur(), p = v.id ? proj(v.id) : null, sid = ds.sid || v.sid, sub = p && sid ? p.subs.find(x => x.id === sid) : null;
  const quant = p && ds.q ? p.quants.find(x => x.id === ds.q) : null;
  const find = (list) => list.find(x => x.id === ds.id);
  switch (a) {
    case 'tab': replace({ view: 'home', tab: ds.k }); break;
    case 'back': window.goBack(); break;
    case 'close': closeSheet(); break;
    case 'formDelete': {
      const r = sheetSubmit.onDelete(); if (r === false) return;
      closeSheet(); if (p) touch(p); else { save(); render(); } break;
    }
    case 'open': go({ view: 'project', id: ds.id, sec: 'info' }); break;
    case 'sec': v.sec = ds.k; render(true); break;
    case 'newProject': editInfo(newProject({ start: today(), kind: ui.kind }), true); break;
    case 'editInfo': editInfo(p); break;
    case 'editBrief': form({ title: 'Τι θέλει ο πελάτης', fields: [...F.brief, ...F.site.map(f => ({ ...f, more: true }))], value: { ...p.brief, ...p.site },
      onSave: d => { for (const [k, x] of Object.entries(d)) (F.site.some(f => f.k === k) ? p.site : p.brief)[k] = x; } }); break;
    case 'editSite': form({ title: 'Δεδομένα τόπου', fields: F.site, value: p.site, onSave: d => { Object.assign(p.site, d); } }); break;
    case 'projMenu':
      openSheet(`<h2><span>${esc(p.name)}</span><button data-a="close">✕</button></h2><div class="menu">
        <button data-a="claude">✦ Στείλε στο Claude<small>Στοιχεία, επικοινωνία και αίτημα, για σχέδια και κείμενα</small></button>
        <button data-a="pdf">📄 ${p.kind === 'garden' ? 'Αναφορά έργου (PDF)<small>Τι έγινε: φάσεις, χρήματα, ημερολόγιο, φυτά</small>' : 'Εξαγωγή PDF<small>Αναφορά έργου ή έγγραφο για τον πελάτη</small>'}</button>
        <button data-a="saveMd">⬇ Αποθήκευση ΕΡΓΟ.md<small>Για τον φάκελο του έργου στο NAS</small></button>
        <button data-a="importMd">⬆ Ενημέρωση από ΕΡΓΟ.md<small>Από το NAS ή από απάντηση του Claude</small></button>
        ${p.archived ? '<button data-a="fromArchive">↩ Επαναφορά από το αρχείο<small>Το έργο ξαναμπαίνει στα ενεργά</small></button>'
          : '<button data-a="toArchive">✓ Ολοκλήρωση έργου<small>Φεύγει από τη λίστα και πάει στο αρχείο</small></button>'}
        <button data-a="kindMenu">↔ Αλλαγή κατηγορίας<small>Από ${esc(KINDS[p.kind][1])} σε ${esc(Object.entries(KINDS).filter(([k]) => k !== p.kind).map(([, x]) => x[1]).join(' ή '))}</small></button>
        <button data-a="sameClient">＋ Νέο για τον ίδιο πελάτη<small>Π.χ. παραγγελία φυτοδοχείων ή μελέτη, με τα ίδια στοιχεία</small></button>
        <button data-a="editInfo">✎ Στοιχεία / διαγραφή</button></div>`);
      break;
    case 'claude': closeSheet(); claudeSheet(p); break;
    case 'claudeFile': {
      const d = readForm(); closeSheet(); claudeSend(p, d, true); break;
    }
    case 'pdf': closeSheet(); pdfSheet(p); break;
    case 'saveMd': closeSheet(); saveFile('ΕΡΓΟ.md', 'text/markdown', projectMarkdown(p)); break;
    case 'importMd': closeSheet(); (async () => {
      const [f] = await pickFiles({ accept: '.md,text/markdown,text/plain,text/*' }); if (!f) return;
      try {
        const r = importMarkdown(await readText(f));
        toast(r.isNew ? 'Δημιουργήθηκε νέο έργο' : 'Το έργο ενημερώθηκε');
        stack = [stack[0], { view: 'project', id: r.p.id, sec: 'info' }]; render(true);
      } catch (err) { alert('Δεν διαβάστηκε το ΕΡΓΟ.md: ' + err.message); }
    })(); break;

    case 'addMenu': addMenu(); break;
    case 'wages': closeSheet(); wagesSheet(p); break;
    case 'gExp': closeSheet(); gExpForm(p, null, ds.k && ds.k !== '' ? ds.k : null); break;
    case 'addNote': closeSheet(); noteForm(p, null); break;
    case 'editNote': noteForm(p, find(p.diary)); break;
    case 'logF': ui.logF = ds.k; render(); break;
    case 'logPhase': ui.logPhase = ds.k; if (ds.k) ui.logF = 'all'; v.sec = 'log'; render(true); break;
    case 'subNote': subNoteForm(p, ds.id ? find(p.subs) : null); break;
    case 'addDoc': addPhotos(p, false, 'Έγγραφο'); break;
    case 'editBudget': { const bud = (p.finance.budget ||= {}), b = phaseBy(ds.k);
      form({ title: `${b.icon} ${b.name} · προϋπολογισμός`, fields: [{ k: 'amount', label: 'Πόσα υπολόγιζα να κοστίσει €', type: 'money' }], value: { amount: bud[ds.k] || '' },
        onSave: d => { if (num(d.amount)) bud[ds.k] = d.amount; else delete bud[ds.k]; } }); break; }
    case 'addDiary': editList(p, 'diary', F.diary, null, ds.type || 'Νέα εγγραφή', { type: ds.type || 'Ραντεβού', date: today(), time: ds.type === 'Σημείωση' ? nowTime() : '', dur: '60' }); break;
    case 'editDiary': {
      const pp = proj(ds.pid) || p; const item = pp.diary.find(x => x.id === ds.id);
      if (pp !== p) { go({ view: 'project', id: pp.id, sec: 'diary' }); }
      editList(pp, 'diary', F.diary, item, item.type); break;
    }
    case 'toCal': {
      const pp = proj(ds.pid); const d = pp.diary.find(x => x.id === ds.id);
      const [y, m, dd] = d.date.split('-').map(Number), [hh, mm] = (d.time || '09:00').split(':').map(Number);
      const start = new Date(y, m - 1, dd, hh, mm).getTime();
      if (NATIVE) NATIVE.addToCalendar(`${d.title || d.type} · ${pp.name}`, start, start + (num(d.dur) || 60) * 60000,
        d.place || pp.client.address || pp.location || '', [pp.client.name, pp.client.phone, d.text].filter(Boolean).join('\n'));
      break;
    }
    case 'addComm': commForm(p, null); break;
    case 'editComm': commForm(p, find(p.comms)); break;
    case 'msgImg': viewPhoto(p, { id: ds.id, date: '', cat: 'Επικοινωνία' }, true); break;
    case 'formImgAdd': (async () => {
      const files = await pickFiles({ accept: 'image/*', multiple: ds.cam !== '1', capture: ds.cam === '1' });
      for (const f of files) { const id = uid(); await putPhoto(id, await shrinkImage(f, 2000)); formImages.push(id); }
      showFormImages();
    })(); break;
    case 'formImgDel': formImages = formImages.filter(x => x !== ds.id); showFormImages(); break;
    case 'toggleMsg': ui.openMsg.has(ds.id) ? ui.openMsg.delete(ds.id) : ui.openMsg.add(ds.id); render(); break;
    case 'archive': ui.archive = ds.v === '1'; render(true); break;
    case 'toArchive': closeSheet(); if (!confirm(`Ολοκληρώθηκε το έργο «${p.name}»; Θα φύγει από τη λίστα και θα πάει στο αρχείο.`)) return;
      p.archived = true; p.finished = today(); save(); stack.pop(); render(true); toast('Το έργο πήγε στο αρχείο'); break;
    case 'fromArchive': closeSheet(); p.archived = false; touch(p); toast('Το έργο επέστρεψε στα ενεργά'); break;
    case 'addPlant': editList(p, 'plants', F.plant, null, 'Νέο φυτό', {}); break;
    case 'editPlant': editList(p, 'plants', F.plant, find(p.plants), 'Φυτό'); break;
    case 'fromLib': {
      openSheet(`<h2><span>Από το φυτολόγιο</span><button data-a="close">✕</button></h2>
        <div class="mute small" style="margin-bottom:8px">Διάλεξε φυτά· μπαίνουν στη λίστα του έργου και συμπληρώνεις ποσότητες.</div>
        <form id="libpick">${[...db.library].sort((a, b) => (a.latin || '').localeCompare(b.latin || '')).map(x =>
          `<label class="f cb"><input type="checkbox" value="${x.id}"><span><i>${esc(x.latin)}</i> <span class="mute">${esc(x.greek || '')}</span></span></label>`).join('')}
        <div class="formbtns"><button type="button" class="btn" data-a="libAdd">Προσθήκη</button></div></form>`);
      break;
    }
    case 'libAdd': {
      const ids = [...document.querySelectorAll('#libpick input:checked')].map(i => i.value);
      for (const id of ids) {
        const L = db.library.find(x => x.id === id); if (!L || p.plants.some(x => x.latin === L.latin)) continue;
        const { id: _, water, sun, ...rest } = L; p.plants.push({ id: uid(), ...rest, qty: '' });
      }
      closeSheet(); touch(p); break;
    }
    case 'editLib': {
      const item = ds.id ? db.library.find(x => x.id === ds.id) : null;
      const x = item || { id: uid() };
      form({ title: item ? 'Φυτό φυτολογίου' : 'Νέο φυτό', fields: F.lib, value: x,
        onSave: d => { Object.assign(x, d); if (!item) db.library.push(x); },
        onDelete: item ? () => { if (!confirmDel('το φυτό από το φυτολόγιο')) return false; db.library = db.library.filter(y => y !== item); } : null });
      break;
    }
    case 'importCsv': (async () => {
      const [f] = await pickFiles({ accept: '.csv,.tsv,.txt,.xlsx,text/csv,text/comma-separated-values,text/plain,text/*,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/octet-stream' }); if (!f) return;
      let list;
      try { list = await plantsFromBytes(f.name, new Uint8Array(await f.arrayBuffer())); } catch (err) { alert(err.message); return; }
      if (!list.length) { alert('Δεν βρέθηκαν φυτά στο αρχείο.'); return; }
      const { added, updated } = importPlants(list, ds.to === 'lib' ? null : p);
      if (p) touch(p); else { save(); render(); }
      alert(`Εισαγωγή: ${added} νέα, ${updated} ενημερώθηκαν.`);
    })(); break;
    case 'exportCsv': {
      const rows = ds.to === 'lib' ? db.library : p.plants;
      saveFile(ds.to === 'lib' ? `fytologio_${today()}.csv` : `${p.code || 'ERGO'}_04_fyta.csv`, 'text/csv', toCSV(rows, PLANT_COLS)); break;
    }
    case 'addFin':
    case 'editFin': {
      const item = ds.id ? p.finance.items.find(x => x.id === ds.id) : null;
      if (a === 'addFin') closeSheet();
      if (a === 'addFin' && ds.type === 'Έξοδο' && !ds.planned) { if (p.kind === 'garden') gExpForm(p, null); else expSheet(p); break; }
      if (item && item.type === 'Έξοδο' && !item.planned && !item.wid) { if (p.kind === 'garden') gExpForm(p, item); else expenseForm(p, null, item); break; }
      const x = item || { id: uid(), type: ds.type || 'Είσπραξη', date: today(), planned: ds.planned === '1', ...(ds.cat ? { cat: ds.cat } : {}) };
      if (!item && x.type === 'Είσπραξη') {
        const paid = p.finance.items.filter(i => i.type === 'Είσπραξη' && (!i.planned || x.planned)).map(i => i.cat);
        x.cat = !paid.includes('Προκαταβολή') ? 'Προκαταβολή' : PAY_CATS.slice(1, 6).find(c => !paid.includes(c)) || '';
      }
      const buy = ds.buy === '1' || (item && x.type === 'Έξοδο');
      const pc = projChoices(p), movable = !(item && (item.wid || item.wk));
      const fields = [...F.fin.map(f => Array.isArray(f) ? f.map(g => g.k === 'cat' ? { ...g, options: [''] } : g)
        : f.k === 'desc' && buy ? { ...f, label: 'Από πού / τι (π.χ. φυτώριο, 20 λεβάντες)', more: false } : f),
        ...(movable && pc.list.length > 1 ? [{ k: 'mv', label: 'Έργο', type: 'select', options: pc.names, more: true }] : [])];
      form({ title: item ? (x.planned ? 'Δόση (αναμένεται)' : x.wid ? `💶 Πληρωμή · ${(workerOf(p, x.wid) || {}).name || x.desc || ''}` : x.type === 'Έξοδο' ? 'Αγορά / έξοδο' : x.type) : x.planned ? 'Νέα δόση στο πρόγραμμα'
        : ds.buy ? `Νέα ${EXP_EXTRA.includes(ds.cat) ? 'δαπάνη' : 'αγορά'}${ds.cat ? ' · ' + ds.cat : ''}` : `Νέα ${x.type === 'Έξοδο' ? 'δαπάνη' : 'είσπραξη'}`, fields, value: x,
        onSave: d => { if (ds.buy && !d.cat) { alert('Διάλεξε κατηγορία (φυτά, άρδευση…).'); return false; }
          const tg = d.mv && pc.list[pc.names.indexOf(d.mv)]; delete d.mv;
          if (tg && tg !== p) { Object.assign(x, d); if (item) p.finance.items = p.finance.items.filter(i => i !== item); tg.finance.items.push(x); tg.updated = new Date().toISOString(); toast(`→ ${tg.name}`); return; }
          // Είσπραξη δόσης που ήταν στο πρόγραμμα: κλείνει εκείνη, δεν γράφεται δεύτερη.
          const pl = !item && !d.planned && d.type === 'Είσπραξη' && d.cat && p.finance.items.find(i => i.planned && i.type === 'Είσπραξη' && i.cat === d.cat);
          if (pl) { Object.assign(pl, d, { planned: false }); return; }
          Object.assign(x, d); if (!item) p.finance.items.push(x); },
        onDelete: item ? () => { if (!confirmDel('η κίνηση')) return false; p.finance.items = p.finance.items.filter(y => y !== item); } : null });
      const sync = () => {
        const sel = $('#frm [name=cat]'), t = $('#frm [name=type]').value, v = sel.value || x.cat || '';
        const opts = [...new Set(['', ...(t === 'Είσπραξη' ? PAY_CATS : costCats(p)), v])];
        sel.innerHTML = opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
      };
      $('#frm [name=type]').addEventListener('change', sync); sync();
      break;
    }
    case 'quickNote': { const i = $('#quickNote'); if (!i.value.trim()) return;
      p.diary.push({ id: uid(), type: 'Σημείωση', title: i.value.trim(), date: today(), time: nowTime() }); touch(p); break; }
    case 'quickShot': (async () => {
      const files = await pickFiles({ accept: 'image/*', multiple: true }); if (!files.length) return;
      const images = [];
      for (const f of files) { const id = uid(); await putPhoto(id, await shrinkImage(f, 2000)); images.push(id); }
      const last = [...p.comms].sort(byDateDesc)[0];
      p.comms.push({ id: uid(), channel: last ? last.channel : 'Viber', dir: 'Από πελάτη', date: today(), time: nowTime(), text: '', images });
      touch(p); toast('Το στιγμιότυπο μπήκε στην επικοινωνία');
    })(); break;
    case 'fromContacts': loadContacts('client'); break;
    case 'syncContacts': if (NATIVE) loadContacts('sync'); break;
    case 'partners': go({ view: 'partners' }); break;
    case 'overview': go({ view: 'overview' }); break;
    case 'partner': go({ view: 'partner', id: ds.id }); break;
    case 'openFin': go({ view: 'project', id: ds.id, sec: 'finance' }); break;
    case 'pWages': { const q = proj(ds.id); go({ view: 'project', id: ds.id, sec: 'info' }); if (q.kind === 'garden') wagesSheet(q); break; }
    case 'kindMenu': openSheet(`<h2><span>Αλλαγή κατηγορίας</span><button data-a="close">✕</button></h2>
        <div class="mute" style="margin-bottom:10px">Το «${esc(p.name)}» πάει, με όλα του τα στοιχεία, στα:</div><div class="menu">
        ${Object.entries(KINDS).filter(([k]) => k !== p.kind).map(([k, [i, l]]) => `<button data-a="moveKind" data-k="${k}">${i} ${l}</button>`).join('')}</div>`); break;
    case 'moveKind': {
      closeSheet(); const was = p.kind; p.kind = ds.k; fixProject(p);
      ui.kind = ds.k; db.settings.kind = ds.k; v.sec = 'info'; touch(p);
      toast(`${KINDS[was][1]} → ${KINDS[ds.k][1]}`); break;
    }
    case 'sameClient': openSheet(`<h2><span>Νέο για τον ίδιο πελάτη</span><button data-a="close">✕</button></h2>
        <div class="mute" style="margin-bottom:10px">${esc(p.client.name || p.name)}: τα στοιχεία του πελάτη περνούν στο νέο.</div><div class="menu">
        ${Object.entries(KINDS).map(([k, [i]]) => `<button data-a="newSame" data-k="${k}">${i} ${{ garden: 'Νέος κήπος', pot: 'Νέα παραγγελία φυτοδοχείων', study: 'Νέα μελέτη' }[k]}</button>`).join('')}</div>`); break;
    case 'newSame': {
      closeSheet(); ui.kind = ds.k; db.settings.kind = ds.k;
      editInfo(newProject({ kind: ds.k, start: today(), location: p.location, client: { ...p.client } }), true); break;
    }
    case 'partnerContacts': ui.pickWorker = false; loadContacts('partner'); break;
    case 'editPartner': {
      const item = ds.id ? db.partners.find(x => x.id === ds.id) : null, x = item || { id: uid() };
      form({ title: item ? 'Συνεργάτης' : 'Νέος συνεργάτης', value: x,
        fields: [{ k: 'name', label: 'Όνομα' }, [{ k: 'trade', label: 'Ειδικότητα', ph: 'μαραγκός, σιδεράς…' }, { k: 'phone', label: 'Τηλέφωνο', type: 'tel' }],
          { k: 'email', label: 'Email', type: 'email', more: true }, { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
        onSave: d => { if (!d.name) return false; Object.assign(x, d); if (!item) db.partners.push(x); },
        onDelete: item ? () => { if (!confirmDel('ο συνεργάτης')) return false; db.partners = db.partners.filter(y => y !== item); } : null });
      break;
    }
    case 'newSub': newSubMenu(p); break;
    case 'newSubKind': {
      closeSheet();
      if (!ds.k) { subForm(p, null); break; }
      const x = fixSub({ id: uid(), title: ds.k, state: 'Ζητήθηκε', created: today() });
      p.subs.push(x); save(); go({ view: 'sub', id: p.id, sid: x.id }); break;
    }
    case 'openSub': go({ view: 'sub', id: p.id, sid: ds.id }); break;
    case 'editSub': subForm(p, sub); break;
    case 'subState': sub.state = ds.k; touch(p); break;
    case 'kind': ui.kind = ds.k; ui.archive = false; db.settings.kind = ds.k; save(); render(true); break;
    case 'addPot': potForm(p, null); break;
    case 'editPot': potForm(p, find(p.pots)); break;
    case 'editPotSpec': potSpecForm(p); break;
    case 'potState': p.potState = ds.k; touch(p);
      if (ds.k === 'Παραδόθηκε' && !p.archived) setTimeout(() => {
        if (!confirm(`Η παραγγελία «${p.name}» παραδόθηκε. Να πάει στο αρχείο;`)) return;
        p.archived = true; p.finished = today(); save(); stack = [stack[0]]; render(true); toast('Πήγε στο αρχείο');
      }, 50);
      break;
    case 'quickPot': quickPotOffer(); break;
    case 'addWorker': workerForm(p, null); break;
    case 'addWork': closeSheet(); workForm(p, null, BUILD.some(b => b.k === ds.k) ? ds.k : undefined); break;
    case 'editWork': workForm(p, p.work.find(e => e.id === ds.id)); break;
    case 'cycleBuild': { const b = (p.build[ds.k] ||= {}); b.state = STATES[(STATES.indexOf(b.state || '⬜') + 1) % STATES.length]; touch(p); askArchiveBuild(p); break; }
    case 'addSmall': { const t = expTiles(p).find(y => y.key === 's:' + ds.k); if (t) { expenseForm(p, t, null); break; }
      const ic = (SMALL_KINDS.find(x => x[1] === ds.k) || ['🧾'])[0];
      form({ title: `${ic} ${ds.k}`, fields: [{ k: 'amount', label: 'Ποσό €', type: 'money' }, { k: 'date', label: 'Ημερομηνία', type: 'date' },
          { k: 'desc', label: 'Σημείωση (π.χ. καφέδες για 3, πρατήριο)', more: ds.k !== 'Άλλο' }],
        value: { date: today() },
        onSave: d => { if (!num(d.amount)) return false; p.finance.items.push({ id: uid(), type: 'Έξοδο', cat: 'Μικροέξοδα', small: ds.k, ...d, desc: d.desc || ds.k }); } });
      setTimeout(() => { const i = $('#frm [name=amount]'); if (i) i.focus(); }, 200);
      break;
    }
    case 'toggleCat': ui.openCat = ui.openCat === ds.k ? '' : ds.k; render(); break;
    case 'doneCat': { const d = (p.finance.doneCats ||= []); const i = d.indexOf(ds.k); if (i < 0) d.push(ds.k); else d.splice(i, 1); touch(p); break; }
    case 'addBuy': case 'expSheet': { const t = ds.cat && expTiles(p).find(y => y.key === 'c:' + ds.cat); if (t) expenseForm(p, t, null); else expSheet(p); break; }
    case 'expTile': expenseForm(p, expTiles(p).find(y => y.key === ds.k), null); break;
    case 'workerContacts': ui.pickWorker = true; loadContacts('partner'); break;
    case 'editWorker': workerForm(p, find(p.finance.workers)); break;
    case 'addWorkDay': workDayForm(p, p.finance.workers.find(w => w.id === ds.w), null); break;
    case 'editWorkDay': { const w = p.finance.workers.find(x => x.id === ds.w); workDayForm(p, w, w.days.find(d => d.id === ds.id)); break; }
    case 'workToday': {
      const w = p.finance.workers.find(x => x.id === ds.w);
      if (w.days.some(d => d.date === today())) { toast('Η σημερινή μέρα είναι ήδη γραμμένη'); return; }
      w.days.push({ id: uid(), date: today(), wage: '', note: '' }); touch(p); toast(`${w.name}: σήμερα ✓`); break;
    }
    case 'payWorker': {
      const p = ds.pid ? proj(ds.pid) : cur().id && proj(cur().id);
      const w = p.finance.workers.find(x => x.id === ds.w), c = workerCalc(p, w);
      form({ title: `Πληρωμή · ${w.name}`, saveLabel: 'Πληρώθηκε',
        fields: [{ k: 'amount', label: 'Ποσό €', type: 'money' }, { k: 'date', label: 'Ημερομηνία', type: 'date' }, { k: 'method', label: 'Τρόπος', ph: 'μετρητά, τράπεζα…' }],
        value: { amount: String(Math.round(c.owed * 100) / 100).replace('.', ','), date: today() },
        extra: `<div class="mute small">${dayN(c.n)} · ${money(c.due)} · πληρώθηκαν ${money(c.paid)}. Μπαίνει στα έξοδα ως «Εργατικά».</div>`,
        onSave: d => { if (!num(d.amount)) return false; p.finance.items.push({ id: uid(), type: 'Έξοδο', cat: 'Εργατικά', desc: w.name, wid: w.id, ...d }); p.updated = new Date().toISOString(); } });
      break;
    }
    case 'qpShare': { const t = potOfferText(null, quickPots(), db.settings.quickPot.disc); if (!quickPots().length) return;
      if (NATIVE) NATIVE.shareText('Προσφορά φυτοδοχείων', t); else console.log(t); break; }
    case 'qpSave': {
      const pots = quickPots(); if (!pots.length) { alert('Γράψε πρώτα τις διαστάσεις.'); return; }
      const q = db.settings.quickPot, np = newProject({ kind: 'pot', start: today() });
      Object.assign(np.potSpec, { series: q.series, tex: q.tex }); np.pots = pots; np.finance.disc = q.disc;
      q.lines = ''; save(); closeSheet(); editInfo(np, true); break;
    }
    case 'potShare': { const t = potOfferText(p); if (NATIVE) NATIVE.shareText(`Προσφορά φυτοδοχείων ${p.code || ''}`, t); else console.log(t);
      if (!p.finance.offerState || p.finance.offerState === 'Δεν στάλθηκε') { p.finance.offerState = 'Στάλθηκε'; p.finance.offerDate ||= today(); touch(p); } break; }
    case 'hereLoc': { if (!NATIVE || !NATIVE.getLocation) return; el$('#hereBtn', b => { b.textContent = '📍 Ψάχνω τη θέση…'; }); NATIVE.getLocation(); break; }
    case 'editPotCost': {
      const c = potCosts();
      form({ title: 'Konipot: κόστος παραγωγής', value: c,
        fields: [...Object.keys(POT_SERIES).map(k => ({ k, label: `${k} (€/m²)`, type: 'decimal' })),
          [{ k: 'coef', label: 'Συντελεστής λιανικής', type: 'decimal' }, { k: 'vat', label: 'ΦΠΑ %', type: 'decimal' }]],
        extra: `<div class="mute small">Λιανική με ΦΠΑ = m² × κόστος σειράς × συντελεστής (όπως στο φύλλο ΤΙΜΟΛΟΓΗΣΗ). Επιβεβαίωσε τιμή: ${Object.keys(POT_SERIES).filter(k => POT_SERIES[k].check).join(', ')}.</div>`,
        onSave: d => { Object.assign(c, d); } });
      break;
    }
    case 'toFinance': stack.pop(); cur().sec = 'finance'; render(true); break;
    case 'offerImg': viewPhoto(p, { id: ds.id, date: '', cat: 'Προσφορά' }, true); break;
    case 'editLine': lineForm(p, ds.k); break;
    case 'newQuant': {
      const pr = sub && QTY_PRESETS.find(x => plain(x.name) === plain(sub.title));
      if (pr) addQuant(p, pr, sub.id); else newQuantMenu(ds.sid || '');
      break;
    }
    case 'newQuantKind': {
      closeSheet();
      if (ds.i === '' || ds.i === undefined) { quantForm(p, null, ds.sid); break; }
      addQuant(p, QTY_PRESETS[+ds.i], ds.sid); break;
    }
    case 'quantFromReqs': {
      const pr = QTY_PRESETS.find(x => plain(x.name) === plain(sub.title)) || { name: sub.title, cat: '', unit: 'm²' };
      addQuant(p, pr, sub.id, sub.reqs.filter(r => /\d/.test(r.text)).map(r => r.text)); break;
    }
    case 'editQuant': quantForm(p, quant); break;
    case 'addQLine': {
      const i = $('#ql_' + ds.q); if (!i || !i.value.trim()) return;
      quant.lines.push({ id: uid(), text: i.value.trim() }); touch(p);
      setTimeout(() => $('#ql_' + ds.q)?.focus(), 50); break;
    }
    case 'editQLine': {
      const l = quant.lines.find(x => x.id === ds.id);
      form({ title: quant.name, fields: [{ k: 'text', label: 'Μέτρηση', ph: 'π.χ. Πλατεία 4x4' }], value: l,
        extra: `<div class="mute small">Μέτρα· «70εκ» = 0,70. Τα «x» πολλαπλασιάζουν, τα «+» προσθέτουν.</div>`,
        onSave: d => { if (!d.text) return false; l.text = d.text; },
        onDelete: () => { quant.lines = quant.lines.filter(x => x !== l); } });
      break;
    }
    case 'addReq': { const i = $('#newReq'); if (!i.value.trim()) return; sub.reqs.push({ id: uid(), text: i.value.trim() }); touch(p); setTimeout(() => $('#newReq')?.focus(), 50); break; }
    case 'editReq': {
      const r = sub.reqs.find(x => x.id === ds.id);
      form({ title: 'Ζητούμενο', fields: [{ k: 'text', label: 'Τι ζήτησε', type: 'textarea' }], value: r, onSave: d => { r.text = d.text; },
        onDelete: () => { sub.reqs = sub.reqs.filter(x => x !== r); } });
      break;
    }
    case 'subAddImg': (async () => {
      const files = await pickFiles({ accept: 'image/*', multiple: ds.cam !== '1', capture: ds.cam === '1' });
      for (const f of files) { const id = uid(); await putPhoto(id, await shrinkImage(f, 2200)); sub.images.push(id); }
      if (files.length) touch(p);
    })(); break;
    case 'subImg': {
      const id = ds.id;
      viewPhoto(p, { id, date: '', cat: sub.title }, true);
      break;
    }
    case 'askOffer': askOffer(p, sub); break;
    case 'addOfferRow': offerForm(p, sub, null); break;
    case 'editOfferRow': offerForm(p, sub, sub.offers.find(o => o.id === ds.id)); break;
    case 'chooseOffer': { const o = sub.offers.find(y => y.id === ds.id); const on = !o.chosen; sub.offers.forEach(y => { y.chosen = false; }); o.chosen = on;
      if (on && (sub.state === 'Ζητήθηκε' || sub.state === 'Σε προσφορές')) sub.state = 'Εγκρίθηκε'; touch(p); break; }
    case 'paidFin': { const i = find(p.finance.items); i.planned = false; i.date = today(); touch(p); toast(`${i.cat || 'Δόση'}: πληρώθηκε`); break; }
    case 'editOffer': if (p.kind === 'study') { form({ title: 'Προσφορά μελέτης', fields: [{ k: 'offer', label: 'Ποσό προσφοράς €', type: 'money' },
        [{ k: 'offerState', label: 'Κατάσταση', type: 'select', options: OFFER_STATES }, { k: 'offerDate', label: 'Ημ. αποστολής', type: 'date' }],
        { k: 'agreed', label: 'Συμφωνημένο € (αν διαφέρει)', type: 'money', more: true }, { k: 'notes', label: 'Σημειώσεις (ΦΠΑ, όροι, τι περιλαμβάνει)', type: 'textarea', more: true }],
        value: p.finance, onSave: d => { Object.assign(p.finance, d); } }); break; }
      if (p.kind === 'pot') { form({ title: 'Προσφορά', fields: [[{ k: 'offerState', label: 'Προσφορά', type: 'select', options: OFFER_STATES }, { k: 'disc', label: 'Έκπτωση %', type: 'decimal' }],
        { k: 'offer', label: 'Ποσό που δίνεις € (κενό = ο υπολογισμός)', type: 'money' }, { k: 'agreed', label: 'Συμφωνημένο € (αν διαφέρει)', type: 'money', more: true },
        { k: 'offerDate', label: 'Ημ. αποστολής', type: 'date', more: true }, { k: 'notes', label: 'Σημειώσεις', type: 'textarea', more: true }],
        value: p.finance, onSave: d => { Object.assign(p.finance, d); } }); break; }
      form({ title: '🤝 Συμφωνία', value: p.finance, onSave: d => { Object.assign(p.finance, d); },
        fields: [{ k: 'agreed', label: 'Συμφωνήσαμε €', type: 'money' }, { k: 'offerState', label: 'Κατάσταση', type: 'select', options: OFFER_STATES },
          { k: 'offer', label: 'Προσφορά που έδωσα € (αν διαφέρει)', type: 'money', more: true }, { k: 'offerDate', label: 'Ημ. προσφοράς', type: 'date', more: true },
          { k: 'notes', label: 'Σημειώσεις (ΦΠΑ, όροι πληρωμής…)', type: 'textarea', more: true }],
        extra: num(p.finance.agreed) || !offerTotal(p) ? '' : `<div class="mute small">Κενό «Συμφωνήσαμε» = μετράει η προσφορά ${money(offerTotal(p))}.</div>` }); break;
    case 'addPhoto': addPhotos(p, ds.cam === '1'); break;
    case 'addPlan': addPhotos(p, false, 'Σχέδιο'); break;
    case 'viewPhoto': viewPhoto(p, find(p.photos)); break;
    case 'addTodo': { const i = $('#newTodo'); if (!i.value.trim()) return; p.todos.push({ id: uid(), text: i.value.trim(), done: false }); touch(p); $('#newTodo')?.focus(); break; }
    case 'toggleTodo': { const t = find(p.todos); t.done = !t.done; touch(p); break; }
    case 'editTodo': editList(p, 'todos', [{ k: 'text', label: 'Εκκρεμότητα', type: 'textarea' }, { k: 'due', label: 'Προθεσμία', type: 'date' }, { k: 'done', label: 'Έγινε', type: 'check' }], find(p.todos), 'Εκκρεμότητα'); break;
    case 'addDecision': { const i = $('#newDecision'); if (!i.value.trim()) return; p.decisions.push({ id: uid(), date: today(), text: i.value.trim() }); touch(p); break; }
    case 'editDecision': editList(p, 'decisions', [{ k: 'date', label: 'Ημερομηνία', type: 'date' }, { k: 'text', label: 'Απόφαση', type: 'textarea' }], find(p.decisions), 'Απόφαση'); break;
    case 'calAll': ui.calAll = ds.v === '1'; render(); break;
    case 'editSettings': form({ title: 'Γραφείο', fields: [{ k: 'brandGarden', label: 'Κήποι: όνομα στα PDF', ph: 'Outdoor Design' }, { k: 'contact', label: 'Κήποι: τηλέφωνο / email / site', type: 'textarea' },
        { k: 'brandPot', label: 'Φυτοδοχεία: όνομα στα PDF', ph: 'KONIPOT' }, { k: 'contactPot', label: 'Φυτοδοχεία: τηλέφωνο / email / site', type: 'textarea' },
      { k: 'contactGroup', label: 'Ετικέτα επαφών με τους πελάτες', def: 'Πελάτες' }, { k: 'partnerGroup', label: 'Ετικέτα επαφών με τους συνεργάτες', def: 'Συνεργάτες' }],
      value: db.settings, onSave: d => { Object.assign(db.settings, d); } }); break;
    case 'backup': backup(ds.photos === '1'); break;
    case 'restore': restore(); break;
  }
}

/* ---------- σύρσιμο δεξιά / αριστερά: επόμενη / προηγούμενη σελίδα ---------- */
// Στο έργο αλλάζει ενότητα (όπως τα κουμπιά πάνω), στην αρχική κατηγορία (Κήποι / Φυτοδοχεία / Μελέτες).
function swipeTargets() {
  const v = cur();
  if (v.view === 'project') { const p = proj(v.id); if (!p) return null; return { list: sectionsOf(p).map(s => s[0]), now: v.sec || 'info', set: k => { v.sec = k; } }; }
  if (v.view === 'home' && v.tab === 'projects') return { list: Object.keys(KINDS), now: ui.kind, set: k => { ui.kind = k; ui.archive = false; db.settings.kind = k; save(); } };
  return null;
}
let sw = null;
document.addEventListener('touchstart', e => {
  sw = null;
  if (e.touches.length !== 1 || !$('#sheet').hidden || $('.viewer')) return;
  if (e.target.closest('.chips, input, textarea, select, .tabs, .seg, header')) return;
  const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, t: Date.now(), dir: 0 };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!sw) return; const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
  if (!sw.dir) { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) sw.dir = 1; else if (Math.abs(dy) > 14) { sw = null; return; } else return; }
  const m = $('#app main'); if (m) { m.style.transition = 'none'; m.style.transform = `translateX(${dx * 0.35}px)`; }
}, { passive: true });
document.addEventListener('touchend', e => {
  const s = sw; sw = null; const m = $('#app main');
  if (m) { m.style.transition = 'transform .18s'; m.style.transform = ''; }
  if (!s || !s.dir) return;
  const dx = e.changedTouches[0].clientX - s.x;
  if (Math.abs(dx) < 70 || Date.now() - s.t > 900) return;
  swipePage(dx < 0 ? 1 : -1);
}, { passive: true });
function swipePage(dir) {
  const T = swipeTargets(); if (!T) return;
  const i = T.list.indexOf(T.now), j = i + dir;
  if (i < 0 || j < 0 || j >= T.list.length) return;
  T.set(T.list[j]); render(true);
  const m = $('#app main'); if (m) m.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
}

/* ---------- start ---------- */
ui.kind = KINDS[db.settings.kind] ? db.settings.kind : 'garden';
render(true);
if (NATIVE) { const t = NATIVE.takeShared(); if (t) setTimeout(() => window.onShared(JSON.parse(t)), 300); }
