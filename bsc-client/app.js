/* Blue Sky client app — views, routing and actions.
   Screens follow Figma "BSC - polish" › Page 1 › "Client Latest - Nov" (1512 × 982), scaled to the window width.
   Data lives in data.js (localStorage); everything below reads and writes it. */
(() => {
'use strict';
const B = window.BSC;
let db = B.load();
const migrate = () => { db.sponsors.forEach(s => { s.ownerId ||= 'u1'; }); db.notifications.forEach(n => { n.owner ||= 'u1'; }); db.invoices.forEach(i => { i.owner ||= 'u1'; }); };
migrate(); B.save();

/* ---------------- icons ---------------- */
const I = {
  triR: '<svg class="ico" width="19" height="20" viewBox="0 0 19 20"><path d="M0 0L19 10L0 20Z" fill="#D3D3D3"/></svg>',
  triD: '<svg class="ico" width="22" height="19" viewBox="0 0 22 19"><path d="M0 0H22L11 19Z" fill="#D3D3D3"/></svg>',
  triDsm: '<svg class="ico" width="15" height="13" viewBox="0 0 15 13"><path d="M0 0H15L7.5 13Z" fill="#D3D3D3"/></svg>',
  chevL: (s=20,c='#495A8B') => `<svg class="ico" width="${s*0.6}" height="${s}" viewBox="0 0 12 20"><path d="M10 2L2 10L10 18" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  x: '<svg class="ico" width="26" height="26" viewBox="0 0 26 26"><path d="M2 2L24 24M24 2L2 24" stroke="#495A8B" stroke-width="3" stroke-linecap="round"/></svg>',
  dl: '<svg class="ico" width="17" height="19" viewBox="0 0 17 19"><path d="M5.5 0h6v7h4.5L8.5 14.5 1 7h4.5z" fill="#000"/><rect x="0.5" y="16.5" width="16" height="2.5" fill="#000"/></svg>',
  dlGray: '<svg class="ico" width="15" height="17" viewBox="0 0 17 19"><path d="M5.5 0h6v7h4.5L8.5 14.5 1 7h4.5z" fill="#D3D3D3"/><rect x="0.5" y="16.5" width="16" height="2.5" fill="#D3D3D3"/></svg>',
  tray: '<svg class="ico" width="23" height="22" viewBox="0 0 23 22"><path d="M11.5 1.5v12M6 8.5l5.5 5.5L17 8.5" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.5 13.5v7h20v-7" fill="none" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/></svg>',
  trash: (c='#000') => `<svg class="ico" width="15" height="18" viewBox="0 0 15 18"><path d="M5 0h5l.7 1.4H15V3.6H0V1.4h4.3z" fill="${c}"/><path d="M1.2 5h12.6l-1 13H2.2z" fill="${c}"/></svg>`,
  pencil: '<svg class="ico" width="18" height="18" viewBox="0 0 18 18"><path d="M13.3.7l4 4L6 16 1 17l1-5z" fill="#000"/><path d="M11.5 2.5l4 4" stroke="#fff" stroke-width="1.2"/></svg>',
  check: '<svg class="ico" width="26" height="20" viewBox="0 0 26 20"><path d="M2 10.5l7.5 7L24 2.5" fill="none" stroke="#2E8A48" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sort: (dir) => `<svg class="sort" width="19" height="16" viewBox="0 0 19 16"><path d="M5 1v14M1.5 11.5L5 15l3.5-3.5" fill="none" stroke="${dir==='desc'?'#495A8B':'#9A9A9A'}" stroke-width="1.4"/><path d="M14 15V1M10.5 4.5L14 1l3.5 3.5" fill="none" stroke="${dir==='asc'?'#495A8B':'#9A9A9A'}" stroke-width="1.4"/></svg>`,
  q: '<svg class="ico" width="17" height="17" viewBox="0 0 17 17"><circle cx="8.5" cy="8.5" r="8.5" fill="#646668"/><text x="8.5" y="12.6" text-anchor="middle" font-family="Arial" font-weight="700" font-size="12" fill="#fff">?</text></svg>',
};
const info = (cls='', title='') => `<span class="info ${cls}" ${title?`title="${esc(title)}"`:''}>i</span>`;

/* ---------------- helpers ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const at = (x, y, w, h) => `left:${x}px;top:${y}px;${w!=null?`width:${w}px;`:''}${h!=null?`height:${h}px;`:''}`;
const $ = (s, r = document) => r.querySelector(s);
const fmtDate = d => { if (!d) return '--'; const [y,m,dd] = d.slice(0,10).split('-'); return `${m}/${dd}/${y}`; };
// dates everywhere: MM/DD/YYYY; with a time: MM/DD/YYYY, h:mm AM
const fmtStamp = d => { const x = new Date(d); return `${fmtDate(B.iso(x))}, ${x.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}`; };
const fmtLong = d => fmtStamp(d);
const jurLabel = j => j === 'FORMD' ? 'Form D / SEC' : j;
const jurShort = j => j === 'FORMD' ? 'Form D' : j;
const sName = c => B.STATES[c] || c;
const stateOptions = () => Object.keys(B.STATES);
const me = () => db.users.find(u => u.id === db.session);
const mySponsors = () => db.sponsors.filter(s => s.ownerId === db.session);
const myIssuers = (inclClosed = false) => { const ids = new Set(mySponsors().map(s => s.id)); return db.issuers.filter(i => ids.has(i.sponsorId) && (inclClosed || !i.closed)); };
const issuer = id => db.issuers.find(i => i.id === id);
const sponsorOf = iss => db.sponsors.find(s => s.id === iss.sponsorId);
const commit = () => { B.save(); };
const download = (name, text, type = 'text/plain') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g,'""')}"` : String(v);
const toCSV = rows => rows.map(r => r.map(csvCell).join(',')).join('\n');
// issuer name as a link (admin style: blue, underline on hover) — used everywhere an issuer name is shown
const issLink = (iss, tab = 'filings', inner) => `<a class="ilink" href="#/issuer/${iss.id}/${tab}" data-go="#/issuer/${iss.id}/${tab}" title="${esc(iss.name)}">${inner ?? esc(iss.name)}</a>`;
const notify = (text, link = '#/dashboard') => db.notifications.unshift({ id: B.uid('n'), owner: db.session, date: B.TODAY(), text, link, read: false });

/* ---------------- UI state ---------------- */
const UI = {
  overlay: null, ov: {}, form: {}, dd: null, menu: null, notif: false, toasts: [],
  open: null, closedOpen: false, search: '',
  filingsView: localStorage.getItem('bsc.filingsView') || 'map', mapSel: 'CA', ff: { search: '', state: '', acc: '', inv: '' }, listSort: { key: 'issuer', dir: 'asc' },
  tasksCollapsed: false, invQ: { search: '', state: '', acc: '', newinv: '' }, invSort: { key: '', dir: 'asc' }, editInv: null, invErr: {},
  addl: '', co: {}, showTip: false,
  invF: { search: '', date: '', price: '', type: '', group: 'date' }, invSel: new Set(), invSort2: { key: 'date', dir: 'desc' },
  loginErr: '', signupErr: {}, captcha: true,
};
const DD = {};   // dropdown registry, filled while rendering

/* dropdown that looks like the design's select */
function dd(key, x, y, w, value, placeholder, options, onPick, extra = '') {
  DD[key] = { options, onPick };
  const label = options.find(o => o[0] === value)?.[1];
  const open = UI.dd === key;
  return `<div class="sel abs ${label && value !== '' ? 'val' : ''}" style="${at(x,y,w)}${extra}" data-act="ddOpen" data-key="${key}" role="button" aria-haspopup="listbox">${esc(label && value !== '' ? label : placeholder)}</div>
    ${open ? `<div class="menu dd-menu" role="listbox" style="left:${x}px;top:${y+40}px;min-width:${w}px">${options.map(o => `<div data-act="ddPick" data-key="${key}" data-v="${esc(o[0])}" class="${o[0]===value?'on':''}">${esc(o[1])}</div>`).join('')}</div>` : ''}`;
}

/* ---------------- routing ---------------- */
function parse() { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); const parts = p.split('/').filter(Boolean); return { name: parts[0] || '', parts, q: new URLSearchParams(q || '') }; }
function go(hash) { closeTransient(); if (location.hash === hash) render(); else location.hash = hash; window.scrollTo(0, 0); }
function closeTransient() { UI.overlay = null; UI.ov = {}; UI.dd = null; UI.menu = null; UI.notif = false; UI.editInv = null; UI.invErr = {}; }
window.addEventListener('hashchange', () => {
  UI.dd = null; UI.menu = null; UI.notif = false;
  if (parse().name === 'settings') prefillSettings();
  render(); window.scrollTo(0, 0);
});
function prefillSettings() { const u = me(); if (u) Object.assign(UI.form, { pf_first: u.firstName, pf_last: u.lastName, pf_email: u.email, pf_phone: u.phone || '', pf_title: u.title || '' }); }

function toast(text) { const id = Math.random(); UI.toasts.push({ id, text }); renderToasts(); setTimeout(() => { UI.toasts = UI.toasts.filter(t => t.id !== id); renderToasts(); }, 3200); }
function renderToasts() { $('#toasts').innerHTML = UI.toasts.map(t => `<div class="toast" role="status">${esc(t.text)}</div>`).join(''); }

/* ================= AUTH ================= */
// One sign-in for the whole site. The role picks which side you land on (client portal here, admin portal at /admin/).
const DEMO_LOGIN = { client: { email: 'alex.morgan@ahasponsor.example', password: 'bluesky123' },
                     admin:  { email: 'sam.rivera@blueskycompliance.example', password: 'bluesky123' } };
const loginRole = () => UI.loginRole || (parse().q.get('role') === 'admin' ? 'admin' : 'client');
function login() {
  const first = UI.form.loginEmail == null;
  const role = loginRole(), demo = DEMO_LOGIN[role];
  return authShell(`<div class="role-seg role-tab" role="group" aria-label="Sign in as">${[['client','Client'],['admin','Admin']].map(([k,l]) => `<button type="button" aria-pressed="${role===k}" data-act="loginRole" data-v="${k}">${l}</button>`).join('')}</div>
    <form class="auth-card" data-form="login" novalidate>
      <label for="e">Email</label><input id="e" name="email" type="email" autocomplete="username" value="${esc(first ? demo.email : UI.form.loginEmail)}" class="${UI.loginErr?'err':''}">
      <label for="p">Password</label><div class="fld"><input id="p" name="password" type="password" autocomplete="current-password" value="${first ? demo.password : ''}" class="${UI.loginErr?'err':''}" ${UI.loginErr?'aria-invalid="true" aria-describedby="err-login"':''}>${UI.loginErr ? `<span class="fld-err" id="err-login" role="alert">${esc(UI.loginErr)}</span>` : ''}</div>
      <span></span><div class="auth-under"><span class="forgot" data-act="forgot" role="button" tabindex="0">Forgot your password?</span></div>
      <span></span><div class="auth-actions"><button class="abtn primary" type="submit">Log in</button><button class="abtn second" type="button" ${role === 'client' ? 'data-go="#/signup"' : 'disabled title="Admin accounts are created by Blue Sky, not self sign-up"'}>Create new account</button></div>
    </form>`);
}
/* sign-in / sign-up frame: logo, card and copyright stacked; fit() docks the stack vertically */
const authShell = card => `<div class="auth"><div class="auth-stack"><img class="auth-logo" src="../bsc-shared/logo-login.svg" alt="Blue Sky Compliance Solutions">${card}</div>
    <div class="auth-foot">Blue Sky Compliance Solutions LLC © 2026 | <span class="link-quiet" data-act="privacy" role="button" tabindex="0">Privacy Policy</span></div></div>`;
/* "I'm not a robot" check, drawn in HTML/CSS (prototype stand-in for the real widget): idle → verifying → checked */
function captchaWidget() {
  const st = UI.captchaBusy ? 'busy' : UI.captcha ? 'done' : 'idle';
  return `<div class="rc ${st} ${UI.captchaErr && !UI.captcha ? 'err' : ''}" role="checkbox" aria-checked="${UI.captcha}" aria-busy="${!!UI.captchaBusy}" tabindex="0" data-act="captcha" aria-label="I'm not a robot">
      <span class="rc-box" aria-hidden="true">${st === 'busy' ? '<span class="rc-spin"></span>' : st === 'done' ? '<svg class="rc-tick" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>' : ''}</span>
      <span class="rc-label">${UI.captchaErr && !UI.captcha ? '<span class="rc-label-err" role="alert">Please confirm you’re not a robot</span>' : 'I&#39;m not a robot'}</span>
      <span class="rc-brand" aria-hidden="true"><svg viewBox="0 0 32 32" class="rc-ico"><path d="M16 3l10 4v8c0 7-4.4 12.3-10 14-5.6-1.7-10-7-10-14V7z" fill="#E8EEF7" stroke="#7A8CA8" stroke-width="1.6"/><path d="M11 16.5l3.4 3.4L21.5 13" fill="none" stroke="#4A6FA5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>reCAPTCHA</b><small>Privacy · Terms</small></span>
    </div>`;
}
function signup() {
  const E = UI.signupErr, f = UI.form;
  const row = (k, label, type = 'text') => `<label>${label}</label><div class="fld"><input name="${k}" data-f="su_${k}" type="${type}" value="${esc(f['su_'+k]||'')}" class="${E[k]?'err':''}" autocomplete="off" ${E[k]?`aria-invalid="true" aria-describedby="err-${k}"`:''}>${E[k] ? `<span class="fld-err" id="err-${k}" role="alert">${esc(E[k])}</span>` : ''}</div>`;
  return authShell(`<form class="auth-card" data-form="signup" novalidate>
      ${row('first','First name')}${row('last','Last name')}<span class="auth-gap"></span><span class="auth-gap"></span>${row('email','Email','email')}${row('password','Password','password')}${row('confirm','Confirm password','password')}
      <span></span><div>${captchaWidget()}</div>
      <span></span><div class="auth-actions"><button class="abtn primary" type="submit">Sign up</button><button class="abtn second" type="button" data-go="#/login">Log in</button></div>
    </form>`);
}
const TERMS = `<h2>Website Terms and Conditions of Use</h2>
  <p>The Terms and Conditions of Use (this “Agreement”) is a legal agreement between you and Blue Sky Compliance Solutions, LLC, a Georgia limited liability company (hereinafter referred to as “BlueSky” including references to “we,” “our” and “us”), the owner and developer of www.blueskycompliance.com (the “Site”). By creating an account, creating any issuer or sponsor on our Site, or requesting or initiating any service provided on the Site you become a client (“Client” or “you” or “your”) and you agree to be bound by all of the terms (the “Terms”) set forth in this Agreement for as long as you remain a Client. IF YOU DO NOT AGREE TO THE TERMS, PLEASE DO NOT REGISTER FOR ANY SERVICE OFFERED ON THE SITE OR TAKE ANY ACTION ON THE SITE. The Terms are subject to change at any time, effective upon notice to you.</p>
  <p>BY SIGNING AND DATING BELOW, YOU AGREE THAT YOU HAVE READ, UNDERSTAND AND AGREE TO BE BOUND BY THE TERMS.&nbsp; THE MOST CURRENT VERSION OF THE TERMS, WHICH SUPERSEDES ALL PREVIOUS VERSIONS, CAN BE REVIEWED BY GOING TO portal.blueskycompliance.com/terms.</p>
  <div class="tl"><span class="tn">1.</span>Use for Professional Filing Service Only; Prohibited Conduct.&nbsp; The Site is provided for the sole purpose of facilitating administrative filing services (the “Services”) for issuers of securities pursuant to Regulation D of the Securities Act of 1933 (“Regulation D”) and making administrative notice filings under Regulation D and the corresponding laws and rules of various US states (collectively “Reg D Filing Obligations”). You agree not to use the Site for any other purpose, including, but not limited to, the following:</div>
  <div class="tl" style="padding-left:80px">(a) submitting information you know to be false or misleading;<br>(b) filing on behalf of an issuer you are not authorized to represent;<br>(c) attempting to access another client’s account or data; or<br>(d) interfering with the operation or security of the Site.</div>
  <div class="tl" style="margin-top:32px"><span class="tn">2.</span>Client Responsibilities.&nbsp; You are solely responsible for the accuracy and completeness of the information you provide, including investor lists and Form D responses. BlueSky prepares and submits filings based on that information and does not provide legal advice.</div>
  <div class="tl" style="margin-top:32px"><span class="tn">3.</span>Fees.&nbsp; State filing fees, EFD system fees and BlueSky service fees are shown at checkout and are payable before a filing is submitted. Processing fees apply to card and stablecoin payments.</div>
  <div class="tl" style="margin-top:32px"><span class="tn">4.</span>Term and Termination.&nbsp; You may close your account at any time. BlueSky may suspend access for violation of these Terms.</div>`;
function agreement() {
  const f = UI.form;
  return `<div class="auth">
    <div class="onb-title">1. Review User Agreement</div>
    <div class="onb-sub">Please review the terms of use below and provide your signature to continue.</div>
    <div class="onb-card"><div class="onb-scroll terms">${TERMS}</div>
    <form class="sign-bar" data-form="agree" novalidate>
      <div class="note">By typing your name, you are confirming that you have read and agree to the license agreement.</div>
      <label style="left:59px">Signature <span class="req">*</span></label><input name="sig" data-f="ag_sig" value="${esc(f.ag_sig||'')}" style="left:149px;width:355px" autocomplete="off">
      <label style="left:545px">Date <span class="req">*</span></label><input name="date" data-f="ag_date" value="${esc(f.ag_date ?? fmtDate(B.TODAY()))}" style="left:604px;width:164px" autocomplete="off">
      <button class="btn primary" type="submit" style="position:absolute;left:834px;top:55px;width:136px" disabled>I Agree &amp; Sign</button>
    </form></div></div>`;
}
const FORMD_OPTS = ['I have filed a Form D but no EDGAR Next Access', 'I have current EDGAR Next Access', 'I don’t know'];
const SETUP_REQ = ['st_sp','st_ph','st_a1','st_city','st_state','st_zip','st_iss','st_formd'];
function setup() {
  const f = UI.form;
  const L = (x,y,t,req=true) => `<div class="lbl" style="left:${x-150}px;top:${y}px">${t}${req?' <span class="req">*</span>':''}</div>`;
  const inp = (x,y,w,ph,key) => `<input class="in" data-f="${key}" value="${esc(f[key]||'')}" style="${at(x,y,w)}" placeholder="${ph}" autocomplete="off">`;
  const ok = SETUP_REQ.every(k => (f[k]||'').trim());
  return `<div class="auth">
    <div class="onb-title">2. Setup Sponsor &amp; Issuer</div>
    <div class="onb-sub">Please setup a Sponsor and an Issuer for us to get started with your filings.</div>
    <form class="onb-card setup" data-form="setup" novalidate>
      <h3 style="left:50px;top:46px">Sponsor Information</h3>
      ${L(197,121,'Sponsor Name')}${inp(213,112,388,'','st_sp')}<span class="abs" style="left:610px;top:120px">${info('','The company that sponsors or manages your funds.')}</span>
      ${L(197,179,'Phone Number')}${inp(213,170,388,'','st_ph')}
      ${L(197,237,'Mailing Address')}${inp(213,228,388,'Address 1','st_a1')}
      ${inp(213,278,388,'Address 2','st_a2')}
      <select class="selx nat" data-f="st_country" style="${at(213,328,270)}"><option>United States</option><option>Canada</option><option>United Kingdom</option></select>
      ${inp(213,378,200,'City','st_city')}${inp(424,378,69,'State','st_state')}${inp(501,378,100,'Zip Code','st_zip')}
      <h3 style="left:50px;top:442px">Issuer Information</h3>
      ${L(197,517,'Issuer Name')}${inp(213,508,388,'','st_iss')}<span class="abs" style="left:612px;top:516px">${info('','The legal name of the fund or company offering securities.')}</span>
      ${L(197,575,'Existing Form D')}<select class="selx nat ${f.st_formd?'val':''}" data-f="st_formd" style="${at(213,566,123)}" title="${esc(f.st_formd||'')}"><option value=""></option>${FORMD_OPTS.map(o=>`<option ${f.st_formd===o?'selected':''}>${o}</option>`).join('')}</select><span class="abs" style="left:348px;top:574px">${info('','Has this issuer filed a Form D before, and does it have EDGAR Next access?')}</span>
      <div class="start-bar"><button class="btn primary" type="submit" style="position:absolute;left:846px;top:27px;width:112px" ${ok?'':'disabled'}>Start Filing</button></div>
    </form></div>`;
}

/* ================= SHELL ================= */
function header(active) {
  // The real nav bar lives outside the scaled frame (#topbar, admin-portal layout); this just reserves its space.
  UI.navActive = active;
  return '<div class="hdr-space"></div>';
}
function topbar(active) {
  const unread = db.notifications.filter(n => n.owner === db.session && !n.read).length;
  const items = [['dashboard','Dashboard'],['filings','Filings'],['invoices','Invoices']];
  return `<div class="tb-in">
    <a class="tb-logo" href="#/dashboard" aria-label="Blue Sky Compliance Solutions, Dashboard"></a>
    <nav class="tb-nav" aria-label="Main">${items.map(([r,l]) => `<a href="#/${r}"${active===r?' aria-current="page"':''}>${l}</a>`).join('')}</nav>
    <div class="tb-util">
      <button class="tb-badge ${unread?'':'zero'}" type="button" data-act="notif" aria-label="${unread} unread notifications" title="Notifications">${unread}</button>
      <a href="#/settings"${active==='settings'?' aria-current="page"':''}>Settings</a>
      <button type="button" data-act="logout">Logout</button>
    </div>
  </div>${UI.notif ? notifPanel() : ''}`;
}
function notifPanel() {
  const list = db.notifications.filter(n => n.owner === db.session);
  return `<div class="notif-panel"><div class="np-h"><b>Notifications</b>${list.some(n=>!n.read)?'<span class="alink" data-act="readAll">Mark all as read</span>':''}</div>
    <div class="np-list">${list.length ? list.map(n => `<div class="np-item ${n.read?'':'unread'}" data-act="openNotif" data-id="${n.id}"><div>${esc(n.text)}</div><span>${fmtDate(n.date)}</span></div>`).join('') : '<div class="np-empty">You’re all caught up.</div>'}</div></div>`;
}
const footer = (x = 25) => `<div class="footer" style="left:${x}px">Blue Sky Compliance Solutions LLC © 2026 | <span class="link-quiet" data-act="privacy">Privacy Policy</span></div>`;

/* ================= DASHBOARD ================= */
function matchSearch(iss, q) {
  if (!q) return true; q = q.toLowerCase();
  return iss.name.toLowerCase().includes(q) || sponsorOf(iss).name.toLowerCase().includes(q) || iss.investors.some(i => i.name.toLowerCase().includes(q));
}
function dashboard() {
  const sps = mySponsors();
  const all = myIssuers();
  const q = UI.search.trim();
  const onb = all.filter(B.isOnboarding).filter(i => matchSearch(i, q));
  if (UI.open == null) UI.open = new Set(sps.map(s => s.id));
  let main = `<div class="onb-h t-page ${onb.length?'':'off'}">Onboarding in Progress (${onb.length})</div>
    <div class="page-sub t-sub">Issuers you’re setting up, and every filing across your sponsors</div>
    <div class="dash-actions"><input class="search" placeholder="Search Issuer, Investor, sponsor" aria-label="Search" data-live="search" value="${esc(UI.search)}">
      <button class="btn primary" data-act="newSponsor">New Sponsor</button>
      <button class="btn primary" data-act="newIssuer">New Issuer</button></div>`;
  main += '<div class="ocards">';
  onb.slice(0, 3).forEach((iss, k) => {
    const t = B.tasksFor(iss);
    main += `<div class="ocard" data-go="#/issuer/${iss.id}/documents" role="link"><div class="s ell">${esc(sponsorOf(iss).name)}</div><div class="n ell">${issLink(iss, 'documents', esc(iss.name.toUpperCase()))}</div><div class="t">${t.open ? `CURRENT TASKS (${t.open})` : t.upcoming.length ? 'Upload notarized consent' : 'Waiting for BSC to file EDGAR'}</div></div>`;
  });
  if (onb.length > 3) main += `<div class="ocard-more">+${onb.length - 3} more</div>`;
  main += '</div>';
  const fy = onb.length ? 391 : 216,   /* +26 for the subtitle */ listTop = onb.length ? 407 : 231;   /* table toolbar sits level with the "Filings" heading */
  main += `<div class="ptitle t-page" style="left:${sps.length?200:206}px;top:${fy}px">Filings</div>
    <div class="page-sub t-sub" style="left:${sps.length?200:206}px;top:${fy + 34}px">Every issuer by sponsor, with its investors and filing status</div>`;
  if (!sps.length) main += `<div class="empty-msg t-section" data-act="newSponsor" style="top:423px;cursor:pointer">Create a new Sponsor and Issuer</div>`;
  else {
    const groups = sps.map(sp => ({ sp, list: myIssuers(true).filter(i => i.sponsorId === sp.id && matchSearch(i, q)).sort((a, b) => (a.closed ? 1 : 0) - (b.closed ? 1 : 0)) }))
      .filter(g => !q || g.list.length || g.sp.name.toLowerCase().includes(q.toLowerCase()))
      .filter(g => g.list.length || !db.issuers.some(i => i.sponsorId === g.sp.id));
    if (q) groups.forEach(g => { if (g.list.length) UI.open.add(g.sp.id); });
    const closed = myIssuers(true).filter(i => i.closed && matchSearch(i, q));
    main += `<div class="dash-flow" style="padding-top:${listTop - 80}px"><div class="adm-tree">${sponsorTree(groups, q)}</div></div>`;
  }
  return `<div class="app">${header('dashboard')}${main}${footer()}</div>`;
}


/* Dashboard filings list — the admin portal's "Sponsors & Issuers" grouped tree table (rendered at admin size). */
const ADM_PILL = { pastdue: 'red', incomplete: 'orange', duesoon: 'blue', faint: 'outline' };
function admPill(iss, s) {
  const st = iss.filings.filter(f => f.jur !== 'FORMD' && !f.additional && f.status !== 'closed').map(B.filingStatus);
  const n = k => st.filter(x => k.includes(x)).length;
  const past = n(['past_due']), act = n(['pre', 'invoiced', 'due_soon']), pend = n(['paid']);
  const [tone, label] = past ? ['red', `${past} past due`] : act ? ['orange', `${act} need${act === 1 ? 's' : ''} action`]
    : pend ? ['blue', `${pend} pending`] : B.isOnboarding(iss) ? ['outline', 'In setup'] : ['green', 'Filed & current'];
  const tab = B.isOnboarding(iss) ? 'documents' : 'filings';
  return `<a class="fil-link" href="#/issuer/${iss.id}/${tab}" data-go="#/issuer/${iss.id}/${tab}" title="Open ${esc(iss.name)}"><span class="apill ${tone}">${label}</span></a>`;
}
function admStates(iss, s) {
  const flag = j => s.past.includes(j) ? 'red' : (s.inc.includes(j) || s.soon.includes(j)) ? 'orange' : '';   // same colours as the status pills
  const st = [...s.states].sort((a, b) => (flag(b) ? 1 : 0) - (flag(a) ? 1 : 0) || a.localeCompare(b));
  if (!st.length) return '<span class="none">No investors yet</span>';
  const shown = st.length > 6 ? st.slice(0, 5) : st;
  return `<a class="alink" href="#/issuer/${iss.id}/filings" data-go="#/issuer/${iss.id}/filings">${shown.map(j => flag(j) ? `<b class="st-${flag(j)}">${j}</b>` : j).join(', ')}${st.length > 6 ? ` +${st.length - 5} more` : ''}</a>`;
}
const CARET = open => `<svg class="caret${open ? '' : ' shut'}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
function sponsorTree(groups, q) {
  const grp = (key, title, list, count, act) => {
    const open = UI.open.has(key);
    const head = `<tr class="grp" data-act="${act}" data-id="${esc(key)}"><td colspan="4"><div class="grp-in">
      <button class="grp-t" type="button" data-act="${act}" data-id="${esc(key)}" aria-expanded="${open}">${CARET(open)}${esc(title)}</button>
      <span class="grp-count">${count}</span></div></td></tr>`;
    if (!open) return head;
    if (!list.length) return head + `<tr><td colspan="4" class="iss-cell"><span class="none">No issuers yet — use “New Issuer” to add one.</span></td></tr>`;
    return head + list.map(iss => { const s = B.issuerSummary(iss); return `<tr class="iss-row${iss.closed ? ' closed' : ''}"${iss.closed ? ' title="Closed issuer"' : ''}>
      <td class="iss-cell">${issLink(iss)}${B.isOnboarding(iss) ? ' <span class="onb-tag" title="Setup in progress">Onboarding</span>' : ''}</td>
      <td><a class="alink" href="#/issuer/${iss.id}/investors" data-go="#/issuer/${iss.id}/investors">${iss.investors.length} investor${iss.investors.length === 1 ? '' : 's'}</a></td>
      <td>${iss.closed ? '<span class="none">—</span>' : admStates(iss, s)}</td>
      <td class="r fil">${iss.closed ? '<span class="apill ghost">Closed</span>' : admPill(iss, s)}</td></tr>`; }).join('');
  };
  const body = groups.map(g => { const inv = g.list.reduce((n, i) => n + i.investors.length, 0), nc = g.list.filter(i => i.closed).length;
      return grp(g.sp.id, g.sp.name, g.list, `${g.list.length} ${g.list.length === 1 ? 'issuer' : 'issuers'}${nc ? ` (${nc} closed)` : ''} · ${inv} investors`, 'toggleSponsor'); }).join('');
  const all = groups.length && groups.every(g => UI.open.has(g.sp.id));
  return `<div class="tree-bar"><span class="meta">${groups.reduce((n, g) => n + g.list.length, 0)} issuers in ${groups.length} sponsor${groups.length === 1 ? '' : 's'}</span>
      <button class="abtn ghost" type="button" data-act="toggleAllSponsors">${all ? 'Collapse all' : 'Expand all'}</button></div>
    <div class="tbl-card">${groups.length ? `<table>
      <thead><tr><th style="padding-left:20px">Sponsor / Issuer</th><th>Investors</th><th>Investor states</th><th class="r">Filings</th></tr></thead>
      <tbody>${body}</tbody></table>` : `<div class="empty-inline">No sponsors, issuers or investors match “${esc(q)}”.</div>`}</div>`;
}

/* --- sponsor / issuer drawers --- */
/* New Sponsor / New Issuer drawers: a two-column form (labels right, fields filling the rest), like the admin's forms */
const fRow = (label, field, req = true) => `<label class="frow-l">${label}${req ? ' <span class="req">*</span>' : ''}</label><div class="frow-f">${field}</div>`;
function addrBlock(pfx, dim) {
  const f = UI.form, E = UI.ov.err || {};
  const inp = (k, ph, cls = '') => `<input class="in ${cls} ${E[pfx+k]?'bad':''}" data-f="${pfx}${k}" value="${esc(f[pfx+k]||'')}" placeholder="${ph}" ${dim?'disabled':''}>`;
  const d = dim ? ' dis-block' : '';
  return fRow('Phone Number', `<div class="${d}">${inp('ph','')}</div>`)
    + fRow('Mailing Address', `<div class="faddr${d}">${inp('a1','Address 1')}${inp('a2','Address 2')}
        <select class="dsel nat" data-f="${pfx}country" ${dim?'disabled':''}><option>United States</option><option>Canada</option><option>United Kingdom</option></select>
        <div class="fcity">${inp('city','City')}${inp('state','State')}${inp('zip','Zip Code')}</div></div>`);
}
function drawerNewSponsor() {
  const f = UI.form, E = UI.ov.err || {};
  return `<div class="drawer"><div class="dh t-dialog">New Sponsor<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="db"><div class="dform">
      ${fRow('Sponsor Name', `<div class="fwith"><input class="in ${E.ns_name?'bad':''}" data-f="ns_name" value="${esc(f.ns_name||'')}">${info('','The company that sponsors or manages your funds.')}</div>`)}
      ${addrBlock('ns_')}
      ${E._msg ? `<span></span><div class="form-err">${esc(E._msg)}</div>` : ''}
    </div></div>
    <div class="df"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="createSponsor">Create</button></div></div>`;
}
function drawerNewIssuer() {
  const f = UI.form, E = UI.ov.err || {};
  const sps = mySponsors();
  const ex = (f.ni_mode || (sps.length ? 'existing' : 'new')) === 'existing';
  let b = fRow('Issuer Name', `<input class="in ${E.ni_name?'bad':''}" data-f="ni_name" value="${esc(f.ni_name||'')}">`)
    + fRow('Existing Form D', `<select class="dsel nat ${E.ni_formd?'bad':''} ${f.ni_formd?'val':''}" data-f="ni_formd"><option value=""></option>${FORMD_OPTS.map(o=>`<option ${f.ni_formd===o?'selected':''}>${o}</option>`).join('')}</select>`)
    + fRow('Select Sponsor', `<div class="seg"><button class="${ex?'on':''}" data-act="issuerMode" data-v="existing" ${sps.length?'':'disabled'}>Existing</button><button class="${ex?'':'on'}" data-act="issuerMode" data-v="new">New Sponsor</button></div>`)
    + '<div class="fgap"></div><div class="fgap"></div>';
  if (ex) b += fRow('Sponsor Name', `<div class="fwith"><select class="dsel nat val ${E.ni_sponsor?'bad':''}" data-f="ni_sponsor">${sps.map(s=>`<option value="${s.id}" ${f.ni_sponsor===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>${info('','Pick one of your existing sponsors.')}</div>`)
      + addrBlock('nx_', true);
  else b += fRow('Sponsor Name', `<div class="fwith"><input class="in ${E.ns_name?'bad':''}" data-f="ns_name" value="${esc(f.ns_name||'')}">${info('','The company that sponsors or manages this fund.')}</div>`)
      + addrBlock('ns_');
  if (E._msg) b += `<span></span><div class="form-err">${esc(E._msg)}</div>`;
  return `<div class="drawer"><div class="dh t-dialog">New Issuer<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="db"><div class="dform">${b}</div></div>
    <div class="df"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="createIssuer">Create</button></div></div>`;
}

/* ================= FILINGS (map + list) ================= */
const PRI = { past_due: 6, pre: 5, invoiced: 5, due_soon: 4, paid: 3, complete: 2, closed: 1 };
const MAPCOL = { past_due: '#C9302C', pre: '#EEEF00', invoiced: '#EEEF00', due_soon: '#EEEF00', paid: '#FFA000', complete: '#00963E', closed: '#999999' };
const TAGCOL = { ...MAPCOL, pre: '#D9C400', invoiced: '#D9C400', due_soon: '#D9C400' };
const CARDLBL = B.STATUS_LABEL;
// one colour per status (admin palette) and one look for status pills and action buttons
const ST_TONE = { past_due: 'red', pre: 'orange', invoiced: 'orange', due_soon: 'orange', paid: 'blue', complete: 'green', closed: 'ghost' };
const stPill = (s, label) => `<span class="fpill ${ST_TONE[s] || 'outline'}">${esc(label || CARDLBL[s] || s)}</span>`;
const NEEDS_ACTION = s => ['pre', 'past_due', 'due_soon', 'invoiced'].includes(s);
function stAction(iss, s, extra = '') {   // the action for a filing that needs the client: Checkout, or Pay invoice when already invoiced
  if (s === 'invoiced') return `<button class="fbtn teal" type="button" data-act="payFor" data-iss="${iss.id}" ${extra}>Pay invoice</button>`;
  if (['pre', 'past_due', 'due_soon'].includes(s)) return `<button class="fbtn teal" type="button" data-go="#/checkout/${iss.id}/1" ${extra}>Checkout</button>`;
  return '';
}
function filingIssuers() { const q = UI.ff.search.trim(); return myIssuers().filter(i => matchSearch(i, q)); }
const invMatch = (inv) => (!UI.ff.acc || (UI.ff.acc === 'Y') === inv.accredited) && (!UI.ff.inv || (UI.ff.inv === 'new') === inv.isNew);
function jurAgg(issuers) {
  const agg = {};
  issuers.forEach(iss => iss.filings.forEach(f => {
    const s = B.filingStatus(f), cur = agg[f.jur];
    if (!cur || PRI[s] > PRI[cur.s]) agg[f.jur] = { s };
  }));
  return agg;
}
function filingRowDate(f, s) { if (s === 'past_due' || s === 'due_soon') return f.renewalDeadline; if (f.lastFilingDate) return f.lastFilingDate; const h = f.history[f.history.length - 1]; return h ? h.date : ''; }
function filings() {
  const isList = UI.filingsView === 'list';
  const iss = filingIssuers();
  const allStates = [...new Set(iss.flatMap(i => i.filings.map(f => f.jur)))].filter(j => j !== 'FORMD').sort();
  let m = `<div class="ptitle t-page" style="left:200px;top:122px">Required Filings</div>
    <div class="page-sub t-sub" style="left:200px">Every state and Form D filing across your issuers, and what each one needs</div>
    <input class="search abs" style="${at(200,204,280)}" placeholder="Search Issuer, Investor, sponsor" data-live="ff.search" value="${esc(UI.ff.search)}">
    <span class="flabel abs" style="left:491px;top:214px">Filters</span>
    ${dd('ffState', 540, 204, 110, UI.ff.state, 'State', [['', 'All States'], ...allStates.map(c => [c, `${c} — ${sName(c)}`])], v => { UI.ff.state = v; if (v) UI.mapSel = v; })}
    ${dd('ffAcc', 659, 204, 135, UI.ff.acc, 'Accredited', [['', 'Any investor'], ['Y', 'Accredited only'], ['N', 'Non-accredited only']], v => { UI.ff.acc = v; })}
    ${dd('ffInv', 803, 204, 135, UI.ff.inv, 'Investor', [['', 'All investors'], ['new', 'New investors'], ['existing', 'Existing investors']], v => { UI.ff.inv = v; })}
    <div class="view-toggle" role="group" aria-label="View"><button type="button" aria-pressed="${isList}" data-act="view" data-v="list">List View</button><button type="button" aria-pressed="${!isList}" data-act="view" data-v="map">Map View</button></div>`;
  m += isList ? filingsList(iss) : filingsMap(iss);
  return `<div class="app">${header('filings')}${m}${footer()}</div>`;
}
/* Filings map view — same layout as the admin portal's issuer map (real US map, small-state boxes, legend in the map
   area, grey details panel). Rendered at admin px inside a zoomed box, like the dashboard table. */
const US_MAP_URL = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-albers-10m.json';
let US_MAP = null, usMapLoading = false;   // null = not loaded yet, false = failed (fall back to the tile grid)
function loadUsMap() {
  if (US_MAP !== null || usMapLoading) return;
  usMapLoading = true;
  fetch(US_MAP_URL).then(r => { if (!r.ok) throw 0; return r.json(); }).then(topo => {
    const abbr = Object.fromEntries(Object.entries(B.STATES).map(([k, v]) => [v, k]));
    const tf = topo.transform, arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(p => tf ? (x += p[0], y += p[1], [x * tf.scale[0] + tf.translate[0], y * tf.scale[1] + tf.translate[1]]) : p); });
    const ring = ids => { const pts = []; ids.forEach((id, n) => { const a = id < 0 ? arcs[~id].slice().reverse() : arcs[id]; pts.push(...(n ? a.slice(1) : a)); }); return pts; };
    const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); };
    const centroid = r => { let a = 0, cx = 0, cy = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; } return [cx / (3 * a), cy / (3 * a)]; };
    US_MAP = topo.objects.states.geometries.map(g => {
      const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
      const rings = polys.map(p => p.map(ring));
      const d = rings.flat().map(r => 'M' + r.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z').join('');
      const outer = rings.map(p => p[0]).sort((x, y) => area(y) - area(x))[0];
      return { st: abbr[g.properties.name], d, c: outer ? centroid(outer) : [0, 0] };
    }).filter(x => x.st);
  }).catch(() => { US_MAP = false; }).finally(() => { usMapLoading = false; if (parse().name === 'filings' && UI.filingsView !== 'list') render(); });
}
const MAP_SMALL = ['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC'];
const MAP_TONE = { complete: 'm-green', paid: 'm-blue', pre: 'm-orange', invoiced: 'm-orange', due_soon: 'm-orange', past_due: 'm-red', closed: 'm-grey' };
const MAP_FILL = { 'm-green': ['#2E8A48', '#fff'], 'm-blue': ['#1B6FD0', '#fff'], 'm-orange': ['#E08A12', '#fff'], 'm-red': ['#C9302C', '#fff'], 'm-grey': ['#8C939E', '#fff'] };
const MAP_LABEL_NUDGE = { FL: [12, 0], LA: [-8, 0], MI: [10, 14], CA: [-8, 0], ID: [0, 14], KY: [6, 2], HI: [-4, 6], WV: [-3, 4], VA: [8, 2], NY: [6, 0], ME: [0, -4] };
const TILE = { AK:[0,0],ME:[11,0],VT:[10,1],NH:[11,1],WA:[1,2],ID:[2,2],MT:[3,2],ND:[4,2],MN:[5,2],IL:[6,2],WI:[7,2],MI:[8,2],NY:[9,2],RI:[10,2],MA:[11,2],OR:[1,3],NV:[2,3],WY:[3,3],SD:[4,3],IA:[5,3],IN:[6,3],OH:[7,3],PA:[8,3],NJ:[9,3],CT:[10,3],CA:[1,4],UT:[2,4],CO:[3,4],NE:[4,4],MO:[5,4],KY:[6,4],WV:[7,4],VA:[8,4],MD:[9,4],DE:[10,4],AZ:[2,5],NM:[3,5],KS:[4,5],AR:[5,5],TN:[6,5],NC:[7,5],SC:[8,5],DC:[9,5],OK:[4,6],LA:[5,6],MS:[6,6],AL:[7,6],GA:[8,6],HI:[0,7],TX:[4,7],FL:[9,7] };
function filingsMap(issuers) {
  const agg = jurAgg(issuers);
  const sel = UI.mapSel;
  const tone = j => agg[j] ? MAP_TONE[agg[j].s] : '';
  const tip = j => `${j === 'FORMD' ? 'Form D (SEC)' : sName(j)}: ${agg[j] ? CARDLBL[agg[j].s] : 'No filing'}`;
  const box = (j, label) => `<button class="mx ${tone(j)}${j === sel ? ' on' : ''}" type="button" data-act="mapSel" data-v="${j}" aria-pressed="${j === sel}" title="${esc(tip(j))}">${label}</button>`;
  loadUsMap();
  let mapHtml;
  if (US_MAP) {
    const fill = j => MAP_FILL[tone(j)] || ['#F4F4F2', '#5C6476'];
    const shapes = US_MAP.map(m => `<path class="ms" d="${m.d}" fill="${fill(m.st)[0]}" role="button" tabindex="0" data-act="mapSel" data-v="${m.st}" aria-pressed="${m.st === sel}" aria-label="${esc(tip(m.st))}"><title>${esc(tip(m.st))}</title></path>`).join('');
    const selShape = US_MAP.find(m => m.st === sel);
    const labels = US_MAP.filter(m => !MAP_SMALL.includes(m.st)).map(m => { const [dx, dy] = MAP_LABEL_NUDGE[m.st] || [0, 0]; return `<text x="${(m.c[0] + dx).toFixed(1)}" y="${(m.c[1] + dy + 4).toFixed(1)}" fill="${fill(m.st)[1]}">${m.st}</text>`; }).join('');
    mapHtml = `<svg class="us-map" viewBox="0 0 975 610" role="group" aria-label="Filing status by state">${shapes}${selShape ? `<path class="ms-sel" d="${selShape.d}"/>` : ''}<g aria-hidden="true">${labels}</g></svg>`;
  } else if (US_MAP === null) mapHtml = '<div class="map-loading">Loading map…</div>';
  else mapHtml = `<div class="tile-map" role="group" aria-label="Filing status by state">${Object.entries(TILE).map(([j, [c, r]]) => `<button class="mt ${tone(j)}${j === sel ? ' sel' : ''}" style="grid-column:${c + 1};grid-row:${r + 1}" type="button" data-act="mapSel" data-v="${j}" title="${esc(tip(j))}">${j}</button>`).join('')}</div>`;

  // details for the selected jurisdiction
  const rows = []; let invs = [];
  issuers.forEach(iss => {
    iss.filings.filter(f => f.jur === sel).forEach(f => rows.push({ iss, f, s: B.filingStatus(f) }));
    invs = invs.concat(iss.investors.filter(i => (sel === 'FORMD' || i.state === sel) && invMatch(i)));
  });
  rows.sort((a, b) => PRI[b.s] - PRI[a.s]);
  const top = rows[0];
  const firstSale = invs.map(i => i.dateOfSale).sort()[0];
  const amount = invs.reduce((n, i) => n + i.amount, 0);
  const needs = [...new Set(rows.filter(r => ['pre', 'past_due', 'due_soon'].includes(r.s)).map(r => r.iss.id))];
  const unpaid = rows.find(r => r.s === 'invoiced');
  const act = needs.length === 1 ? `<button class="abtn teal" type="button" data-go="#/checkout/${needs[0]}/1">Checkout</button>`
    : needs.length > 1 ? `<button class="abtn teal" type="button" data-act="mapToList">Checkout (${needs.length} issuers)</button>`
    : unpaid ? `<button class="abtn teal" type="button" data-go="#/invoices">Pay invoice</button>` : '';
  const fmt = d => d ? fmtDate(d) : '';
  return `<div class="abs adm-map" style="left:calc(756px / 1.282 - var(--page-w) / 2);top:calc(258px / 1.282)">
    <div class="map-wrap">
      <div class="map-area">
        <div class="map-main">${mapHtml}
          <div class="map-extra">${box('FORMD', 'Form D')}${box('PR', 'Puerto Rico')}${US_MAP ? '' : box('DC', 'Washington DC')}${box('VI', 'US VI')}</div>
          ${US_MAP ? `<div class="map-small">${MAP_SMALL.map(j => box(j, j)).join('')}</div>` : ''}
        </div>
        <div class="map-legend"><span><i class="m-green"></i>Filed &amp; current</span><span><i class="m-blue"></i>Paid, filing pending</span><span><i class="m-orange"></i>Needs action (action required, invoice open, renewal due soon)</span><span><i class="m-red"></i>Past due</span><span><i class="m-grey"></i>Closed</span></div>
      </div>
      <aside class="map-side">
        <h3>${esc(sel === 'FORMD' ? 'Form D (SEC)' : sName(sel))}</h3>
        <dl><dt>Status:</dt><dd>${top ? `<span class="apill ${ST_TONE[top.s]}" style="width:auto;padding:0 8px">${CARDLBL[top.s]}</span>` : 'No filing'}</dd>
          <dt>Date of First Sale:</dt><dd>${firstSale ? fmtDate(firstSale) : 'N/A'}</dd>
          <dt>Investors:</dt><dd>${invs.length ? `<a class="alink" data-act="mapToList">${invs.length} ${invs.length === 1 ? 'investor' : 'investors'}</a>` : '0 investors'}</dd>
          <dt>Amount Sold:</dt><dd>${B.money(amount)}</dd></dl>
        <h4 class="t-strong">Filing History:</h4>
        <table class="hist-t"><thead><tr><th>Issuer / Status</th><th>Date</th><th></th></tr></thead>
          <tbody>${rows.length ? rows.map(r => `<tr><td>${issLink(r.iss)}<div class="sub">${CARDLBL[r.s]}</div></td><td class="mono">${fmt(filingRowDate(r.f, r.s))}</td>
            <td>${r.f.lastFilingDate ? `<button class="ibtn" type="button" data-act="receipt" data-iss="${r.iss.id}" data-fid="${r.f.id}" title="Download receipt" aria-label="Download receipt"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg></button>` : ''}</td></tr>`).join('')
            : '<tr><td colspan="3" class="none">No filings in this jurisdiction</td></tr>'}</tbody></table>
        ${act ? `<div class="map-act">${act}</div>` : ''}
      </aside>
    </div></div>`;
}
function filingsList(issuers) {
  let rows = [];
  issuers.forEach(iss => iss.filings.forEach(f => {
    if (f.status === 'closed' || f.additional) return;
    if (UI.ff.state && f.jur !== UI.ff.state) return;
    const invs = iss.investors.filter(i => i.state === f.jur && invMatch(i));
    if ((UI.ff.acc || UI.ff.inv) && f.jur !== 'FORMD' && !invs.length) return;
    rows.push({ iss, f, s: B.filingStatus(f), n: f.jur === 'FORMD' ? null : invs.length });
  }));
  const k = UI.listSort.key, d = UI.listSort.dir === 'asc' ? 1 : -1;
  const val = r => ({ issuer: r.iss.name, sponsor: sponsorOf(r.iss).name, inv: r.n ?? -1, last: r.f.lastFilingDate || '', renew: r.f.renewalDeadline || '', hist: PRI[r.s] }[k]);
  rows.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * d);
  const sh = (key, t) => `<span data-act="listSort" data-k="${key}" style="cursor:pointer">${t} ${I.sort(UI.listSort.key===key?UI.listSort.dir:'')}</span>`;
  const action = r => NEEDS_ACTION(r.s) ? stAction(r.iss, r.s, `data-j="${r.f.jur}"`) : stPill(r.s);
  return `<div class="tbl flist" style="${at(200,262,1112)}"><table style="table-layout:fixed">
    <colgroup><col style="width:190px"><col style="width:150px"><col style="width:95px"><col style="width:100px"><col style="width:130px"><col style="width:140px"><col style="width:110px"><col></colgroup>
    <tr><th>${sh('issuer','Issuer Name')}</th><th>${sh('sponsor','Sponsor Name')}</th><th>Filing</th><th style="padding-left:30px">${sh('inv','Investors')}</th><th>${sh('last','Last Filing Date')}</th><th>${sh('renew','Renewal Deadline')}</th><th class="c">${sh('hist','History')}</th><th class="c" style="padding-left:16px">Actions</th></tr>
    ${rows.length ? rows.map(r => `<tr><td class="ell">${issLink(r.iss)}</td><td class="ell" title="${esc(sponsorOf(r.iss).name)}">${esc(sponsorOf(r.iss).name)}</td><td>${jurLabel(r.f.jur)}</td>
      <td class="c ${r.n==null?'na':'lnk'}" style="padding-right:6px" ${r.n!=null?`data-go="#/issuer/${r.iss.id}/investors?state=${r.f.jur}"`:''}>${r.n ?? 'na'}</td>
      <td class="c ${r.f.lastFilingDate?'':'na'}" style="${r.f.lastFilingDate?'color:var(--slate)':''}">${r.f.lastFilingDate ? fmtDate(r.f.lastFilingDate) : 'na'}</td>
      <td class="c ${r.f.renewalDeadline?'':'na'}" style="${r.f.renewalDeadline?`color:${r.s==='past_due'?'#C9302C':'#495A8B'}`:''}">${r.f.renewalDeadline ? fmtDate(r.f.renewalDeadline) : 'na'}</td>
      <td class="c">${r.f.prefiled && !r.n ? `<button class="fbtn danger" type="button" data-act="cancelPrefile" data-iss="${r.iss.id}" data-fid="${r.f.id}">Cancel pre-filing</button>` : `<span class="lnk" data-act="pastFilings" data-iss="${r.iss.id}" data-fid="${r.f.id}">Past Filings</span>`}</td>
      <td class="c" style="padding-left:16px">${action(r)}</td></tr>`).join('')
    : '<tr><td class="t-label" colspan="8" style="text-align:center">No filings match your filters.</td></tr>'}
  </table></div><div style="height:${262 + 40 + 50 * Math.max(rows.length, 1) + 80}px"></div>`;
}

