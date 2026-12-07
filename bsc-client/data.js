/* Blue Sky client app — data layer: seed data, persistence (localStorage) and domain rules.
   All names, people and numbers below are fictional demo data. */
(() => {
'use strict';
const KEY = 'bsc-client-demo-v1';

/* ---------- reference data ---------- */
const STATES = {
  AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'Washington DC',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',PR:'Puerto Rico',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',VI:'US Virgin Islands',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',
};
// state notice-filing fees used by checkout (demo values; CA and CO match the design)
const FEES = { CA:575, CO:325, TX:520, NY:300, FL:450, IL:100, MA:250, NJ:250, PA:300, WA:300, GA:250, AZ:250, AR:300, AL:300, AK:600, CT:150, MD:100, ID:50, MN:300, NV:500, OR:250, UT:100, VA:250, NC:350, OH:100, MI:100, KS:295, DC:250, PR:300, VI:150, TN:500, WI:200, MO:100, IN:100, KY:250, LA:300, NH:500, VT:600, RI:300, DE:300, SC:300, OK:250, IA:100, NE:200, SD:200, ND:200, MT:200, WY:200, NM:350, HI:200, ME:300, MS:300, WV:125 };
const EFD_FEE = 160;

/* ---------- deterministic random for seed ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const FIRST = ['James','Maria','Robert','Linda','Michael','Priya','David','Elena','Daniel','Grace','Thomas','Sofia','Kevin','Hannah','Brian','Aisha','Marcus','Julia','Ethan','Naomi','Victor','Chloe','Raymond','Leah','Oscar','Ingrid','Samuel','Mei','Andre','Fiona'];
const LAST  = ['Whitaker','Okafor','Lindqvist','Castillo','Brennan','Nakamura','Hale','Petrov','Abernathy','Delgado','Fairchild','Moreau','Sutherland','Kowalski','Iverson','Thornton','Banerjee','Calloway','Vance','Ashford','Mercer','Holloway','Quintero','Langston','Pemberton','Rourke','Sinclair','Yamada','Everett','Galloway'];
let idc = 1000;
const uid = (p) => `${p}${++idc}`;

function mkInvestors(n, states, from = '2026-01-06') {
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(from); d.setDate(d.getDate() + Math.floor(rnd() * 120));
    out.push({ id: uid('inv'), name: `${pick(FIRST)} ${pick(LAST)}`, state: pick(states), dateOfSale: iso(d),
      amount: [50000,100000,150000,250000,500000,750000,1000000][Math.floor(rnd()*7)], accredited: rnd() > 0.12, isNew: rnd() > 0.8 });
  }
  return out;
}
const iso = d => new Date(d).toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return iso(x); };
const TODAY = () => iso(new Date());

/* filing = one notice filing obligation for one jurisdiction (or Form D with the SEC) */
const F = (jur, status, extra = {}) => ({ id: uid('fil'), jur, status, type: 'initial', lastFilingDate: null, renewalDeadline: null, history: [], ...extra });
const H = (date, text, status) => ({ date, text, status });

function seedData() {
  seed = 7; idc = 1000;
  const today = TODAY();
  const user = { id: 'u1', firstName: 'Alex', lastName: 'Morgan', email: 'alex.morgan@ahasponsor.example', password: 'bluesky123', phone: '(415) 555-0142', title: 'Managing Director',
    agreedAt: '2025-11-02', signature: 'Alex Morgan', prefs: { email: true, deadlines: true, invoices: true, weekly: false } };

  const sponsors = [
    { id: 'sp1', name: 'Aha’s Sponsor Company', phone: '(303) 555-0188', address: { a1: '1 Main St', a2: 'Suite 400', country: 'United States', city: 'Boulder', state: 'CO', zip: '80304' } },
    { id: 'sp2', name: 'Harbor Peak Capital', phone: '(626) 555-0110', address: { a1: '350 Colorado Blvd', a2: '', country: 'United States', city: 'Pasadena', state: 'CA', zip: '91101' } },
    { id: 'sp3', name: 'Northwind Ventures', phone: '(512) 555-0199', address: { a1: '900 Congress Ave', a2: 'Floor 12', country: 'United States', city: 'Austin', state: 'TX', zip: '78701' } },
    { id: 'sp4', name: 'Summit Ridge Partners', phone: '(212) 555-0173', address: { a1: '11 Madison Ave', a2: '', country: 'United States', city: 'New York', state: 'NY', zip: '10010' } },
  ];

  const baseFormD = (name, extra = {}) => ({
    issuerName: name, jurisdiction: 'Delaware', entityType: 'Limited Partnership', yearOfInc: 'Over Five Years Ago', incYear: '', previousNames: '',
    addr1: '1 Main St', addr2: '', city: 'Boulder', state: 'CO', zip: '80304', phone: '(609) 712-0995',
    related: [{ first: 'Alex', last: 'Morgan', roles: ['Executive Officer','Promoter'] }],
    industry: 'Hedge Fund', registered40: 'No', issuerSize: 'Decline to Disclose',
    exemptions: ['Rule 506(b)', 'Rule 504 (b)(1)(i)', 'Securities Act Section 4(a)(5)'], icaSections: ['Section 3(c)(2)', 'Section 3(c)(10)'],
    filingType: 'New Notice', firstSaleDate: '', firstSaleYetToOccur: true, moreThanYear: 'Yes',
    securities: ['Pooled Investment Fund Interests'], businessCombination: '', minInvestment: '100000',
    salesCompNone: true, totalOffering: '', totalOfferingIndef: true, totalSold: '0', remainingIndef: true, clarification: '',
    nonAccredited: 'No', investorsSoFar: '10', commissions: '0', finders: '0', proceedsToInsiders: '0', ...extra });

  const issuers = [];
  const addIssuer = (o) => { const x = { id: uid('iss'), closed: false, edgar: 'filed', formId: null, cert506d: null, consent: { status: 'none' }, formDVersions: [], formD: null, investors: [], filings: [], ...o }; issuers.push(x); return x; };

  /* --- Aha's Sponsor Company --- */
  const grove = addIssuer({ sponsorId: 'sp1', name: 'The Grove Fund', existingFormD: 'I don’t know', edgar: 'pending',
    formD: null, formDVersions: [], investors: [], filings: [F('FORMD', 'pre')] });
  grove.formId = null;
  // design shows 4 investors (3 CA, 1 CO) on checkout
  grove.investors = [
    { id: uid('inv'), name: 'Daniel Whitaker', state: 'CA', dateOfSale: '2026-01-06', amount: 250000, accredited: true, isNew: false },
    { id: uid('inv'), name: 'Priya Nakamura', state: 'CA', dateOfSale: '2026-01-06', amount: 250000, accredited: true, isNew: false },
    { id: uid('inv'), name: 'Marcus Castillo', state: 'CA', dateOfSale: '2026-01-06', amount: 250000, accredited: true, isNew: false },
    { id: uid('inv'), name: 'Elena Brennan', state: 'CO', dateOfSale: '2026-01-06', amount: 250000, accredited: true, isNew: false },
  ];
  grove.filings = [F('FORMD', 'pre'), F('CA', 'pre'), F('CO', 'pre')];

  addIssuer({ sponsorId: 'sp1', name: 'Treat Day Fund', existingFormD: 'I have filed a Form D but no EDGAR Next Access', edgar: 'pending',
    formId: { complete: true }, cert506d: { signedAt: '2026-11-10', by: 'Alex Morgan' }, consent: { status: 'approved', ackAt: '2026-11-11', uploadedAt: '2026-11-14', file: 'TreatDay_EDGAR_Consent_notarized.pdf' },
    formD: baseFormD('Treat Day Fund'), formDVersions: [{ date: '2026-11-12T15:45:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(6, ['TX','NY','FL']), filings: [] });

  /* --- Harbor Peak Capital (established, several funds) --- */
  const hv = addIssuer({ sponsorId: 'sp2', name: 'HappyValley Convertible Arbitrage Fund LP', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-02-01', by: 'Alex Morgan' },
    consent: { status: 'approved', ackAt: '2025-02-01', uploadedAt: '2025-02-03', file: 'HappyValley_consent.pdf' }, formD: baseFormD('HappyValley Convertible Arbitrage Fund LP'),
    formDVersions: [{ date: '2025-12-12T15:45:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }], investors: mkInvestors(3, ['AL','CA','CO','DC','MA']) });
  hv.investors = [ ...mkInvestors(1, ['AL']), ...mkInvestors(1, ['CA']), ...mkInvestors(1, ['CO']) ];
  hv.investors.push(...mkInvestors(1, ['DC']), ...mkInvestors(1, ['MA']));
  hv.investors = hv.investors.slice(0, 5);
  hv.filings = ['FORMD','AL','CA','CO','DC','MA'].map(j => F(j, 'complete', { lastFilingDate: '2025-12-12', renewalDeadline: '2026-12-12', history: [H('2025-12-12', 'Initial notice filing accepted', 'Filing Complete')] }));

  const pas = addIssuer({ sponsorId: 'sp2', name: 'Pasadena Investors Privates HPC XVIII, LLC', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-03-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Pasadena Investors Privates HPC XVIII, LLC', { industry: 'Private Equity Fund' }), formDVersions: [{ date: '2025-09-02T10:15:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: [...mkInvestors(1, ['CT']), ...mkInvestors(1, ['DC'])] });
  pas.filings = [F('FORMD', 'complete', { lastFilingDate: '2025-09-02', renewalDeadline: '2026-09-02', history: [H('2025-09-02','Form D filed with SEC','Filing Complete')] }),
    F('CT', 'past_due', { lastFilingDate: '2025-10-15', renewalDeadline: '2026-10-15', history: [H('2025-10-15','Initial notice filing accepted','Filing Complete')] }),
    F('DC', 'past_due', { lastFilingDate: '2025-10-20', renewalDeadline: '2026-10-20', history: [H('2025-10-20','Initial notice filing accepted','Filing Complete')] })];

  const sr = addIssuer({ sponsorId: 'sp2', name: 'San Ramon Convertible Arbitrage Fund, Investors Privates HPC XV, LLC', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-01-10', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('San Ramon Convertible Arbitrage Fund, Investors Privates HPC XV, LLC'), formDVersions: [{ date: '2025-06-20T09:00:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: [...mkInvestors(1, ['AL']), ...mkInvestors(1, ['CA']), ...mkInvestors(1, ['CO'])] });
  sr.filings = ['FORMD','AL','CA','CO'].map(j => F(j, 'complete', { lastFilingDate: '2025-06-20', renewalDeadline: addDays(today, 21), history: [H('2025-06-20','Initial notice filing accepted','Filing Complete')] }));

  const cedar = addIssuer({ sponsorId: 'sp2', name: 'Cedar Ridge Income Fund II', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-04-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Cedar Ridge Income Fund II', { industry: 'Real Estate' }), formDVersions: [{ date: '2026-02-11T14:30:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(25, ['CA','AL','CO','CT','AZ','GA','AR','ID','MN']) });
  cedar.filings = [F('FORMD','complete',{ lastFilingDate:'2026-02-11', renewalDeadline:'2027-02-11', history:[H('2026-02-11','Form D filed with SEC','Filing Complete')] }),
    ...[...new Set(cedar.investors.map(i => i.state))].map(j => j === 'CA' ? F('CA','pre') : ['AZ','AR','GA'].includes(j) ? F(j,'paid',{ history:[H('2026-11-20','Invoice paid — filing in progress','Paid, Filing Pending')] }) : ['ID','MN'].includes(j) ? F(j,'invoiced') : F(j,'complete',{ lastFilingDate:'2026-02-20', renewalDeadline:'2027-02-20', history:[H('2026-02-20','Initial notice filing accepted','Filing Complete')] }))];

  const lake = addIssuer({ sponsorId: 'sp2', name: 'Lakeshore Growth Partners', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-04-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Lakeshore Growth Partners', { industry: 'Venture Capital Fund' }), formDVersions: [{ date: '2026-03-05T11:00:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: [...mkInvestors(3, ['CO']), ...mkInvestors(3, ['CT']), ...mkInvestors(3, ['DC'])] });
  lake.filings = ['FORMD','CO','CT','DC'].map(j => F(j, 'complete', { lastFilingDate: '2026-03-05', renewalDeadline: '2027-03-05', history: [H('2026-03-05','Initial notice filing accepted','Filing Complete')] }));

  /* --- Northwind Ventures --- */
  const nw = addIssuer({ sponsorId: 'sp3', name: 'Northwind Seed Fund III', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-05-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Northwind Seed Fund III', { industry: 'Venture Capital Fund' }), formDVersions: [{ date: '2025-12-01T10:00:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(14, ['TX','NY','IL','WA']) });
  nw.filings = [F('FORMD','complete',{ lastFilingDate:'2025-12-01', renewalDeadline: addDays(today, 12), history:[H('2025-12-01','Form D filed with SEC','Filing Complete')] }),
    ...[...new Set(nw.investors.map(i => i.state))].map(j => F(j, j === 'TX' ? 'past_due' : 'complete', { lastFilingDate:'2025-11-10', renewalDeadline: j === 'TX' ? addDays(today, -9) : addDays(today, 18), history:[H('2025-11-10','Initial notice filing accepted','Filing Complete')] }))];

  const nwo = addIssuer({ sponsorId: 'sp3', name: 'Northwind Opportunity Fund', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-05-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Northwind Opportunity Fund'), formDVersions: [{ date: '2026-04-15T16:20:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(9, ['CO','CT','DC']) });
  nwo.filings = ['FORMD','CO','CT','DC'].map(j => F(j, 'complete', { lastFilingDate: '2026-04-15', renewalDeadline: '2027-04-15', history: [H('2026-04-15','Initial notice filing accepted','Filing Complete')] }));
  nwo.filings.push(F('AK', 'complete', { lastFilingDate: '2025-12-12', renewalDeadline: '2026-12-12', history: [H('2025-12-12','Initial notice filing accepted','Filing Complete')] }));
  nwo.filings.push(F('PR', 'paid', { history: [H('2026-11-18','Invoice paid — filing in progress','Paid, Filing Pending')] }));

  const bb = addIssuer({ sponsorId: 'sp3', name: 'Bluebird Real Estate LP', existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2025-05-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Bluebird Real Estate LP', { industry: 'Real Estate' }), formDVersions: [{ date: '2026-06-01T09:30:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(7, ['FL','GA','NC']) });
  bb.filings = [F('FORMD','complete',{ lastFilingDate:'2026-06-01', renewalDeadline:'2027-06-01', history:[H('2026-06-01','Form D filed with SEC','Filing Complete')] }),
    ...[...new Set(bb.investors.map(i => i.state))].map(j => F(j, 'complete', { lastFilingDate:'2026-06-10', renewalDeadline:'2027-06-10', history:[H('2026-06-10','Initial notice filing accepted','Filing Complete')] })),
    F('VI', 'invoiced'), F('FL', 'closed', { closedOn: '2026-07-20', history: [H('2026-07-20','Offering closed in state','Closed')] })];
  bb.filings = bb.filings.filter((f, i, a) => a.findIndex(x => x.jur === f.jur) === i || f.status === 'closed');

  /* --- Summit Ridge (closed issuer) --- */
  const sum = addIssuer({ sponsorId: 'sp4', name: 'Summit Ridge Credit Fund', closed: true, existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2024-05-01', by: 'Alex Morgan' },
    consent: { status: 'approved' }, formD: baseFormD('Summit Ridge Credit Fund', { industry: 'Other Investment Fund' }), formDVersions: [{ date: '2024-05-01T09:30:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
    investors: mkInvestors(5, ['NY','NJ']) });
  sum.filings = ['FORMD','NY','NJ'].map(j => F(j, 'closed', { closedOn: '2026-01-15', lastFilingDate: '2025-05-01', history: [H('2025-05-01','Renewal accepted','Filing Complete'), H('2026-01-15','Offering closed','Closed')] }));

  // closed issuers under Harbor Peak Capital
  [['Harbor Peak Opportunity Fund I, LP', ['CA','AZ','NV'], '2025-11-30', 7], ['Harbor Peak Real Estate Partners II', ['CA','OR'], '2026-03-31', 4], ['HPC Bridge Lending Fund, LLC', ['CA','TX','FL'], '2026-06-30', 6]]
    .forEach(([name, states, closedOn, n]) => {
      const c = addIssuer({ sponsorId: 'sp2', name, closed: true, existingFormD: 'I have current EDGAR Next Access', formId: { complete: true }, cert506d: { signedAt: '2024-03-01', by: 'Alex Morgan' },
        consent: { status: 'approved' }, formD: baseFormD(name, { industry: 'Other Investment Fund' }), formDVersions: [{ date: '2024-03-01T10:00:00', by: 'Alex Morgan', email: 'alex.morgan@ahasponsor.example' }],
        investors: mkInvestors(n, states) });
      c.filings = ['FORMD', ...states].map(j => F(j, 'closed', { closedOn, lastFilingDate: '2025-03-01', history: [H('2025-03-01','Renewal accepted','Filing Complete'), H(closedOn,'Offering closed','Closed')] }));
    });

  // two "additional" filings on The Grove Fund to mirror the design (no current investors in these states)
  grove.filings.push(F('AR','paid',{ additional:true, history:[H('2026-11-21','Invoice paid — filing in progress','Paid, Filing Pending')] }), F('CT','closed',{ additional:true, closedOn:'2026-07-20', history:[H('2026-07-20','Offering closed in state','Closed')] }));

  const invoices = [
    { id: 'INV-24051', issuerId: hv.id, date: '2026-02-04T16:48:00', amount: 3231, filings: ['FORMD','CA','TX','AL','CO'], status: 'paid', method: 'card', paidAt: '2026-02-04' },
    { id: 'INV-24052', issuerId: pas.id, date: '2026-02-04T16:48:00', amount: 3231, filings: ['CA','TX','GA','IL','CT','DC','NY','MA'], status: 'paid', method: 'ach', paidAt: '2026-02-09' },
    { id: 'INV-24053', issuerId: sr.id, date: '2026-02-04T16:48:00', amount: 3231, filings: ['FORMD','GA'], status: 'paid', method: 'wire', paidAt: '2026-02-06' },
    { id: 'INV-24110', issuerId: cedar.id, date: '2026-11-20T10:12:00', amount: 1210, filings: ['ID','MN'], status: 'unpaid', method: 'ach' },
    { id: 'INV-24111', issuerId: bb.id, date: '2026-11-22T13:40:00', amount: 310, filings: ['VI'], status: 'unpaid', method: 'wire' },
    { id: 'INV-24098', issuerId: cedar.id, date: '2026-11-19T09:05:00', amount: 960, filings: ['AZ','AR','GA'], status: 'paid', method: 'card', paidAt: '2026-11-19' },
    { id: 'INV-24099', issuerId: nwo.id, date: '2026-11-18T15:30:00', amount: 460, filings: ['PR'], status: 'paid', method: 'card', paidAt: '2026-11-18' },
    { id: 'INV-24100', issuerId: grove.id, date: '2026-11-21T11:00:00', amount: 460, filings: ['AR'], status: 'paid', method: 'card', paidAt: '2026-11-21' },
  ];

  const notifications = [
    { id: 'n1', date: addDays(today, -1), text: 'Texas renewal for Northwind Seed Fund III is past due.', link: `#/issuer/${nw.id}/filings`, read: false },
    { id: 'n2', date: addDays(today, -2), text: 'Connecticut and Washington DC renewals for Pasadena Investors Privates HPC XVIII, LLC are past due.', link: `#/issuer/${pas.id}/filings`, read: false },
    { id: 'n3', date: addDays(today, -3), text: 'Invoice INV-24110 ($1,210.00) is awaiting payment.', link: '#/invoices', read: false },
    { id: 'n4', date: addDays(today, -4), text: 'The Grove Fund has 3 onboarding tasks left.', link: `#/issuer/${grove.id}/documents`, read: false },
    { id: 'n5', date: addDays(today, -6), text: 'San Ramon Convertible Arbitrage Fund renewals are due in 3 weeks.', link: `#/issuer/${sr.id}/filings`, read: false },
    { id: 'n6', date: addDays(today, -8), text: 'Notarized EDGAR consent for Treat Day Fund was approved. BSC is filing your Form ID.', link: '#/dashboard', read: false },
    { id: 'n7', date: addDays(today, -10), text: 'Invoice INV-24098 was paid. Arizona, Arkansas and Georgia filings are in progress.', link: '#/invoices', read: false },
  ];

  return { version: 1, hpClosedAdded: true, session: null, users: [user], sponsors, issuers, invoices, notifications, seq: 24112 };
}

/* ---------- store ---------- */
let DB;
function load() {
  try { DB = JSON.parse(localStorage.getItem(KEY)); } catch { DB = null; }
  if (!DB || DB.version !== 1) { DB = seedData(); save(); }
  // older saved demos: add the closed Harbor Peak issuers without wiping the user's changes
  if (!DB.hpClosedAdded) {
    const fresh = seedData(), have = new Set(DB.issuers.map(i => i.name)), ids = new Set(DB.issuers.map(i => i.id));
    fresh.issuers.filter(i => i.sponsorId === 'sp2' && i.closed && !have.has(i.name)).forEach(i => { while (ids.has(i.id)) i.id += 'c'; ids.add(i.id); DB.issuers.push(i); });
    DB.hpClosedAdded = true; save();
  }
  return DB;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch {} }
function reset() { DB = seedData(); save(); return DB; }

/* ---------- domain rules ---------- */
const money = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const daysUntil = d => Math.round((new Date(d) - new Date(TODAY())) / 864e5);

// effective status of a filing today (renewal deadlines roll over into "due soon" / "past due")
function filingStatus(f) {
  if (['complete'].includes(f.status) && f.renewalDeadline) {
    const n = daysUntil(f.renewalDeadline);
    if (n < 0) return 'past_due';
    if (n <= 30) return 'due_soon';
  }
  return f.status;
}
// one vocabulary for filing status, used on every screen
const STATUS_LABEL = { pre: 'Action required', invoiced: 'Invoice open', paid: 'Paid, filing pending', complete: 'Filed & current', past_due: 'Past due', due_soon: 'Renewal due soon', closed: 'Closed' };

function tasksFor(iss) {
  const done = {
    formId: !!(iss.formId && iss.formId.complete),
    cert: !!iss.cert506d,
    consent: ['acknowledged','uploaded','approved','rejected'].includes(iss.consent.status),
    formD: iss.formDVersions.length > 0,
    investors: iss.investors.length > 0,
    notarized: ['uploaded','approved'].includes(iss.consent.status),
  };
  const current = [], upcoming = [];
  if (iss.consent.status === 'rejected') current.push({ key: 'reupload', label: 'Re-Upload Notarized Documents', alert: true, note: iss.consent.rejectReason });
  current.push({ key: 'formId', label: 'Complete form D information', done: done.formId });
  current.push({ key: 'cert', label: 'Sign Rule 506(d) Certification', done: done.cert });
  current.push({ key: 'consent', label: 'Sign EDGAR & NASAA Consent', done: done.consent });
  current.push({ key: 'formD', label: 'Complete form D Questionnaire', done: done.formD });
  current.push({ key: 'investors', label: 'Upload Investor List', done: done.investors });
  const notar = { key: 'notarized', label: 'Upload Notarized Documents', done: done.notarized };
  if (iss.consent.status === 'acknowledged') current.push(notar);
  else if (iss.consent.status !== 'rejected' && !done.notarized) upcoming.push(notar);
  const open = current.filter(t => !t.done).length;
  return { current, upcoming, open, allDone: open === 0 && upcoming.length === 0 && iss.consent.status !== 'rejected' };
}
const isOnboarding = iss => !iss.closed && (!tasksFor(iss).allDone || iss.edgar === 'pending');

// summary used by dashboard rows
function issuerSummary(iss) {
  const fs = iss.filings.filter(f => f.jur !== 'FORMD' && !f.additional && f.status !== 'closed');
  const eff = fs.map(f => ({ f, s: filingStatus(f) }));
  const past = eff.filter(x => x.s === 'past_due').map(x => x.f.jur);
  const soon = eff.filter(x => x.s === 'due_soon').map(x => x.f.jur);
  const inc  = eff.filter(x => ['pre','invoiced'].includes(x.s)).map(x => x.f.jur);
  let pill;
  if (past.length) pill = ['pastdue', `Past Due (${past.length})`];
  else if (inc.length) pill = ['incomplete', `Incomplete (${inc.length})`];
  else if (soon.length) pill = ['duesoon', `Due Soon (${soon.length})`];
  else pill = ['faint', isOnboarding(iss) ? 'Onboarding' : 'Up to Date'];
  const states = [...new Set(iss.investors.map(i => i.state))];
  return { past, soon, inc, pill, states };
}

window.BSC = { KEY, STATES, FEES, EFD_FEE, load, save, reset, get db() { return DB; }, uid: (p) => `${p}${Date.now().toString(36)}${Math.floor(Math.random()*1e4)}`,
  money, iso, addDays, TODAY, daysUntil, filingStatus, STATUS_LABEL, tasksFor, isOnboarding, issuerSummary };
})();
