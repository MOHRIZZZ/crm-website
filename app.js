const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escAttr = s => String(s ?? '').replace(/'/g, '&#39;').replace(/"/g, '&quot;');

// ===== YOUR SETTINGS (edit these 3 lines) =====
const APP_URL = 'https://apprevenecrm.vercel.app/';            // where your CRM app is deployed
const WHATSAPP_NUMBER = '923303693636';                                // your WhatsApp with country code, no plus, e.g. '923001234567'
const CONTACT_EMAIL = 'rizzmoh96@gmail.com';             // where "buy" requests are sent
const PAY_LINKS = { Starter: '', Growth: '', Scale: '' }; // paste a payment link per plan, or leave '' to use email
const P = [
  { n: 'Starter', m: 20, f: ['1 user', '500 contacts', 'Excel/CSV sync', '48h/72h silence alerts'] },
  { n: 'Growth', m: 79, pop: 1, f: ['5 users', 'Unlimited contacts', '1-click WhatsApp nudges', 'Team commission ledger'] },
  { n: 'Scale', m: 100, f: ['15 users', 'Custom fields & pipelines', 'Priority onboarding', 'Dedicated support'] }
];

let MEM = {};
const LS = {
  g(k) { try { return localStorage.getItem(k); } catch (e) { return MEM[k] || null; } },
  s(k, v) { try { localStorage.setItem(k, v); } catch (e) { MEM[k] = v; } }
};

let DB;
try { DB = JSON.parse(LS.g('revenue_fused_v1') || '') || {}; } catch (e) { DB = {}; }
DB.u = DB.u || {};
DB.d = DB.d || {};
DB.m = DB.m || [];
DB.s = DB.s || null;
const sv = () => LS.s('revenue_fused_v1', JSON.stringify(DB));

let yr = 0, mode = 'up', sel = 1, afterAuth = 0, demo = 0, DEMO = null, view = 'leads', uid = 500, sidebarHidden = false;

const VERT = {
  estate: {
    n: 'Estate', p: 'Leads & Clients', s: 'Lead',
    st: ['New Lead', 'Contacted', 'Viewing Booked', 'Closed Won', 'Lost'],
    nm: ['Bilal Khan (Apex Real Estate)', 'Hamza Sheikh (Skyline Properties)', 'Laura Conti (Metro Realty)', 'Imran Qureshi (Capital Estates)', 'Sophie Turner (Harbor Homes)'],
    src: ['LinkedIn', 'Instagram Bio', 'Website Form', 'Excel Import', 'Referral'],
    owners: ['Mohriz', 'Haris', 'Lubaba', 'Mohriz', 'Haris'],
    tk: ['Call Hamza Sheikh about apartment viewing', 'Follow up on quote with Bilal Khan', 'Send lease agreement to Sophie Turner']
  },
  health: {
    n: 'Health', p: 'Patients', s: 'Patient',
    st: ['New Inquiry', 'Contacted', 'Booked', 'Closed Won', 'Lost'],
    nm: ['Dr. Sara Ahmed (Smile Dental)', 'Hina Malik (DermaCare Clinic)', 'Daniel Rossi (City Diagnostics)', 'Ayesha Khan (Vision Plus)', 'Omar Farooq (OrthoCare)'],
    src: ['Instagram Bio', 'Website Form', 'WhatsApp', 'Excel Import', 'Referral'],
    owners: ['Mohriz', 'Lubaba', 'Haris', 'Mohriz', 'Lubaba'],
    tk: ['Send visit reminder to Dr. Sara Ahmed', 'Follow up with Hina Malik after consult', 'Confirm appointment for Daniel Rossi']
  },
  retail: {
    n: 'Retail', p: 'Customers', s: 'Customer',
    st: ['New Lead', 'Contacted', 'Quoted', 'Closed Won', 'Lost'],
    nm: ['Fresh Mart Wholesale', 'Zara Textiles', 'Bright Electronics', 'Urban Cafe Chain', 'Delta Pharmacy'],
    src: ['Website Form', 'LinkedIn', 'Excel Import', 'Instagram Bio', 'Cold Call'],
    owners: ['Mohriz', 'Haris', 'Lubaba', 'Mohriz', 'Haris'],
    tk: ['Send wholesale price list to Fresh Mart', 'Follow up on bulk quote for Zara Textiles', 'Ask Urban Cafe for repeat order']
  }
};

let L = VERT.estate, curV = 'estate';
function setV(v) { curV = v in VERT ? v : 'estate'; L = VERT[curV]; }

function seed() {
  const vals = [800, 450, 600, 1200, 350];
  const comms = [15, 20, 12, 15, 10];
  const hours = [78, 52, 6, 0, 84];
  const stages = [2, 1, 0, 3, 2];
  return {
    customColumns: [],
    pt: L.nm.map((name, i) => ({
      id: ++uid,
      name,
      phone: '92300' + (1112233 + i * 111111),
      email: name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '') + '@business.com',
      owner: L.owners[i % L.owners.length],
      source: L.src[i % L.src.length],
      stage: L.st[stages[i]],
      value: vals[i],
      commissionPct: comms[i],
      hoursSilent: hours[i],
      nx: stages[i] === 2 ? 'Tomorrow 11:00 AM' : 'Follow up',
      extra: {}
    })),
    tk: L.tk.map((t, i) => ({ id: i + 1, t, d: 0 }))
  };
}

const U = () => DB.u[DB.s] || {};
const D = () => {
  const d = demo ? DEMO : DB.d[DB.s];
  if (d && !Array.isArray(d.customColumns)) d.customColumns = [];
  return d;
};
const pr = (n, y) => { const p = P.find(x => x.n == n); return y ? Math.round(p.m * 10 / 12) : p.m; };
const dl = () => Math.max(0, Math.ceil((U().te - Date.now()) / 864e5));

function toast(m) {
  const t = $('t');
  t.textContent = m;
  t.style.display = 'block';
  clearTimeout(t.h);
  t.h = setTimeout(() => t.style.display = 'none', 3400);
}
function cl(id) { $(id).classList.remove('s'); }

/* ========================================================================
   HERO PARTICLE TYPOGRAPHY & 3D THREE.JS GLOBE
   ======================================================================== */
const h1 = $('h1'), cv = $('cv'), cx = cv.getContext('2d'), pin = document.querySelector('.pin');
let PT = [], NW = 0, prog = 0;
h1.innerHTML = h1.textContent.trim().split(/\s+/).map(w => `<span class="wd">${w}</span>`).join(' ');