/* ================= ISSUER PAGE ================= */
function issuerPage(id, tab) {
  const iss = issuer(id);
  if (!iss || !mySponsors().some(s => s.id === iss.sponsorId)) { setTimeout(() => go('#/dashboard')); return ''; }
  const docs = tab === 'documents';
  const setup = B.isOnboarding(iss);   // the Current Tasks slide-out shows for as long as the issuer is onboarding (incl. waiting on BSC)
  const side = setup && !UI.tasksCollapsed;
  const tabs = [['filings','Filings'],['investors','Investor List'],['documents','Documents'],['access','Access']];
  // Pinned issuer header (admin-portal layout) — rendered outside the scaled frame into #ihead.
  UI.ihead = `<div class="ih-in"><div class="ih-head"><div>
      <div class="ih-crumb t-sub">${esc(sponsorOf(iss).name)}</div>
      <h1 class="ih-title t-page"><a class="ih-back" href="#/dashboard" aria-label="Back to dashboard"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></a><span>${esc(iss.name)}</span>${iss.closed?'<span class="ih-pill">Closed</span>':''}</h1>
    </div></div>
    <div class="ih-tabs" role="tablist">${tabs.map(([k,l]) => `<button type="button" role="tab" class="itab" aria-selected="${tab===k}" data-go="#/issuer/${iss.id}/${k}">${l}</button>`).join('')}</div></div>`;
  const content = tab === 'filings' ? issuerFilings(iss) : tab === 'investors' ? issuerInvestors(iss) : tab === 'access' ? issuerAccess(iss) : issuerDocuments(iss);
  return `<div class="app">${header('filings')}
    <div class="fund-top"></div>
    <div class="fund-content tab-${tab}" style="min-height:735px">${content}</div>
    ${(UI.dock = side ? tasksSidebar(iss) : setup ? `<div class="collapse-h shut" data-act="collapseTasks" title="Show tasks"><span style="transform:scaleX(-1);display:inline-flex">${I.chevL(18,'#A4ACC5')}</span></div>` : '', '')}
    ${footer()}</div>`;
}
function tasksSidebar(iss) {
  const t = B.tasksFor(iss);
  let y = 71;
  const html = t.current.map(k => { const h = `<div class="task ${k.alert?'alert':k.done?'done':''}" style="top:${y}px" ${!k.done?`data-act="task" data-k="${k.key}" role="button"`:''} title="${esc(k.note||'')}">${esc(k.label)}${k.alert?'<span class="info">i</span>':''}</div>`; y += 42; return h; }).join('');
  const upY = y + 18;
  const anim = UI.tasksAnim === 'in' ? ' slide-in' : '';
  return `<div class="tasks${anim}">
    <h5 class="t-group" style="top:35px">CURRENT TASKS (${t.open})</h5>${html}
    <div class="up-h t-group" style="top:${upY}px"><span style="margin:3px 2px 0 0">${I.triDsm}</span>UPCOMING TASKS</div>
    ${t.upcoming.map((k, i) => `<div class="task up" style="top:${upY + 38 + i*42}px" title="Available after you sign the EDGAR & NASAA consent">${esc(k.label)}</div>`).join('')}
    ${!t.upcoming.length ? `<div class="abs t-muted" style="left:42px;top:${upY+40}px;width:250px;line-height:18px">${t.open ? 'No upcoming tasks.' : iss.edgar==='pending'?'All set — BSC is filing your EDGAR Form ID. We’ll notify you when it’s done.':'No upcoming tasks.'}</div>` : ''}
  </div>
  <div class="collapse-h${anim}" data-act="collapseTasks" title="Hide tasks">${I.chevL(18,'#A4ACC5')}</div>`;
}
/* --- Filings tab --- */
function splitFilings(iss) {
  const invStates = new Set(iss.investors.map(i => i.state));
  const cur = [], addl = [];
  iss.filings.forEach(f => {
    const isAddl = f.additional || f.status === 'closed' || (f.jur !== 'FORMD' && !invStates.has(f.jur) && !f.prefiled && f.status !== 'pre');
    (isAddl ? addl : cur).push(f);
  });
  cur.sort((a, b) => (a.jur === 'FORMD' ? -1 : b.jur === 'FORMD' ? 1 : a.jur.localeCompare(b.jur)));
  return { cur, addl };
}
function issuerFilings(iss) {
  const { cur, addl } = splitFilings(iss);
  const cnt = j => iss.investors.filter(i => i.state === j).length;
  const status = (f) => { const s = iss.closed ? 'closed' : B.filingStatus(f);
    const tip = s === 'past_due' ? `title="Past due — renewal was due ${fmtDate(f.renewalDeadline)}"` : s === 'due_soon' ? `title="Renewal due ${fmtDate(f.renewalDeadline)}"` : '';
    return NEEDS_ACTION(s) ? stAction(iss, s, `data-j="${f.jur}" ${tip}`) : stPill(s); };
  const shut = UI.cfShut || (UI.cfShut = { cur: false, addl: false });   // collapsed sections (▼ / ▶ toggles)
  const tblH = 38 + 50 * Math.max(cur.length, 1);
  const ay = shut.cur ? 52 + 34 + 43 : 108 + tblH + 43;
  const addlF = addl.filter(f => !UI.addl || (UI.addl === 'closed') === (f.status === 'closed'));
  const tog = (k, t) => `<span class="cf-tog ${shut[k]?'shut':''}" role="button" tabindex="0" aria-expanded="${!shut[k]}" data-act="cfToggle" data-k="${k}">${I.triD}<span>${t}</span></span>`;
  return `
    <div class="cf-head t-section" style="left:243px;top:52px">${tog('cur','Current Filings')}${info('','Filings required for states where this issuer currently has investors, plus Form D with the SEC.')}</div>
    <div class="abs" style="left:600px;top:50px;width:641px;display:flex;justify-content:flex-end;gap:11px">
      <button class="btn ghost" data-act="exportMenu">Export</button>
      <button class="btn primary" data-act="prefileOpen" ${iss.closed?'disabled':''}>New Pre-File</button></div>
    ${UI.menu === 'export' ? `<div class="menu" style="left:932px;top:97px;width:175px"><div data-act="exportFilings" data-v="copy">Copy to Clipboard</div><div data-act="exportFilings" data-v="csv">Save as .csv</div><div data-act="exportFilings" data-v="print">Print</div></div>` : ''}
    ${shut.cur ? '' : `<div class="tbl" style="${at(241,108,1000)}"><table>
      <colgroup><col style="width:155px"><col style="width:208px"><col style="width:94px"><col style="width:206px"><col style="width:188px"><col></colgroup>
      <tr><th>Filing (${cur.length})</th><th class="c">Investors (${iss.investors.length})</th><th class="c">Last Filing Date</th><th class="c">Renewal Deadline</th><th class="c">History</th><th class="c">Status</th></tr>
      ${cur.length ? cur.map(f => { const n = f.jur === 'FORMD' ? null : cnt(f.jur); const s = B.filingStatus(f);
        return `<tr><td>${jurLabel(f.jur)}${f.prefiled && !n ? ' ' + info('sm', 'Pre-filed: no investors in this state yet.') : ''}</td>
        <td class="c ${n?'lnk':'na'}" ${n?`data-go="#/issuer/${iss.id}/investors?state=${f.jur}"`:''}>${n || '--'}</td>
        <td class="c ${f.lastFilingDate?'':'na'}">${f.lastFilingDate ? fmtDate(f.lastFilingDate) : '--'}</td>
        <td class="c ${f.renewalDeadline?'':'na'}" style="${s==='past_due'?'color:var(--red)':''}">${f.renewalDeadline ? fmtDate(f.renewalDeadline) : '--'}</td>
        <td class="c">${f.prefiled && !n && s === 'pre' ? `<button class="fbtn danger" type="button" data-act="cancelPrefile" data-iss="${iss.id}" data-fid="${f.id}">Cancel pre-filing</button>` : `<span class="lnk" data-act="pastFilings" data-iss="${iss.id}" data-fid="${f.id}">Past Filings</span>`}</td>
        <td class="c">${status(f)}</td></tr>`; }).join('')
      : '<tr><td class="t-label" colspan="6" style="text-align:center">No current filings.</td></tr>'}
    </table></div>`}
    <div class="cf-head t-section" style="left:243px;top:${ay}px">${tog('addl','Additional Filings')}${info('','States with no current investors: closed offerings and filings still in progress.')}</div>
    <span class="flabel abs" style="left:993px;top:${ay+4}px">Filters</span>
    ${dd('addl', 1042, ay - 6, 199, UI.addl, 'Closed States', [['', 'All States'], ['closed', 'Closed States'], ['open', 'Open States']], v => { UI.addl = v; })}
    ${shut.addl ? '' : `<div class="tbl" style="${at(241, ay + 56, 1000)}"><table>
      <colgroup><col style="width:145px"><col style="width:120px"><col style="width:130px"><col style="width:170px"><col style="width:225px"><col></colgroup>
      <tr><th>Filing</th><th class="c">Investors</th><th class="c">Last Filing Date</th><th class="c">Renewal Deadline</th><th class="c">History</th><th class="c">Status</th></tr>
      ${addlF.length ? addlF.map(f => `<tr><td>${jurLabel(f.jur)}</td><td class="c na">0</td><td class="c na">${f.lastFilingDate ? `<span class="t-body">${fmtDate(f.lastFilingDate)}</span>` : '--'}</td><td class="c na">--</td><td class="c"><span class="lnk" data-act="pastFilings" data-iss="${iss.id}" data-fid="${f.id}">Past Filings</span></td>
        <td style="padding-left:22px"><span class="lnk" data-act="pastFilings" data-iss="${iss.id}" data-fid="${f.id}">${f.status === 'closed' ? `Closed (${fmtDate(f.closedOn)})` : B.STATUS_LABEL[B.filingStatus(f)]}</span>${f.status==='closed'?' '+info('sm','No new investors can be added in this state. Renewals are not required.'):''}</td></tr>`).join('')
      : '<tr><td class="t-label" colspan="6" style="text-align:center">No additional filings.</td></tr>'}
    </table></div>`}
    <div style="height:${shut.addl ? ay + 34 + 70 : ay + 56 + 38 + 50 * Math.max(addlF.length, 1) + 70}px"></div>`;
}
/* --- Investor List tab (also reused by checkout step 1) --- */
function invEditRow(xs, err, f) {
  const sel = (key, x, w, opts, ph = '') => [`<select class="mini sel2 nat ${err[key]?'err':''}" data-f="${key}" style="width:${w}px"><option value="">${ph}</option>${opts.map(o=>`<option value="${o[0]}" ${f[key]===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>`, x, 'top:5px'];
  return { h: 50, cls: 'edit', ty: 6, cells: [
    [`<input class="mini ${err.ie_name?'err':''}" data-f="ie_name" style="width:${xs.w[0]}px" placeholder="Full Name" value="${esc(f.ie_name||'')}">`, xs.x[0], 'top:5px'],
    sel('ie_state', xs.x[1], xs.w[1], stateOptions().map(c => [c, c])),
    [`<input class="mini ${err.ie_date?'err':''}" data-f="ie_date" type="date" style="width:${xs.w[2]}px" value="${esc(f.ie_date||'')}">`, xs.x[2], 'top:5px'],
    [`<input class="mini ${err.ie_amount?'err':''}" data-f="ie_amount" inputmode="decimal" style="width:${xs.w[3]}px" placeholder="Amount" value="${esc(f.ie_amount||'')}">`, xs.x[3], 'top:5px'],
    sel('ie_acc', xs.x[4], xs.w[4], [['Y','Y'],['N','N']], 'Y/N'), sel('ie_new', xs.x[5], xs.w[5], [['Y','Y'],['N','N']], 'Y/N'),
    [`<span style="cursor:pointer" data-act="saveInv" title="Save investor">${I.check}</span>`, xs.x[6], 'top:14px'],
    [`<span style="cursor:pointer" data-act="cancelInv" title="Discard changes">${I.trash('#9A9A9A')}</span>`, xs.x[6] + 40, 'top:15px']] };
}
function investorRows(iss, list, cols) {
  const rows = [];
  list.forEach(r => {
    if (UI.editInv === r.id) { rows.push(invEditRow(cols.edit, UI.invErr, UI.form)); return; }
    const tall = r.name.length > 20;
    rows.push({ h: tall ? 80 : 50, ty: 12, cells: [[esc(r.name), cols.v[0], tall ? 'line-height:32px;top:8px;white-space:normal;width:180px' : ''], [r.state, cols.v[1]], [fmtDate(r.dateOfSale), cols.v[2]], [B.money(r.amount), cols.v[3]],
      [r.accredited ? '<span class="yes">Y</span>' : '<span class="no">N</span>', cols.v[4]], [r.isNew ? '<span class="yes">Y</span>' : (cols.redN ? '<span class="no">N</span>' : 'N'), cols.v[5]],
      [`<span data-act="editInv" data-id="${r.id}" style="cursor:pointer" title="Edit">${I.pencil}</span>`, cols.v[6], 'top:13px'],
      [`<span data-act="delInv" data-id="${r.id}" style="cursor:pointer" title="Delete">${I.trash()}</span>`, cols.v[7], 'top:13px']] });
  });
  if (UI.editInv === 'new') rows.push(invEditRow(cols.edit, UI.invErr, UI.form));
  return rows;
}
function filteredInvestors(iss) {
  const q = UI.invQ; let list = iss.investors.filter(i => (!q.search || i.name.toLowerCase().includes(q.search.toLowerCase())) && (!q.state || i.state === q.state) && (!q.acc || (q.acc === 'Y') === i.accredited) && (!q.newinv || (q.newinv === 'Y') === i.isNew));
  const k = UI.invSort.key, d = UI.invSort.dir === 'asc' ? 1 : -1;
  if (k) list = [...list].sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d);
  return list;
}
const INV_COLS = { v: [12, 209, 325, 509, 727, 852, 931, 973], edit: { x: [12, 212, 312, 512, 712, 837, 922], w: [176, 76, 176, 176, 101, 101] } };
function issuerInvestors(iss) {
  const list = filteredInvestors(iss);
  const sh = (k, t, x) => [`<span data-act="invSort" data-k="${k}" style="cursor:pointer">${t} ${I.sort(UI.invSort.key===k?UI.invSort.dir:'')}</span>`, x];
  const head = [sh('name','Investor',12), sh('state','State',203), sh('dateOfSale','Date of Sale',331), sh('amount','Amount',544), ['Accredited',710], ['New Investor',828]];
  let rows = investorRows(iss, list, INV_COLS);
  if (!rows.length) rows = [{ h: 78, cells: [[iss.investors.length ? 'No investors match your filters' : 'Add New Investors', 0, 'width:998px;text-align:center;font-style:italic;color:var(--muted)']] }];
  const tblH = rows.reduce((n, r) => n + (r.h || 50), 0) + 38;
  const states = [...new Set(iss.investors.map(i => i.state))].sort();
  return `
    <div class="cf-head t-section" style="left:241px;top:73px"><span>All Investors (${iss.investors.length})</span>${info('','Everyone who has purchased in this offering. Notice filings are based on each investor’s state.')}</div>
    <div class="abs" style="left:1041px;top:70px;display:flex;gap:11px"><button class="btn ${iss.investors.length?'navy':'gray'} ghost" ${iss.investors.length?'':'disabled'} data-act="downloadInv">Download</button><button class="btn primary" data-act="uploadOpen">Upload</button></div>
    <input class="search abs" style="${at(241,128,280)}" placeholder="Search Investor" data-live="invQ.search" value="${esc(UI.invQ.search)}">
    <span class="flabel abs" style="left:532px;top:138px">Filters</span>
    ${dd('iqState', 581, 128, 110, UI.invQ.state, 'State', [['', 'All States'], ...states.map(c => [c, c])], v => { UI.invQ.state = v; })}
    ${dd('iqAcc', 700, 128, 135, UI.invQ.acc, 'Accredited', [['', 'Any'], ['Y', 'Accredited'], ['N', 'Non-accredited']], v => { UI.invQ.acc = v; })}
    ${dd('iqNew', 844, 128, 135, UI.invQ.newinv, 'New Invs.', [['', 'Any'], ['Y', 'New only'], ['N', 'Existing only']], v => { UI.invQ.newinv = v; })}
    ${agrid(241, 186, 1000, head, rows)}
    <button class="btn abs primary" style="left:241px;top:${186 + tblH + 16}px;box-shadow:0 2px 8px rgba(27,144,246,.25)" data-act="addInv" ${UI.editInv?'disabled':''}>New Investor</button>
    <div style="height:${186 + tblH + 90}px"></div>`;
}
/* --- Documents tab --- */
function docTable(top, rows, emptyHtml, x = 425) {
  const cols = `<span style="left:11px;top:8px">Date</span><span style="left:374px;top:8px">Username</span><span style="left:574px;top:8px">Email</span>`;
  const body = rows.length ? rows.map(r => `<div class="tr"><span style="left:11px;top:13px" class="link-u" ${r.act||''}>${esc(r.date)}</span><span style="left:374px;top:13px">${esc(r.by)}</span><span style="left:574px;top:13px">${esc(r.email)}</span><span style="left:935px;top:12px;cursor:pointer" ${r.dl||''} title="Download">${I.tray}</span></div>`).join('')
    : `<div class="inc">${emptyHtml}</div>`;
  return `<div class="doc-tbl" style="top:${top}px;left:${x}px"><div class="th">${cols}</div>${body}</div>`;
}
function issuerDocuments(iss) {
  const vers = iss.formDVersions.slice().reverse();
  const locked = iss.filings.some(f => f.jur === 'FORMD' && f.status === 'paid');
  const btn1 = !vers.length ? `<button class="btn primary" data-act="openQ">Complete</button>`
    : locked ? `<span class="fpill blue" title="Form D is paid and being filed — editing is locked">Paid, filing pending</span>`
    : `<button class="btn primary" data-act="openQ">Edit</button>`;
  const rows1 = vers.map((v, k) => ({ date: fmtStamp(v.date) + (k === 0 && locked ? ' - Pending' : ''), by: v.by, email: v.email, act: 'data-act="openQ"', dl: `data-act="dlFormD" data-i="${iss.formDVersions.length - 1 - k}"` }));
  const t1H = 38 + (rows1.length ? 50 * rows1.length : 48);
  const sep = 144 + t1H + 19;
  const c = iss.consent;
  const btn2 = c.status === 'none' ? `<button class="btn primary" data-act="task" data-k="consent">Acknowledge &amp; Complete</button>`
    : c.status === 'acknowledged' ? `<button class="btn primary" data-act="uploadNotarized">Upload Notarized</button>`
    : c.status === 'rejected' ? `<button class="btn danger" data-act="uploadNotarized">Re-Upload Notarized</button>`
    : `<span class="fpill ${c.status==='approved'?'green':'ghost'}">${c.status === 'approved' ? 'Approved' : 'Under review'}</span>`;
  const rows2 = c.uploadedAt ? [{ date: fmtStamp(c.uploadedAt.length > 10 ? c.uploadedAt : c.uploadedAt + 'T12:00:00'), by: c.uploadedBy || `${me().firstName} ${me().lastName}`, email: c.uploadedEmail || me().email, dl: `data-act="dlNotarized"` }] : [];
  const empty2 = c.status === 'acknowledged' ? `Acknowledge, waiting for upload. <a data-act="dlConsent">Download Form</a>`
    : c.status === 'rejected' ? `<span class="t-error">Rejected — ${esc(c.rejectReason || 'please re-upload')}.</span>&nbsp;<a data-act="dlConsent">Download Form</a>`
    : c.status === 'approved' ? 'Approved' : 'Incomplete';
  return `
    <div class="docsec" style="top:52px"><div class="h t-section">Form D Questionnaire</div><div class="act">${btn1}</div>
      <div class="vh">Version History</div></div>
    ${docTable(144, rows1, 'Incomplete')}
    <div class="sec-line" style="top:${sep}px"></div>
    <div class="docsec" style="top:${sep+22}px;left:425px;width:1007px"><div class="h t-section">Form ID &amp; LPOA</div><div class="act">${btn2}</div></div>
    ${docTable(sep + 78, rows2, empty2)}
    <input type="file" id="notarizedFile" accept=".pdf,.png,.jpg" hidden>
    <div style="height:${sep + 78 + 110}px"></div>`;
}
/* --- Access tab (not in the design — follows the same table style) --- */
function issuerAccess(iss) {
  if (!iss.access) { iss.access = [{ name: `${me().firstName} ${me().lastName}`, email: me().email, role: 'Owner', status: 'Active' }, ...(iss.sponsorId === 'sp1' || iss.sponsorId === 'sp2' ? [{ name: 'Jamie Chen', email: 'jamie.chen@ahasponsor.example', role: 'Editor', status: 'Active' }] : [])]; commit(); }
  const f = UI.form, E = UI.ov.err || {};
  const rows = iss.access.map((a, k) => ({ h: 50, ty: 12, cells: [[esc(a.name), 12], [esc(a.email), 262], [a.role, 602], [a.status === 'Invited' ? '<i class="t-muted">Invited</i>' : a.status, 742], a.role === 'Owner' ? ['', 0] : [`<span style="cursor:pointer" data-act="removeAccess" data-i="${k}" title="Remove access">${I.trash()}</span>`, 965, 'top:13px']] }));
  const tblH = 38 + 50 * rows.length;
  return `<div class="cf-head t-section" style="left:241px;top:73px"><span>Issuer Access (${iss.access.length})</span>${info('','People who can view and manage this issuer’s filings.')}</div>
    ${agrid(241, 128, 1000, [['Name',12],['Email',262],['Role',602],['Status',742]], rows)}
    <div class="abs t-group" style="left:241px;top:${128 + tblH + 30}px">Invite someone</div>
    <input class="search abs ${E.ac_email?'bad':''}" style="${at(241, 128 + tblH + 64, 340)};font-style:normal" placeholder="name@company.com" data-f="ac_email" value="${esc(f.ac_email||'')}" type="email">
    <select class="sel abs nat val" data-f="ac_role" style="${at(591, 128 + tblH + 64, 150)};font-style:normal"><option ${f.ac_role!=='Viewer'?'selected':''}>Editor</option><option ${f.ac_role==='Viewer'?'selected':''}>Viewer</option></select>
    <button class="btn abs primary" style="left:751px;top:${128 + tblH + 64}px" data-act="invite" data-iss="${iss.id}">Invite</button>
    <div style="height:${128 + tblH + 160}px"></div>`;
}

/* ================= OVERLAYS (issuer) ================= */
function drawerConsent(iss) {
  const on = UI.ov.scrolled;
  return `<div class="drawer"><div class="dh t-dialog">EDGAR &amp; NASAA EFD - Auth &amp; Consent<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="db legal" id="consentBody" style="padding:30px 70px 40px 70px">
      <p style="margin:0 0 32px;text-indent:22px">In connection with the offering of interests in <b>${esc(iss.name)}</b> (the "Issuer"), the Issuer hereby grants to the Blue Sky Compliance Solutions LLC and its principals, partners, associates, employees and agents (individually or collectively "Blue Sky Compliance") including Andrew Kalt and Janie Ivester permission and a limited power of attorney, on the Issuer's behalf to: (i) create an account for the Issuer with the Electronic Data Gathering, Analysis and Retrieval ("EDGAR") online filing system of the U.S. Securities and Exchange Commission (the "SEC"), (ii) obtain all necessary EDGAR access codes and passwords for the Issuer, (iii) obtain a Central Index Key ("CIK") number for the Issuer if necessary; (iv) make, review, and amend filings in the EDGAR system for the Issuer; (v) make, review, and amend filings in the Electronic Filing Depository ("EFD") maintained by the North American Securities Administrators Association ("NASAA"); (vi) access and review the Issuer's EDGAR and NASAA EFD account from time to time as necessary; and (vii) do all things incidental and necessary to accomplish the foregoing.</p>
      <p style="margin:0 0 32px;text-indent:26px">The Issuer agrees that a duly authorized officer, member or director of the Issuer has reviewed, approved, and granted this EDGAR and NASAA EFD Consent and Authorization including the limited power of attorney granted hereby. The Issuer understands and agrees that Blue Sky Compliance will not submit any filings to EDGAR or the NASAA EFD system until Blue Sky Compliance has confirmed the execution of this EDGAR and NASAA EFD Consent and Authorization.</p>
      <div class="t-label" style="line-height:20px;padding-bottom:6px;border-bottom:1px solid #BDBDBD;margin-top:-6px">To be completed Applicant in front of Notary</div>
      <div class="t-label" style="line-height:32px;margin-top:20px">Name: (Authorized individual’s name)<br>Title: (Authorized individual’s title)</div>
      <div class="t-label" style="line-height:32px;margin-top:10px">Signature:<br>Date:</div>
      <div class="t-label" style="line-height:20px;padding-bottom:6px;border-bottom:1px solid #BDBDBD;margin-top:36px">To be completed by Notary</div>
      <div class="t-label" style="line-height:32px;margin-top:20px">Notary Signature:<br>Date:<br>Notary Seal:</div>
      <div style="height:45px"></div>
    </div>
    <div class="df">${on?'':'<span class="df-hint">Scroll to the end to continue</span>'}<button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" ${on?'':'disabled'} data-act="acceptConsent">Accept &amp; Download to Notarize</button></div></div>`;
}
function modalInstructions() {
  return `<div class="modal" style="left:459px;top:253px;width:648px">
    <div class="mh t-dialog">Instructions<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <ol class="t-body" style="margin:0;padding:22px 56px 18px 55px;line-height:32px">
      <li style="margin-bottom:5px">Print the download EDGAR &amp; NASAA EFD Consent form.</li>
      <li style="margin-bottom:5px">Complete the form with the authorized individual’s name and title in the physical presence of a notary public (online &amp; remote notaries are permitted).</li>
      <li style="margin-bottom:5px">Ensure notary completes the lower part of the form along with their official seal.</li>
      <li>Scan &amp; upload the notarized document as a PDF to the BSC portal.</li></ol>
    <div class="mf" style="height:69px;padding-bottom:0"><button class="btn ghost" data-act="closeOverlay">Close</button></div></div>`;
}
const FORMID_FIELDS = [['name','Name of Issuer',30,'filled',true],['formd','Existing Form D',78,'sel'],['address','Address',126,'area'],['phone','Phone Number',226],['taxId','Tax ID',274],['dba','DBA Name',322,'',true],['foreign','Foreign Name',370],['stateInc','State of Incorporation',418],['fye','Fiscal Year-end (MM/DD)',466],['contact','Primary Contact Name',514],['contactTitle','Primary Contact Title',562],['standing','Current Standing in State of Org',610,'sel2'],['single','Issuer a single-member entity with a sole<br>equity owner and manager/officer?',658,'sel3']];
const FORMID_REQ = ['formd','address','phone','taxId','stateInc','fye','contact','contactTitle','standing','single'];
function drawerFormId(iss) {
  const f = UI.form, E = UI.ov.err || {};
  const opts = { sel: FORMD_OPTS, sel2: ['Good Standing','Not in Good Standing','Not Yet Formed'], sel3: ['Yes','No'] };
  // same two-column form as New Sponsor / New Issuer; the (i) sits beside its label, centred on the line
  const label = (k, l, inf) => `<span class="lbl-txt">${inf ? `<span class="info" title="${k==='name'?'Taken from the issuer record.':'Any other name the issuer does business under.'}">i</span>` : ''}<span>${l.replace('<br>', ' ')}${FORMID_REQ.includes(k) ? '&nbsp;<span class="req">*</span>' : ''}</span></span>`;
  const rows = FORMID_FIELDS.map(([k, l, , kind, inf]) => {
    const field = kind === 'filled' ? `<input class="in" value="${esc(iss.name)}" readonly>`
      : opts[kind] ? `<select class="dsel nat val ${E['fi_'+k]?'bad':''}" data-f="fi_${k}"><option value=""></option>${opts[kind].map(o=>`<option ${f['fi_'+k]===o?'selected':''}>${o}</option>`).join('')}</select>`
      : kind === 'area' ? `<textarea class="in ${E['fi_'+k]?'bad':''}" data-f="fi_${k}" rows="3">${esc(f['fi_'+k]||'')}</textarea>`
      : `<input class="in ${E['fi_'+k]?'bad':''}" data-f="fi_${k}" value="${esc(f['fi_'+k]||'')}">`;
    return fRow(label(k, l, inf), field, false);   // asterisk is inside the label text so it never wraps on its own
  }).join('');
  return `<div class="drawer"><div class="dh t-dialog">Complete Form ID Information<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="db"><div class="dform">${rows}${E._msg ? `<span></span><div class="form-err">${esc(E._msg)}</div>` : ''}</div></div>
    <div class="df"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="saveFormId">Save</button></div></div>`;
}
function drawer506d(iss) {
  const f = UI.form, E = UI.ov.err || {};
  const qs = ['No covered person has been convicted, within ten years, of any felony or misdemeanor in connection with the purchase or sale of any security.',
    'No covered person is subject to any order, judgment or decree restraining them from engaging in conduct in connection with the sale of securities.',
    'No covered person is subject to a final order of a state securities regulator, the SEC, or any other regulator described in Rule 506(d)(1).'];
  return `<div class="drawer"><div class="dh t-dialog">Rule 506(d) Certification<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="db legal" style="padding:30px 70px 40px">
      <p style="margin:0 0 24px">On behalf of <b>${esc(iss.name)}</b>, I certify that, to the best of my knowledge after reasonable inquiry, none of the issuer’s covered persons (directors, executive officers, general partners, managing members, 20% beneficial owners and promoters) is subject to a “bad actor” disqualification under Rule 506(d) of Regulation D.</p>
      ${qs.map((q, k) => `<label class="cert-q ${E['c'+k]?'bad':''}"><input type="checkbox" data-f="c506_${k}" ${f['c506_'+k]?'checked':''}><span>${q}</span></label>`).join('')}
      <div class="cert-sign"><label>Signature <span class="req">*</span></label><input class="in2 ${E.sig?'bad':''}" data-f="c506_sig" value="${esc(f.c506_sig||'')}" placeholder="Type your full name">
        <label>Title <span class="req">*</span></label><input class="in2 ${E.title?'bad':''}" data-f="c506_title" value="${esc(f.c506_title ?? me().title ?? '')}"></div>
      ${E._msg ? `<div class="t-error" style="margin-top:14px">${esc(E._msg)}</div>` : ''}
    </div>
    <div class="df"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" style="box-shadow:none" data-act="sign506d">Sign</button></div></div>`;
}
function modalPrefile(iss) {
  const chosen = UI.ov.states || [];
  const existing = new Set(iss.filings.filter(f => f.status !== 'closed').map(f => f.jur));
  const avail = stateOptions().filter(c => !existing.has(c) && !chosen.includes(c));
  const chips = chosen.map((s, i) => `<span class="abs chip" style="left:${28 + (i%5)*85}px;top:${145 + Math.floor(i/5)*44}px">${s}<span class="chip-x" data-act="prefileRemove" data-v="${s}" title="Remove ${s}" role="button" aria-label="Remove ${s}">${I.trash('currentColor')}</span></span>`).join('');
  const h = 329 + Math.max(0, Math.ceil(chosen.length/5) - 1) * 44;
  return `<div class="modal" style="top:327px;height:${h}px">
    <div class="mh t-dialog">New Pre-File<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <span class="abs t-body" style="left:28px;top:90px">Choose the states to Pre-file:</span>
    ${dd('prefile', 273, 82, 221, '', 'State', [['ALL', 'All States'], ...avail.map(c => [c, sName(c)])], v => { if (v === 'ALL') { UI.ov.states = [...chosen, ...avail]; UI.ov.hl = null; } else { UI.ov.states = [...chosen, v]; UI.ov.hl = v; } })}
    ${chips}
    ${!chosen.length ? '<span class="abs t-label" style="left:28px;top:152px">Pre-filing lets you file in a state before your first investor there.</span>' : ''}
    <div class="mf abs" style="left:0;right:0;top:${h-84}px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="createPrefile" ${chosen.length?'':'disabled'}>Create</button></div></div>`;
}
function modalUpload() {
  return `<div class="modal" style="top:327px;height:329px">
    <div class="mh t-dialog">Upload Investor List<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <span class="abs t-body" style="left:28px;top:88px">We support the following formats:</span>
    <label class="abs upl" style="${at(28,129,481,38)}"><span class="fn ${UI.ov.fileName?'has':''}">${esc(UI.ov.fileName || '.vcf, .csv, .xls, xlsx, .txt, .pst')}</span><span class="br">browse</span><input type="file" id="invFile" accept=".csv,.txt,.vcf,.xls,.xlsx,.pst" hidden></label>
    <span class="abs ${UI.ov.err?'t-error':'t-muted'}" style="left:28px;top:180px;width:470px;line-height:19px">${esc(UI.ov.err || 'Columns: Name, State, Date of Sale (YYYY-MM-DD), Amount, Accredited (Y/N), New Investor (Y/N).')} ${UI.ov.err?'':'<a class="link-plain" data-act="dlTemplate">Download template</a>'}</span>
    <div class="mf abs" style="left:0;right:0;top:245px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="doUpload" ${UI.ov.parsed?'':'disabled'}>Upload</button></div></div>`;
}
function modalDelete(iss) {
  const inv = iss.investors.find(i => i.id === UI.ov.id); if (!inv) return '';
  return `<div class="modal" style="top:292px;height:398px">
    <div class="mh t-dialog"><span class="ell">Delete ${esc(inv.name)}</span><span class="x" data-act="closeOverlay">${I.x}</span></div>
    <p class="abs t-body" style="left:28px;top:84px;width:470px;margin:0;line-height:32px">You have chosen to delete an investor ('${esc(inv.name)}'). Note well that, you should not delete an investor just because they withdrew or redeemed their interest. An investor that withdraws or redeems should still be counted among the subscribers for an issuer's state and federal securities law notice filings. Having read the above, are you absolutely sure you want to delete this investor?</p>
    <div class="mf abs" style="left:0;right:0;top:328px;height:70px;padding-bottom:4px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn danger" data-act="confirmDelInv">Delete</button></div></div>`;
}
function modalPastFilings(iss, f) {
  const hist = f.history.slice().reverse();
  return `<div class="modal" style="left:406px;top:220px;width:700px">
    <div class="mh t-dialog"><span class="ell">Past Filings — ${esc(f.jur === 'FORMD' ? 'Form D (SEC)' : sName(f.jur))}</span><span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="t-body" style="padding:18px 28px 6px">${issLink(iss)} · Current status: <b>${B.STATUS_LABEL[B.filingStatus(f)]}</b>${f.renewalDeadline?` · Renewal deadline ${fmtDate(f.renewalDeadline)}`:''}</div>
    <div class="pf-box" style="margin:10px 28px 20px">
      <div class="pf-row th"><span>Date</span><span>Activity</span><span>Status</span><span></span></div>
      ${hist.length ? hist.map(h => `<div class="pf-row"><span>${fmtDate(h.date)}</span><span>${esc(h.text)}</span><span>${esc(h.status)}</span><span>${h.status==='Filing Complete'?`<span style="cursor:pointer" data-act="receipt" data-iss="${iss.id}" data-fid="${f.id}" title="Download receipt">${I.dl}</span>`:''}</span></div>`).join('')
        : '<div class="pf-row"><i class="t-label" style="grid-column:1/-1">No filings submitted yet.</i></div>'}
    </div>
    <div class="mf" style="height:69px"><button class="btn ghost" data-act="closeOverlay">Close</button></div></div>`;
}
function modalConfirm(title, body, okLabel, okAct) {
  return `<div class="modal" style="top:330px;height:280px">
    <div class="mh t-dialog">${esc(title)}<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <p class="abs t-body" style="left:28px;top:84px;width:470px;margin:0;line-height:30px">${body}</p>
    <div class="mf abs" style="left:0;right:0;top:200px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn danger" data-act="${okAct}">${okLabel}</button></div></div>`;
}

/* ---- Form D questionnaire ---- */
const QNAV = ['Issuer’s Identity','Place of Business &amp; Contact','Related Persons','Industry Group','Issuer Size','Exemptions &amp; Exclusions','Filing Type','Duration of Offering','Securities Offered','Business Combination','Minimum Investment','Sales Compensation','Offering &amp; Sales Amounts','Investors','Commissions &amp; Finders’ Fees','Use of Proceeds'];
const ENTITY = ['Corporation','Limited Partnership','Limited Liability Company','General Partnership','Business Trust','Other'];
const INDUSTRY = ['Hedge Fund','Private Equity Fund','Venture Capital Fund','Other Investment Fund','Real Estate','Commercial Banking','Insurance','Technology','Health Care','Energy','Other'];
const SIZES = ['Decline to Disclose','No Revenues / Aggregate Net Asset Value','$1 - $5,000,000','$5,000,001 - $25,000,000','$25,000,001 - $50,000,000','$50,000,001 - $100,000,000','Over $100,000,000','Not Applicable'];
const SECURITIES = ['Equity','Debt','Pooled Investment Fund Interests','Tenant-in-Common Securities','Mineral Property Securities','Option, Warrant or Other Right to Acquire Another Security','Other'];
const COL1 = ['Rule 506(b)','Rule 506(c)','Rule 504(b)(1) (not (i), (ii) or (iii))','Rule 504 (b)(1)(i)','Rule 504 (b)(1)(ii)','Rule 504 (b)(1)(iii)','Securities Act Section 4(a)(5)'];
const blank = v => v === '' || v == null;
function qDone(d) {
  return [!!(d.issuerName && d.jurisdiction && d.entityType && d.yearOfInc), !!(d.addr1 && d.city && d.state && d.zip && d.phone), (d.related||[]).some(r => r.first && r.last), !!d.industry, !!d.issuerSize,
    (d.exemptions||[]).length > 0, !!(d.filingType && (d.firstSaleDate || d.firstSaleYetToOccur)), !!d.moreThanYear, (d.securities||[]).length > 0, !!d.businessCombination,
    !blank(d.minInvestment), !!(d.salesCompNone || d.salesRecipient), !!((d.totalOffering || d.totalOfferingIndef) && !blank(d.totalSold)), !!(d.nonAccredited && !blank(d.investorsSoFar)), !blank(d.commissions) && !blank(d.finders), !blank(d.proceedsToInsiders)];
}
function qDefaults(iss) {
  const sp = sponsorOf(iss);
  return { issuerName: iss.name, jurisdiction: 'Delaware', entityType: '', yearOfInc: '', incYear: '', previousNames: '',
    addr1: sp.address.a1, addr2: sp.address.a2, city: sp.address.city, state: sp.address.state, zip: sp.address.zip, phone: sp.phone,
    related: [{ first: me().firstName, last: me().lastName, roles: ['Executive Officer'] }], industry: '', registered40: 'No', issuerSize: '',
    exemptions: [], icaSections: [], filingType: 'New Notice', firstSaleDate: '', firstSaleYetToOccur: !iss.investors.length, moreThanYear: '', securities: [], businessCombination: '',
    minInvestment: '', salesCompNone: true, salesRecipient: '', salesCrd: '', totalOffering: '', totalOfferingIndef: false, totalSold: '', remainingIndef: false, clarification: '',
    nonAccredited: '', investorsSoFar: '', commissions: '', finders: '', proceedsToInsiders: '', proceedsClar: '' };
}
function questionnaire(iss) {
  const d = UI.ov.q;
  const done = qDone(d);
  const last = iss.formDVersions[iss.formDVersions.length - 1];
  const meta = last ? `Last Changes ${fmtStamp(last.date)} - by ${esc(last.by)}` : 'Not saved yet';
  const nav = QNAV.map((t, i) => { const n = i + 1; const cls = UI.ov.cur === n ? 'cur' : !done[i] ? 'warn' : ''; return `<div class="${cls} ${done[i]?'bold':''}" data-act="qjump" data-v="${n}" title="${done[i]?'Complete':'Needs an answer'}"><b>${n}.</b><span>${t}</span></div>`; }).join('');
  const v = (k) => esc(d[k] ?? '');
  const txt = (k, w = 240, ph = '') => `<input class="qin" data-f="q.${k}" value="${v(k)}" style="width:${w}px" placeholder="${ph}">`;
  const money = (k, w = 160) => `<span class="qmoney"><span>$</span><input class="qin" data-f="q.${k}" value="${v(k)}" style="width:${w}px" inputmode="decimal" placeholder="USD"></span>`;
  const sel = (k, opts, w = 300) => `<select class="qin nat" data-f="q.${k}" style="width:${w}px"><option value=""></option>${opts.map(o => `<option ${d[k]===o?'selected':''}>${o}</option>`).join('')}</select>`;
  const radios = (k, opts, col = false) => `<div class="qradios ${col?'col':''}">${opts.map(o => `<label><input type="radio" name="q_${k}" data-f="q.${k}" value="${esc(o)}" ${d[k]===o?'checked':''}> ${o}</label>`).join('')}</div>`;
  const cbs = (k, opts) => `<div class="qradios col">${opts.map(o => `<label><input type="checkbox" data-f="q.${k}" data-val="${esc(o)}" ${(d[k]||[]).includes(o)?'checked':''}> ${o}</label>`).join('')}</div>`;
  const row = (label, ctl) => `<div class="qrow"><div class="qlab2">${label}</div><div>${ctl}</div></div>`;
  const sec = (n, body) => `<section class="qsec" id="qs${n}"><h3 class="t-section">${n}.&nbsp; ${QNAV[n-1]}</h3>${body}</section>`;
  const invTotal = iss.investors.reduce((n, i) => n + i.amount, 0);
  const nonAcc = iss.investors.filter(i => !i.accredited).length;
  const S1 = sec(1, row('Name of Issuer:', txt('issuerName', 420)) + row('Jurisdiction of Incorporation:', sel('jurisdiction', ['Delaware', ...Object.values(B.STATES).filter(s => s !== 'Delaware')])) + row('Entity Type:', sel('entityType', ENTITY))
    + row('Year of Incorporation:', radios('yearOfInc', ['Over Five Years Ago','Within Last Five Years','Yet to Be Formed'], true) + (d.yearOfInc === 'Within Last Five Years' ? `<div style="margin-top:8px">${txt('incYear', 100, 'YYYY')}</div>` : '')) + row('Previous Names:', txt('previousNames', 420, 'None')));
  const S2 = sec(2, row('Street Address 1:', txt('addr1', 420)) + row('Street Address 2:', txt('addr2', 420)) + row('City:', txt('city', 240)) + row('State / Zip:', `${sel('state', Object.keys(B.STATES), 110)} ${txt('zip', 120)}`) + row('Phone Number:', txt('phone', 240)));
  const S3 = sec(3, `<div class="qrel">${(d.related||[]).map((r, k) => `<div class="qrel-row"><input class="qin" data-f="q.related.${k}.first" value="${esc(r.first)}" placeholder="First name" style="width:150px"><input class="qin" data-f="q.related.${k}.last" value="${esc(r.last)}" placeholder="Last name" style="width:150px">
      ${['Executive Officer','Director','Promoter'].map(role => `<label><input type="checkbox" data-f="q.related.${k}.roles" data-val="${role}" ${(r.roles||[]).includes(role)?'checked':''}> ${role}</label>`).join('')}
      <span data-act="qRelDel" data-i="${k}" style="cursor:pointer" title="Remove">${I.trash('#9A9A9A')}</span></div>`).join('')}
      <button class="btn primary" style="margin-top:6px" data-act="qRelAdd">Add Related Person</button></div>`);
  const S4 = sec(4, row('Industry Group:', sel('industry', INDUSTRY)) + row('Registered under the Investment Company Act of 1940?', radios('registered40', ['Yes','No'])));
  const S5 = sec(5, row('Aggregate Net Asset Value Range:', radios('issuerSize', SIZES, true)));
  const S6 = sec(6, `<div style="position:relative;height:270px">
      ${COL1.map((t,k)=>`<label class="cb abs" style="left:103px;top:${8+k*33}px"><input type="checkbox" data-f="q.exemptions" data-val="${esc(t)}" ${(d.exemptions||[]).includes(t)?'checked':''}> ${t}</label>`).join('')}
      <div class="abs t-muted" style="left:405px;top:-4px;line-height:22px">Investment Company Act Section<br>3(c):</div>
      ${[1,2,3,4,5,6,7].map((n,k)=>`<label class="cb abs" style="left:405px;top:${60+k*33}px"><input type="checkbox" data-f="q.icaSections" data-val="Section 3(c)(${n})" ${(d.icaSections||[]).includes(`Section 3(c)(${n})`)?'checked':''}> Section 3(c)(${n})</label>`).join('')}
      ${[9,10,11,12,13,14].map((n,k)=>`<label class="cb abs" style="left:708px;top:${39+k*33}px"><input type="checkbox" data-f="q.icaSections" data-val="Section 3(c)(${n})" ${(d.icaSections||[]).includes(`Section 3(c)(${n})`)?'checked':''}> Section 3(c)(${n})</label>`).join('')}
    </div>`);
  const S7 = `<section class="qsec abs-sec" id="qs7" style="height:470px">
    <div class="qsec-t t-section" style="left:38px;top:22px">7.&nbsp; Filing Type <span class="info" style="vertical-align:3px;margin-left:2px" title="Choose Amendment if you are correcting or updating a Form D already on file.">i</span></div>
    <label class="abs t-body" style="left:55px;top:78px;display:flex;align-items:center;gap:9px"><input type="radio" name="q_ft" data-f="q.filingType" value="New Notice" ${d.filingType==='New Notice'?'checked':''} style="width:17px;height:17px">New Notice</label>
    <div class="abs t-body t-strong" style="left:88px;top:127px">OR</div>
    <label class="abs t-body" style="left:55px;top:174px;display:flex;align-items:center;gap:9px"><input type="radio" name="q_ft" data-f="q.filingType" value="Amendment" ${d.filingType==='Amendment'?'checked':''} style="width:17px;height:17px">Amendment</label>
    <div class="abs" style="left:56px;top:226px;width:1000px;border-top:1px dashed #D6D6D6"></div>
    <div class="abs t-body t-strong" style="left:56px;top:264px;line-height:26px">Date of First Sale in this<br>Offering:</div>
    <input type="date" class="abs qdate" data-f="q.firstSaleDate" value="${v('firstSaleDate')}" style="${at(308,254,249,47)}">
    <div class="abs t-body t-strong" style="left:88px;top:350px">OR</div>
    <label class="abs t-body" style="left:55px;top:397px;display:flex;align-items:center;gap:9px"><input type="checkbox" data-f="q.firstSaleYetToOccur" ${d.firstSaleYetToOccur?'checked':''} style="width:17px;height:17px">First Sale Yet to Occur</label>
  </section>`;
  const S8 = `<section class="qsec abs-sec" id="qs8" style="height:190px;border-top:0">
    <div class="abs" style="left:78px;top:0;width:905px;height:1px;background:#E0E0E0"></div>
    <div class="qsec-t t-section" style="left:86px;top:21px">8.&nbsp; Duration of Offering</div>
    <div class="abs t-body t-strong" style="left:133px;top:76px;line-height:23px">Does the Issuer intend this offering<br>to last more than one year?</div>
    <label class="abs t-body" style="left:446px;top:70px;display:flex;align-items:center;gap:8px"><input type="radio" name="q_du" data-f="q.moreThanYear" value="Yes" ${d.moreThanYear==='Yes'?'checked':''}>Yes</label>
    <label class="abs t-body" style="left:446px;top:111px;display:flex;align-items:center;gap:8px"><input type="radio" name="q_du" data-f="q.moreThanYear" value="No" ${d.moreThanYear==='No'?'checked':''}>No</label>
  </section>`;
  const S9 = sec(9, row('Types of Securities Offered:', cbs('securities', SECURITIES)));
  const S10 = sec(10, row('Is this offering being made in connection with a business combination transaction, such as a merger, acquisition or exchange offer?', radios('businessCombination', ['Yes','No'])));
  const S11 = sec(11, row('Minimum investment accepted from any outside investor:', money('minInvestment')));
  const S12 = sec(12, row('Sales Compensation:', `<label class="qcheck"><input type="checkbox" data-f="q.salesCompNone" ${d.salesCompNone?'checked':''}> No sales compensation paid in this offering</label>`)
    + (d.salesCompNone ? '' : row('Recipient:', txt('salesRecipient', 300, 'Broker-dealer name')) + row('CRD Number:', txt('salesCrd', 160))));
  const remaining = d.totalOffering !== '' && d.totalSold !== '' && !isNaN(d.totalOffering - d.totalSold) ? (Number(d.totalOffering) - Number(d.totalSold)).toLocaleString() : '';
  const S13 = `<section class="qsec abs-sec" id="qs13" style="height:520px">
    <div class="qsec-t t-section" style="left:38px;top:20px">13.&nbsp; Offering &amp; Sales Amount</div>
    <div class="qlab" style="left:41px;top:85px">(a) Total Offering Amount:<br><span style="margin-left:24px" title="The total amount of securities offered, or check Indefinite.">${I.q}</span></div>
    <span class="abs qmoney2" style="${at(300,77,120,42)}"><input data-f="q.totalOffering" value="${v('totalOffering')}" placeholder="$ USD" inputmode="decimal"></span><div class="qlab" style="left:455px;top:85px">OR</div>
    <label class="abs t-body t-strong" style="left:507px;top:86px;display:flex;align-items:center;gap:7px"><input type="checkbox" data-f="q.totalOfferingIndef" ${d.totalOfferingIndef?'checked':''}>Indefinite</label>
    <div class="qlab" style="left:41px;top:167px">(b) Total Amount Sold: <span style="margin-left:18px" title="Sold to date, including amounts from investors in all states.">${I.q}</span></div>
    <span class="abs qmoney2" style="${at(300,158,120,42)}"><input data-f="q.totalSold" value="${v('totalSold')}" placeholder="0" inputmode="decimal"></span>
    <div class="qlab" style="left:41px;top:228px">(c) Total Remaining to be<br>Sold<br>(Subtract (a) from (b)): <span style="margin-left:18px" title="Calculated from (a) and (b).">${I.q}</span></div>
    <span class="abs qmoney2" style="${at(300,220,120,42)}"><input value="${remaining}" placeholder="$ USD" readonly></span><div class="qlab" style="left:455px;top:228px">OR</div>
    <label class="abs t-body t-strong" style="left:507px;top:229px;display:flex;align-items:center;gap:7px"><input type="checkbox" data-f="q.remainingIndef" ${d.remainingIndef?'checked':''}>Indefinite</label>
    <div class="qlab" style="left:41px;top:333px">Clarification of Response (if<br>necessary):</div>
    <textarea class="abs" data-f="q.clarification" style="${at(300,324,223,145)};border:1px solid #D6D6D6;border-radius:3px;background:#F6F6F6;padding:8px;">${v('clarification')}</textarea>
    <div class="side-note" style="${at(690,84,300)}">Based on named investors on your <a data-act="qToInvestors">investor list</a>. Does not replace 13(b); redemptions and distributions do not reduce amount sold per SEC instructions.<b>Suggested total amount sold (sum of investor amounts)</b><span class="t-num" style="display:block;margin-top:6px">${B.money(invTotal)}</span><a data-act="qUseSuggest" data-k="totalSold" data-v="${invTotal}">Use this amount</a></div>
  </section>`;
  const S14 = `<section class="qsec abs-sec" id="qs14" style="height:330px">
    <div class="qsec-t t-section" style="left:38px;top:22px">14.&nbsp; Investors</div>
    <div class="qlab" style="left:41px;top:87px">Have you accepted or will you<br>potentially accept purchasers that<br>are not accredited investors?</div>
    <select class="abs nat qsel" data-f="q.nonAccredited" style="${at(350,86,119,42)}"><option value=""></option><option ${d.nonAccredited==='Yes'?'selected':''}>Yes</option><option ${d.nonAccredited==='No'?'selected':''}>No</option></select>
    <div class="qlab" style="left:41px;top:183px">Total number of investors who<br>already have invested in the<br>offering?</div>
    <span class="abs qmoney2" style="${at(350,183,67,42)}"><input data-f="q.investorsSoFar" value="${v('investorsSoFar')}" inputmode="numeric"></span>
    <div class="side-note" style="${at(690,78,300)}">Based on named investors on your <a data-act="qToInvestors">investor list</a>.<b>Non-accredited purchasers (suggested Yes / No)</b><span style="display:flex;align-items:baseline;gap:14px;margin-top:4px"><span class="t-num">${nonAcc ? 'Yes' : 'No'}</span><span class="t-body">(${nonAcc} non-accredited on list)</span></span><b style="margin-top:4px">Suggested total number of investors</b><span class="t-num" style="display:block;margin-top:4px">${iss.investors.length}</span><a data-act="qUseSuggest" data-k="investorsSoFar" data-v="${iss.investors.length}">Use this number</a></div>
  </section>`;
  const S15 = sec(15, row('Sales Commissions:', money('commissions')) + row('Finders’ Fees:', money('finders')));
  const S16 = sec(16, row('Amount of gross proceeds used for payments to executive officers, directors or promoters:', money('proceedsToInsiders')) + row('Clarification of Response (if necessary):', `<textarea class="qin" data-f="q.proceedsClar" style="width:420px;height:90px;padding-top:8px">${v('proceedsClar')}</textarea>`));
  return `<div class="qpanel">
    <div class="qh"><span class="t t-dialog">Form D Questionnaire</span><span class="m">${meta}</span><span class="r"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="saveQ">Save</button></span></div>
    <div class="qnav">${nav}</div>
    <div class="qbody" id="qbody">${S1}${S2}${S3}${S4}${S5}${S6}${S7}${S8}${S9}${S10}${S11}${S12}${S13}${S14}${S15}${S16}<div style="height:420px"></div></div></div>`;
}

/* ================= CHECKOUT ================= */
function eligible(iss) { return iss.filings.filter(f => !f.additional && ['pre','past_due','due_soon'].includes(B.filingStatus(f))); }
function coState(iss) {
  if (!UI.co[iss.id]) UI.co[iss.id] = { confirmed: false, reached: 1, include: new Set(eligible(iss).map(f => f.id)), method: 'card' };
  return UI.co[iss.id];
}
function coFees(iss) {
  const c = coState(iss);
  const sel = eligible(iss).filter(f => c.include.has(f.id));
  const lines = sel.filter(f => f.jur !== 'FORMD').map(f => [`${f.jur} Filing`, B.FEES[f.jur] || 250]);
  const efd = lines.length ? B.EFD_FEE : 0;
  const sub = lines.reduce((n, l) => n + l[1], 0) + efd;
  return { sel, lines, efd, sub };
}
function checkout(id, step) {
  const iss = issuer(id);
  if (!iss || !mySponsors().some(s => s.id === iss.sponsorId)) { setTimeout(() => go('#/dashboard')); return ''; }
  const c = coState(iss);
  step = Math.min(Math.max(1, step), c.reached);
  const steps = ['Confirm Investor List','Confirm Filings','Confirm Form D Fields','Payment'];
  const doneUpTo = step === 1 ? (c.confirmed ? 1 : 0) : step - 1;
  const nav = steps.map((t, i) => { const n = i + 1; const cls = n <= doneUpTo ? 'done' : n === step ? 'cur' : ''; return `<div class="${cls} ${n > c.reached ? 'locked' : ''}" ${n <= c.reached ? `data-go="#/checkout/${id}/${n}"` : ''}><b>${n}.</b> ${t}</div>`; }).join('');
  const fees = coFees(iss);
  let main = '';
  if (step === 1) {
    const counts = {}; iss.investors.forEach(i => counts[i.state] = (counts[i.state] || 0) + 1);
    const stats = [[iss.investors.length, 'Total'], ...Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s, n]) => [n, s])];
    const cols = { v: [12, 258, 405, 579, 797, 922, 1001, 1043], edit: { x: [12, 226, 356, 536, 782, 897, 990], w: [190, 106, 156, 222, 91, 91] } };
    let rows = investorRows(iss, iss.investors, cols);
    if (!rows.length) rows = [{ h: 78, cells: [['No investors yet — add the people who invested in this offering.', 0, 'width:1078px;text-align:center;font-style:italic;color:var(--muted)']] }];
    const tblH = rows.reduce((n, r) => n + (r.h || 50), 0) + 38;
    main = `<div class="h t-section">1. Confirm Investor List${c.confirmed?' - <b class="t-body">Confirmed</b>':''}</div>
      <div class="acts">${c.confirmed?`<button class="btn primary" data-act="coNext" data-v="2">Next</button>`
        :`<button class="btn primary" data-act="coConfirm" ${UI.editInv?'disabled':''}>Confirm</button>`}</div>
      ${stats.map(([n, l], k) => `<div class="stat" style="left:${56 + 116 * k}px"><b>${n}</b><span>${l}</span></div>`).join('')}
      ${agrid(56, 190, 1080, [['Investor',12],['State',258],['Date of Sale',419],['Amount',624],['Accredited',790],['New Investor',908]], rows)}
      <button class="btn abs primary" style="left:56px;top:${190 + tblH + 16}px;box-shadow:0 2px 8px rgba(27,144,246,.25)" data-act="addInv" ${UI.editInv?'disabled':''}>Add Investor</button>
      <div style="height:${190 + tblH + 90}px"></div>`;
  }
  if (step === 2) {
    const el = eligible(iss);
    const rows = el.map(f => { const invs = iss.investors.filter(i => f.jur === 'FORMD' || i.state === f.jur); const pre = !invs.length;
      const amt = invs.reduce((n, i) => n + i.amount, 0), first = invs.map(i => i.dateOfSale).sort()[0];
      return { h: 50, ty: 12, cells: [[`<span class="cbx ${c.include.has(f.id)?'on':''}" data-act="coToggle" data-id="${f.id}" role="checkbox" aria-checked="${c.include.has(f.id)}"></span>`,11,'top:13px'],[jurShort(f.jur),56],[f.lastFilingDate?'Renewal':'Initial',337],['',470,'top:0;bottom:0;width:1px;background:#C9C9C9'],
        [pre?'pre-filing':B.money(amt),pre?536:505],[pre?'pre-filing':String(invs.length),pre?740:765],[pre?'pre-filing':fmtDate(first),pre?943:928]] }; });
    const nb = 92 + 38 + 50 * Math.max(rows.length, 1);
    main = `<div class="h" style="top:21px">2. Confirm Filings</div>
      <div class="acts" style="top:14px"><button class="btn ghost" data-go="#/checkout/${id}/1">Back</button><button class="btn primary" data-act="coNext" data-v="3" ${fees.sel.length?'':'disabled'}>Confirm</button></div>
      ${rows.length ? agrid(56, 92, 1080, [['Include In Checkout',12],['Initial / Renewal',310],['Total Amount Sold',520],['# of Investors',730],['Date of First Sale',919]], rows)
        : '<div class="abs t-label" style="left:56px;top:110px">Nothing to check out — every filing for this issuer is current.</div>'}
      <div class="notebox" style="top:${nb + 98}px">** The values above are aggregated from the values you provided on your Investor List. If there appears to be an error, please go back to the previous Checkout step and make corrections to the Investor List, before resuming the checkout process. **</div>
      <div class="notebox" style="top:${nb + 192}px">** Please note that renewal and amendment obligations apply to open offerings. For an offering that is closed to new and additional subscriptions, renewal and amendment filings generally are not required, although you should confirm your specific renewal obligations with your legal counsel. **</div>`;
  }
  let ffRows = 0;
  if (step === 3) {
    const d = iss.formD;
    const money = x => blank(x) ? '' : B.money(x);
    const F = d ? [['CIK', iss.cik || ''],['Jurisdiction of Incorporation', d.jurisdiction],['Entity Type', d.entityType],['Previous names', d.previousNames],['Year of Incorporation', d.yearOfInc],['Year of incorporation details', d.incYear],['Address (Place of Business)', d.addr1],['',''],['Address2', d.addr2],['City (Place of Business)', d.city],['State (Place of Business)', d.state],['Zip Code (Place of Business)', d.zip],['Phone #', d.phone],['',''],
      ['Related person last name', (d.related||[]).map(r => r.last).join(', ')],['Related person first name', (d.related||[]).map(r => r.first).join(', ')],['',''],['Industry Group', d.industry],['Registered 40s act', d.registered40],['Federal Exemptions &amp; Exclusions', [...(d.exemptions||[]), ...(d.icaSections||[])].join(', ')],['',''],
      ['Type of Filing', d.filingType],['Date of First Sale', d.firstSaleYetToOccur ? 'First Sale Yet to Occur' : (d.firstSaleDate ? fmtDate(d.firstSaleDate) : '')],['More than one year', d.moreThanYear],['Securities Offered', (d.securities||[]).join(', ')],['Business Combination', d.businessCombination],['Minimum Investment', money(d.minInvestment)],
      ['Total Offering Amount', d.totalOfferingIndef ? 'Indefinite' : money(d.totalOffering)],['Total Amount Sold', money(d.totalSold)],['Non-accredited investors', d.nonAccredited],['Number of investors', d.investorsSoFar],['Sales Commissions', money(d.commissions)],['Finders’ Fees', money(d.finders)]] : [];
    ffRows = F.length;
    main = `<div class="h" style="top:21px">3. Confirm Form D Fields</div>
      <div class="acts" style="top:14px"><button class="btn ghost" data-go="#/checkout/${id}/2">Back</button><button class="btn primary" data-act="openQ" data-co="1">Edit</button><button class="btn primary" data-act="coNext" data-v="4" ${d?'':'disabled'}>Confirm</button></div>
      ${d ? `<div class="ff" style="min-height:${F.length*32+60}px"><div class="th"><span class="abs" style="right:750px;top:7px">Form D Field</span><span class="abs" style="left:348px;top:7px">Form D Responses</span></div>
        <div style="height:1px"></div>${F.map(([k,v])=>`<div class="row"><i>${k}</i><span class="ell" style="max-width:720px" title="${esc(v)}">${esc(v)}</span></div>`).join('')}</div>`
      : `<div class="abs t-body" style="left:56px;top:110px">The Form D questionnaire hasn’t been completed yet. <span class="link-plain" data-act="openQ" data-co="1">Complete it now</span>.</div>`}`;
  }
  if (step === 4) {
    const pm = [['card','Credit / Debit Card <b>(a 2.75% processing fee will be added for credit or debit payments)</b>'],['ach','ACH transfer initiated <b>by Stripe</b>'],['wire','ACH or wire transfer <b>that you initiate</b>'],['coin','Stablecoin <b>(a 1.5% processing fee will be added for stablecoin payments)</b> <span class="info" style="margin-left:6px" data-act="tip">i</span>']];
    const pf = c.method === 'card' ? 0.0275 : c.method === 'coin' ? 0.015 : 0;
    main = `<div class="h t-section">4. Payment</div>
      <div class="acts" style="top:13px"><button class="btn ghost" data-go="#/checkout/${id}/3">Back</button><button class="btn pay" data-act="payNow">Generate Invoice &amp; Pay</button></div>
      <div class="paybox"><b>Blue Sky Compliance uses Stripe</b> for payment processing. After you select your payment method below, Stripe will generate an invoice. We will provide a link to pay the invoice both through an email and through our portal.<br><b>Once your payment is processed, we will begin your filing.</b><br><b>Note: Bank/ ACH payments can take up to 7 business days to process. Wire transfers and credit card payments process faster.</b></div>
      <div class="abs t-muted" style="left:66px;top:277px">Choose your payment method:</div>
      <div class="pm" style="top:309px">${pm.map(([k,t])=>`<label><input type="radio" name="pm" value="${k}" ${c.method===k?'checked':''} data-act="pm"><span>${t}</span></label>`).join('')}</div>
      <div class="tip" style="left:712px;top:396px;${UI.showTip?'':'display:none'}" id="tip">Stripe currently supports the following stablecoin payments (USDC on Ethereum, Solana, Polygon, and Base, USDP on Ethereum and Solana, or USDG on Ethereum). A 1.5% processing fee will be added to stablecoin payments.</div>
      <div class="abs t-muted" style="left:66px;top:470px">${pf ? `Processing fee: <b>${B.money(fees.sub * pf)}</b> · Invoice total: <b>${B.money(fees.sub * (1 + pf))}</b> · charged right away` : `Invoice total: <b>${B.money(fees.sub)}</b> · Stripe will email payment instructions.`}</div>`;
  }
  // Checkout is a large slide-out from the right over the issuer's Filings page (see render()).
  return `<div class="co-drawer" role="dialog" aria-label="Checkout for ${esc(iss.name)}">
    <div class="co-dh"><div class="co-title t-dialog">Checkout for ${issLink(iss)}</div>
      <button class="co-x" type="button" data-act="closeCheckout" aria-label="Close checkout">${I.x}</button></div>
    <div class="co-body">
    <div class="co-side"><div class="co-steps">${nav}</div>
      <div class="fees"><div class="fees-h">Fees</div>${fees.lines.map(l => `<div class="r"><span>${l[0]}</span><span>${B.money(l[1])}</span></div>`).join('')}
        ${fees.efd ? `<div class="r"><span>EFD System Fee <span class="info" style="margin-left:4px;vertical-align:-4px" title="NASAA Electronic Filing Depository system fee.">i</span></span><span>${B.money(fees.efd)}</span></div>` : ''}
        ${fees.sel.some(f => f.jur === 'FORMD') && !fees.lines.length ? `<div class="r"><span>Form D (SEC)</span><span>$0.00</span></div>` : ''}
        <div class="tot"><span>Total</span><span>${B.money(fees.sub)}</span></div></div></div>
    <div class="co-main"><div class="co-in" style="min-height:${step===3?Math.max(819, ffRows*32+200):819}px">${main}</div></div></div></div>`;
}