function build() {
  PT = [];
  h1.classList.remove('dust');
  if (rm || !pin.clientWidth) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = pin.clientWidth, H = pin.clientHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const off = document.createElement('canvas');
  off.width = cv.width;
  off.height = cv.height;
  const o = off.getContext('2d', { willReadFrequently: true }), cs = getComputedStyle(h1), pr0 = pin.getBoundingClientRect(), words = [...h1.querySelectorAll('.wd')];
  NW = words.length;
  o.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * dpr}px ${cs.fontFamily}`;
  o.fillStyle = '#0b2a3b';
  words.forEach(w => {
    const r = w.getBoundingClientRect();
    o.fillText(w.textContent, (r.left - pr0.left) * dpr, (r.top - pr0.top + r.height * 0.8) * dpr);
  });
  const d = o.getImageData(0, 0, off.width, off.height).data, st = Math.max(2, Math.round(2.2 * dpr));
  words.forEach((w, i) => {
    const r = w.getBoundingClientRect(), x0 = Math.floor((r.left - pr0.left) * dpr), x1 = Math.ceil((r.right - pr0.left) * dpr), y0 = Math.floor((r.top - pr0.top) * dpr), y1 = Math.ceil((r.bottom - pr0.top) * dpr);
    for (let y = y0; y < y1; y += st)
      for (let x = x0; x < x1; x += st)
        if (d[(y * off.width + x) * 4 + 3] > 140)
          PT.push({ x, y, w: i, dl: (x - x0) / (x1 - x0) * 0.5 + Math.random() * 0.35, vx: 60 + Math.random() * 260, vy: -90 + Math.random() * 180, s: (0.8 + Math.random() * 1.3) * dpr, sw: Math.random() * 6.28 });
  });
  h1.classList.add('dust');
  draw();
}

function draw() {
  if (!PT.length) return;
  cx.clearRect(0, 0, cv.width, cv.height);
  const span = 0.82 / NW, dpr = cv.width / pin.clientWidth;
  for (const t of PT) {
    const q = clamp((prog - 0.04 - t.w * span * 0.85 - t.dl * span * 0.5) / (span * 1.6));
    let x = t.x, y = t.y, a = 1;
    if (q > 0) {
      const e = q * q * (3 - 2 * q);
      x += t.vx * e * dpr * 2.2;
      y += (t.vy * e + Math.sin(t.sw + q * 6) * 20 * q) * dpr * 1.6 - 40 * e * dpr;
      a = 1 - Math.pow(q, 1.5);
    }
    cx.globalAlpha = a;
    cx.fillStyle = q > 0 && t.sw > 3 ? '#0e9f8e' : '#0b2a3b';
    cx.fillRect(x, y, t.s * (1 - 0.5 * q), t.s * (1 - 0.5 * q));
  }
  cx.globalAlpha = 1;
}

function onS() {
  if (!pin.clientWidth) return;
  const h = $('hero');
  prog = clamp(scrollY / (h.offsetHeight - innerHeight));
  draw();
  const f = clamp((prog - 0.5) / 0.3);
  $('sub').style.opacity = $('cta').style.opacity = $('trust').style.opacity = 1 - f;
}
addEventListener('scroll', onS, { passive: true });
addEventListener('resize', build);
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); onS(); });

(function () {
  if (rm || !window.THREE) return;
  const c = $('gl'), R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true }), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  C.position.z = 12;
  const g = new THREE.Group();
  S.add(g);
  const N = 520, pts = [], pos = new Float32Array(N * 3), col = new Float32Array(N * 3), K = [new THREE.Color(0x0e9f8e), new THREE.Color(0x1d6fe0), new THREE.Color(0xff7a59)];
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996, v = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(5);
    pts.push(v);
    pos.set([v.x, v.y, v.z], i * 3);
    const k = K[i % 9 ? (i % 2) : 2];
    col.set([k.r, k.g, k.b], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.1, vertexColors: true, transparent: true, opacity: 0.95 })));
  const lp = [];
  for (let i = 0; i < N; i++)
    for (let j = i + 1; j < N; j++)
      if (pts[i].distanceTo(pts[j]) < 1.15) lp.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x0e9f8e, transparent: true, opacity: 0.28 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.014, 8, 240), new THREE.MeshBasicMaterial({ color: 0x1d6fe0, transparent: true, opacity: 0.45 }));
  ring.rotation.x = 1.25;
  g.add(ring);
  let mx = 0, my = 0;
  addEventListener('mousemove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  function rs() {
    const w = pin.clientWidth, h = pin.clientHeight;
    if (!w) return;
    R.setPixelRatio(Math.min(2, devicePixelRatio));
    R.setSize(w, h, false);
    C.aspect = w / h;
    C.updateProjectionMatrix();
  }
  rs();
  addEventListener('resize', rs);
  (function f(t) {
    t *= 0.001;
    const k = clamp((prog - 0.05) / 0.65);
    g.position.y = -6 - k * 5;
    g.scale.setScalar(1 + k * 0.35);
    g.rotation.y = t * 0.08 + mx * 0.6 + k * 2;
    g.rotation.x = 0.2 + my * 0.25;
    c.style.opacity = 1 - k;
    if (k < 1) R.render(S, C);
    requestAnimationFrame(f);
  })(0);
})();

const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.12 });
document.querySelectorAll('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });

document.addEventListener('mousemove', e => {
  const c = e.target.closest && e.target.closest('.card');
  document.querySelectorAll('.card.tl').forEach(x => { if (x !== c) { x.classList.remove('tl'); x.style.transform = ''; } });
  if (!c || rm || c.classList.contains('sel') || c.classList.contains('dim')) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  c.classList.add('tl');
  c.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(6px)`;
});

/* ========================================================================
   PRICING, AUTH & PAYMENT
   ======================================================================== */
const price = p => yr ? Math.round(p.m * 10 / 12) : p.m;
let PV = P.map(p => p.m);

function cnt(el, a, b) {
  const t0 = performance.now();
  (function s(t) {
    const k = clamp((t - t0) / 650), e = 1 - Math.pow(1 - k, 3);
    el.textContent = '$' + Math.round(a + (b - a) * e);
    if (k < 1) requestAnimationFrame(s);
  })(t0);
}