/* ================= INVOICES ================= */
function invoiceRows() {
  const f = UI.invF, q = f.search.toLowerCase(), now = new Date();
  let list = db.invoices.filter(i => i.owner === db.session).map(i => ({ ...i, iss: issuer(i.issuerId) })).filter(i => i.iss);
  list = list.filter(i => (!q || i.iss.name.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))
    && (!f.date || (now - new Date(i.date)) / 864e5 <= Number(f.date))
    && (!f.price || (f.price === 'lt1' ? i.amount < 1000 : f.price === '1to5' ? i.amount >= 1000 && i.amount <= 5000 : i.amount > 5000))
    && (!f.type || (f.type === 'formd' ? i.filings.includes('FORMD') : i.filings.some(j => j !== 'FORMD'))));
  const k = UI.invSort2.key, d = UI.invSort2.dir === 'asc' ? 1 : -1;
  const val = i => ({ date: i.date, amount: i.amount, issuer: i.iss.name, status: i.status }[k]);
  list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * d);
  if (f.group === 'issuer') list.sort((a, b) => a.iss.name.localeCompare(b.iss.name));
  if (f.group === 'status') list.sort((a, b) => b.status.localeCompare(a.status));
  return list;
}
const filingText = i => `(${i.filings.length}) ${i.filings.slice(0, 3).map(jurShort).join(', ')}${i.filings.length > 3 ? ' ...' : ''}`;
function invoices() {
  const list = invoiceRows();
  const any = db.invoices.some(i => i.owner === db.session);
  const anySel = list.some(i => UI.invSel.has(i.id));
  const f = UI.invF;
  // Same filter bar and table as Filings ▸ List View: search first, then "Filters", shared .tbl table, 50px rows.
  let m = `<div class="ptitle t-page" style="left:200px;top:122px">All Invoices</div>
    <div class="page-sub t-sub" style="left:200px">Invoices for your filings — pay open ones and download receipts</div>
    <input class="search abs" style="${at(200,204,280)}" placeholder="Search issuer or invoice #" data-live="invF.search" value="${esc(f.search)}">
    <span class="flabel abs" style="left:491px;top:214px">Filters</span>
    ${dd('ifDate', 540, 204, 140, f.date, 'Date Range', [['', 'All time'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months']], v => { f.date = v; })}
    ${dd('ifPrice', 689, 204, 140, f.price, 'Price Range', [['', 'Any amount'], ['lt1', 'Under $1,000'], ['1to5', '$1,000 – $5,000'], ['gt5', 'Over $5,000']], v => { f.price = v; })}
    ${dd('ifType', 838, 204, 135, f.type, 'Filing Type', [['', 'Any filing'], ['formd', 'Includes Form D'], ['state', 'State filings']], v => { f.type = v; })}
    <span class="flabel abs" style="left:1016px;top:214px">Group By</span>
    ${dd('ifGroup', 1101, 204, 165, f.group, 'Date of Sale', [['date', 'Date of Sale'], ['issuer', 'Issuer'], ['status', 'Status']], v => { f.group = v; })}
    <div class="dl-btn" data-act="bulkMenu" title="Download selected" style="left:1277px;top:204px;height:30px;${anySel?'cursor:pointer':'cursor:default'}">${anySel?I.dl:I.dlGray}</div>`;
  if (!list.length) m += `<div class="empty-msg" style="top:529px">${any ? 'No invoices match your filters' : 'There are currently no invoices'}</div>`;
  else {
    const all = list.every(i => UI.invSel.has(i.id));
    const sh = (k, t) => `<span data-act="invSort2" data-k="${k}" style="cursor:pointer">${t} ${I.sort(UI.invSort2.key===k?UI.invSort2.dir:'')}</span>`;
    const cbx = (on, attrs) => `<span class="cbx ${on?'on':''}" ${attrs} role="checkbox" aria-checked="${on}"></span>`;
    const tops = {}; let y = 262 + 37, lastGroup = null, body = '';
    list.forEach(i => {
      const g = f.group === 'issuer' ? i.iss.id : f.group === 'status' ? (i.status === 'paid' ? 'Paid' : 'Awaiting Payment') : null;
      if (g !== null && g !== lastGroup) {
        body += `<tr class="grp"><td colspan="7">${f.group === 'issuer' ? issLink(i.iss) : esc(g)}</td></tr>`;
        y += 34; lastGroup = g;
      }
      tops[i.id] = y; y += 50;
      const status = i.status !== 'paid'
        ? `<button class="fbtn teal inv-st" type="button" data-act="payInvoice" data-id="${i.id}">Pay invoice</button>`
        : `<span class="fpill green inv-st">Paid</span>`;
      const dl = i.status === 'paid' ? `<span class="inv-dl" data-act="invMenu" data-id="${i.id}" title="Download receipt or invoice">${I.dl}</span>` : '';
      body += `<tr>
        <td>${cbx(UI.invSel.has(i.id), `data-act="invSel" data-id="${i.id}"`)}</td>
        <td class="t-body" title="${esc(fmtLong(i.date))}">${fmtDate(i.date)}</td>
        <td class="r">${B.money(i.amount)}</td>
        <td class="ell">${issLink(i.iss)}</td>
        <td class="ell"><span class="lnk" data-act="invDetail" data-id="${i.id}" title="${esc(i.id)} · ${esc(i.filings.map(jurShort).join(', '))}">${filingText(i)}</span></td>
        <td class="c">${status}</td>
        <td class="c">${dl}</td></tr>`;
    });
    m += `<div class="tbl inv-tbl" style="${at(200,262,1112)}"><table style="table-layout:fixed">
      <colgroup><col style="width:46px"><col style="width:150px"><col style="width:140px"><col><col style="width:215px"><col style="width:150px"><col style="width:48px"></colgroup>
      <tr><th>${cbx(all, 'data-act="invSelAll"')}</th><th>${sh('date','Date of Sale')}</th><th class="r">${sh('amount','Amount')}</th><th style="padding-left:24px">${sh('issuer','Issuer')}</th><th>Filing</th><th class="c">${sh('status','Status')}</th><th aria-label="Download"></th></tr>
      ${body}</table></div>`;
    const mid = UI.menu?.startsWith('inv:') ? UI.menu.slice(4) : null;
    if (mid && tops[mid] != null) m += `<div class="menu" style="left:1140px;top:${tops[mid]+40}px;width:170px"><div data-act="receiptInv" data-v="both" data-id="${mid}">Receipt &amp; Invoice</div><div data-act="receiptInv" data-v="receipt" data-id="${mid}">Receipt only</div><div data-act="receiptInv" data-v="invoice" data-id="${mid}">Invoice only</div></div>`;
    if (UI.menu === 'bulk') m += `<div class="menu" style="left:1051px;top:240px;width:261px"><div data-act="bulkDl" data-v="both">Selected Receipts &amp; Invoices</div><div data-act="bulkDl" data-v="receipt">Selected Receipts Only</div><div data-act="bulkDl" data-v="invoice">Selected Invoices Only</div></div>`;
    m += `<div style="height:${y + 80}px"></div>`;
  }
  return `<div class="app">${header('invoices')}${m}${footer()}</div>`;
}
const PAYM = [['card','Credit / Debit Card'],['ach','ACH transfer initiated by Stripe'],['wire','ACH or wire transfer that you initiate'],['coin','Stablecoin']];
function modalPay(inv) {
  const iss = issuer(inv.issuerId);
  const pf = UI.ov.method === 'card' ? 0.0275 : UI.ov.method === 'coin' ? 0.015 : 0;
  return `<div class="modal" style="left:431px;top:230px;width:650px">
    <div class="mh t-dialog">Pay Invoice ${esc(inv.id)}<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="t-body" style="padding:20px 28px 0;line-height:28px">
      <div class="ell"><b>${issLink(iss)}</b></div>
      <div>Filings: ${esc(inv.filings.map(jurShort).join(', '))}</div>
      <div>Amount due: <b>${B.money(inv.amount)}</b>${pf ? ` + ${B.money(inv.amount * pf)} processing fee` : ''}</div>
      <div class="pm" style="position:static;margin-top:12px">${PAYM.map(([k,t]) => `<label><input type="radio" name="pmx" value="${k}" ${UI.ov.method===k?'checked':''} data-act="payMethod"><span>${t}</span></label>`).join('')}</div>
      ${['ach','wire'].includes(UI.ov.method) ? '<div class="t-muted" style="margin-top:4px;line-height:21px">Bank payments can take up to 7 business days. In this demo the payment is marked received right away.</div>' : ''}
    </div>
    <div class="mf" style="margin-top:20px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn pay" data-act="confirmPay" data-id="${inv.id}">Pay ${B.money(inv.amount * (1 + pf))}</button></div></div>`;
}
function modalInvDetail(inv) {
  const iss = issuer(inv.issuerId);
  return `<div class="modal" style="left:431px;top:200px;width:650px">
    <div class="mh t-dialog">Invoice ${esc(inv.id)}<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="t-body" style="padding:18px 28px 0;line-height:26px"><b>${issLink(iss)}</b><br>${fmtLong(inv.date)} · ${inv.status === 'paid' ? `Paid${inv.paidAt ? ' ' + fmtDate(inv.paidAt) : ''}` : 'Awaiting payment'}</div>
    <div class="pf-box" style="margin:14px 28px 0">
      ${(inv.lines || inv.filings.map(j => [j === 'FORMD' ? 'Form D (SEC)' : sName(j) + ' notice filing', null])).map(l => `<div class="pf-row two"><span>${esc(l[0])}</span><span style="text-align:right">${l[1] != null ? B.money(l[1]) : ''}</span></div>`).join('')}
      <div class="pf-row two" style="font-weight:700"><span>Total</span><span style="text-align:right">${B.money(inv.amount)}</span></div>
    </div>
    <div class="mf" style="margin-top:20px">${inv.status==='paid'?`<button class="btn ghost" style="box-shadow:none" data-act="receiptInv" data-v="both" data-id="${inv.id}">Download Receipt</button>`:`<button class="btn pay" style="background:#B45309" data-act="payInvoice" data-id="${inv.id}">Pay Now</button>`}<button class="btn ghost" data-act="closeOverlay">Close</button></div></div>`;
}