function burst(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 20; i++) {
    const s = document.createElement('i');
    s.className = 'co';
    s.textContent = i % 3 ? '$' : '★';
    s.style.left = r.left + r.width / 2 + 'px';
    s.style.top = r.top + r.height / 2 + 'px';
    const a = Math.random() * 6.28, d = 60 + Math.random() * 100;
    s.style.setProperty('--x', Math.cos(a) * d + 'px');
    s.style.setProperty('--y', Math.sin(a) * d - 50 + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

function renderPricing(chg) {
  $('seg').innerHTML = P.map((p, i) => `<button class="${i == sel ? 'a' : ''}" onclick="pick(${i})">${p.n}</button>`).join('');
  $('plans').innerHTML = P.map((p, i) => `<div class="card price${i == sel ? ' sel' : ' dim'}" onclick="pick(${i})" role="button" tabindex="0">${p.pop ? '<span class="tag">MOST POPULAR</span>' : ''}<h3>${p.n}</h3><div class="amt"><span class="n">$${PV[i]}</span><small> /month${yr ? ', billed yearly' : ''}</small></div><ul>${p.f.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" onclick="event.stopPropagation();buy(${i})">Buy ${p.n}</button></div>`).join('');
  document.querySelectorAll('.price .n').forEach((el, i) => { const nv = price(P[i]); if (PV[i] != nv) cnt(el, PV[i], nv); PV[i] = nv; });
  const m = $('mol');
  m.className = 'yb' + (yr ? ' on' : '');
  m.textContent = yr ? 'You get 2 months free with yearly billing' : 'Switch to yearly and get 2 months free';
  if (chg) m.classList.add('pop');
  $('ps').textContent = `${P[sel].n} plan: $${price(P[sel])}/month after your 30-day free trial.`;
  $('go').textContent = `Start free trial with ${P[sel].n}`;
  $('tm').className = yr ? '' : 'a';
  $('ty').className = yr ? 'a' : '';
  $('kn').className = 'knob' + (yr ? ' y' : '');
}
function pick(i) { if (i != sel) { sel = i; renderPricing(1); } }
function setB(y) { if (y != yr) { yr = y; renderPricing(1); if (y) burst($('kn')); } }
renderPricing();

function navSet() {
  $('na').innerHTML = `<button class="btn o" onclick="openAuth('in')">Log in</button><button class="btn" onclick="openAuth('up')">Start free trial</button>`;
}
navSet();

function openAuth(m, pay) {
  // Accounts and logins now live in the app. Everyone signs in or starts their free trial there.
  location.href = APP_URL;
}

function signed(e) {
  DB.s = e;
  demo = 0;
  sv();
  cl('auth');
  navSet();
  if (afterAuth) showPay();
  else {
    toast('Welcome! Your 30-day trial workspace is ready.');
    openApp('leads');
  }
}

function mkUser(e, pw) {
  setV(curV);
  DB.u[e] = { pw: btoa(unescape(encodeURIComponent(pw))), te: Date.now() + 30 * 864e5, plan: null, yr: 0, v: curV };
  DB.d[e] = seed();
}

function doAuth() {
  const e = $('ae').value.trim().toLowerCase(), p = $('ap').value, er = $('aerr');
  if (!/^\S+@\S+\.\S+$/.test(e)) return er.textContent = 'Enter a valid email address.';
  if (p.length < 8) return er.textContent = 'Password must be at least 8 characters.';
  const u = DB.u[e];
  if (mode == 'up') {
    if (u) return er.textContent = 'This email already has an account. Please log in.';
    curV = $('av').value;
    mkUser(e, p);
  } else {
    if (!u || u.pw != btoa(unescape(encodeURIComponent(p)))) return er.textContent = 'Wrong email or password.';
  }
  signed(e);
}


function logout() {
  DB.s = null;
  demo = 0;
  sv();
  navSet();
  closeApp();
  toast('Logged out.');
}

function buy(i) {
  sel = i;
  renderPricing();
  const p = P[i], link = PAY_LINKS[p.n];
  if (link) { window.open(link, '_blank', 'noopener'); return; }
  const msg = 'Hi, I want the ' + p.n + ' plan ($' + price(p) + '/month' + (yr ? ', billed yearly' : '') + '). Please send me the payment details.';
  const subj = 'Revenue ' + p.n + ' plan';
  const wa = WHATSAPP_NUMBER ? 'https://wa.me/' + WHATSAPP_NUMBER.replace(/\D/g, '') + '?text=' + encodeURIComponent(msg) : '';
  const gm = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(CONTACT_EMAIL) + '&su=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(msg);
  const mt = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(msg);
  buyBox(p, msg, wa, gm, mt);
}

function buyBox(p, msg, wa, gm, mt) {
  const old = document.getElementById('buybox');
  if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'buybox';
  o.setAttribute('role', 'dialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-label', 'Get the ' + p.n + ' plan');
  o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  const b = 'text-align:center;justify-content:center;text-decoration:none';
  o.innerHTML = `<div style="background:#fff;color:#0b2a3b;border-radius:16px;max-width:440px;width:100%;max-height:100%;overflow:auto;padding:24px">
    <h3 style="margin:0 0 6px;font-size:20px">Get the ${esc(p.n)} plan</h3>
    <p style="margin:0 0 14px;color:#486370">$${price(p)}/month. Send us a message. We reply with payment details, and switch your account on once you have paid.</p>
    <div style="display:flex;flex-direction:column;gap:10px">
      ${wa ? `<a class="btn" style="${b}" target="_blank" rel="noopener" href="${escAttr(wa)}">Message us on WhatsApp</a>` : ''}
      <a class="btn" style="${b}" target="_blank" rel="noopener" href="${escAttr(gm)}">Email us with Gmail</a>
      <a class="btn o" style="${b}" href="${escAttr(mt)}">Open my email app</a>
    </div>
    <p style="margin:14px 0 6px;font-size:13px;color:#486370">Or copy this message and send it to <b>${esc(CONTACT_EMAIL)}</b>:</p>
    <textarea readonly style="width:100%;min-height:76px;border:1px solid #cfe3dd;border-radius:8px;padding:8px;font:inherit;color:inherit">${esc(msg)}</textarea>
    <button class="btn o" style="margin-top:12px;width:100%;justify-content:center" onclick="document.getElementById('buybox').remove()">Close</button>
  </div>`;
  o.addEventListener('click', e => { if (e.target === o) o.remove(); });
  document.body.appendChild(o);
}

const brand = n => /^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : /^6(011|5)/.test(n) ? 'Discover' : '';
function luhn(n) {
  let s = 0, d = 0;
  for (let i = n.length - 1; i >= 0; i--) {
    let x = +n[i];
    if (d++ % 2) { x *= 2; if (x > 9) x -= 9; }
    s += x;
  }
  return n.length >= 13 && s % 10 == 0;
}
$('cnum').oninput = e => {
  const n = e.target.value.replace(/\D/g, '').slice(0, 16);
  e.target.value = n.replace(/(.{4})/g, '$1 ').trim();
  $('br').textContent = $('cbd').textContent = brand(n);
  $('pn').textContent = e.target.value || '•••• •••• •••• ••••';
};
$('cex').oninput = e => {
  let v = e.target.value.replace(/\D/g, '').slice(0, 4);
  if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
  e.target.value = v;
  $('pex').textContent = v || 'MM/YY';
};
$('cname').oninput = e => $('pnm').textContent = e.target.value.toUpperCase() || 'YOUR NAME';
$('ccv').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); $('pcv').textContent = e.target.value || '•••'; };
$('ccv').onfocus = () => $('cci').classList.add('f');
$('ccv').onblur = () => $('cci').classList.remove('f');