/* ================= SETTINGS (not in the design — built from the same parts) ================= */
function settings() {
  const u = me(), f = UI.form, E = UI.ov.err || {};
  const fld = (k, label, x, y, w = 300, type = 'text') => `<div class="lbl" style="${at(x - 210, y + 10, 190)}">${label}</div><input class="in ${E[k]?'bad':''}" data-f="${k}" type="${type}" value="${esc(f[k] ?? '')}" style="${at(x, y, w)}" autocomplete="off">`;
  return `<div class="app">${header('settings')}
    <div class="ptitle t-page" style="left:200px;top:122px">Settings</div>
    <div class="set-card" style="top:178px;height:250px"><h4 class="t-section">Profile</h4>
      ${fld('pf_first','First Name',230,64)}${fld('pf_last','Last Name',760,64)}${fld('pf_email','Email',230,114)}${fld('pf_phone','Phone',760,114)}${fld('pf_title','Title',230,164)}
      <button class="btn abs primary" style="left:950px;top:190px" data-act="saveProfile">Save Profile</button></div>
    <div class="set-card" style="top:448px;height:236px"><h4 class="t-section">Password</h4>
      ${fld('pw_cur','Current Password',230,64,300,'password')}${fld('pw_new','New Password',760,64,300,'password')}${fld('pw_conf','Confirm Password',760,114,300,'password')}
      ${E._pw ? `<div class="form-err" style="left:30px;top:160px">${esc(E._pw)}</div>` : ''}
      <button class="btn abs primary" style="left:910px;top:176px" data-act="savePassword">Update Password</button></div>
    <div class="set-card" style="top:704px;height:170px"><h4 class="t-section">Email Notifications</h4>
      ${[['email','Account activity'],['deadlines','Filing deadlines and past-due alerts'],['invoices','Invoices and payment receipts'],['weekly','Weekly summary']].map(([k,t],i)=>`<label class="abs set-cb" style="left:${i%2?560:30}px;top:${64+Math.floor(i/2)*40}px"><input type="checkbox" data-act="pref" data-k="${k}" ${u.prefs?.[k]?'checked':''}> ${t}</label>`).join('')}</div>
    <div class="set-card" style="top:894px;height:150px"><h4 class="t-section">Account</h4>
      <div class="abs t-body" style="left:30px;top:62px;width:820px;line-height:26px">You accepted the Terms of Use on ${fmtDate(u.agreedAt)}, signed “${esc(u.signature || '')}”. <span class="link-plain" data-act="viewTerms">View Terms</span><br>Demo data is stored in this browser. Resetting restores the original sample sponsors, issuers and invoices.</div>
      <button class="btn abs danger" style="left:900px;top:70px" data-act="resetDemo">Reset Demo Data</button></div>
    <div style="height:1060px"></div>${footer()}</div>`;
}

/* ================= misc modals ================= */
function modalForgot() {
  const sent = UI.ov.sent;
  return `<div class="modal" style="top:300px;height:${sent?250:290}px">
    <div class="mh t-dialog">Reset Password<span class="x" data-act="closeOverlay">${I.x}</span></div>
    ${sent ? `<p class="abs t-body" style="left:28px;top:84px;width:470px;margin:0;line-height:30px">If an account exists for <b>${esc(UI.ov.email)}</b>, we’ve sent a link to reset your password.</p>
      <div class="mf abs" style="left:0;right:0;top:170px"><button class="btn primary" data-act="closeOverlay">Done</button></div>`
    : `<span class="abs t-body" style="left:28px;top:88px">Enter the email address for your account.</span>
      <input class="abs fp-in" data-f="fp_email" type="email" style="${at(28,129,470)}" value="${esc(UI.form.fp_email||'')}">
      <div class="mf abs" style="left:0;right:0;top:206px"><button class="btn ghost" data-act="closeOverlay">Cancel</button><button class="btn primary" data-act="sendReset">Send Reset Link</button></div>`}</div>`;
}
function modalText(title, html) {
  return `<div class="modal" style="left:356px;top:110px;width:800px;height:760px;display:flex;flex-direction:column">
    <div class="mh t-dialog">${title}<span class="x" data-act="closeOverlay">${I.x}</span></div>
    <div class="terms" style="padding:24px 34px;overflow:auto;flex:1">${html}</div>
    <div class="mf" style="height:69px;flex:none"><button class="btn ghost" data-act="closeOverlay">Close</button></div></div>`;
}
const PRIVACY = `<p>Blue Sky Compliance Solutions LLC collects the information you provide to prepare and submit Regulation D notice filings: account details, sponsor and issuer information, investor lists and Form D responses.</p>
  <p>We use this information only to provide the Services, to communicate with you about filings and invoices, and to meet our legal obligations. We share it with the SEC, state securities regulators and NASAA as required to complete your filings, and with our payment processor (Stripe) to handle payments.</p>
  <p>You can request a copy of your data or ask us to delete it by contacting support. This is a demo: no data leaves your browser.</p>`;