function showPay() { $('perr').textContent = ''; $('pay').classList.add('s'); }
function doPay() {
  const n = $('cnum').value.replace(/\s/g, ''), ex = $('cex').value, cv = $('ccv').value, er = $('perr');
  if (!$('cname').value.trim()) return er.textContent = 'Enter the name on the card.';
  if (!luhn(n)) return er.textContent = 'That card number is not valid.';
  const m = +ex.slice(0, 2), y = 2000 + +ex.slice(3);
  if (!/^\d\d\/\d\d$/.test(ex) || m < 1 || m > 12 || new Date(y, m) < new Date()) return er.textContent = 'Enter a valid, future expiry date (MM/YY).';
  if (!/^\d{3,4}$/.test(cv)) return er.textContent = 'CVV must be 3 or 4 digits.';
  const u = U();
  u.plan = P[sel].n;
  u.yr = yr;
  sv();
  cl('pay');
  toast(`${P[sel].n} plan activated! Welcome to Revenue.`);
  openApp('dash');
}

function sendC() {
  if (!$('cn').value.trim() || !/^\S+@\S+\.\S+$/.test($('ce').value) || !$('cm').value.trim())
    return $('cerr').textContent = 'Fill in your name, a valid email and a message.';
  DB.m.push({ n: $('cn').value, e: $('ce').value, m: $('cm').value, t: Date.now() });
  sv();
  $('cerr').textContent = '';
  $('cf').reset();
  toast('Message sent. We reply within one business day.');
}

/* ========================================================================
   FUSED CRM WORKSPACE ENGINE (RELAY LOGIC + REVENUE DESIGN)
   ======================================================================== */
function getHealth(lead) {
  if (lead.stage === 'Closed Won') return 'green';
  if (lead.stage === 'Lost') return 'red';
  if (Number(lead.hoursSilent) >= 72) return 'red';
  if (Number(lead.hoursSilent) >= 48) return 'yellow';
  return 'green';
}

function getCommissionAmount(lead) {
  return (Number(lead.value || 0) * Number(lead.commissionPct || 0)) / 100;
}

function computeMetrics() {
  const d = D();
  let pipeline = 0, won = 0, totalComm = 0, risk = 0;
  d.pt.forEach(lead => {
    const val = Number(lead.value || 0);
    const comm = getCommissionAmount(lead);
    const h = getHealth(lead);
    if (lead.stage === 'Closed Won') {
      won += val;
      totalComm += comm;
    } else if (lead.stage !== 'Lost') {
      pipeline += val;
    }
    if (h !== 'green' && lead.stage !== 'Lost') risk++;
  });
  return { pipeline, won, totalComm, risk, total: d.pt.length };
}

function updateKPIs() {
  const m = computeMetrics();
  $('kpiPipeline').textContent = `$${m.pipeline.toLocaleString()}`;
  $('kpiWon').textContent = `$${m.won.toLocaleString()}`;
  $('kpiCommission').textContent = `$${m.totalComm.toFixed(0)}`;
  $('kpiTotal').textContent = m.total;
  return m;
}

function demoOn(v) {
  curV = v || 'estate';
  demo = 1;
  setV(curV);
  DEMO = seed();
  openApp('leads');
}

function startT(v) {
  curV = v;
  openAuth('up');
}

function openApp(v) {
  if (!DB.s && !demo) return openAuth('in');
  setV(demo ? curV : (U().v || 'estate'));
  $('site').style.display = 'none';
  $('app').classList.add('on');
  scrollTo(0, 0);
  go(v || 'leads');
}

function closeApp() {
  $('app').classList.remove('on');
  $('site').style.display = '';
  build();
  onS();
}

function toggleSidebar() {
  sidebarHidden = !sidebarHidden;
  $('sb').classList.toggle('collapsed', sidebarHidden);
  $('toggleSbBtn').textContent = sidebarHidden ? 'Show Sidebar' : 'Hide Sidebar';
}

function go(v) {
  const u = U();
  const lock = !demo && !u.plan && dl() <= 0 && v !== 'bill';
  view = lock ? 'lock' : v;
  const m = updateKPIs();

  const NAV = [
    ['dash', '▦  Dashboard'],
    ['leads', '◉  ' + L.p],
    ['pipe', '⇄  Pipeline'],
    ['follow', '⚡  Follow-Ups', m.risk],
    ['intake', '⊕  Web Intake Form'],
    ['task', '✓  Tasks'],
    ['bill', '$  Billing']
  ];

  $('sbNav').innerHTML = NAV.map(n => `
    <button class="nav-btn ${n[0] === view ? 'a' : ''}" onclick="go('${n[0]}')">
      <span>${n[1]}</span>
      ${n[2] ? `<span class="count-tag">${n[2]}</span>` : ''}
    </button>`).join('');

  $('pill').textContent = demo
    ? `Demo: Revenue ${L.n} · Sample Data`
    : u.plan
      ? `${u.plan} Plan · Revenue ${L.n}`
      : `Free Trial: ${dl()} days left · Revenue ${L.n}`;

  $('mn').innerHTML = VIEWS[view]();
  if (view === 'leads') {
    renderLeadsTable();
    bindDropzone();
  }
  if (!demo) sv();
}