/* ================= RENDER ================= */
const $app = document.getElementById('app'), $ov = document.getElementById('ov');
function syncForm() {
  const seen = {};
  document.querySelectorAll('[data-f]').forEach(el => {
    const k = el.dataset.f;
    if (k.startsWith('q.')) { syncQ(el, k.slice(2), seen); return; }
    if (el.type === 'checkbox') UI.form[k] = el.checked;
    else if (el.type === 'radio') { if (el.checked) UI.form[k] = el.value; }
    else UI.form[k] = el.value;
  });
}
function syncQ(el, path, seen) {
  const q = UI.ov.q; if (!q) return;
  const parts = path.split('.');
  let obj = q; for (let i = 0; i < parts.length - 1; i++) { obj = obj[parts[i]]; if (!obj) return; }
  const key = parts[parts.length - 1];
  if (el.type === 'checkbox' && el.dataset.val != null) {
    if (!seen[path]) { seen[path] = true; obj[key] = []; }
    if (el.checked) obj[key].push(el.dataset.val);
  } else if (el.type === 'checkbox') obj[key] = el.checked;
  else if (el.type === 'radio') { if (el.checked) obj[key] = el.value; }
  else obj[key] = el.value;
}
function guard(r) {
  const u = me();
  const pub = ['login', 'signup'];
  if (!u) return pub.includes(r.name) ? null : '#/login';
  if (!u.agreedAt) return r.name === 'agreement' ? null : '#/agreement';
  if (u.needsSetup) return r.name === 'setup' ? null : '#/setup';
  if (pub.includes(r.name) || r.name === 'agreement' || r.name === 'setup' || !r.name) return '#/dashboard';
  return null;
}
function render() {
  syncForm();
  const r = parse();
  const redirect = guard(r);
  if (redirect) { location.replace(redirect); return; }
  for (const k in DD) delete DD[k];
  let page = ''; UI.ihead = ''; UI.dock = '';
  const id = r.parts[1];
  switch (r.name) {
    case 'login': page = login(); break;
    case 'signup': page = signup(); break;
    case 'agreement': page = agreement(); break;
    case 'setup': page = setup(); break;
    case 'dashboard': page = dashboard(); break;
    case 'filings': page = filings(); break;
    case 'issuer': case 'checkout': {
      if (UI.lastIss !== id) { UI.lastIss = id; UI.invQ = { search: '', state: '', acc: '', newinv: '' }; UI.addl = ''; }
      if (r.q.get('state') && UI.lastIssHash !== location.hash) { UI.invQ.state = r.q.get('state'); UI.lastIssHash = location.hash; }
      page = issuerPage(id, r.name === 'checkout' ? 'filings' : (r.parts[2] || 'filings')); break; }
    case 'invoices': page = invoices(); break;
    case 'settings': page = settings(); break;
    default: page = dashboard();
  }
  const qbody = $('#qbody'); const qTop = qbody ? qbody.scrollTop : null;
  const cbody = $('#consentBody'); const cTop = cbody ? cbody.scrollTop : null;
  $app.innerHTML = page;
  const tb = document.getElementById('topbar'); const inApp = page.startsWith('<div class="app">');
  tb.hidden = !inApp; tb.innerHTML = inApp ? topbar(UI.navActive) : '';
  const ih = document.getElementById('ihead'); ih.hidden = !UI.ihead; ih.innerHTML = UI.ihead;
  document.body.classList.toggle('issuer-view', !!UI.ihead);
  const dock = document.getElementById('dock'); dock.hidden = !UI.dock; dock.innerHTML = UI.dock ? `<div class="dock-in">${UI.dock}</div>` : '';
  // slide drawers / panels in when an overlay opens, and out (as a ghost copy) when it closes
  // the checkout slide-out is its own layer under any pop-up opened from it (e.g. the Form D questionnaire)
  const coOpen = r.name === 'checkout' && !!page && !!issuer(id);
  const coKey = coOpen ? 'co:' + id : '', coPrev = UI.coShown || '';
  const ovKey = UI.overlay || '', ovPrev = UI.ovShown || '', calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (((ovPrev && ovPrev !== ovKey) || (coPrev && coPrev !== coKey)) && $ov.firstChild && !calm) {
    const ghost = document.createElement('div'); ghost.className = 'ov-ghost'; ghost.style.cssText = $ov.style.cssText;
    ghost.innerHTML = $ov.innerHTML; ghost.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));   // the copy must not be picked up by id lookups
    if (coPrev && coPrev === coKey) ghost.querySelectorAll('.co-drawer,.co-scrim').forEach(el => el.remove());   // checkout stays: only the pop-up leaves
    if (!(ovPrev && ovPrev !== ovKey)) ghost.querySelectorAll('.ov-top').forEach(el => el.remove());
    document.body.appendChild(ghost); setTimeout(() => ghost.remove(), 300);
  }
  const top = overlay(r);
  $ov.innerHTML = (coOpen ? `<div class="ov-scrim co-scrim" data-act="closeCheckout"></div>${checkout(id, Number(r.parts[2] || 1))}` : '')
    + (top ? (coOpen ? `<div class="ov-top">${top}</div>` : top) : '');
  if (ovKey && ovKey !== ovPrev && !calm) { $ov.classList.add('entering'); clearTimeout(UI.ovEnterT); UI.ovEnterT = setTimeout(() => $ov.classList.remove('entering'), 360); }
  if (coKey && coKey !== coPrev && !calm) { $ov.classList.add('co-entering'); clearTimeout(UI.coEnterT); UI.coEnterT = setTimeout(() => $ov.classList.remove('co-entering'), 400); }
  UI.ovShown = ovKey; UI.coShown = coKey;
  $ov.classList.toggle('on', !!UI.overlay || coOpen);
  document.body.classList.toggle('co-open', coOpen);
  afterRender(qTop, cTop);
  equalizeColumns($app);
  widen(r);
  fit();
}
function overlay(r) {
  if (!UI.overlay) return '';
  const iss = r.name === 'issuer' || r.name === 'checkout' ? issuer(r.parts[1]) : null;
  const sc = '<div class="ov-scrim" data-act="closeOverlay"></div>';
  switch (UI.overlay) {
    case 'newSponsor': return sc + drawerNewSponsor();
    case 'newIssuer': return sc + drawerNewIssuer();
    case 'consent': return sc + drawerConsent(iss);
    case 'instructions': return sc + modalInstructions();
    case 'formid': return sc + drawerFormId(iss);
    case 'cert': return sc + drawer506d(iss);
    case 'questionnaire': return sc + questionnaire(iss);
    case 'prefile': return sc + modalPrefile(iss);
    case 'upload': return sc + modalUpload();
    case 'delete': return sc + modalDelete(iss);
    case 'pastFilings': { const i2 = issuer(UI.ov.iss); return sc + modalPastFilings(i2, i2.filings.find(f => f.id === UI.ov.fid)); }
    case 'cancelPrefile': return sc + modalConfirm('Cancel Pre-Filing', `Cancel the ${esc(sName(UI.ov.jur))} pre-filing for <b>${esc(issuer(UI.ov.iss).name)}</b>? You can pre-file again later.`, 'Cancel Pre-Filing', 'confirmCancelPrefile');
    case 'pay': return sc + modalPay(db.invoices.find(i => i.id === UI.ov.id));
    case 'invDetail': return sc + modalInvDetail(db.invoices.find(i => i.id === UI.ov.id));
    case 'forgot': return sc + modalForgot();
    case 'privacy': return sc + modalText('Privacy Policy', PRIVACY);
    case 'terms': return sc + modalText('Terms of Use', TERMS);
    case 'reset': return sc + modalConfirm('Reset Demo Data', 'This replaces everything in this browser with the original sample data and signs you in as the demo user.', 'Reset', 'confirmReset');
  }
  return '';
}
function afterRender(qTop, cTop) {
  const f = $('form[data-form]');
  if (f && f.dataset.form === 'agree') {
    const btn = f.querySelector('button[type=submit]'); const ins = [...f.querySelectorAll('input')];
    const upd = () => { const ok = ins.every(i => i.value.trim()); btn.disabled = !ok; };
    f.addEventListener('input', upd); upd();
  }
  if (f && f.dataset.form === 'setup') {
    const upd = () => { const ok = SETUP_REQ.every(k => (f.querySelector(`[data-f=${k}]`).value || '').trim()); const b = f.querySelector('button[type=submit]'); b.disabled = !ok; };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
  }
  const cv = $('#usmap');
  if (cv) USMap.ready().then(() => {
    if (!document.body.contains(cv)) return;
    const agg = jurAgg(filingIssuers()); const cols = {}; for (const j in agg) cols[j] = MAPCOL[agg[j].s];
    USMap.paint(cv, cols, UI.mapSel);
    const pos = e => { const rc = cv.getBoundingClientRect(); return [(e.clientX - rc.left) * 640 / rc.width, (e.clientY - rc.top) * 410 / rc.height]; };
    cv.onclick = e => { const s = USMap.stateAt(...pos(e)); if (s) { UI.mapSel = s; render(); } };
    cv.onmousemove = e => { const s = USMap.stateAt(...pos(e)); cv.title = s ? `${sName(s)}${agg[s] ? ' — ' + CARDLBL[agg[s].s] : ''}` : ''; cv.style.cursor = s ? 'pointer' : 'default'; };
  });
  const q = $('#qbody');
  if (q) {
    if (qTop != null) q.scrollTop = qTop; else if (UI.ov.jump) { const t = $('#qs' + UI.ov.jump); if (t) q.scrollTop = t.offsetTop - 10; UI.ov.jump = null; }
    const navs = () => q.closest('.qpanel').querySelectorAll('.qnav div');
    q.onscroll = () => { const secs = [...q.querySelectorAll('.qsec')]; let cur = 1; secs.forEach((s, i) => { if (s.offsetTop - 120 <= q.scrollTop) cur = i + 1; });
      if (cur !== UI.ov.cur) { UI.ov.cur = cur; const done = qDone(UI.ov.q); navs().forEach((d, i) => { d.classList.toggle('cur', i + 1 === cur); d.classList.toggle('warn', !done[i] && i + 1 !== cur); }); } };
    q.onchange = () => { syncForm(); const done = qDone(UI.ov.q); navs().forEach((d, i) => { d.classList.toggle('bold', done[i]); d.classList.toggle('warn', !done[i] && UI.ov.cur !== i + 1); });
      if (['q.yearOfInc','q.salesCompNone','q.totalOffering','q.totalSold'].some(k => document.activeElement?.dataset?.f === k)) render(); };
    q.onscroll();
  }
  const cb = $('#consentBody');
  if (cb) { if (cTop != null) cb.scrollTop = cTop; cb.onscroll = () => { if (!UI.ov.scrolled && cb.scrollTop + cb.clientHeight >= cb.scrollHeight - 4) { UI.ov.scrolled = true; render(); } }; }
  const nf = $('#notarizedFile'); if (nf) nf.onchange = () => { const file = nf.files[0]; if (file) uploadNotarized(curIssuer(), file.name); };
  const inf = $('#invFile'); if (inf) inf.onchange = () => readInvestorFile(inf.files[0]);
  if (UI.focus) { const el = document.querySelector(`[data-live="${UI.focus}"]`); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } UI.focus = null; }
}