const VIEWS = {
  lock: () => `
    <h2>Your 30-day free trial has ended</h2>
    <p class="mu">Choose a plan to keep using Revenue. All your leads and records are safe.</p>
    <button class="btn" onclick="goPricing()">Choose a plan</button>`,

  dash: () => {
    const d = D();
    const m = computeMetrics();
    const mx = Math.max(1, ...L.st.map(st => d.pt.filter(p => p.stage === st).length));

    const teamMap = {};
    d.pt.forEach(lead => {
      const owner = lead.owner || 'Unassigned';
      if (!teamMap[owner]) teamMap[owner] = { leads: 0, won: 0, commission: 0 };
      teamMap[owner].leads += 1;
      if (lead.stage === 'Closed Won') {
        teamMap[owner].won += Number(lead.value || 0);
        teamMap[owner].commission += getCommissionAmount(lead);
      }
    });

    const teamRows = Object.entries(teamMap).map(([member, stats]) => `
      <tr>
        <td><strong>${esc(member)}</strong></td>
        <td class="mono">${stats.leads}</td>
        <td class="mono">$${stats.won.toLocaleString()}</td>
        <td class="mono" style="color:var(--t-dark);font-weight:700">$${stats.commission.toFixed(0)}</td>
      </tr>`).join('');

    return `
      <h2>Command Dashboard</h2>
      <p class="mu">Real-time pipeline health, closed revenue, and team commissions.</p>
      <div class="kp">
        <div>Active Pipeline<b class="mono">$${m.pipeline.toLocaleString()}</b></div>
        <div>Closed Won Revenue<b class="mono green">$${m.won.toLocaleString()}</b></div>
        <div>Team Commission<b class="mono">$${m.totalComm.toFixed(0)}</b></div>
        <div>Overdue Leads (48h+)<b class="mono red">${m.risk}</b></div>
      </div>

      <div class="two" style="margin-bottom:16px">
        <div class="cd">
          <h4>Pipeline Distribution</h4>
          <div class="ch">
            ${L.st.map(st => {
              const cnt = d.pt.filter(p => p.stage === st).length;
              return `<div><em>${cnt}</em><s style="height:${Math.max(6, (cnt / mx) * 80)}%"></s>${st}</div>`;
            }).join('')}
          </div>
        </div>

        <div class="cd">
          <h4>Team Leaderboard</h4>
          <div class="tw">
            <table>
              <thead>
                <tr><th>Member</th><th>Leads</th><th>Closed Won</th><th>Commission</th></tr>
              </thead>
              <tbody>${teamRows || '<tr><td colspan="4">No team data yet.</td></tr>'}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="cd">
        <h4>Priority Follow-Up Tasks</h4>
        ${d.tk.filter(t => !t.d).slice(0, 5).map(t => `
          <label class="tk">
            <input type="checkbox" onchange="tgl(${t.id})">
            <span>${esc(t.t)}</span>
          </label>`).join('') || '<p class="mu" style="margin:0">All caught up! Zero pending tasks.</p>'}
      </div>`;
  },

  leads: () => `
    <h2>${L.p}</h2>
    <p class="mu">Click any cell to edit inline like Excel. Rows auto-color by silence: <strong>Green</strong> (&lt;48h), <strong>Yellow</strong> (48h+), <strong>Red</strong> (72h+).</p>
    <div class="airtable-shell">
      <div class="airtable-top">
        <div class="grid-tools">
          <button class="btn o sm" onclick="$('fileInput').click()">Import Excel</button>
          <input type="file" id="fileInput" accept=".xlsx,.xls,.csv" hidden />
          <button class="btn o sm" onclick="addCustomColumn()">+ Add Column</button>
          <button class="btn o sm" onclick="exportToExcel()">Export Excel (.xlsx)</button>
          ${demo ? `<button class="btn o sm" onclick="resetDemoData()">Reset Sample Data</button>` : ''}
        </div>
      </div>
      <div class="search-bar">
        <input id="q" placeholder="Filter by name, owner, source, or stage..." oninput="renderLeadsTable()" />
      </div>
      <div class="tw">
        <table>
          <thead id="leadsHead"></thead>
          <tbody id="leadsTable"></tbody>
        </table>
      </div>
      <div class="airtable-footer">
        <span id="recordCount">0 records</span>
        <span>Tip: Clicking WA or Mail opens a pre-filled message and resets the lead's silence timer to 0h.</span>
      </div>
    </div>`,

  pipe: () => {
    const d = D();
    return `
      <h2>Visual Pipeline</h2>
      <p class="mu">Drag cards across stages or click → to advance. Moving to later stages creates follow-up tasks automatically.</p>
      <div style="margin-bottom:14px">
        <button class="btn sm" onclick="simulateInquiry()">+ Simulate Live Website Inquiry</button>
      </div>
      <div class="kan">
        ${L.st.map((st, idx) => {
          const cards = d.pt.filter(p => p.stage === st);
          return `
            <div class="col" ondragover="event.preventDefault()" ondrop="dropCard(event, '${escAttr(st)}')">
              <h4><span>${st}</span><span>${cards.length}</span></h4>
              ${cards.map(p => {
                const h = getHealth(p);
                return `
                  <div class="dl card-${h}" draggable="true" ondragstart="event.dataTransfer.setData('id', '${p.id}')">
                    <div>${esc(p.name)}</div>
                    <small>${esc(p.owner)} · ${esc(p.source)} · ${Number(p.hoursSilent || 0)}h silent</small>
                    <div class="dl-foot">
                      <strong class="mono">$${Number(p.value || 0).toLocaleString()}</strong>
                      ${idx < L.st.length - 1 ? `<button class="act-btn" onclick="updateLeadStage(${p.id}, '${escAttr(L.st[idx + 1])}')">→</button>` : ''}
                    </div>
                  </div>`;
              }).join('')}
            </div>`;
        }).join('')}
      </div>`;
  },

  follow: () => {
    const d = D();
    const overdue = d.pt.filter(p => getHealth(p) !== 'green' && p.stage !== 'Lost');
    const rows = overdue.map(lead => {
      const h = getHealth(lead);
      const firstName = (lead.name || 'there').split(' ')[0];
      const waText = encodeURIComponent(`Hi ${firstName}, following up on our conversation — let me know if you'd like to get started this week.`);
      return `
        <tr class="row-${h}">
          <td><strong>${esc(lead.name)}</strong><div class="cell-sub">${esc(lead.phone)} · ${esc(lead.email)}</div></td>
          <td><span class="tag-pill">${esc(lead.owner)}</span></td>
          <td>${esc(lead.stage)}</td>
          <td class="mono" style="font-weight:700">${Number(lead.hoursSilent || 0)} hours silent</td>
          <td class="actions">
            <a class="act-btn wa" target="_blank" href="https://wa.me/${encodeURIComponent(lead.phone || '')}?text=${waText}" onclick="touchLead(${lead.id})">WhatsApp Nudge</a>
            <a class="act-btn" href="mailto:${encodeURIComponent(lead.email || '')}?subject=Quick%20follow-up&body=${waText}" onclick="touchLead(${lead.id})">Email Nudge</a>
          </td>
        </tr>`;
    }).join('');

    return `
      <h2>Follow-Up Radar</h2>
      <p class="mu">Zero leads slip through the cracks. Sending a nudge resets silence to 0h immediately.</p>
      <div class="info-strip">
        Leads untouched for <strong>48h+</strong> turn Yellow; <strong>72h+</strong> turn Red. Click any nudge button to message and clear the alert.
      </div>
      <div class="airtable-shell">
        <div class="tw">
          <table>
            <thead><tr><th>Lead</th><th>Owner</th><th>Stage</th><th>Inactive Time</th><th>1-Click Action</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="5">Zero overdue leads! Everyone has been contacted within 48 hours.</td></tr>'}</tbody>
          </table>
        </div>
      </div>`;
  },

  intake: () => `
    <h2>Web &amp; Social Intake Form</h2>
    <p class="mu">Embed on your landing page or share in your LinkedIn/Instagram bio. Submissions enter your pipeline at 0h silent.</p>
    <div class="cd" style="max-width:480px">
      <form onsubmit="handleIntake(event)">
        <label for="inName">Full Name / Business</label>
        <input required id="inName" type="text" placeholder="e.g. Tariq Mahmood (Star Realty)" />
        <label for="inPhone">Phone / WhatsApp</label>
        <input required id="inPhone" type="text" placeholder="923001234567" />
        <label for="inEmail">Email</label>
        <input id="inEmail" type="email" placeholder="name@company.com" />
        <div class="form-row-2">
          <div>
            <label for="inOwner">Assign To</label>
            <input id="inOwner" type="text" value="Mohriz" />
          </div>
          <div>
            <label for="inSource">Source</label>
            <select id="inSource">
              <option value="Website Form">Website Form</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Instagram Bio">Instagram Bio</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn" style="width:100%;margin-top:16px">Submit Lead to Pipeline</button>
      </form>
    </div>`,

  task: () => `
    <h2>Follow-Up Tasks</h2>
    <p class="mu">Automated reminders generated when leads move forward, plus your manual checklist.</p>
    <div style="display:flex;gap:10px;max-width:540px;margin-bottom:14px">
      <input id="tn" placeholder="Add a new follow-up task..." />
      <button class="btn" onclick="addT($('tn').value)">Add</button>
    </div>
    <div class="cd" style="max-width:680px">
      ${D().tk.map(t => `
        <label class="tk${t.d ? ' d' : ''}">
          <input type="checkbox" ${t.d ? 'checked' : ''} onchange="tgl(${t.id})">
          <span>${esc(t.t)}</span>
          <button class="ic" onclick="delT(${t.id})" aria-label="Delete task">✕</button>
        </label>`).join('') || '<p class="mu" style="margin:0">No tasks yet.</p>'}
    </div>`,

  bill: () => {
    if (demo) {
      return `
        <h2>Billing &amp; Plan</h2>
        <div class="cd" style="max-width:520px">
          <p style="margin-bottom:14px">You are currently exploring live demo mode. Create a free account to save your data permanently for 30 days.</p>
          <button class="btn" onclick="closeApp();openAuth('up')">Start 30-day free trial</button>
        </div>`;
    }
    const u = U();
    return `
      <h2>Billing &amp; Plan</h2>
      <p class="mu">Signed in as ${esc(DB.s)}</p>
      <div class="cd" style="max-width:520px">
        <h4>${u.plan ? u.plan + ' Plan' : '30-Day Free Trial'}</h4>
        <p class="mu">${u.plan
          ? `Your trial ends ${new Date(u.te).toLocaleDateString()}, then $${pr(u.plan, u.yr)}/month${u.yr ? ', billed yearly' : ''}.`
          : `${dl()} days remaining in your free trial. No credit card required.`}</p>
        <div style="display:flex;gap:10px;margin-top:14px">
          ${u.plan ? '<button class="btn o" onclick="cancelPlan()">Cancel plan</button>' : ''}
          <button class="btn" onclick="goPricing()">${u.plan ? 'Change plan' : 'Choose a plan'}</button>
        </div>
      </div>`;
  }
};