/* ================= ACTIONS ================= */
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.live; if (!k) return;
  const [a, b] = k.split('.'); if (b) UI[a][b] = e.target.value; else UI[a] = e.target.value;
  UI.focus = k; render();
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const kind = f.dataset.form;
  if (kind === 'login') {
    const em = f.email.value.trim().toLowerCase(), pw = f.password.value;
    UI.form.loginEmail = f.email.value;
    if (loginRole() === 'admin') {
      const a = DEMO_LOGIN.admin;
      if (em !== a.email || pw !== a.password) { UI.loginErr = 'Incorrect email or password'; render(); return; }
      UI.loginErr = ''; db.session = null; commit(); location.href = '../bsc-admin/'; return;   // admin side of the same site (no client session)
    }
    const u = db.users.find(x => x.email.toLowerCase() === em);
    if (!u || u.password !== pw) { UI.loginErr = 'Incorrect email or password'; render(); return; }
    UI.loginErr = ''; db.session = u.id; commit(); UI.open = null; go('#/dashboard');
  }
  if (kind === 'signup') {
    syncForm(); const v = k => (UI.form['su_' + k] || '').trim(); const E = {};
    if (!v('first')) E.first = 'Required'; if (!v('last')) E.last = 'Required';
    if (!/^\S+@\S+\.\S+$/.test(v('email'))) E.email = 'Enter a valid email';
    else if (db.users.some(u => u.email.toLowerCase() === v('email').toLowerCase())) E.email = 'Email has already been taken';
    if (v('password').length < 8) E.password = 'At least 8 characters';
    else if (v('confirm') !== v('password')) E.confirm = 'Passwords do not match';
    UI.signupErr = E;
    if (Object.keys(E).length) { render(); return; }
    if (!UI.captcha) { UI.captchaErr = true; render(); return; }
    const u = { id: B.uid('u'), firstName: v('first'), lastName: v('last'), email: v('email'), password: v('password'), phone: '', title: '', agreedAt: null, needsSetup: true, prefs: { email: true, deadlines: true, invoices: true, weekly: false } };
    db.users.push(u); db.session = u.id; commit(); UI.form = { ag_sig: `${u.firstName} ${u.lastName}` }; go('#/agreement');
  }
  if (kind === 'agree') { const u = me(); u.agreedAt = B.TODAY(); u.signature = f.sig.value.trim(); commit(); go(u.needsSetup ? '#/setup' : '#/dashboard'); }
  if (kind === 'setup') {
    syncForm(); const F = UI.form; const sp = { id: B.uid('sp'), ownerId: db.session, name: F.st_sp.trim(), phone: F.st_ph.trim(), address: { a1: F.st_a1, a2: F.st_a2 || '', country: F.st_country || 'United States', city: F.st_city, state: F.st_state.toUpperCase(), zip: F.st_zip } };
    db.sponsors.push(sp);
    const iss = newIssuerRecord(sp.id, F.st_iss.trim(), F.st_formd);
    delete me().needsSetup; notify(`${iss.name} was created. Complete the onboarding tasks to start filing.`, `#/issuer/${iss.id}/documents`);
    commit(); UI.form = {}; UI.open = new Set([sp.id]); go(`#/issuer/${iss.id}/documents`); toast('Sponsor and issuer created');
  }
});
function newIssuerRecord(sponsorId, name, existingFormD) {
  const iss = { id: B.uid('iss'), sponsorId, name, existingFormD, closed: false, edgar: 'pending', formId: null, cert506d: null, consent: { status: 'none' }, formDVersions: [], formD: null, investors: [],
    filings: [{ id: B.uid('fil'), jur: 'FORMD', status: 'pre', type: 'initial', lastFilingDate: null, renewalDeadline: null, history: [] }] };
  db.issuers.push(iss); return iss;
}
function syncStateFilings(iss) {
  // every investor state needs a notice filing: add a pre-filing for each new state
  const have = new Set(iss.filings.filter(f => f.status !== 'closed').map(f => f.jur));
  let added = [];
  [...new Set(iss.investors.map(i => i.state))].forEach(s => { if (!have.has(s)) { iss.filings.push({ id: B.uid('fil'), jur: s, status: 'pre', type: 'initial', lastFilingDate: null, renewalDeadline: null, history: [] }); added.push(s); } });
  iss.filings.forEach(f => { if (f.additional && iss.investors.some(i => i.state === f.jur) && f.status !== 'closed') delete f.additional; });
  return added;
}
function curIssuer() { return issuer(parse().parts[1]); }
function uploadNotarized(iss, name) {
  iss.consent = { ...iss.consent, status: 'uploaded', uploadedAt: new Date().toISOString(), file: name, uploadedBy: `${me().firstName} ${me().lastName}`, uploadedEmail: me().email };
  notify(`Notarized consent for ${iss.name} received. BSC will review it within 1 business day.`, `#/issuer/${iss.id}/documents`);
  commit(); toast('Notarized document uploaded — BSC will review it'); render();
}
function readInvestorFile(file) {
  if (!file) return;
  UI.ov.fileName = file.name; UI.ov.err = ''; UI.ov.parsed = null;
  if (!/\.(csv|txt)$/i.test(file.name)) { UI.ov.err = `Couldn’t read ${file.name} in this demo. Save the sheet as .csv and try again.`; render(); return; }
  const rd = new FileReader();
  rd.onload = () => {
    const lines = String(rd.result).split(/\r?\n/).filter(l => l.trim());
    const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); };
    let rows = lines.map(split);
    if (rows[0] && /name/i.test(rows[0][0])) rows = rows.slice(1);
    const parsed = []; const bad = [];
    rows.forEach((r, i) => { const [name, st, date, amt, acc, nw] = r; const state = (st || '').toUpperCase(); const amount = Number(String(amt || '').replace(/[$,]/g, ''));
      if (!name || !B.STATES[state] || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !amount) bad.push(i + 2);
      else parsed.push({ id: B.uid('inv'), name, state, dateOfSale: date, amount, accredited: !/^n/i.test(acc || 'Y'), isNew: /^y/i.test(nw || 'N') }); });
    if (!parsed.length) UI.ov.err = `No valid rows found${bad.length ? ` (check rows ${bad.slice(0, 5).join(', ')})` : ''}.`;
    else { UI.ov.parsed = parsed; UI.ov.fileName = `${file.name} — ${parsed.length} investor${parsed.length===1?'':'s'} ready${bad.length ? `, ${bad.length} skipped` : ''}`; }
    render();
  };
  rd.readAsText(file);
}
function receiptHtml(title, lines, total, meta) {
  return `<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><body style="font-family:Roboto,Arial,sans-serif;color:#222;max-width:640px;margin:40px auto">
  <h2 style="color:#495A8B;margin:0">Blue Sky Compliance Solutions LLC</h2><p style="color:#666">${esc(title)}</p><p>${meta}</p>
  <table style="width:100%;border-collapse:collapse">${lines.map(l => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc(l[0])}</td><td style="text-align:right;border-bottom:1px solid #eee">${l[1] != null ? B.money(l[1]) : ''}</td></tr>`).join('')}
  ${total != null ? `<tr><td style="padding:8px 0;font-weight:700">Total</td><td style="text-align:right;font-weight:700">${B.money(total)}</td></tr>` : ''}</table></body>`;
}
function invoiceDoc(inv, kind) {
  const iss = issuer(inv.issuerId);
  const lines = inv.lines || inv.filings.map(j => [j === 'FORMD' ? 'Form D (SEC)' : `${sName(j)} notice filing`, null]);
  return receiptHtml(`${kind === 'receipt' ? 'Receipt' : 'Invoice'} ${inv.id}`, lines, inv.amount, `${esc(iss.name)}<br>${fmtLong(inv.date)}${kind === 'receipt' && inv.paidAt ? `<br>Paid ${fmtDate(inv.paidAt)} by ${({card:'card',ach:'ACH',wire:'wire transfer',coin:'stablecoin'})[inv.method] || 'card'}` : ''}`);
}
function markInvoicePaid(inv, method) {
  inv.status = 'paid'; inv.method = method; inv.paidAt = B.TODAY();
  const iss = issuer(inv.issuerId);
  iss.filings.forEach(f => { if (inv.filings.includes(f.jur) && ['invoiced','pre','past_due','due_soon'].includes(B.filingStatus(f))) { f.status = 'paid'; f.history.push({ date: B.TODAY(), text: `Invoice ${inv.id} paid — filing in progress`, status: 'Paid, Filing Pending' }); } });
  notify(`Invoice ${inv.id} was paid. BSC has started your filings.`, '#/invoices');
}
const closeAll = () => { UI.overlay = null; UI.ov = {}; UI.dd = null; };

const ACTS = {
  ddOpen(el, e) { e.stopPropagation(); UI.dd = UI.dd === el.dataset.key ? null : el.dataset.key; UI.menu = null; render(); },
  ddPick(el, e) { e.stopPropagation(); const d = DD[el.dataset.key]; UI.dd = null; if (d) d.onPick(el.dataset.v); render(); },
  logout() { db.session = null; commit(); UI.form = {}; UI.open = null; UI.co = {}; UI.invSel = new Set(); go('#/login'); },
  notif(el, e) { e.stopPropagation(); UI.notif = !UI.notif; render(); },
  readAll(el, e) { e.stopPropagation(); db.notifications.forEach(n => { if (n.owner === db.session) n.read = true; }); commit(); render(); },
  openNotif(el) { const n = db.notifications.find(x => x.id === el.dataset.id); n.read = true; commit(); UI.notif = false; go(n.link); },
  forgot() { UI.overlay = 'forgot'; UI.ov = {}; render(); },
  sendReset() { const em = (UI.form.fp_email || '').trim(); if (!/^\S+@\S+\.\S+$/.test(em)) { toast('Enter a valid email address'); return; } UI.ov = { sent: true, email: em }; render(); },
  privacy() { UI.overlay = 'privacy'; render(); },
  viewTerms() { UI.overlay = 'terms'; render(); },
  loginRole(el) { UI.loginRole = el.dataset.v; UI.form.loginEmail = null; UI.loginErr = ''; render(); },
  captcha() {
    if (UI.captchaBusy) return;
    if (UI.captcha) { UI.captcha = false; render(); return; }
    UI.captchaBusy = true; render();                               // brief "verifying" spinner, then the tick
    setTimeout(() => { UI.captchaBusy = false; UI.captcha = true; UI.captchaErr = false; render(); }, 700);
  },
  closeCheckout() { go(`#/issuer/${parse().parts[1]}/filings`); },
  closeOverlay() { const was = UI.overlay; closeAll(); if (was === 'instructions') toast('Print, notarize and upload the consent to finish this task'); render(); },
  /* dashboard */
  toggleSponsor(el) { const id = el.dataset.id; UI.open.has(id) ? UI.open.delete(id) : UI.open.add(id); render(); },
  toggleClosed() { UI.closedOpen = !UI.closedOpen; render(); },
  toggleAllSponsors() { const ids = mySponsors().map(s => s.id); const all = ids.every(id => UI.open.has(id)); UI.open = new Set(all ? [] : ids); render(); },
  newSponsor() { UI.overlay = 'newSponsor'; UI.ov = {}; UI.form = {}; render(); },
  newIssuer() { UI.overlay = 'newIssuer'; UI.ov = {}; UI.form = { ni_sponsor: mySponsors()[0]?.id }; render(); },
  issuerMode(el) { UI.form.ni_mode = el.dataset.v; UI.ov.err = {}; render(); },
  createSponsor() {
    const F = UI.form, E = {};
    ['ns_name','ns_ph','ns_a1','ns_city','ns_state','ns_zip'].forEach(k => { if (!(F[k] || '').trim()) E[k] = 1; });
    if (Object.keys(E).length) { E._msg = 'Fill in the highlighted fields.'; UI.ov.err = E; render(); return; }
    const sp = { id: B.uid('sp'), ownerId: db.session, name: F.ns_name.trim(), phone: F.ns_ph.trim(), address: { a1: F.ns_a1, a2: F.ns_a2 || '', country: F.ns_country || 'United States', city: F.ns_city, state: F.ns_state.toUpperCase(), zip: F.ns_zip } };
    db.sponsors.push(sp); commit(); closeAll(); UI.open.add(sp.id); toast(`Sponsor “${sp.name}” created`); render();
  },
  createIssuer() {
    const F = UI.form, E = {};
    const ex = (F.ni_mode || (mySponsors().length ? 'existing' : 'new')) === 'existing';
    if (!(F.ni_name || '').trim()) E.ni_name = 1; if (!F.ni_formd) E.ni_formd = 1;
    if (ex && !F.ni_sponsor) E.ni_sponsor = 1;
    if (!ex) ['ns_name','ns_ph','ns_a1','ns_city','ns_state','ns_zip'].forEach(k => { if (!(F[k] || '').trim()) E[k] = 1; });
    if (Object.keys(E).length) { E._msg = 'Fill in the highlighted fields.'; UI.ov.err = E; render(); return; }
    let spId = F.ni_sponsor;
    if (!ex) { const sp = { id: B.uid('sp'), ownerId: db.session, name: F.ns_name.trim(), phone: F.ns_ph.trim(), address: { a1: F.ns_a1, a2: F.ns_a2 || '', country: F.ns_country || 'United States', city: F.ns_city, state: F.ns_state.toUpperCase(), zip: F.ns_zip } }; db.sponsors.push(sp); spId = sp.id; }
    const iss = newIssuerRecord(spId, F.ni_name.trim(), F.ni_formd);
    notify(`${iss.name} was created. Complete the onboarding tasks to start filing.`, `#/issuer/${iss.id}/documents`);
    commit(); UI.open.add(spId); toast(`Issuer “${iss.name}” created`); go(`#/issuer/${iss.id}/documents`);
  },
  /* filings */
  view(el) { UI.filingsView = el.dataset.v; localStorage.setItem('bsc.filingsView', UI.filingsView); render(); },   // remembered across refreshes
  mapSel(el) { UI.mapSel = el.dataset.v; render(); },
  mapToList() { UI.ff.state = UI.mapSel === 'FORMD' ? '' : UI.mapSel; UI.filingsView = 'list'; localStorage.setItem('bsc.filingsView', 'list'); render(); },
  listSort(el) { const k = el.dataset.k; UI.listSort = { key: k, dir: UI.listSort.key === k && UI.listSort.dir === 'asc' ? 'desc' : 'asc' }; render(); },
  pastFilings(el) { UI.overlay = 'pastFilings'; UI.ov = { iss: el.dataset.iss, fid: el.dataset.fid }; render(); },
  receipt(el, e) { e.stopPropagation(); const iss = issuer(el.dataset.iss), f = iss.filings.find(x => x.id === el.dataset.fid);
    download(`Filing receipt - ${iss.name} - ${jurShort(f.jur)}.html`, receiptHtml(`Filing receipt — ${f.jur === 'FORMD' ? 'Form D (SEC)' : sName(f.jur)}`, f.history.map(h => [`${fmtDate(h.date)} · ${h.text}`, null]), null, esc(iss.name)), 'text/html'); },
  cancelPrefile(el) { const iss = issuer(el.dataset.iss); UI.overlay = 'cancelPrefile'; UI.ov = { iss: iss.id, fid: el.dataset.fid, jur: iss.filings.find(f => f.id === el.dataset.fid).jur }; render(); },
  confirmCancelPrefile() { const iss = issuer(UI.ov.iss); iss.filings = iss.filings.filter(f => f.id !== UI.ov.fid); commit(); toast(`${sName(UI.ov.jur)} pre-filing cancelled`); closeAll(); render(); },
  /* issuer */
  cfToggle(el) { const k = el.dataset.k; UI.cfShut[k] = !UI.cfShut[k]; render(); },
  collapseTasks() {
    const panel = document.querySelector('#dock .tasks');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (panel && !UI.tasksCollapsed && !reduce) {          // slide the panel out, then re-render without it
      if (UI.tasksBusy) return; UI.tasksBusy = true;
      document.querySelectorAll('#dock .tasks, #dock .collapse-h').forEach(el => el.classList.add('slide-out'));
      setTimeout(() => { UI.tasksBusy = false; UI.tasksCollapsed = true; render(); }, 240);
      return;
    }
    UI.tasksCollapsed = !UI.tasksCollapsed;
    UI.tasksAnim = UI.tasksCollapsed || reduce ? '' : 'in';   // slide back in on open
    render(); UI.tasksAnim = '';
  },
  task(el) {
    const iss = curIssuer(), k = el.dataset.k;
    if (k === 'formId') { const f = iss.formId || {}; UI.form = {}; FORMID_FIELDS.forEach(([key]) => { UI.form['fi_' + key] = f[key] || ''; }); if (!UI.form.fi_formd) UI.form.fi_formd = iss.existingFormD || ''; if (!UI.form.fi_address) { const a = sponsorOf(iss).address; UI.form.fi_address = [a.a1, a.a2, `${a.city}, ${a.state} ${a.zip}`].filter(Boolean).join('\n'); } if (!UI.form.fi_phone) UI.form.fi_phone = sponsorOf(iss).phone; if (!UI.form.fi_contact) UI.form.fi_contact = `${me().firstName} ${me().lastName}`; if (!UI.form.fi_contactTitle) UI.form.fi_contactTitle = me().title || ''; UI.overlay = 'formid'; UI.ov = {}; }
    if (k === 'cert') { UI.form = { c506_sig: '' }; UI.overlay = 'cert'; UI.ov = {}; }
    if (k === 'consent') { UI.overlay = 'consent'; UI.ov = { scrolled: false }; }
    if (k === 'formD') { ACTS.openQ(el); return; }
    if (k === 'investors') { go(`#/issuer/${iss.id}/investors`); return; }
    if (k === 'notarized' || k === 'reupload') { $('#notarizedFile')?.click(); return; }
    render();
  },
  saveFormId() {
    const iss = curIssuer(), F = UI.form, E = {};
    FORMID_REQ.forEach(k => { if (!(F['fi_' + k] || '').trim()) E['fi_' + k] = 1; });
    if (Object.keys(E).length) { E._msg = 'Fill in the highlighted fields to complete Form ID.'; UI.ov.err = E; render(); return; }
    iss.formId = { complete: true }; FORMID_FIELDS.forEach(([k]) => { if (k !== 'name') iss.formId[k] = F['fi_' + k]; });
    commit(); closeAll(); toast('Form ID information saved'); render();
  },
  sign506d() {
    const iss = curIssuer(), F = UI.form, E = {};
    [0,1,2].forEach(k => { if (!F['c506_' + k]) E['c' + k] = 1; });
    if (!(F.c506_sig || '').trim()) E.sig = 1; if (!(F.c506_title || '').trim()) E.title = 1;
    if (Object.keys(E).length) { E._msg = 'Confirm each statement and sign to continue.'; UI.ov.err = E; render(); return; }
    iss.cert506d = { signedAt: B.TODAY(), by: F.c506_sig.trim(), title: F.c506_title.trim() }; commit(); closeAll(); toast('Rule 506(d) certification signed'); render();
  },
  acceptConsent() {
    const iss = curIssuer(); if (!UI.ov.scrolled) return;
    iss.consent = { status: 'acknowledged', ackAt: B.TODAY() }; commit();
    ACTS.dlConsent();
    UI.overlay = 'instructions'; UI.ov = {}; render();
  },
  dlConsent() { const iss = curIssuer(); download(`EDGAR-NASAA Consent - ${iss.name}.html`, receiptHtml('EDGAR & NASAA EFD — Authorization & Consent (print, sign before a notary, then upload)', [[`Issuer: ${iss.name}`, null], ['Authorized individual name: ______________________', null], ['Title: ______________________', null], ['Signature: ______________________   Date: __________', null], ['Notary signature: ______________________   Date: __________   Seal:', null]], null, 'Blue Sky Compliance Solutions LLC is granted a limited power of attorney to create and manage EDGAR and NASAA EFD filings on the Issuer’s behalf.'), 'text/html'); },
  dlNotarized() { const iss = curIssuer(); toast(`${iss.consent.file || 'Notarized document'} is stored with BSC`); },
  dlFormD(el) { const iss = curIssuer(); const v = iss.formDVersions[+el.dataset.i]; const d = iss.formD || {};
    download(`Form D - ${iss.name} - ${B.iso(new Date(v.date))}.html`, receiptHtml(`Form D questionnaire — saved ${fmtStamp(v.date)} by ${v.by}`, Object.entries(d).filter(([, x]) => typeof x !== 'object').map(([k, x]) => [`${k}: ${x}`, null]), null, esc(iss.name)), 'text/html'); },
  uploadNotarized() { $('#notarizedFile')?.click(); },
  openQ(el) {
    const iss = curIssuer();
    UI.overlay = 'questionnaire';
    UI.ov = { q: JSON.parse(JSON.stringify(iss.formD || qDefaults(iss))), fromCheckout: !!el?.dataset?.co, cur: 1, jump: iss.formD ? 6 : 1 };
    if (!UI.ov.q.related) UI.ov.q.related = [];
    render();
  },
  qjump(el) { const n = +el.dataset.v; const q = $('#qbody'); const t = $('#qs' + n); if (q && t) q.scrollTo({ top: t.offsetTop - 10, behavior: 'smooth' }); },
  qRelAdd() { UI.ov.q.related.push({ first: '', last: '', roles: [] }); render(); },
  qRelDel(el) { UI.ov.q.related.splice(+el.dataset.i, 1); render(); },
  qUseSuggest(el) { UI.ov.q[el.dataset.k] = el.dataset.v; render(); },
  qToInvestors() { const iss = curIssuer(); go(`#/issuer/${iss.id}/investors`); },
  saveQ() {
    const iss = curIssuer(); const d = UI.ov.q;
    iss.formD = JSON.parse(JSON.stringify(d));
    iss.formDVersions.push({ date: new Date().toISOString(), by: `${me().firstName} ${me().lastName}`, email: me().email });
    commit(); const incomplete = qDone(d).filter(x => !x).length;
    closeAll(); toast(incomplete ? `Questionnaire saved — ${incomplete} section${incomplete===1?'':'s'} still need answers` : 'Form D questionnaire saved'); render();
  },
  exportMenu(el, e) { e.stopPropagation(); UI.menu = UI.menu === 'export' ? null : 'export'; render(); },
  exportFilings(el) {
    const iss = curIssuer(); const { cur } = splitFilings(iss); UI.menu = null;
    const rows = [['Filing','Investors','Last Filing Date','Renewal Deadline','Status'], ...cur.map(f => [jurLabel(f.jur), f.jur === 'FORMD' ? '' : iss.investors.filter(i => i.state === f.jur).length, f.lastFilingDate || '', f.renewalDeadline || '', B.STATUS_LABEL[B.filingStatus(f)]])];
    if (el.dataset.v === 'csv') { download(`${iss.name} - filings.csv`, toCSV(rows), 'text/csv'); toast('Filings exported'); }
    if (el.dataset.v === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(rows.map(r => r.join('\t')).join('\n')) : Promise.reject()).then(() => toast('Copied to clipboard'), () => toast('Clipboard isn’t available here')); }
    render();
    if (el.dataset.v === 'print') setTimeout(() => window.print(), 50);
  },
  prefileOpen() { UI.overlay = 'prefile'; UI.ov = { states: [] }; render(); },
  prefileRemove(el, e) { e.stopPropagation(); UI.ov.states = UI.ov.states.filter(s => s !== el.dataset.v); render(); },
  createPrefile() {
    const iss = curIssuer(); const st = UI.ov.states || [];
    st.forEach(s => iss.filings.push({ id: B.uid('fil'), jur: s, status: 'pre', prefiled: true, type: 'initial', lastFilingDate: null, renewalDeadline: null, history: [] }));
    commit(); toast(`Pre-filing created for ${st.length > 6 ? st.length + ' states' : st.join(', ')}`); closeAll(); render();
  },
  payFor(el) { const iss = issuer(el.dataset.iss); const inv = db.invoices.find(i => i.issuerId === iss.id && i.status !== 'paid' && i.filings.includes(el.dataset.j)); if (inv) { UI.overlay = 'pay'; UI.ov = { id: inv.id, method: inv.method || 'card' }; render(); } else go('#/invoices'); },
  invSort(el) { const k = el.dataset.k; UI.invSort = { key: k, dir: UI.invSort.key === k && UI.invSort.dir === 'asc' ? 'desc' : 'asc' }; render(); },
  addInv() { UI.editInv = 'new'; UI.invErr = {}; Object.assign(UI.form, { ie_name: '', ie_state: '', ie_date: B.TODAY(), ie_amount: '', ie_acc: 'Y', ie_new: 'Y' }); render(); setTimeout(() => $('[data-f=ie_name]')?.focus()); },
  editInv(el) { const iss = curIssuer(); const r = iss.investors.find(i => i.id === el.dataset.id); UI.editInv = r.id; UI.invErr = {}; Object.assign(UI.form, { ie_name: r.name, ie_state: r.state, ie_date: r.dateOfSale, ie_amount: String(r.amount), ie_acc: r.accredited ? 'Y' : 'N', ie_new: r.isNew ? 'Y' : 'N' }); render(); },
  cancelInv() { UI.editInv = null; UI.invErr = {}; render(); },
  saveInv() {
    const iss = curIssuer(), F = UI.form, E = {};
    const amount = Number(String(F.ie_amount || '').replace(/[$,]/g, ''));
    if (!(F.ie_name || '').trim()) E.ie_name = 1; if (!F.ie_state) E.ie_state = 1; if (!F.ie_date) E.ie_date = 1; if (!amount || amount < 0) E.ie_amount = 1;
    if (Object.keys(E).length) { UI.invErr = E; toast('Fill in the highlighted fields'); render(); return; }
    const rec = { name: F.ie_name.trim(), state: F.ie_state, dateOfSale: F.ie_date, amount, accredited: F.ie_acc !== 'N', isNew: F.ie_new === 'Y' };
    const isNew = UI.editInv === 'new';
    if (isNew) iss.investors.push({ id: B.uid('inv'), ...rec }); else Object.assign(iss.investors.find(i => i.id === UI.editInv), rec);
    const added = syncStateFilings(iss);
    toast(added.length ? `${sName(added[0])} notice filing added — check out to file it` : isNew ? 'Investor added' : 'Investor updated');
    const co = UI.co[iss.id]; if (co) { co.confirmed = false; eligible(iss).forEach(f => co.include.add(f.id)); }
    UI.editInv = null; UI.invErr = {}; commit(); render();
  },
  delInv(el) { UI.overlay = 'delete'; UI.ov = { id: el.dataset.id }; render(); },
  confirmDelInv() { const iss = curIssuer(); const r = iss.investors.find(i => i.id === UI.ov.id); iss.investors = iss.investors.filter(i => i.id !== UI.ov.id); const co = UI.co[iss.id]; if (co) co.confirmed = false; commit(); toast(`${r.name} deleted`); closeAll(); render(); },
  downloadInv() { const iss = curIssuer(); download(`${iss.name} - investors.csv`, toCSV([['Name','State','Date of Sale','Amount','Accredited','New Investor'], ...iss.investors.map(i => [i.name, i.state, i.dateOfSale, i.amount, i.accredited ? 'Y' : 'N', i.isNew ? 'Y' : 'N'])]), 'text/csv'); },
  dlTemplate() { download('investor-list-template.csv', 'Name,State,Date of Sale,Amount,Accredited,New Investor\nJane Example,CA,2026-01-15,250000,Y,Y\n', 'text/csv'); },
  uploadOpen() { UI.overlay = 'upload'; UI.ov = {}; render(); },
  doUpload() { const iss = curIssuer(); const n = UI.ov.parsed.length; iss.investors.push(...UI.ov.parsed); const added = syncStateFilings(iss); commit(); closeAll(); toast(`${n} investor${n===1?'':'s'} imported${added.length ? ` · new filings: ${added.join(', ')}` : ''}`); render(); },
  invite(el) { const iss = issuer(el.dataset.iss); const em = (UI.form.ac_email || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) { UI.ov.err = { ac_email: 1 }; toast('Enter a valid email address'); render(); return; }
    if (iss.access.some(a => a.email.toLowerCase() === em.toLowerCase())) { toast(`${em} already has access`); return; }
    iss.access.push({ name: em.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), email: em, role: UI.form.ac_role || 'Editor', status: 'Invited' }); UI.form.ac_email = ''; UI.ov.err = {}; commit(); toast(`Invitation sent to ${em}`); render(); },
  removeAccess(el) { const iss = curIssuer(); const a = iss.access.splice(+el.dataset.i, 1)[0]; commit(); toast(`${a.name} removed`); render(); },
  /* checkout */
  coConfirm() { const iss = curIssuer(); if (!iss.investors.length) { toast('Add at least one investor before confirming'); return; } const c = coState(iss); c.confirmed = true; c.reached = Math.max(c.reached, 2); eligible(iss).forEach(f => c.include.add(f.id)); render(); },
  coNext(el) { const iss = curIssuer(); const c = coState(iss); const n = +el.dataset.v; c.reached = Math.max(c.reached, n); go(`#/checkout/${iss.id}/${n}`); },
  coToggle(el) { const c = coState(curIssuer()); const id = el.dataset.id; c.include.has(id) ? c.include.delete(id) : c.include.add(id); render(); },
  pm(el) { coState(curIssuer()).method = el.value; render(); },
  tip() { UI.showTip = !UI.showTip; render(); },
  payNow() {
    const iss = curIssuer(), c = coState(iss), fees = coFees(iss);
    if (!fees.sel.length) { toast('Select at least one filing'); return; }
    const pf = c.method === 'card' ? 0.0275 : c.method === 'coin' ? 0.015 : 0;
    const lines = [...fees.lines, ...(fees.efd ? [['EFD System Fee', fees.efd]] : []), ...(fees.sel.some(f => f.jur === 'FORMD') ? [['Form D (SEC)', 0]] : []), ...(pf ? [['Processing fee', +(fees.sub * pf).toFixed(2)]] : [])];
    const inv = { id: `INV-${++db.seq}`, owner: db.session, issuerId: iss.id, date: new Date().toISOString(), amount: +(fees.sub * (1 + pf)).toFixed(2), filings: fees.sel.map(f => f.jur), lines, status: 'unpaid', method: c.method };
    db.invoices.unshift(inv);
    fees.sel.forEach(f => { f.status = 'invoiced'; f.history.push({ date: B.TODAY(), text: `Invoice ${inv.id} generated`, status: 'Invoiced' }); });
    if (c.method === 'card' || c.method === 'coin') markInvoicePaid(inv, c.method);
    else notify(`Invoice ${inv.id} (${B.money(inv.amount)}) is awaiting payment. Stripe emailed payment instructions.`, '#/invoices');
    delete UI.co[iss.id]; commit();
    toast(inv.status === 'paid' ? `Paid ${B.money(inv.amount)} — filings are in progress` : `Invoice ${inv.id} generated — awaiting payment`);
    go('#/invoices');
  },
  /* invoices */
  invSort2(el) { const k = el.dataset.k; UI.invSort2 = { key: k, dir: UI.invSort2.key === k && UI.invSort2.dir === 'asc' ? 'desc' : 'asc' }; render(); },
  invSel(el) { const id = el.dataset.id; UI.invSel.has(id) ? UI.invSel.delete(id) : UI.invSel.add(id); UI.menu = null; render(); },
  invSelAll() { const list = invoiceRows(); const all = list.every(i => UI.invSel.has(i.id)); list.forEach(i => all ? UI.invSel.delete(i.id) : UI.invSel.add(i.id)); render(); },
  invMenu(el, e) { e.stopPropagation(); const k = 'inv:' + el.dataset.id; UI.menu = UI.menu === k ? null : k; render(); },
  bulkMenu(el, e) { e.stopPropagation(); if (!UI.invSel.size) { toast('Select invoices to download'); return; } UI.menu = UI.menu === 'bulk' ? null : 'bulk'; render(); },
  receiptInv(el) { const inv = db.invoices.find(i => i.id === el.dataset.id); const v = el.dataset.v; UI.menu = null;
    if (v !== 'invoice') download(`Receipt ${inv.id}.html`, invoiceDoc(inv, 'receipt'), 'text/html');
    if (v !== 'receipt') setTimeout(() => download(`Invoice ${inv.id}.html`, invoiceDoc(inv, 'invoice'), 'text/html'), 150);
    render(); },
  bulkDl(el) { const v = el.dataset.v; const list = db.invoices.filter(i => UI.invSel.has(i.id)); UI.menu = null;
    const docs = list.flatMap(inv => [...(v !== 'invoice' && inv.status === 'paid' ? [invoiceDoc(inv, 'receipt')] : []), ...(v !== 'receipt' ? [invoiceDoc(inv, 'invoice')] : [])]);
    if (!docs.length) { toast('No receipts yet — selected invoices are unpaid'); render(); return; }
    download(`BSC ${v === 'receipt' ? 'receipts' : v === 'invoice' ? 'invoices' : 'receipts and invoices'} (${list.length}).html`, docs.join('<hr style="margin:60px 0">'), 'text/html'); toast(`${docs.length} document${docs.length===1?'':'s'} downloaded`); render(); },
  payInvoice(el) { const inv = db.invoices.find(i => i.id === el.dataset.id); UI.overlay = 'pay'; UI.ov = { id: inv.id, method: inv.method || 'card' }; render(); },
  payMethod(el) { UI.ov.method = el.value; render(); },
  confirmPay(el) { const inv = db.invoices.find(i => i.id === el.dataset.id); const pf = UI.ov.method === 'card' ? 0.0275 : UI.ov.method === 'coin' ? 0.015 : 0;
    if (pf) { inv.lines = [...(inv.lines || inv.filings.map(j => [j === 'FORMD' ? 'Form D (SEC)' : `${sName(j)} notice filing`, null])), ['Processing fee', +(inv.amount * pf).toFixed(2)]]; inv.amount = +(inv.amount * (1 + pf)).toFixed(2); }
    markInvoicePaid(inv, UI.ov.method); commit(); closeAll(); toast(`Invoice ${inv.id} paid`); render(); },
  invDetail(el) { UI.overlay = 'invDetail'; UI.ov = { id: el.dataset.id }; render(); },
  /* settings */
  saveProfile() { const u = me(), F = UI.form, E = {};
    if (!(F.pf_first||'').trim()) E.pf_first = 1; if (!(F.pf_last||'').trim()) E.pf_last = 1;
    if (!/^\S+@\S+\.\S+$/.test(F.pf_email||'')) E.pf_email = 1; else if (db.users.some(x => x.id !== u.id && x.email.toLowerCase() === F.pf_email.toLowerCase())) { E.pf_email = 1; toast('That email is used by another account'); }
    if (Object.keys(E).length) { UI.ov.err = E; render(); return; }
    Object.assign(u, { firstName: F.pf_first.trim(), lastName: F.pf_last.trim(), email: F.pf_email.trim(), phone: F.pf_phone, title: F.pf_title }); commit(); UI.ov.err = {}; toast('Profile saved'); render(); },
  savePassword() { const u = me(), F = UI.form, E = {};
    if (F.pw_cur !== u.password) { E.pw_cur = 1; E._pw = 'Current password is incorrect.'; }
    else if ((F.pw_new || '').length < 8) { E.pw_new = 1; E._pw = 'New password must be at least 8 characters.'; }
    else if (F.pw_new !== F.pw_conf) { E.pw_conf = 1; E._pw = 'Passwords do not match.'; }
    if (Object.keys(E).length) { UI.ov.err = E; render(); return; }
    u.password = F.pw_new; commit(); F.pw_cur = F.pw_new = F.pw_conf = ''; UI.ov.err = {}; toast('Password updated'); render(); },
  pref(el) { const u = me(); u.prefs = { ...(u.prefs || {}), [el.dataset.k]: el.checked }; commit(); toast('Notification preferences saved'); },
  resetDemo() { UI.overlay = 'reset'; render(); },
  confirmReset() { db = B.reset(); migrate(); db.session = 'u1'; commit(); closeAll(); UI.co = {}; UI.open = null; UI.form = {}; UI.invSel = new Set(); prefillSettings(); toast('Demo data restored'); go('#/dashboard'); },
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (a && (a.tagName !== 'INPUT' || a.type === 'radio' || a.type === 'checkbox')) {
    const fn = ACTS[a.dataset.act];
    if (fn) { if (a.tagName !== 'INPUT') e.preventDefault(); syncForm(); fn(a, e); return; }
  }
  const g = e.target.closest('[data-go]');
  if (g && e.target.closest('.ocard')) UI.tasksCollapsed = false;   // onboarding cards open the issuer with the Current Tasks slide-out out
  if (g && !g.disabled) { e.preventDefault(); syncForm(); go(g.dataset.go); return; }
  if (UI.dd || UI.menu || UI.notif) { if (!e.target.closest('.menu,.notif-panel')) { UI.dd = null; UI.menu = null; UI.notif = false; render(); } }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (UI.dd || UI.menu || UI.notif) { UI.dd = null; UI.menu = null; UI.notif = false; render(); } else if (UI.overlay) ACTS.closeOverlay(); else if (parse().name === 'checkout') ACTS.closeCheckout(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.act === 'captcha') { e.preventDefault(); ACTS.captcha(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.act === 'cfToggle') { e.preventDefault(); ACTS.cfToggle(e.target); }
  if (e.key === 'Enter' && e.target.dataset?.f?.startsWith('ie_')) { e.preventDefault(); syncForm(); ACTS.saveInv(); }
});