/* ========================================================================
   TABLE RENDERING, INLINE EDITING, EXCEL IMPORT/EXPORT & MODAL CRUD
   ======================================================================== */
function renderLeadsTable() {
  const d = D();
  const q = ($('q') ? $('q').value : '').toLowerCase();
  const extraHeaders = d.customColumns.map(col => `<th>${esc(col)}</th>`).join('');

  $('leadsHead').innerHTML = `
    <tr>
      <th>Name &amp; Contact</th>
      <th>Owner</th>
      <th>Source</th>
      <th>Stage</th>
      <th>Deal Value</th>
      <th>Comm. %</th>
      <th>Comm. $</th>
      <th>Silent</th>
      ${extraHeaders}
      <th>Actions</th>
    </tr>`;

  const filtered = d.pt.filter(lead =>
    (lead.name + ' ' + lead.owner + ' ' + lead.source + ' ' + lead.stage + ' ' + lead.email).toLowerCase().includes(q)
  );

  $('leadsTable').innerHTML = filtered.map(lead => {
    const h = getHealth(lead);
    const val = Number(lead.value || 0);
    const commPct = Number(lead.commissionPct || 0);
    const commAmt = getCommissionAmount(lead);
    const firstName = (lead.name || 'there').split(' ')[0];
    const waText = encodeURIComponent(`Hi ${firstName}, following up on our conversation — let me know if you'd like to get started this week.`);

    const stageOptions = L.st.map(st =>
      `<option value="${escAttr(st)}" ${lead.stage === st ? 'selected' : ''}>${esc(st)}</option>`
    ).join('');

    const extraCells = d.customColumns.map(col => {
      const v = (lead.extra && lead.extra[col]) || '';
      return `<td><span class="cell-edit" contenteditable="true" onblur="inlineEditExtra(${lead.id}, '${escAttr(col)}', this.innerText)">${esc(v || '—')}</span></td>`;
    }).join('');

    return `
      <tr class="row-${h}">
        <td>
          <div><strong class="cell-edit" contenteditable="true" onblur="inlineEditField(${lead.id}, 'name', this.innerText)">${esc(lead.name)}</strong></div>
          <div class="cell-sub">
            <span class="cell-edit" contenteditable="true" onblur="inlineEditField(${lead.id}, 'email', this.innerText)">${esc(lead.email || 'no-email')}</span> ·
            <span class="cell-edit" contenteditable="true" onblur="inlineEditField(${lead.id}, 'phone', this.innerText)">${esc(lead.phone || 'no-phone')}</span>
          </div>
        </td>
        <td><span class="tag-pill cell-edit" contenteditable="true" onblur="inlineEditField(${lead.id}, 'owner', this.innerText)">${esc(lead.owner || 'Unassigned')}</span></td>
        <td><span class="tag-pill cell-edit" contenteditable="true" onblur="inlineEditField(${lead.id}, 'source', this.innerText)">${esc(lead.source || 'Manual')}</span></td>
        <td><select class="stage-sel" onchange="updateLeadStage(${lead.id}, this.value)">${stageOptions}</select></td>
        <td class="mono">$<span class="cell-edit" contenteditable="true" onblur="inlineEditNumber(${lead.id}, 'value', this.innerText)">${val}</span></td>
        <td class="mono"><span class="cell-edit" contenteditable="true" onblur="inlineEditNumber(${lead.id}, 'commissionPct', this.innerText)">${commPct}</span>%</td>
        <td class="mono" style="font-weight:700">$${commAmt.toFixed(0)}</td>
        <td class="mono"><span class="cell-edit" contenteditable="true" onblur="inlineEditNumber(${lead.id}, 'hoursSilent', this.innerText)">${Number(lead.hoursSilent || 0)}</span>h</td>
        ${extraCells}
        <td class="actions">
          <button class="act-btn" onclick="openLeadModal(${lead.id})">Edit</button>
          <a class="act-btn wa" target="_blank" href="https://wa.me/${encodeURIComponent(lead.phone || '')}?text=${waText}" onclick="touchLead(${lead.id})">WA</a>
          <a class="act-btn" href="mailto:${encodeURIComponent(lead.email || '')}?subject=Quick%20follow-up&body=${waText}" onclick="touchLead(${lead.id})">Mail</a>
          <button class="act-btn del" onclick="deleteLead(${lead.id})">Del</button>
        </td>
      </tr>`;
  }).join('') || `<tr><td colspan="${9 + d.customColumns.length}">No matching records found.</td></tr>`;

  $('recordCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'record' : 'records'}`;
  updateKPIs();
}

function inlineEditField(id, field, rawText) {
  const lead = D().pt.find(x => x.id === id);
  if (!lead) return;
  const cleaned = String(rawText || '').trim();
  if (field === 'name' && !cleaned) return;
  lead[field] = cleaned;
  if (!demo) sv();
  updateKPIs();
}

function inlineEditNumber(id, field, rawText) {
  const lead = D().pt.find(x => x.id === id);
  if (!lead) return;
  const num = Number(String(rawText || '').replace(/[^0-9.-]/g, ''));
  if (Number.isNaN(num)) return;
  lead[field] = num;
  if (!demo) sv();
  renderLeadsTable();
}

function inlineEditExtra(id, colName, rawText) {
  const lead = D().pt.find(x => x.id === id);
  if (!lead) return;
  if (!lead.extra) lead.extra = {};
  const cleaned = String(rawText || '').trim();
  lead.extra[colName] = cleaned === '—' ? '' : cleaned;
  if (!demo) sv();
}

function updateLeadStage(id, newStage) {
  const d = D();
  const lead = d.pt.find(x => x.id === id);
  if (!lead) return;
  lead.stage = newStage;
  if (newStage === 'Closed Won') lead.hoursSilent = 0;
  const idx = L.st.indexOf(newStage);
  if (idx === 2) addT(`Confirm next step with ${lead.name}`, 1);
  if (!demo) sv();
  go(view);
}

function dropCard(e, stage) {
  e.preventDefault();
  const id = Number(e.dataTransfer.getData('id'));
  const lead = D().pt.find(x => x.id === id);
  if (lead) {
    lead.stage = stage;
    lead.hoursSilent = 0;
    if (!demo) sv();
    go('pipe');
  }
}

function touchLead(id) {
  const lead = D().pt.find(x => x.id === id);
  if (lead) {
    lead.hoursSilent = 0;
    if (!demo) sv();
    setTimeout(() => go(view), 250);
    toast(`Follow-up logged! ${lead.name} timer reset to 0h.`);
  }
}

function deleteLead(id) {
  const d = D();
  d.pt = d.pt.filter(x => x.id !== id);
  if (!demo) sv();
  go(view);
}

function addCustomColumn() {
  const name = prompt('Enter new column name (e.g. City, Budget, Notes):');
  if (!name) return;
  const clean = name.trim();
  const d = D();
  if (!clean || d.customColumns.includes(clean)) return;
  d.customColumns.push(clean);
  d.pt.forEach(l => {
    if (!l.extra) l.extra = {};
    if (!(clean in l.extra)) l.extra[clean] = '';
  });
  if (!demo) sv();
  renderLeadsTable();
}

function exportToExcel() {
  const d = D();
  const rows = d.pt.map(lead => {
    const base = {
      Name: lead.name,
      Owner: lead.owner || '',
      Phone: lead.phone || '',
      Email: lead.email || '',
      Source: lead.source || '',
      Stage: lead.stage || '',
      Deal_Value: Number(lead.value || 0),
      Commission_Pct: Number(lead.commissionPct || 0),
      Commission_Amount: Number(getCommissionAmount(lead).toFixed(2)),
      Silent_Hours: Number(lead.hoursSilent || 0)
    };
    d.customColumns.forEach(col => { base[col] = (lead.extra && lead.extra[col]) || ''; });
    return base;
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Leads');
  XLSX.writeFile(wb, `revenue-${curV}-leads.xlsx`);
  toast('Exported to Excel (.xlsx).');
}

function bindDropzone() {
  const fi = $('fileInput');
  if (!fi) return;
  fi.addEventListener('change', e => { parseSheet(e.target.files[0]); e.target.value = ''; });
}

function parseSheet(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const d = D();
    rows.forEach((row, idx) => {
      d.pt.unshift({
        id: Date.now() + idx,
        name: row.Name || row.name || row['Full Name'] || 'Imported Lead',
        owner: row.Owner || row.owner || row.Rep || 'Mohriz',
        phone: String(row.Phone || row.phone || row.WhatsApp || ''),
        email: row.Email || row.email || '',
        source: row.Source || row.source || 'Excel Import',
        stage: L.st.includes(row.Stage) ? row.Stage : L.st[0],
        value: Number(row.Value || row.value || row['Deal Value'] || 350),
        commissionPct: Number(row.Commission || row.commission || row['Comm %'] || 15),
        hoursSilent: Number(row.Hours || row.hoursSilent || 0),
        nx: 'Follow up',
        extra: {}
      });
    });
    if (!demo) sv();
    go('leads');
    toast(`Imported ${rows.length} leads from ${file.name}.`);
  };
  reader.readAsArrayBuffer(file);
}

function resetDemoData() {
  DEMO = seed();
  go('leads');
  toast('Sample data restored.');
}

function openLeadModal(id = null) {
  const d = D();
  const existing = id ? d.pt.find(l => l.id === id) : null;
  $('modalTitle').textContent = existing ? 'Edit Lead' : 'Add New Lead';
  $('editLeadId').value = existing ? existing.id : '';
  $('mName').value = existing ? existing.name : '';
  $('mPhone').value = existing ? (existing.phone || '') : '';
  $('mEmail').value = existing ? (existing.email || '') : '';
  $('mOwner').value = existing ? (existing.owner || 'Mohriz') : 'Mohriz';
  $('mSource').value = existing ? (existing.source || 'Manual') : 'Manual';
  $('mStage').innerHTML = L.st.map(st => `<option value="${escAttr(st)}" ${(existing ? existing.stage : L.st[0]) === st ? 'selected' : ''}>${esc(st)}</option>`).join('');
  $('mValue').value = existing ? Number(existing.value || 0) : 450;
  $('mComm').value = existing ? Number(existing.commissionPct || 15) : 15;
  $('mSilent').value = existing ? Number(existing.hoursSilent || 0) : 0;
  $('mNext').value = existing ? (existing.nx || '') : 'Follow up';

  $('customFieldsContainer').innerHTML = d.customColumns.map(col => {
    const val = (existing && existing.extra && existing.extra[col]) || '';
    return `<div><label>${esc(col)}</label><input type="text" data-custom-col="${escAttr(col)}" value="${escAttr(val)}" /></div>`;
  }).join('');

  $('leadModal').classList.add('s');
}

function saveLeadFromModal(e) {
  e.preventDefault();
  const d = D();
  const idVal = $('editLeadId').value;
  const extra = {};
  document.querySelectorAll('[data-custom-col]').forEach(inp => {
    extra[inp.getAttribute('data-custom-col')] = inp.value;
  });

  const payload = {
    name: $('mName').value.trim(),
    phone: $('mPhone').value.trim(),
    email: $('mEmail').value.trim(),
    owner: $('mOwner').value.trim() || 'Mohriz',
    source: $('mSource').value.trim() || 'Manual',
    stage: $('mStage').value,
    value: Number($('mValue').value || 0),
    commissionPct: Number($('mComm').value || 0),
    hoursSilent: Number($('mSilent').value || 0),
    nx: $('mNext').value.trim() || 'Follow up',
    extra
  };

  if (idVal) {
    const idx = d.pt.findIndex(l => l.id === Number(idVal));
    if (idx !== -1) d.pt[idx] = { ...d.pt[idx], ...payload };
  } else {
    d.pt.unshift({ id: Date.now(), ...payload });
    addT(`Follow up with new lead: ${payload.name}`, 1);
  }

  cl('leadModal');
  if (!demo) sv();
  go(view === 'lock' ? 'leads' : view);
  toast(idVal ? 'Lead updated.' : 'Lead added to pipeline.');
}

function handleIntake(e) {
  e.preventDefault();
  const name = $('inName').value.trim();
  D().pt.unshift({
    id: Date.now(),
    name,
    phone: $('inPhone').value.trim(),
    email: $('inEmail').value.trim(),
    owner: $('inOwner').value.trim() || 'Mohriz',
    source: $('inSource').value,
    stage: L.st[0],
    value: 400,
    commissionPct: 15,
    hoursSilent: 0,
    nx: 'Initial outreach',
    extra: {}
  });
  addT(`Reply to intake lead: ${name}`, 1);
  e.target.reset();
  if (!demo) sv();
  go('leads');
  toast(`${name} added from Web Intake Form!`);
}

function simulateInquiry() {
  const n = L.nm[Math.floor(Math.random() * L.nm.length)].split('(')[0].trim() + ' (Inbound)';
  D().pt.unshift({
    id: Date.now(),
    name: n,
    phone: '923009998877',
    email: 'inquiry@client.com',
    owner: 'Mohriz',
    source: 'Website Form',
    stage: L.st[0],
    value: 550,
    commissionPct: 15,
    hoursSilent: 0,
    nx: 'Call within 1h',
    extra: {}
  });
  addT(`Call new inbound inquiry: ${n}`, 1);
  if (!demo) sv();
  go('pipe');
  toast(`${n} captured automatically!`);
}

function addT(t, quiet) {
  t = String(t).trim();
  if (!t) return;
  D().tk.unshift({ id: ++uid, t, d: 0 });
  if (!demo) sv();
  if (!quiet) go('task');
}

function tgl(id) {
  const t = D().tk.find(x => x.id === id);
  if (t) {
    t.d = t.d ? 0 : 1;
    if (!demo) sv();
    go(view);
  }
}

function delT(id) {
  const d = D();
  d.tk = d.tk.filter(t => t.id !== id);
  if (!demo) sv();
  go('task');
}

function goPricing() { closeApp(); setTimeout(() => $('pricing').scrollIntoView(), 60); }
function cancelPlan() { const u = U(); u.plan = null; sv(); toast('Plan cancelled.'); go('bill'); }