/* ---------------- widen ----------------
   The Figma frames put page content in a ~1110px column. The admin portal uses a wider work area, so after each
   render we stretch the content column horizontally (positions and container widths only — text, buttons, pills,
   icons and the map keep their size). Bands are in frame px: [old left, old right] → [new left, new right]. */
// content columns come from the shared tokens (--page-w / --issuer-w), converted to the 1512px canvas and centred on it
const cssPx = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
const colBand = n => { const w = cssPx(n) / ZOOM; return [756 - w / 2, 756 + w / 2]; };
function widenBand(r) {
  if (r.name === 'checkout') return [241, 1242, ...colBand('--issuer-w')];   // the issuer Filings page under the checkout slide-out
  const tab = r.parts[2] || 'filings';
  if (['dashboard', 'filings', 'invoices', 'settings', ''].includes(r.name)) return [200, 1312, ...colBand('--page-w')];
  if (r.name === 'issuer') {
    if (tab === 'documents') return [425, 1432, ...colBand('--issuer-w')];
    return [241, 1242, ...colBand('--issuer-w')];
  }
  return null;
}
function widen(r) {
  const app = $app.querySelector('.app'); const band = app && widenBand(r);
  if (!band) return;
  const [L0, R0, L1, R1] = band;
  const absL = el => { let x = 0; while (el && el !== app) { x += el.offsetLeft; el = el.offsetParent; } return x; };
  const SKIP = '.tasks,.collapse-h,.footer,.hdr-space,.fund-top,.adm-tree,.adm-map';
  const STRETCH_TAGS = new Set(['DIV', 'SECTION', 'FORM', 'TABLE', 'UL', 'OL']);
  const FIXED = /\b(btn|pill|tag|info|badge|cbx|tri|map-img)\b/;
  // measure everything first (layout px, untransformed), then write
  const geo = new Map();
  app.querySelectorAll('*').forEach(el => { if (el.offsetWidth || el.offsetParent) geo.set(el, { l: absL(el), w: el.offsetWidth, ol: el.offsetLeft }); });
  const shift = new Map([[app, 0]]);            // how far each processed element's left edge moved
  const maps = new Map([[app, { ol: L0, ow: R0 - L0, nl: L1, nw: R1 - L1 }]]);
  const shiftOf = el => { while (el && !shift.has(el)) el = el.parentElement; return el ? shift.get(el) : 0; };
  const mapOf = el => { while (el && !maps.has(el)) el = el.parentElement; return maps.get(el || app); };
  // an element is "right-chained" when it sits against its parent's right edge, or just left of another element that is
  const chainCache = new Map();
  const rightChained = (c, el) => {
    if (!chainCache.has(el)) {
      const pr = geo.get(el); const kids = [...el.children].filter(k => geo.has(k) && !k.matches(SKIP)).map(k => ({ k, g: geo.get(k), t: k.offsetTop, h: k.offsetHeight }));
      const pmE = mapOf(el), pL = pmE.ol, pR = pmE.ol + pmE.ow, set = new Set();   // the column this element's children are laid out in
      kids.sort((a, b) => (b.g.l + b.g.w) - (a.g.l + a.g.w));
      for (const a of kids) {
        if (a.g.w > 0.6 * (pR - pL)) continue;
        const r = a.g.l + a.g.w;
        if (Math.abs(pR - r) <= 40 || kids.some(b => set.has(b.k) && b.t < a.t + a.h && a.t < b.t + b.h && b.g.l - r >= -2 && b.g.l - r <= 24)) set.add(a.k);
      }
      // each right-hand cluster moves as one so that its rightmost item ends exactly on the column's new right edge
      const shift = new Map();
      for (const a of kids) if (set.has(a.k)) {
        const row = kids.filter(b => set.has(b.k) && b.t < a.t + a.h && a.t < b.t + b.h);
        shift.set(a.k, (pmE.nl + pmE.nw) - Math.max(...row.map(b => b.g.l + b.g.w)));
      }
      chainCache.set(el, { set, shift });
    }
    return chainCache.get(el).set.has(c);
  };
  const visit = (el) => {
    for (const c of el.children) {
      if (c.matches(SKIP)) continue;
      const g = geo.get(c); if (!g) continue;
      const cs = getComputedStyle(c); const pos = cs.position;
      const abs = pos === 'absolute';
      const pm = mapOf(abs ? c.offsetParent : el);
      const sp = pm.nw / pm.ow;
      // wrappers: wider than (or outside) the band — leave in place, map their children with the parent's map
      if (g.l < pm.ol - 6 || (g.l + g.w > pm.ol + pm.ow + 6 && g.w > 0.6 * pm.ow)) {   // a small cluster poking past the right edge is still a cluster
        if (STRETCH_TAGS.has(c.tagName)) { shift.set(c, shiftOf(el)); visit(c); }
        continue;
      }
      const isCtl = /^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName) || c.matches('.sel,.search,.field,.in,.selx,.menu');
      const flexStart = /flex/.test(cs.display) && /^(normal|flex-start|start)$/.test(cs.justifyContent) && abs;
      const container = !isCtl && STRETCH_TAGS.has(c.tagName) && g.w >= 240 && !FIXED.test(c.className) && !flexStart;
      const flowBlock = !abs && /^(block|flex|grid|flow-root)$/.test(cs.display) && !/flex|grid/.test(getComputedStyle(el).display);
      if (!abs && !container && !flowBlock) continue;   // inline content and flex/grid items ride along with their parent
      const G = x => pm.nl + (x - pm.ol) * sp;
      let T, W = null;
      if (container || isCtl) { T = G(g.l); W = G(g.l + g.w) - T; }
      else if (cs.textAlign === 'right') T = G(g.l + g.w) - g.w;                         // right-aligned labels stay next to their field
      else if (rightChained(c, el)) T = mapOf(el) === maps.get(app)
        ? g.l + chainCache.get(el).shift.get(c)    // page-level button clusters move as one, flush with the column's right edge
        : G(g.l + g.w) - g.w;                      // row-level icons (edit, trash…) keep their inset inside the table/card
      else T = G(g.l);
      if (abs) {
        const base = shiftOf(c.offsetParent);
        c.style.left = (g.ol + (T - g.l) - base) + 'px'; c.style.right = 'auto';
      } else {
        const base = shiftOf(el);
        const ml = parseFloat(cs.marginLeft) || 0; c.style.marginLeft = (ml + (T - g.l) - base) + 'px';
      }
      if (W != null) { c.style.width = W + 'px'; if (isCtl) c.style.minWidth = '0'; c.style.maxWidth = 'none'; }
      else if (c.style.maxWidth && sp > 1) c.style.maxWidth = (parseFloat(c.style.maxWidth) * sp) + 'px';   // truncated text gets the extra room
      shift.set(c, T - g.l);
      if (container && c.tagName === 'TABLE') c.querySelectorAll('col').forEach(col => { if (col.style.width) col.style.width = (parseFloat(col.style.width) * W / g.w) + 'px'; });
      if (container) { maps.set(c, { ol: g.l, ow: g.w, nl: T, nw: W }); visit(c); }
    }
  };
  visit(app);
}

/* ---------------- scaling ---------------- */
const ZOOM = 0.78;
function stageLayout(pushed) {   // scale + left offset of the 1512px frame, with or without the Current Tasks panel open
  let k = Math.max(0.5, Math.min(ZOOM, (window.innerWidth - 24) / 1512));
  const [IL, IR] = colBand('--issuer-w');   // issuer column on the canvas
  if (pushed) k = Math.max(0.5, Math.min(k, (window.innerWidth - 340) / (IR - IL)));   // narrow windows: shrink a little so the page fits beside the open panel
  let x = Math.max(0, (window.innerWidth - 1512 * k) / 2);
  // when the Current Tasks slide-out is open, push the page right: centre the 1000px column in the space beside it
  if (pushed) { const pw = 300;   // the slide-out is drawn at real size (not scaled with the page)
    x = Math.max(x, Math.min(pw + (window.innerWidth - pw - 1512 * k) / 2, window.innerWidth - 16 - IR * k), pw + 24 - IL * k); }
  return { k, x };
}
function fit() {
  const st = document.getElementById('stage');
  // Render the 1512px Figma frame at admin-portal density (~0.78 → 18px body text ≈ 14px) and centre it.
  const pushed = !!document.querySelector('#dock .tasks');
  const { k, x } = stageLayout(pushed);
  const ft = $app.querySelector('.footer'); if (ft) ft.style.left = pushed ? Math.max(25, (300 + 16 - x) / k) + 'px' : '';
  const ihIn = document.querySelector('#ihead .ih-in');
  if (ihIn) {   // the header is re-rendered each time, so start it where the last one was and let it slide
    const target = (pushed ? x + colBand('--issuer-w')[0] * k : Math.max(0, (window.innerWidth - Math.min(cssPx('--issuer-w'), window.innerWidth)) / 2)) + 'px';
    if (!ihIn.dataset.placed) { ihIn.dataset.placed = '1'; if (UI.lastIhM) { ihIn.style.transition = 'none'; ihIn.style.marginLeft = UI.lastIhM; void ihIn.offsetWidth; ihIn.style.transition = ''; } }
    ihIn.style.marginLeft = target; UI.lastIhM = target;
  } else UI.lastIhM = '';
  if (!document.body.classList.contains('fit-ready')) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('fit-ready')));
  // slide the page only within one kind of page; jumping between kinds snaps — the slide there has nothing to
  // animate and can leave Chrome with a stale horizontal scroll area (checkout sits on the issuer page, so same kind)
  const kind = parse().name === 'checkout' ? 'issuer' : parse().name;
  if (UI.lastFitKind !== kind) { st.style.transition = 'none'; st.style.transform = `translateX(${x}px) scale(${k})`; void st.offsetWidth; st.style.transition = ''; UI.lastFitKind = kind; }
  else st.style.transform = `translateX(${x}px) scale(${k})`;
  const isAuth = !!($app.firstElementChild && $app.firstElementChild.classList.contains('auth'));
  document.body.classList.toggle('in-auth', isAuth); document.body.classList.toggle('in-app', !isAuth);
  document.body.style.setProperty('--k', k);
  document.body.style.setProperty('--gx', (x / k) + 'px');                 // left gutter in frame px: lets full-bleed panels (checkout) reach the window edges
  document.body.style.setProperty('--vwf', (window.innerWidth / k) + 'px');
  const appEl = $app.firstElementChild;
  const ihEl = document.getElementById('ihead'), spacer = $app.querySelector('.fund-top');
  if (spacer) {
    ihEl.style.top = (80 * k) + 'px';
    const hh = ihEl.hidden ? 0 : ihEl.offsetHeight / k;
    spacer.style.height = hh + 'px';
    const dk = document.getElementById('dock'), top = 80 * k;   // slide-out runs from the bottom of the nav bar
    dk.style.top = top + 'px';
    const din = dk.querySelector('.dock-in'); if (din) din.style.height = (window.innerHeight - top) + 'px';
  }
  let h = Math.max(982, window.innerHeight / k);   // fill the window so side panels and the footer reach the bottom
  if (appEl && appEl.classList.contains('app')) {
    appEl.style.height = '';
    const top = appEl.getBoundingClientRect().top;
    appEl.querySelectorAll('.abs, .ag, .tbl, .sp, .dash-flow, .fund-content, .co-main, .set-card, .doc-tbl, .menu, div[style*="height"]').forEach(el => { if (el.closest('.tasks')) return; const r = el.getBoundingClientRect(); const pad = el.matches('.fund-content, .co-main') ? 0 : 90; /* room below the last item, clear of the footer */ if (r.height) h = Math.max(h, (r.bottom - top) / k + pad); });
    appEl.style.height = Math.ceil(h) + 'px';
  }
  // sign-in / sign-up: dock the logo + card + copyright stack at one top for every auth screen (sized for the taller
  // sign-up stack) so switching screens or showing an error only grows the card downward; the card eases to its new height
  if (appEl && appEl.classList.contains('auth') && appEl.querySelector('.auth-stack')) {
    const view = window.innerHeight / k;                          // window height in canvas px
    appEl.style.height = Math.max(982, view) + 'px';
    const stack = appEl.querySelector('.auth-stack'), card = stack.querySelector('.auth-card');
    const REF = 640;                                               // sign-up stack height (logo → copyright), canvas px
    stack.style.top = Math.max(16, (view - REF) / 2) + 'px';
    const natural = card.offsetHeight, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (UI.lastCardPx && Math.abs(UI.lastCardPx - natural) > 1 && !calm) {
      card.style.transition = 'none'; card.style.height = UI.lastCardPx + 'px'; void card.offsetHeight;
      card.style.transition = 'height .32s cubic-bezier(.2,.8,.2,1)'; card.style.height = natural + 'px';
      const settle = () => { card.style.height = ''; card.style.transition = ''; };
      card.addEventListener('transitionend', settle, { once: true }); setTimeout(settle, 420);   // fallback if the transition never reports (e.g. background tab)
    }
    UI.lastCardPx = natural;
    // copyright + Privacy Policy pinned to the window's bottom-left corner (16px in), whatever the frame offset
    const foot = appEl.querySelector('.auth-foot');
    if (foot) { foot.style.left = ((16 - x) / k) + 'px'; foot.style.top = (view - foot.offsetHeight - 12 / k) + 'px'; }
    h = Math.max(982, view);
  }
  document.body.style.height = (h * k) + 'px';
  const ov = document.getElementById('ov'); ov.style.transform = `scale(${k})`; ov.style.width = (window.innerWidth / k) + 'px'; ov.style.setProperty('--ox', ((window.innerWidth / k - 1512) / 2) + 'px');   /* pop-ups centre on the window, not the (possibly pushed) page */ ov.style.height = (window.innerHeight / k) + 'px';
}
window.addEventListener('resize', fit);

if (parse().name === 'settings') prefillSettings();
if (!location.hash) location.replace(db.session ? '#/dashboard' : '#/login');
render();
})();

/* shared table helper (used by investors, checkout, access and invoices) */
function agrid(left, top, width, head, rows, opts = {}) {
  const th = `<div class="ag-th">${head.map(([t, x, extra='']) => `<span style="left:${x}px;${extra}">${t}</span>`).join('')}</div>`;
  const body = rows.map(r => `<div class="ag-tr ${r.cls||''}" style="height:${r.h||50}px">${r.cells.map(([html, x, extra='']) => `<span style="left:${x}px;top:${r.ty!=null?r.ty:13}px;${extra}">${html}</span>`).join('')}</div>`).join('');
  return `<div class="ag" style="left:${left}px;top:${top}px;width:${width}px;${opts.style||''}">${th}${body}</div>`;
}
