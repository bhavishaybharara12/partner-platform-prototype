/* =====================================================================
   smallcase Partner Platform — interactive prototype
   Single-file React app (no build step). Maps to the Partner Platform PRD.
   ===================================================================== */
const { useState, useMemo, useEffect, useRef } = React;

/* ============================== CONFIG ============================== */

// Reference "today" so relative dates / countdowns are stable.
const TODAY = new Date(2026, 5, 2); // 2026-06-02

const TONES = {
  red:    { chip: 'bg-rose-50 text-rose-700 ring-rose-600/20',     dot: 'bg-rose-500',    bar: 'bg-rose-500' },
  orange: { chip: 'bg-orange-50 text-orange-700 ring-orange-600/20', dot: 'bg-orange-500', bar: 'bg-orange-500' },
  amber:  { chip: 'bg-amber-50 text-amber-800 ring-amber-600/20',   dot: 'bg-amber-500',  bar: 'bg-amber-500' },
  blue:   { chip: 'bg-sky-50 text-sky-700 ring-sky-600/20',         dot: 'bg-sky-500',    bar: 'bg-sky-500' },
  violet: { chip: 'bg-violet-50 text-violet-700 ring-violet-600/20', dot: 'bg-violet-500', bar: 'bg-violet-500' },
  green:  { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
  gray:   { chip: 'bg-slate-100 text-slate-600 ring-slate-500/20',  dot: 'bg-slate-400',  bar: 'bg-slate-400' },
};

// Pending actions — priority + presentation (PRD 3.4.2 FR15)
const PA = {
  renewal_grace: { label: 'Renewal · Grace Period',  short: 'Renewal',    priority: 1, tone: 'red',    icon: 'renew',  cta: 'Renew subscription', flow: 'subscription' },
  renewal_unsub: { label: 'Renewal · Resubscribe',   short: 'Resubscribe',priority: 2, tone: 'orange', icon: 'renew',  cta: 'Resubscribe',        flow: 'subscription' },
  repair:        { label: 'Repair',                  short: 'Repair',     priority: 3, tone: 'amber',  icon: 'wrench', cta: 'Repair smallcase',   flow: 'order' },
  rebalance:     { label: 'Rebalance',               short: 'Rebalance',  priority: 4, tone: 'blue',   icon: 'refresh',cta: 'Apply rebalance',    flow: 'order' },
  invest_more:   { label: 'Invest More Reminder',    short: 'Invest More',priority: 5, tone: 'violet', icon: 'plus',   cta: 'Invest more',        flow: 'order' },
};
const PA_ORDER = Object.keys(PA).sort((a, b) => PA[a].priority - PA[b].priority);

// Fresh actions — priority order (PRD 3.4.2 second FR15)
const FRESH = [
  { key: 'subscribe',   label: 'Subscribe',         priority: 1, icon: 'renew',    flow: 'subscription', desc: 'New / requested-access subscription' },
  { key: 'buy',         label: 'Buy (new)',         priority: 2, icon: 'cart',     flow: 'order',        desc: 'First buy of a new smallcase' },
  { key: 'invest_more', label: 'Invest More',       priority: 3, icon: 'plus',     flow: 'order',        desc: 'Add to an existing position' },
  { key: 'start_sip',   label: 'Start SIP',         priority: 4, icon: 'calendar', flow: 'order',        desc: 'Set up a recurring SIP', mtfBlocked: true },
  { key: 'profile',     label: 'Smallcase Profile', priority: 5, icon: 'user',     flow: 'profile',      desc: 'Open smallcase profile / details' },
  { key: 'edit_sip',    label: 'Edit SIP',          priority: 6, icon: 'edit',     flow: 'order',        desc: 'Modify an existing SIP', mtfBlocked: true },
];

// Smallcases mapped to the broker — used by FR15 fresh-action smallcase picker
const BROKER_SMALLCASES = [
  { name: 'All Weather Investing',    manager: 'Windmill Capital',    type: 'Equity', scid: 'SCAW0001' },
  { name: 'Top 100 Stocks',           manager: 'Windmill Capital',    type: 'Equity', scid: 'SCTOP001' },
  { name: 'House of Tata',            manager: 'Windmill Capital',    type: 'Equity', scid: 'SCHT0001' },
  { name: 'Smart Beta',               manager: 'Windmill Capital',    type: 'Equity', scid: 'SCSB0001' },
  { name: 'IT Tracker',               manager: 'Windmill Capital',    type: 'Equity', scid: 'SCIT0001' },
  { name: 'Brand Value',              manager: 'Windmill Capital',    type: 'Equity', scid: 'SCBV0001' },
  { name: 'Banking Tracker',          manager: 'Windmill Capital',    type: 'Equity', scid: 'SCBT0001' },
  { name: 'Capitalmind Momentum',     manager: 'Capitalmind',         type: 'Equity', scid: 'SCCM0001' },
  { name: 'Dividend Aristocrats',     manager: 'Niveshaay',           type: 'Equity', scid: 'SCDA0001' },
  { name: 'Omniscience Multifactor',  manager: 'Omniscience Capital', type: 'Equity', scid: 'SCOM0001' },
  { name: 'Equity & Gold',            manager: 'smallcase Managers',  type: 'Equity', scid: 'SCEG0001' },
  { name: 'Green Energy',             manager: 'Wright Research',     type: 'Equity', scid: 'SCGE0001' },
  { name: 'Wright Momentum',          manager: 'Wright Research',     type: 'Equity', scid: 'SCWM0001' },
  { name: 'Gold & PSU Debt',          manager: 'smallcase Managers',  type: 'MF',     scid: 'SCGP0001' },
  { name: 'Leveraged Largecap',       manager: 'smallcase Managers',  type: 'MTF',    scid: 'SCLL0001' },
];

// ISCID states (PRD 3.4.3 FR16–FR18)
const ISCID = {
  valid:   { label: 'Valid',          tone: 'green', desc: 'No pending repairs and all batches complete. Fresh actions available.' },
  invalid: { label: 'Pending Repair', tone: 'amber', desc: 'Incomplete previous batch. Hard-blocked except subscription renewal.' },
  placed:  { label: 'Order Placed',   tone: 'blue',  desc: 'Orders sent to broker, execution pending. Hard-blocked except renewal.' },
};

const ELIGIBLE = {
  'dealer@zerodha.com':   { persona: 'dealer', name: 'Rohit Deshpande' },
  'rm@zerodha.com':       { persona: 'rm',     name: 'Sneha Iyer' },
  'business@smallcase.com': { persona: 'admin', name: 'Business Team' },
};
const BROKER_DISPLAY = 'Zerodha';

/* ============================== UTILS ============================== */
const cx = (...a) => a.filter(Boolean).join(' ');

function formatINR(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? '-' : '') + '₹' + Math.abs(v).toLocaleString('en-IN');
}
function compactINR(n) {
  const v = Number(n) || 0, a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e7) return s + '₹' + (a / 1e7).toFixed(2) + ' Cr';
  if (a >= 1e5) return s + '₹' + (a / 1e5).toFixed(2) + ' L';
  if (a >= 1e3) return s + '₹' + (a / 1e3).toFixed(1) + 'K';
  return s + '₹' + a.toFixed(0);
}
const signPct = (n) => (n >= 0 ? '+' : '') + (Number(n) || 0).toFixed(1) + '%';

function daysAgo(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return Math.max(0, Math.round((TODAY - d) / 86400000));
}
function sinceLabel(dateStr) {
  const n = daysAgo(dateStr);
  if (n === 0) return 'Today';
  if (n === 1) return '1 day ago';
  return n + ' days ago';
}
const fmtDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/* ============================== ICONS ============================== */
function Icon({ name, className = 'w-4 h-4' }) {
  const P = {
    search:   <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
    chevDown: <path d="m6 9 6 6 6-6" />,
    chevRight:<path d="m9 6 6 6-6 6" />,
    chevUD:   <><path d="m8 9 4-4 4 4" /><path d="m16 15-4 4-4-4" /></>,
    download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
    upload:   <><path d="M12 21V9" /><path d="m7 14 5-5 5 5" /><path d="M5 3h14" /></>,
    x:        <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
    check:    <path d="m20 6-11 11-5-5" />,
    checkc:   <><circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" /></>,
    bell:     <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
    refresh:  <><path d="M3 12a9 9 0 0 1 15-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" /><path d="M3 21v-5h5" /></>,
    renew:    <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></>,
    wrench:   <path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.5-.5-.5-2.5z" />,
    plus:     <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    cart:     <><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /><path d="M2 3h2l2.4 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H6" /></>,
    calendar: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></>,
    user:     <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    users:    <><circle cx="9" cy="8" r="3.2" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5.2a3.2 3.2 0 0 1 0 6M21.5 20a6 6 0 0 0-4-5.6" /></>,
    edit:     <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
    ext:      <><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" /></>,
    link:     <><path d="M9 15 15 9" /><path d="M11 6.5 13 4.5a4 4 0 0 1 6 6l-2 2" /><path d="M13 17.5 11 19.5a4 4 0 0 1-6-6l2-2" /></>,
    logout:   <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
    wallet:   <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /><circle cx="17" cy="14" r="1.3" /></>,
    layers:   <><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /></>,
    grid:     <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-3h4v3" /></>,
    trash:    <><path d="M4 7h16" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="m6 7 1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1L18 7" /></>,
    eye:      <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>,
    file:     <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>,
    filter:   <path d="M3 5h18l-7 8v6l-4 2v-8z" />,
    mail:     <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    wa:       <><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" /><path d="M8.5 8.5c0 4 3 7 7 7 .8 0 1.2-1 1-1.6l-1.8-.8-1 1c-1.4-.6-2.4-1.6-2.8-2.8l1-1-.8-1.8c-.6-.2-1.6.2-1.6 1z" /></>,
    sparkle:  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
    alert:    <><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></>,
    info:     <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    lock:     <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    arrowUp:  <path d="m5 12 7-7 7 7M12 5v14" />,
    arrowDown:<path d="m19 12-7 7-7-7M12 19V5" />,
    book:     <><path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" /><path d="M18 3v18" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {P[name] || null}
    </svg>
  );
}

/* ============================== DATA ============================== */
function makeSC(o) {
  const currentReturns = o.currentValue - o.currentInvestment;
  const currentReturnsPct = o.currentInvestment ? (currentReturns / o.currentInvestment) * 100 : 0;
  const totalReturns = currentReturns + (o.realized || 0) + (o.dividends || 0);
  const totalReturnsPct = o.moneyPutIn ? (totalReturns / o.moneyPutIn) * 100 : 0;
  return {
    name: o.name, manager: o.manager, type: o.type || 'Equity',
    currentValue: o.currentValue, currentInvestment: o.currentInvestment, moneyPutIn: o.moneyPutIn,
    realized: o.realized || 0, dividends: o.dividends || 0, xirr: o.xirr,
    iscid: o.iscid || 'valid',
    currentReturns, currentReturnsPct, totalReturns, totalReturnsPct,
    // a smallcase may carry MULTIPLE pending actions; normalize single → array
    pendings: o.pendings || (o.pending ? [o.pending] : []), // [{ type, since, expiresInDays?, status? }]
  };
}

const RAW_CLIENTS = [
  {
    id: 'ZRD10234', name: 'Aarav Sharma', books: ['dealer'], subscribed: 6, hasReport: true,
    smallcases: [
      makeSC({ name: 'Top 100 Stocks', manager: 'Windmill Capital', currentValue: 318000, currentInvestment: 252000, moneyPutIn: 252000, realized: 0, dividends: 4200, xirr: 19.4, iscid: 'valid',
        pending: { type: 'renewal_grace', since: '2026-05-29', expiresInDays: 3 } }),
      makeSC({ name: 'All Weather Investing', manager: 'Windmill Capital', currentValue: 412000, currentInvestment: 351000, moneyPutIn: 351000, realized: 8000, dividends: 6100, xirr: 14.1, iscid: 'valid',
        pending: { type: 'rebalance', since: '2026-05-21' } }),
      makeSC({ name: 'House of Tata', manager: 'Windmill Capital', currentValue: 196000, currentInvestment: 150000, moneyPutIn: 150000, realized: 0, dividends: 2100, xirr: 22.8, iscid: 'valid', pending: null }),
    ],
  },
  {
    id: 'ZRD10456', name: 'Priya Nair', books: ['dealer', 'rm'], subscribed: 4, hasReport: true,
    smallcases: [
      makeSC({ name: 'Smart Beta', manager: 'Windmill Capital', currentValue: 274000, currentInvestment: 248000, moneyPutIn: 248000, realized: 0, dividends: 1800, xirr: 9.2, iscid: 'invalid',
        pending: { type: 'repair', since: '2026-04-28' } }),
      makeSC({ name: 'Dividend Aristocrats', manager: 'Niveshaay', currentValue: 158000, currentInvestment: 132000, moneyPutIn: 132000, realized: 3000, dividends: 5400, xirr: 16.0, iscid: 'valid',
        pending: { type: 'invest_more', since: '2026-05-24' } }),
    ],
  },
  {
    id: 'ZRD10891', name: 'Vikram Mehta', books: ['dealer'], subscribed: 5, hasReport: true,
    smallcases: [
      makeSC({ name: 'Capitalmind Momentum', manager: 'Capitalmind', currentValue: 642000, currentInvestment: 540000, moneyPutIn: 540000, realized: 22000, dividends: 0, xirr: 21.5, iscid: 'valid',
        pending: { type: 'renewal_unsub', since: '2026-05-11' } }),
      makeSC({ name: 'IT Tracker', manager: 'Windmill Capital', currentValue: 188000, currentInvestment: 205000, moneyPutIn: 205000, realized: 0, dividends: 900, xirr: -4.6, iscid: 'placed',
        pending: { type: 'rebalance', since: '2026-05-30' } }),
    ],
  },
  {
    id: 'ZRD11002', name: 'Ananya Reddy', books: ['dealer', 'rm'], subscribed: 3, hasReport: true,
    smallcases: [
      // Multiple pending actions on a single smallcase — values shown once, all three actions listed
      makeSC({ name: 'Brand Value', manager: 'Windmill Capital', currentValue: 905000, currentInvestment: 720000, moneyPutIn: 760000, realized: 31000, dividends: 7800, xirr: 18.9, iscid: 'valid',
        pendings: [
          { type: 'renewal_grace', since: '2026-05-30', expiresInDays: 3 },
          { type: 'rebalance', since: '2026-05-18' },
          { type: 'invest_more', since: '2026-05-24' },
        ] }),
      makeSC({ name: 'Dividend Aristocrats', manager: 'Niveshaay', currentValue: 188000, currentInvestment: 165000, moneyPutIn: 165000, realized: 0, dividends: 6200, xirr: 13.4, iscid: 'valid', pending: null }),
    ],
  },
  {
    id: 'ZRD11220', name: 'Karthik Subramanian', books: ['dealer'], subscribed: 7, hasReport: true,
    smallcases: [
      makeSC({ name: 'Equity & Gold', manager: 'smallcase Managers', currentValue: 1240000, currentInvestment: 1010000, moneyPutIn: 1050000, realized: 46000, dividends: 9200, xirr: 16.7, iscid: 'valid',
        pending: { type: 'renewal_grace', since: '2026-05-31', expiresInDays: 2 } }),
      makeSC({ name: 'Green Energy', manager: 'Wright Research', currentValue: 366000, currentInvestment: 300000, moneyPutIn: 300000, realized: 0, dividends: 0, xirr: 24.4, iscid: 'invalid',
        pending: { type: 'repair', since: '2026-05-06' } }),
      makeSC({ name: 'Banking Tracker', manager: 'Windmill Capital', currentValue: 210000, currentInvestment: 190000, moneyPutIn: 190000, realized: 0, dividends: 3100, xirr: 11.2, iscid: 'valid',
        pending: { type: 'invest_more', since: '2026-05-27' } }),
    ],
  },
  {
    id: 'ZRD11498', name: 'Meera Joshi', books: ['dealer', 'rm'], subscribed: 2, hasReport: true,
    smallcases: [
      makeSC({ name: 'Wright Momentum', manager: 'Wright Research', currentValue: 142000, currentInvestment: 120000, moneyPutIn: 120000, realized: 0, dividends: 0, xirr: 17.8, iscid: 'valid',
        pending: { type: 'renewal_unsub', since: '2026-05-15' } }),
    ],
  },
  {
    id: 'ZRD11731', name: 'Rohan Gupta', books: ['dealer'], subscribed: 4, hasReport: true,
    smallcases: [
      makeSC({ name: 'Omniscience Multifactor', manager: 'Omniscience Capital', currentValue: 488000, currentInvestment: 430000, moneyPutIn: 430000, realized: 0, dividends: 2600, xirr: 12.9, iscid: 'valid',
        pending: { type: 'rebalance', since: '2026-05-23' } }),
      makeSC({ name: 'Dividend Aristocrats', manager: 'Niveshaay', currentValue: 134000, currentInvestment: 110000, moneyPutIn: 110000, realized: 0, dividends: 4100, xirr: 15.3, iscid: 'valid',
        pending: { type: 'invest_more', since: '2026-05-26' } }),
    ],
  },
  {
    id: 'ZRD11905', name: 'Sara Khan', books: ['dealer', 'rm'], subscribed: 3, hasReport: true,
    smallcases: [
      makeSC({ name: 'All Weather Investing', manager: 'Windmill Capital', currentValue: 322000, currentInvestment: 270000, moneyPutIn: 280000, realized: 6000, dividends: 3300, xirr: 13.7, iscid: 'valid', pending: null }),
      makeSC({ name: 'Top 100 Stocks', manager: 'Windmill Capital', currentValue: 254000, currentInvestment: 210000, moneyPutIn: 210000, realized: 0, dividends: 2400, xirr: 18.1, iscid: 'valid', pending: null }),
      makeSC({ name: 'Gold & PSU Debt', manager: 'smallcase Managers', type: 'MF', currentValue: 186000, currentInvestment: 170000, moneyPutIn: 170000, realized: 0, dividends: 0, xirr: 8.9, iscid: 'valid', pending: { type: 'rebalance', since: '2026-05-22' } }),
    ],
  },
  {
    id: 'ZRD12087', name: 'Aditya Rao', books: ['dealer'], subscribed: 5, hasReport: true,
    smallcases: [
      makeSC({ name: 'Capitalmind Momentum', manager: 'Capitalmind', currentValue: 712000, currentInvestment: 600000, moneyPutIn: 640000, realized: 28000, dividends: 0, xirr: 20.2, iscid: 'valid',
        pending: { type: 'invest_more', since: '2026-05-20' } }),
      makeSC({ name: 'Leveraged Largecap', manager: 'smallcase Managers', type: 'MTF', currentValue: 268000, currentInvestment: 240000, moneyPutIn: 240000, realized: 0, dividends: 0, xirr: 15.1, iscid: 'valid',
        pending: { type: 'invest_more', since: '2026-05-28' } }),
    ],
  },
  {
    id: 'ZRD12260', name: 'Ishita Banerjee', books: ['dealer', 'rm'], subscribed: 4, hasReport: true,
    smallcases: [
      makeSC({ name: 'Brand Value', manager: 'Windmill Capital', currentValue: 198000, currentInvestment: 175000, moneyPutIn: 175000, realized: 0, dividends: 1500, xirr: 10.6, iscid: 'valid',
        pending: { type: 'rebalance', since: '2026-05-25' } }),
    ],
  },
  {
    id: 'ZRD12414', name: 'Devansh Patel', books: ['dealer'], subscribed: 2, hasReport: false,
    smallcases: [
      makeSC({ name: 'Smart Beta', manager: 'Windmill Capital', currentValue: 0, currentInvestment: 0, moneyPutIn: 0, realized: 0, dividends: 0, xirr: 0, iscid: 'valid', pending: null }),
    ],
  },
  {
    id: 'ZRD12655', name: 'Tara Menon', books: ['dealer'], subscribed: 6, hasReport: true,
    smallcases: [
      makeSC({ name: 'Equity & Gold', manager: 'smallcase Managers', currentValue: 556000, currentInvestment: 470000, moneyPutIn: 470000, realized: 0, dividends: 5200, xirr: 15.5, iscid: 'valid', pending: null }),
      makeSC({ name: 'Green Energy', manager: 'Wright Research', currentValue: 233000, currentInvestment: 200000, moneyPutIn: 200000, realized: 0, dividends: 0, xirr: 19.0, iscid: 'valid', pending: null }),
    ],
  },
];

// Clients in the broker's base but NOT yet in the RM's book (RM client-ID search, FR13)
const BROKER_BASE = {
  'ZRD33915': { id: 'ZRD33915', name: 'Naveen Kulkarni', subscribed: 1, smallcases: [
    makeSC({ name: 'Wright Momentum', manager: 'Wright Research', currentValue: 96000, currentInvestment: 90000, moneyPutIn: 90000, realized: 0, dividends: 0, xirr: 8.1, iscid: 'valid',
      pending: { type: 'renewal_grace', since: '2026-05-30', expiresInDays: 3 } }) ] },
  'ZRD34002': { id: 'ZRD34002', name: 'Pooja Desai', subscribed: 0, smallcases: [], freshOpportunity: true },
};

let COLLATERAL_SEED = [
  { id: 'c1', name: 'All Weather Investing — One Pager', ext: 'pdf', smallcase: 'All Weather Investing', manager: 'Windmill Capital', size: '1.2 MB', date: '2026-05-12' },
  { id: 'c2', name: 'Equity & Gold Factsheet Q1', ext: 'pdf', smallcase: 'Equity & Gold', manager: 'smallcase Managers', size: '880 KB', date: '2026-04-30' },
  { id: 'c3', name: 'Capitalmind Momentum — Methodology', ext: 'pdf', smallcase: 'Capitalmind Momentum', manager: 'Capitalmind', size: '2.4 MB', date: '2026-05-02' },
  { id: 'c4', name: 'Top 100 Stocks — Holdings', ext: 'xlsx', smallcase: 'Top 100 Stocks', manager: 'Windmill Capital', size: '64 KB', date: '2026-05-18' },
  { id: 'c5', name: 'Brand Value — Performance', ext: 'csv', smallcase: 'Brand Value', manager: 'Windmill Capital', size: '22 KB', date: '2026-05-09' },
  { id: 'c6', name: 'Partner Pitch Deck 2026', ext: 'pdf', smallcase: '', manager: '', size: '5.1 MB', date: '2026-03-21' },
  { id: 'c7', name: 'Green Energy — Sector Note', ext: 'png', smallcase: 'Green Energy', manager: 'Wright Research', size: '410 KB', date: '2026-05-15' },
  { id: 'c8', name: 'Dividend Aristocrats — Banner', ext: 'jpeg', smallcase: 'Dividend Aristocrats', manager: 'Niveshaay', size: '300 KB', date: '2026-05-22' },
];

const PARTNERS_SEED = {
  'zerodha|dealer': [
    // FR2: Dealer CSV has 3 columns — name, email, client_id
    { name: 'Rohit Deshpande', email: 'dealer@zerodha.com',           clientId: 'ZRD10234' },
    { name: 'Anil Verma',      email: 'anil.verma@zerodha.com',       clientId: 'ZRD10456' },
    { name: 'Sunita Pillai',   email: 'sunita.pillai@zerodha.com',    clientId: 'ZRD10891' },
    { name: 'Mahesh Agarwal',  email: 'mahesh.agarwal@zerodha.com',   clientId: 'ZRD11002' },
  ],
  'zerodha|rm': [
    // FR2: RM CSV has 2 columns — name, email
    { name: 'Sneha Iyer',    email: 'rm@zerodha.com' },
    { name: 'Faisal Ahmed',  email: 'faisal.ahmed@zerodha.com' },
    { name: 'Divya Shetty',  email: 'divya.shetty@zerodha.com' },
  ],
  'upstox|dealer': [
    { name: 'Gaurav Sinha', email: 'gaurav.sinha@upstox.com', clientId: 'UPX10001' },
  ],
  'upstox|rm': [],
  'angelone|dealer': [
    { name: 'Ramesh Babu', email: 'ramesh.babu@angelone.in', clientId: 'AO10001' },
  ],
  'angelone|rm': [],
};

/* enrich a client with derived aggregates */
function enrich(c) {
  const portfolioValue = c.smallcases.reduce((s, x) => s + x.currentValue, 0);
  const moneyPutIn = c.smallcases.reduce((s, x) => s + x.moneyPutIn, 0);
  const totalReturnsAbs = c.smallcases.reduce((s, x) => s + x.totalReturns, 0);
  const totalReturnsPct = moneyPutIn ? (totalReturnsAbs / moneyPutIn) * 100 : 0;
  const investedCount = c.smallcases.filter((x) => x.currentValue > 0).length;
  const pendingActions = c.smallcases
    .flatMap((x) => x.pendings.map((p) => ({ ...p, scName: x.name, iscid: x.iscid })));
  return { ...c, portfolioValue, moneyPutIn, totalReturnsAbs, totalReturnsPct, investedCount, pendingActions };
}

/* client priority signature for smart sort (FR15) */
function prioritySig(c) {
  const ps = c.pendingActions.map((a) => PA[a.type].priority);
  if (!ps.length) return { rank: 99, count: 0 };
  const rank = Math.min(...ps);
  return { rank, count: ps.filter((p) => p === rank).length };
}
function smartCompare(a, b) {
  const A = prioritySig(a), B = prioritySig(b);
  if (A.rank !== B.rank) return A.rank - B.rank;
  if (B.count !== A.count) return B.count - A.count;
  return b.portfolioValue - a.portfolioValue;
}

/* ============================== PRIMITIVES ============================== */
function Pill({ tone = 'gray', children, className = '' }) {
  const t = TONES[tone] || TONES.gray;
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', t.chip, className)}>{children}</span>;
}

function ActionChip({ type, withSince, dense }) {
  const cfg = PA[type]; const t = TONES[cfg.tone];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', t.chip)}>
      <span className={cx('inline-block w-1.5 h-1.5 rounded-full', t.dot)} />
      {dense ? cfg.short : cfg.label}
    </span>
  );
}

function ReturnVal({ abs, pct, className = '' }) {
  const up = abs >= 0;
  return (
    <span className={cx('inline-flex flex-col items-end tabular leading-tight', className)}>
      <span className={cx('font-semibold', up ? 'text-emerald-600' : 'text-rose-600')}>{compactINR(abs)}</span>
      <span className={cx('text-[11px] font-medium', up ? 'text-emerald-600' : 'text-rose-600')}>{signPct(pct)}</span>
    </span>
  );
}

function Btn({ variant = 'primary', size = 'md', icon, children, className = '', ...rest }) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40';
  const sizes = { sm: 'text-xs px-2.5 py-1.5', md: 'text-sm px-3.5 py-2', lg: 'text-sm px-4 py-2.5' };
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 ring-1 ring-inset ring-brand-600/15',
    outline: 'bg-white text-ink ring-1 ring-inset ring-slate-300 hover:bg-slate-50',
    ghost: 'text-ink-soft hover:bg-slate-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  };
  return (
    <button className={cx(base, sizes[size], variants[variant], className)} {...rest}>
      {icon && <Icon name={icon} className="w-4 h-4" />}{children}
    </button>
  );
}

function Modal({ title, subtitle, onClose, children, footer, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fadein" onClick={onClose} />
      <div className={cx('relative bg-white rounded-2xl shadow-pop w-full overflow-hidden animate-slideup', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-ink">{title}</h3>
            {subtitle && <p className="text-xs text-ink-soft mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-ink-faint hover:text-ink rounded-lg p-1 hover:bg-slate-100"><Icon name="x" className="w-5 h-5" /></button>
        </div>
        <div className="px-5 py-4 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-ink-soft mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink-faint mt-1">{hint}</span>}
    </label>
  );
}
const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none';

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 4200);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  const tones = { success: 'green', info: 'blue', warn: 'amber' };
  const t = TONES[tones[toast.kind] || 'green'];
  return (
    <div className="fixed bottom-5 right-5 z-[60] animate-slideup">
      <div className="flex items-start gap-3 bg-white rounded-xl shadow-pop ring-1 ring-slate-200 px-4 py-3 max-w-sm">
        <span className={cx('mt-0.5 flex-none rounded-full p-1 text-white', t.bar)}><Icon name={toast.kind === 'warn' ? 'alert' : 'check'} className="w-3.5 h-3.5" /></span>
        <div className="text-sm">
          <p className="font-semibold text-ink">{toast.title}</p>
          {toast.body && <p className="text-ink-soft text-xs mt-0.5 leading-relaxed">{toast.body}</p>}
        </div>
        <button onClick={onClose} className="text-ink-faint hover:text-ink"><Icon name="x" className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

/* ============================== LOGIN ============================== */
function LoginView({ onLogin }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sent | error
  const eligible = ELIGIBLE[email.trim().toLowerCase()];

  const submit = (e) => {
    e.preventDefault();
    if (eligible) setStatus('sent'); else setStatus('error');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-brand-900 via-brand-700 to-cyan-600 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="absolute -left-16 bottom-10 w-72 h-72 rounded-full bg-cyan-500/20 blur-2xl" />
        <div className="relative flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-white text-brand-700 grid place-items-center font-extrabold text-lg">s</div>
          <span className="font-bold text-lg">smallcase <span className="font-medium text-white/70">Partner</span></span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-[2rem] font-extrabold leading-tight">Drive every client action to completion.</h1>
          <p className="mt-4 text-white/80 leading-relaxed">One console for your whole client book — 5R pending actions, assisted subscriptions and order flows, ranked so the highest-value follow-ups never slip.</p>

          {/* outcome stats */}
          <div className="mt-7 grid grid-cols-3 gap-3">
            {[['2.3×', 'action completion'], ['₹40Cr+', 'AUM tracked'], ['10k+', 'actions / mo']].map(([v, l]) => (
              <div key={l}>
                <div className="text-2xl font-extrabold">{v}</div>
                <div className="text-[11px] text-white/70 leading-tight mt-0.5">{l}</div>
              </div>
            ))}
          </div>

          {/* mini product preview */}
          <div className="mt-7 rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur p-3 shadow-pop">
            <div className="grid grid-cols-3 gap-2">
              {[['Clients', '12'], ['AUM', '₹79.4L'], ['Pending', '17']].map(([l, v]) => (
                <div key={l} className="rounded-lg bg-white/10 px-2.5 py-2">
                  <div className="text-[10px] text-white/60">{l}</div>
                  <div className="text-sm font-bold">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 space-y-1.5">
              {[['Karthik Subramanian', ['red', 'amber', 'blue']], ['Ananya Reddy', ['red', 'blue', 'violet']]].map(([n, dots]) => (
                <div key={n} className="flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                  <span className="w-5 h-5 rounded-full bg-white/15 grid place-items-center text-[9px] font-bold">{n.split(' ').map((s) => s[0]).join('')}</span>
                  <span className="text-xs text-white/85 flex-1 truncate">{n}</span>
                  <span className="flex -space-x-0.5">{dots.map((d, i) => <span key={i} className={cx('w-2 h-2 rounded-full ring-2 ring-brand-800', TONES[d].dot)} />)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/70">
          <span className="inline-flex items-center gap-1.5"><Icon name="lock" className="w-3.5 h-3.5" /> Magic-link · single-use</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>SOC 2 Type II</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>partner.smallcase.com</span>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-cyan-500 text-white grid place-items-center font-extrabold text-lg">s</div>
            <span className="font-bold text-lg text-ink">smallcase <span className="font-medium text-ink-faint">Partner</span></span>
          </div>

          {status !== 'sent' ? (
            <>
              <h2 className="text-2xl font-bold text-ink">Log in</h2>
              <p className="text-sm text-ink-soft mt-1">We'll email you a single-use magic link.</p>
              <form onSubmit={submit} className="mt-7 space-y-4">
                <Field label="Work email">
                  <input autoFocus type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setStatus('idle'); }}
                    placeholder="you@broker.com" className={inputCls} />
                </Field>
                {status === 'error' && (
                  <div className="flex items-start gap-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-600/15 rounded-lg px-3 py-2.5 animate-fadein">
                    <Icon name="alert" className="w-4 h-4 mt-0.5 flex-none" />
                    <span>We couldn't verify access for this email address. Please contact <b>{BROKER_DISPLAY}</b> for assistance.</span>
                  </div>
                )}
                <Btn type="submit" size="lg" className="w-full" icon="mail">Send magic link</Btn>
              </form>

              <div className="mt-8 rounded-xl bg-slate-50 ring-1 ring-slate-200 p-3.5">
                <p className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide mb-2">Demo accounts</p>
                <div className="space-y-1.5">
                  {[['dealer@zerodha.com', 'Dealer'], ['rm@zerodha.com', 'RM'], ['business@smallcase.com', 'Admin · Smallboard']].map(([e, r]) => (
                    <button key={e} onClick={() => { setEmail(e); setStatus('idle'); }}
                      className="w-full flex items-center justify-between text-xs rounded-lg px-2.5 py-1.5 hover:bg-white hover:ring-1 hover:ring-slate-200 transition">
                      <span className="font-mono text-ink-soft">{e}</span>
                      <Pill tone={r === 'Dealer' ? 'blue' : r === 'RM' ? 'violet' : 'gray'}>{r}</Pill>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-ink-faint mt-2">Try any other email to see the ineligible state.</p>
              </div>
            </>
          ) : (
            <div className="animate-fadein">
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 grid place-items-center mb-4"><Icon name="mail" className="w-6 h-6" /></div>
              <h2 className="text-2xl font-bold text-ink">Check your inbox</h2>
              <p className="text-sm text-ink-soft mt-2 leading-relaxed">
                We sent a single-use magic link to <b className="text-ink">{email}</b>. It expires in <b>10 minutes</b> and can be used once.
              </p>
              <div className="mt-6 rounded-xl border border-dashed border-brand-300 bg-brand-50/50 p-4">
                <p className="text-xs text-ink-soft mb-2 flex items-center gap-1.5"><Icon name="link" className="w-3.5 h-3.5" /> Simulated email — click to continue:</p>
                <Btn size="lg" className="w-full" icon="checkc" onClick={() => onLogin(eligible.persona, eligible.name)}>Open login link →</Btn>
              </div>
              <button onClick={() => setStatus('idle')} className="mt-5 text-sm text-ink-soft hover:text-ink">← Use a different email</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================== SHELL ============================== */
function Sidebar({ persona, nav, setNav, broker }) {
  const NAVS = {
    dealer: [['dashboard', 'Dashboard', 'grid'], ['collaterals', 'Collaterals', 'layers']],
    rm: [['dashboard', 'Dashboard', 'grid'], ['collaterals', 'Collaterals', 'layers']],
    admin: [['partners', 'Partner Access', 'users'], ['admin-collaterals', 'Collateral Manager', 'layers']],
  };
  const items = NAVS[persona];
  return (
    <aside className="w-60 flex-none bg-white border-r border-slate-200 flex flex-col">
      <div className="h-16 flex items-center gap-2 px-5 border-b border-slate-100">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-600 to-cyan-500 text-white grid place-items-center font-extrabold">s</div>
        <div className="leading-tight">
          <div className="font-bold text-ink text-sm">smallcase</div>
          <div className="text-[11px] text-ink-faint -mt-0.5">{persona === 'admin' ? 'Smallboard' : 'Partner'}</div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {items.map(([key, label, icon]) => (
          <button key={key} onClick={() => setNav(key)}
            className={cx('w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
              nav === key ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-600/15' : 'text-ink-soft hover:bg-slate-100')}>
            <Icon name={icon} className="w-4.5 h-4.5" /> {label}
          </button>
        ))}
      </nav>
      <div className="p-3 border-t border-slate-100">
        <div className="rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2.5">
          <div className="text-[11px] text-ink-faint">Broker</div>
          <div className="text-sm font-semibold text-ink flex items-center gap-1.5"><Icon name="building" className="w-3.5 h-3.5 text-ink-faint" /> {broker}</div>
        </div>
      </div>
    </aside>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={cx('px-3 py-1.5 text-xs font-semibold rounded-md transition',
            value === o.value ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function TopBar({ persona, setPersona, user, title, mtf, setMtf, onLogout }) {
  return (
    <header className="h-16 flex-none bg-white/90 backdrop-blur border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
      <div>
        <h1 className="text-lg font-bold text-ink leading-tight">{title}</h1>
        <p className="text-xs text-ink-faint">{persona === 'admin' ? 'Internal · Business team console' : `Welcome back, ${user.name.split(' ')[0]}`}</p>
      </div>
      <div className="flex items-center gap-3">
        {persona !== 'admin' && (
          <button onClick={() => setMtf(!mtf)} title="Toggle to demo an MTF broker (hides Start/Edit SIP — FR22)"
            className={cx('hidden md:inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1.5 ring-1 ring-inset transition',
              mtf ? 'bg-amber-50 text-amber-800 ring-amber-600/20' : 'bg-slate-50 text-ink-soft ring-slate-200 hover:bg-slate-100')}>
            <Icon name="building" className="w-3.5 h-3.5" /> {mtf ? 'angelone-mtf' : 'zerodha'}
          </button>
        )}
        <div className="hidden sm:block">
          <Segmented value={persona} onChange={setPersona}
            options={[{ value: 'dealer', label: 'Dealer' }, { value: 'rm', label: 'RM' }, { value: 'admin', label: 'Admin' }]} />
        </div>
        <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-xs font-bold">
            {user.name.split(' ').map((s) => s[0]).slice(0, 2).join('')}
          </div>
          <button onClick={onLogout} title="Log out" className="text-ink-faint hover:text-ink p-1 rounded-lg hover:bg-slate-100"><Icon name="logout" className="w-4.5 h-4.5" /></button>
        </div>
      </div>
    </header>
  );
}

/* ============================== DASHBOARD: OVERVIEW ============================== */
function StatCard({ icon, tone = 'brand', label, value, sub, children }) {
  const toneCls = {
    brand: 'bg-brand-50 text-brand-600', emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600', amber: 'bg-amber-50 text-amber-600',
  }[tone];
  return (
    <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4">
      <div className="flex items-center gap-2.5">
        <span className={cx('grid place-items-center w-9 h-9 rounded-xl', toneCls)}><Icon name={icon} className="w-4.5 h-4.5" /></span>
        <span className="text-sm font-semibold text-ink-soft">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-extrabold text-ink tabular">{value}</div>
      {sub && <div className="text-xs text-ink-faint mt-0.5">{sub}</div>}
      {children}
    </div>
  );
}

function PortfolioOverview({ clients, dateRange, setDateRange, pendingCounts }) {
  const clientsN = clients.length;
  const aum = clients.reduce((s, c) => s + c.portfolioValue, 0);
  const SUBS = { '30d': 1842000, '90d': 4960000, 'fy': 11230000 };
  const totalPending = Object.values(pendingCounts).reduce((a, b) => a + b, 0);

  // AUM split by product type (Equity / MF / MTF)
  const aumByType = {};
  clients.forEach((c) => c.smallcases.forEach((s) => { if (s.currentValue) aumByType[s.type] = (aumByType[s.type] || 0) + s.currentValue; }));
  const typeDot = { MTF: 'bg-violet-500', MF: 'bg-sky-500', Equity: 'bg-emerald-500' };

  // Custom date range for the Subscriptions KPI (FR11)
  const [from, setFrom] = useState('2026-05-01');
  const [to, setTo] = useState('2026-06-02');
  const customDays = Math.max(1, Math.round((new Date(to) - new Date(from)) / 86400000));
  const subsVal = dateRange === 'custom' ? customDays * 61400 : SUBS[dateRange];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard icon="users" tone="brand" label="Clients" value={clientsN} sub="mapped to you" />
      <StatCard icon="wallet" tone="emerald" label="AUM" value={compactINR(aum)} sub={`across ${clientsN} clients`}>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {Object.entries(aumByType).sort((a, b) => b[1] - a[1]).map(([t, v]) => (
            <span key={t} className="text-[11px] text-ink-soft inline-flex items-center gap-1">
              <span className={cx('w-1.5 h-1.5 rounded-full', typeDot[t] || 'bg-slate-400')} /> {t} {compactINR(v)}
            </span>
          ))}
        </div>
      </StatCard>
      <StatCard icon="renew" tone="violet" label="Subscriptions"
        value={compactINR(subsVal)}
        sub={<select value={dateRange} onChange={(e) => setDateRange(e.target.value)}
          className="mt-0.5 text-[11px] text-brand-700 font-semibold bg-transparent outline-none cursor-pointer">
          <option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="fy">This FY</option><option value="custom">Custom range…</option>
        </select>}>
        {dateRange === 'custom' && (
          <div className="mt-2">
            <div className="flex items-center gap-1.5">
              <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="w-full rounded-md border border-slate-300 px-1.5 py-1 text-[11px] outline-none focus:border-brand-500" />
              <span className="text-ink-faint text-[11px]">→</span>
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="w-full rounded-md border border-slate-300 px-1.5 py-1 text-[11px] outline-none focus:border-brand-500" />
            </div>
            <div className="text-[11px] text-ink-faint mt-1">{customDays} days · collected</div>
          </div>
        )}
      </StatCard>
      <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-amber-50 text-amber-600"><Icon name="bell" className="w-4.5 h-4.5" /></span>
          <span className="text-sm font-semibold text-ink-soft">Pending actions</span>
          <span className="ml-auto text-xl font-extrabold text-ink tabular">{totalPending}</span>
        </div>
        <div className="mt-3 space-y-1.5">
          {PA_ORDER.map((k) => (
            <div key={k} className="flex items-center gap-2 text-xs">
              <span className={cx('w-1.5 h-1.5 rounded-full', TONES[PA[k].tone].dot)} />
              <span className="text-ink-soft">{PA[k].label.replace(' Reminder', '')}</span>
              <span className="ml-auto font-semibold text-ink tabular">{pendingCounts[k] || 0}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================== DASHBOARD: CLIENT TABLE ============================== */
function SortHead({ label, k, sort, setSort, align = 'left', className }) {
  const active = sort.key === k;
  const toggle = () => setSort(active ? { key: k, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: 'desc' });
  return (
    <th className={cx('px-3 py-2.5 font-semibold text-ink-soft select-none', align === 'right' ? 'text-right' : 'text-left', className)}>
      <button onClick={toggle} className={cx('inline-flex items-center gap-1 hover:text-ink', align === 'right' && 'flex-row-reverse')}>
        {label}
        <span className={cx('transition', active ? 'text-brand-600' : 'text-slate-300')}>
          <Icon name={active ? (sort.dir === 'asc' ? 'arrowUp' : 'arrowDown') : 'chevUD'} className="w-3.5 h-3.5" />
        </span>
      </button>
    </th>
  );
}

function PendingDots({ actions }) {
  if (!actions.length) return <span className="text-xs text-ink-faint">—</span>;
  const byType = {};
  actions.forEach((a) => { byType[a.type] = (byType[a.type] || 0) + 1; });
  const top = PA_ORDER.filter((k) => byType[k]);
  return (
    <div className="flex items-center justify-end gap-1.5">
      <span className="text-sm font-bold text-ink tabular">{actions.length}</span>
      <span className="flex -space-x-0.5">
        {top.slice(0, 4).map((k) => <span key={k} title={PA[k].label} className={cx('w-2 h-2 rounded-full ring-2 ring-white', TONES[PA[k].tone].dot)} />)}
      </span>
    </div>
  );
}

function ClientTable({ clients, persona, onAction, onFresh, onReport, mtf }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'smart', dir: 'desc' });
  const [openId, setOpenId] = useState(() => [...clients].sort(smartCompare)[0]?.id || null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = clients.filter((c) => !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
    const dir = sort.dir === 'asc' ? 1 : -1;
    const num = { subscribed: (c) => c.subscribed, invested: (c) => c.investedCount, pv: (c) => c.portfolioValue, ret: (c) => c.totalReturnsAbs, pending: (c) => c.pendingActions.length };
    if (sort.key === 'smart') list = [...list].sort(smartCompare);
    else if (sort.key === 'name') list = [...list].sort((a, b) => dir * a.name.localeCompare(b.name));
    else if (num[sort.key]) list = [...list].sort((a, b) => dir * (num[sort.key](a) - num[sort.key](b)));
    return list;
  }, [clients, query, sort]);

  return (
    <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 border-b border-slate-100">
        <h2 className="font-bold text-ink mr-auto">Clients <span className="text-ink-faint font-medium">· {filtered.length}</span></h2>
        <div className="relative">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search client ID or name"
            className="w-64 max-w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none" />
        </div>
        <button onClick={() => setSort({ key: 'smart', dir: 'desc' })}
          className={cx('inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-2 ring-1 ring-inset transition',
            sort.key === 'smart' ? 'bg-brand-50 text-brand-700 ring-brand-600/15' : 'bg-white text-ink-soft ring-slate-300 hover:bg-slate-50')}
          title="Sort by highest-priority pending action, then portfolio value (FR15)">
          <Icon name="sparkle" className="w-3.5 h-3.5" /> Priority sort
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50/80 text-xs border-b border-slate-100">
              <th className="w-8" />
              <SortHead label="Client" k="name" sort={sort} setSort={setSort} />
              <SortHead label="Subscribed" k="subscribed" sort={sort} setSort={setSort} align="right" className="hidden lg:table-cell" />
              <SortHead label="Invested" k="invested" sort={sort} setSort={setSort} align="right" className="hidden lg:table-cell" />
              <SortHead label="Portfolio value" k="pv" sort={sort} setSort={setSort} align="right" />
              <SortHead label="Total returns" k="ret" sort={sort} setSort={setSort} align="right" />
              <SortHead label="Pending" k="pending" sort={sort} setSort={setSort} align="right" />
              <th className="px-3 py-2.5 text-right font-semibold text-ink-soft">Report</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => {
              const open = openId === c.id;
              return (
                <React.Fragment key={c.id}>
                  <tr onClick={() => setOpenId(open ? null : c.id)}
                    className={cx('border-b border-slate-100 cursor-pointer transition', open ? 'bg-brand-50/40' : 'hover:bg-slate-50')}>
                    <td className="pl-3 text-ink-faint"><Icon name={open ? 'chevDown' : 'chevRight'} className="w-4 h-4" /></td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-ink">{c.name}</div>
                      <div className="text-xs text-ink-faint font-mono">{c.id}</div>
                    </td>
                    <td className="px-3 text-right tabular text-ink-soft hidden lg:table-cell">{c.subscribed}</td>
                    <td className="px-3 text-right tabular text-ink-soft hidden lg:table-cell">{c.investedCount}</td>
                    <td className="px-3 text-right tabular font-semibold text-ink">{compactINR(c.portfolioValue)}</td>
                    <td className="px-3 text-right"><ReturnVal abs={c.totalReturnsAbs} pct={c.totalReturnsPct} /></td>
                    <td className="px-3 text-right"><PendingDots actions={c.pendingActions} /></td>
                    <td className="px-3 text-right">
                      <button onClick={(e) => { e.stopPropagation(); if (c.hasReport) onReport(c); }}
                        disabled={!c.hasReport} title={c.hasReport ? 'Download client investment report' : 'No eligible broker-platform investments to report'}
                        className={cx('inline-grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset', c.hasReport ? 'text-brand-600 ring-brand-600/15 hover:bg-brand-50' : 'text-slate-300 ring-slate-200 cursor-not-allowed')}>
                        <Icon name="download" className="w-4 h-4" />
                      </button>
                    </td>
                    <td />
                  </tr>
                  {open && (
                    <tr className="bg-slate-50/50">
                      <td colSpan={9} className="px-4 pb-5 pt-1">
                        <ClientDetail client={c} persona={persona} onAction={onAction} onFresh={onFresh} mtf={mtf} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {!filtered.length && (
              <tr><td colSpan={9} className="px-4 py-12 text-center text-ink-faint text-sm">No clients match "{query}".</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================== DASHBOARD: SECOND FOLD ============================== */
function Metric({ label, children, tone }) {
  return (
    <div>
      <div className="text-[11px] text-ink-faint">{label}</div>
      <div className={cx('text-sm font-semibold tabular', tone || 'text-ink')}>{children}</div>
    </div>
  );
}

/* FR15 — Fresh action wizard: step 1 = search + pick smallcase from broker meta;
   step 2 = pick action in priority order for that smallcase. */
function FreshActionWizard({ client, mtf, onFresh, onClose }) {
  const [q, setQ] = useState('');
  const [selectedSC, setSelectedSC] = useState(null);

  const scList = BROKER_SMALLCASES.filter((sc) =>
    !q || sc.name.toLowerCase().includes(q.toLowerCase()) || sc.manager.toLowerCase().includes(q.toLowerCase())
  );
  const freshItems = FRESH.filter((f) => !(mtf && f.mtfBlocked));

  const typeBadge = (type) => ({
    MTF: 'bg-violet-50 text-violet-700 ring-violet-200',
    MF:  'bg-sky-50 text-sky-700 ring-sky-200',
  }[type] || 'bg-brand-50 text-brand-700 ring-brand-200');

  // ── Step 1: search & select smallcase ──────────────────────────────────────
  if (!selectedSC) {
    return (
      <Modal title="Fresh action" subtitle={`Step 1 of 2 — select a smallcase for ${client.name}`} onClose={onClose}>
        <div className="relative mb-3">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by smallcase or manager"
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none" />
        </div>
        <p className="text-[11px] text-ink-faint mb-2">Showing {scList.length} smallcase{scList.length !== 1 ? 's' : ''} mapped to this broker</p>
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {scList.map((sc) => (
            <button key={sc.scid} onClick={() => setSelectedSC(sc)}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-brand-50 transition ring-1 ring-transparent hover:ring-brand-200 group">
              <span className={cx('flex-none grid place-items-center w-9 h-9 rounded-lg text-xs font-bold ring-1', typeBadge(sc.type))}>
                {sc.type}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-ink truncate">{sc.name}</span>
                <span className="block text-[11px] text-ink-faint truncate">{sc.manager} · {sc.scid}</span>
              </span>
              <Icon name="chevRight" className="w-4 h-4 text-ink-faint group-hover:text-brand-600 transition" />
            </button>
          ))}
          {!scList.length && (
            <div className="text-center py-10 text-sm text-ink-faint">No smallcases match "{q}".</div>
          )}
        </div>
      </Modal>
    );
  }

  // ── Step 2: select fresh action (priority ordered) ─────────────────────────
  return (
    <Modal title="Fresh action"
      subtitle={`Step 2 of 2 — ${selectedSC.name} · ${client.name}`}
      onClose={onClose}
      footer={
        <Btn variant="ghost" onClick={() => setSelectedSC(null)}>
          <Icon name="chevRight" className="w-4 h-4 rotate-180" /> Back to smallcase
        </Btn>
      }>
      {/* Selected smallcase chip */}
      <div className="mb-4 rounded-xl bg-brand-50 ring-1 ring-brand-200 px-3.5 py-2.5 flex items-center gap-3">
        <span className={cx('flex-none grid place-items-center w-9 h-9 rounded-lg text-xs font-bold ring-1', typeBadge(selectedSC.type))}>
          {selectedSC.type}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold text-ink">{selectedSC.name}</span>
          <span className="block text-[11px] text-ink-faint">{selectedSC.manager} · {selectedSC.scid}</span>
        </span>
      </div>

      <div className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide mb-2">Select action · in priority order</div>
      <div className="space-y-1.5">
        {freshItems.map((f) => (
          <button key={f.key} onClick={() => onFresh(client, f, selectedSC)}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 ring-slate-200 hover:ring-brand-300 hover:bg-slate-50 transition group">
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-slate-100 text-ink-soft text-[11px] font-bold flex-none">{f.priority}</span>
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex-none group-hover:bg-brand-100 transition">
              <Icon name={f.icon} className="w-3.5 h-3.5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-ink">{f.label}</span>
              <span className="block text-[11px] text-ink-faint">{f.desc}</span>
            </span>
            <Icon name="chevRight" className="w-4 h-4 text-ink-faint group-hover:text-brand-600 transition" />
          </button>
        ))}
        {mtf && (
          <div className="mt-1 px-3 py-2 text-[11px] text-amber-700 bg-amber-50 ring-1 ring-amber-200 rounded-lg flex items-center gap-1.5">
            <Icon name="info" className="w-3.5 h-3.5" /> SIP actions hidden — MTF broker
          </div>
        )}
      </div>
    </Modal>
  );
}

function ClientDetail({ client, persona, onAction, onFresh, mtf }) {
  const [freshOpen, setFreshOpen] = useState(false);
  return (
    <div className="animate-fadein rounded-xl bg-white ring-1 ring-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-semibold text-ink-soft uppercase tracking-wide">Smallcases & pending actions</div>
        <Btn size="sm" variant="soft" icon="plus" onClick={() => setFreshOpen(true)}>Fresh action</Btn>
      </div>
      <div className="space-y-3">
        {client.smallcases.filter((sc) => sc.currentValue > 0 || sc.pendings.length).map((sc, i) => {
          const st = ISCID[sc.iscid];
          const actions = sc.pendings.slice().sort((a, b) => PA[a.type].priority - PA[b.type].priority);
          return (
            <div key={i} className="rounded-xl ring-1 ring-slate-200 overflow-hidden">
              <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 bg-slate-50/70 border-b border-slate-100">
                <span className="font-semibold text-ink">{sc.name}</span>
                <span className="text-xs text-ink-faint">· {sc.manager}</span>
                <Pill tone={sc.type === 'MTF' ? 'violet' : sc.type === 'MF' ? 'blue' : 'gray'}>{sc.type}</Pill>
                <Pill tone={st.tone} className="ml-auto">
                  <span className={cx('w-1.5 h-1.5 rounded-full', TONES[st.tone].dot)} /> ISCID: {st.label}
                </Pill>
              </div>

              {/* Smallcase values — shown once, regardless of how many actions are pending */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-3 px-3.5 py-3.5">
                <Metric label="Current value">{compactINR(sc.currentValue)}</Metric>
                <Metric label="Total returns" tone={sc.totalReturns >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{compactINR(sc.totalReturns)} · {signPct(sc.totalReturnsPct)}</Metric>
                <Metric label="Current returns" tone={sc.currentReturns >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{compactINR(sc.currentReturns)} · {signPct(sc.currentReturnsPct)}</Metric>
                <Metric label="Realized returns">{compactINR(sc.realized)}</Metric>
                <Metric label="Dividends">{compactINR(sc.dividends)}</Metric>
                <Metric label="Current investment">{compactINR(sc.currentInvestment)}</Metric>
                <Metric label="Money put in">{compactINR(sc.moneyPutIn)}</Metric>
                <Metric label="XIRR" tone={sc.xirr >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{signPct(sc.xirr)}</Metric>
              </div>

              {/* All pending actions on this smallcase — one row each, in priority order */}
              {actions.length > 0 && (
                <div className="border-t border-slate-100 bg-white">
                  <div className="flex items-center gap-2 px-3.5 pt-2.5 pb-0.5">
                    <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide">Pending action{actions.length > 1 ? 's' : ''}</span>
                    {actions.length > 1 && <span className="text-[11px] font-bold text-ink bg-slate-100 rounded-full px-1.5 tabular">{actions.length}</span>}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {actions.map((p, pi) => {
                      // FR16–18: in invalid/placed states, hard-block everything except subscription
                      // renewal and the Repair action itself (Repair is what resolves an invalid ISCID).
                      const isRenewal = ['renewal_grace', 'renewal_unsub'].includes(p.type);
                      const isRepairFix = p.type === 'repair' && sc.iscid === 'invalid';
                      const blocked = !isRenewal && !isRepairFix && (sc.iscid === 'invalid' || sc.iscid === 'placed');
                      return (
                        <div key={pi} className="flex flex-wrap items-center gap-3 px-3.5 py-3">
                          <ActionChip type={p.type} />
                          {p.type === 'renewal_grace' && p.expiresInDays != null && (
                            <Pill tone="red"><Icon name="alert" className="w-3 h-3" /> Grace ends in {p.expiresInDays}d</Pill>
                          )}
                          <span className="text-xs text-ink-faint flex items-center gap-1"><Icon name="calendar" className="w-3.5 h-3.5" /> Pending since {fmtDate(p.since)} · {sinceLabel(p.since)}</span>
                          {p.status === 'link_sent' && <Pill tone="blue"><Icon name="link" className="w-3 h-3" /> Link sent to client</Pill>}
                          {p.status === 'awaiting_payment' && <Pill tone="orange"><Icon name="link" className="w-3 h-3" /> Awaiting payment</Pill>}
                          {p.status === 'partial' && <Pill tone="amber"><Icon name="info" className="w-3 h-3" /> Partially filled</Pill>}
                          <div className="ml-auto flex items-center gap-2">
                            {blocked ? (
                              <span title={st.desc} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-faint bg-slate-100 rounded-lg px-3 py-2 ring-1 ring-inset ring-slate-200 cursor-not-allowed">
                                <Icon name="lock" className="w-3.5 h-3.5" /> Blocked · {st.label}
                              </span>
                            ) : (
                              <Btn size="sm" icon={PA[p.type].icon}
                                variant={PA[p.type].priority <= 2 ? 'primary' : 'outline'}
                                onClick={() => onAction(client, sc, p)}>
                                {PA[p.type].cta}{persona === 'rm' && PA[p.type].flow === 'order' ? ' · send link' : ''}
                              </Btn>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {freshOpen && (
        <FreshActionWizard client={client} mtf={mtf}
          onFresh={(c, f, sc) => { setFreshOpen(false); onFresh(c, f, sc); }}
          onClose={() => setFreshOpen(false)} />
      )}
    </div>
  );
}

/* ============================== RM CLIENT SEARCH (FR13) ============================== */
function RmClientSearch({ onAdd, existingIds, onFresh }) {
  const [q, setQ] = useState('');
  const [result, setResult] = useState(undefined); // undefined=none, null=not found, obj=found
  const run = (e) => {
    e.preventDefault();
    const id = q.trim().toUpperCase();
    if (!id) return;
    setResult(BROKER_BASE[id] || null);
  };
  return (
    <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Icon name="search" className="w-4 h-4 text-brand-600" />
        <h3 className="font-bold text-ink text-sm">Find a client from the broker base</h3>
      </div>
      <p className="text-xs text-ink-faint mb-3">RMs can pull any client of the broker by Client ID, then start an assisted action.</p>
      <form onSubmit={run} className="flex gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setResult(undefined); }} placeholder="e.g. ZRD33915 or ZRD34002"
          className={inputCls} />
        <Btn type="submit" icon="search">Search</Btn>
      </form>

      {result === null && (
        <div className="mt-3 flex items-start gap-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-600/15 rounded-lg px-3 py-2.5 animate-fadein">
          <Icon name="alert" className="w-4 h-4 mt-0.5 flex-none" />
          We couldn't find any client associated with this Client ID. Please verify the ID and try again.
        </div>
      )}
      {result && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl ring-1 ring-brand-600/15 bg-brand-50/50 px-3.5 py-3 animate-fadein">
          <div className="w-9 h-9 rounded-full bg-white text-brand-700 grid place-items-center font-bold ring-1 ring-brand-600/15">{result.name.split(' ').map((s) => s[0]).slice(0, 2).join('')}</div>
          <div>
            <div className="font-semibold text-ink">{result.name}</div>
            <div className="text-xs text-ink-faint font-mono">{result.id} · {result.subscribed} subscription{result.subscribed === 1 ? '' : 's'}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {existingIds.includes(result.id)
              ? <Pill tone="green"><Icon name="check" className="w-3 h-3" /> In your book</Pill>
              : <Btn size="sm" variant="outline" icon="user" onClick={() => onAdd(result)}>Add to my book</Btn>}
            <Btn size="sm" icon="renew" onClick={() => onFresh(enrich(result), FRESH[0])}>Start subscription</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================== DASHBOARD ROOT ============================== */
/* ============================== DAILY DIGEST (§8.4) ============================== */
function DigestModal({ book, pendingCounts, persona, onClose, act }) {
  const totalPending = Object.values(pendingCounts).reduce((a, b) => a + b, 0);
  const renewals = (pendingCounts.renewal_grace || 0) + (pendingCounts.renewal_unsub || 0);
  const expiring = book
    .flatMap((c) => c.pendingActions.map((a) => ({ ...a, client: c })))
    .filter((a) => a.type === 'renewal_grace' && a.expiresInDays != null)
    .sort((x, y) => x.expiresInDays - y.expiresInDays);
  const top = [...book].sort(smartCompare).filter((c) => c.pendingActions.length).slice(0, 3);
  return (
    <Modal title="Daily digest" subtitle="Sent every weekday at 8:00 AM IST · Email + in-app" onClose={onClose} wide footer={<Btn onClick={onClose}>Close</Btn>}>
      <div className="rounded-xl bg-gradient-to-r from-brand-700 to-cyan-700 text-white px-4 py-3 mb-4">
        <div className="text-[11px] text-white/70 uppercase tracking-wide flex items-center gap-1.5"><Icon name="mail" className="w-3.5 h-3.5" /> Subject</div>
        <div className="font-bold mt-0.5">Your client book: {totalPending} pending actions, {renewals} renewals expiring</div>
      </div>

      <div className="mb-4">
        <div className="text-xs font-semibold text-ink-soft uppercase tracking-wide mb-2 flex items-center gap-1.5"><Icon name="alert" className="w-3.5 h-3.5 text-rose-500" /> Renewals expiring (grace window)</div>
        {expiring.length ? (
          <div className="rounded-xl ring-1 ring-slate-200 divide-y divide-slate-100 overflow-hidden">
            {expiring.map((a, i) => (
              <div key={i} className="flex items-center gap-3 px-3.5 py-2.5">
                <Pill tone="red"><Icon name="alert" className="w-3 h-3" /> {a.expiresInDays}d left</Pill>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink truncate">{a.client.name}</div>
                  <div className="text-[11px] text-ink-faint truncate">{a.scName} · {a.client.id}</div>
                </div>
                <Btn size="sm" icon="renew" onClick={() => act(a.client, a.scName, a.type)}>Renew{persona === 'rm' ? ' · link' : ''}</Btn>
              </div>
            ))}
          </div>
        ) : <div className="text-sm text-ink-faint rounded-xl ring-1 ring-slate-200 px-3.5 py-3">No renewals in the grace window right now.</div>}
      </div>

      <div className="mb-4">
        <div className="text-xs font-semibold text-ink-soft uppercase tracking-wide mb-2">Pending actions by type</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {PA_ORDER.map((k) => (
            <div key={k} className="rounded-xl ring-1 ring-slate-200 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-soft"><span className={cx('w-1.5 h-1.5 rounded-full', TONES[PA[k].tone].dot)} />{PA[k].short}</div>
              <div className="text-lg font-extrabold text-ink tabular mt-1">{pendingCounts[k] || 0}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold text-ink-soft uppercase tracking-wide mb-2">Start your day here</div>
        <div className="rounded-xl ring-1 ring-slate-200 divide-y divide-slate-100 overflow-hidden">
          {top.map((c, i) => {
            const a = c.pendingActions.slice().sort((x, y) => PA[x.type].priority - PA[y.type].priority)[0];
            return (
              <div key={i} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[11px] font-bold tabular">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink truncate">{c.name} <span className="text-ink-faint font-normal">· {compactINR(c.portfolioValue)}</span></div>
                  <div className="text-[11px] text-ink-faint">{c.pendingActions.length} pending · top: {PA[a.type].short}</div>
                </div>
                <Btn size="sm" variant="outline" icon={PA[a.type].icon} onClick={() => act(c, a.scName, a.type)}>{PA[a.type].cta}{persona === 'rm' && PA[a.type].flow === 'order' ? ' · link' : ''}</Btn>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

function Dashboard({ persona, clients, setExtraClients, extraClients, mtf, onAction, onFresh, onReport }) {
  const [dateRange, setDateRange] = useState('30d');
  const [digestOpen, setDigestOpen] = useState(false);
  const book = useMemo(() => {
    let list = clients.filter((c) => c.books.includes(persona));
    if (persona === 'rm') list = list.concat(extraClients);
    return list.map(enrich);
  }, [clients, persona, extraClients]);

  const pendingCounts = useMemo(() => {
    const m = {};
    book.forEach((c) => c.pendingActions.forEach((a) => { m[a.type] = (m[a.type] || 0) + 1; }));
    return m;
  }, [book]);

  const totalPending = Object.values(pendingCounts).reduce((a, b) => a + b, 0);
  const expiring = book.flatMap((c) => c.pendingActions).filter((a) => a.type === 'renewal_grace').length;
  const topName = [...book].sort(smartCompare).find((c) => c.pendingActions.length)?.name;

  // Resolve a digest entry back to the live smallcase + action, then open the right flow
  const act = (client, scName, type) => {
    setDigestOpen(false);
    const sc = client.smallcases.find((s) => s.name === scName);
    const action = sc && sc.pendings.find((p) => p.type === type);
    if (sc && action) onAction(client, sc, action);
  };

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {totalPending > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-700 to-cyan-700 text-white px-4 py-3 shadow-card">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-white/15"><Icon name="sparkle" className="w-4.5 h-4.5" /></span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold">Today's focus</div>
            <div className="text-xs text-white/85">{totalPending} pending actions{expiring ? ` · ${expiring} renewal${expiring > 1 ? 's' : ''} expiring soon` : ''}{topName ? ` · start with ${topName}` : ''}</div>
          </div>
          <button onClick={() => setDigestOpen(true)} className="inline-flex items-center gap-2 text-xs font-semibold rounded-lg bg-white text-brand-700 px-3 py-2 hover:bg-white/90 transition">
            <Icon name="mail" className="w-4 h-4" /> View digest
          </button>
        </div>
      )}
      <PortfolioOverview clients={book} dateRange={dateRange} setDateRange={setDateRange} pendingCounts={pendingCounts} />
      {persona === 'rm' && (
        <RmClientSearch onAdd={(c) => setExtraClients((p) => p.find((x) => x.id === c.id) ? p : [...p, c])}
          existingIds={book.map((c) => c.id)} onFresh={onFresh} />
      )}
      <ClientTable clients={book} persona={persona} onAction={onAction} onFresh={onFresh} onReport={onReport} mtf={mtf} />
      {digestOpen && <DigestModal book={book} pendingCounts={pendingCounts} persona={persona} onClose={() => setDigestOpen(false)} act={act} />}
    </div>
  );
}

/* ============================== FLOWS: ASSISTED SUBSCRIPTION (FR19) ============================== */
function AssistedSubscriptionModal({ ctx, user, onClose, onShared }) {
  const { client, smallcase } = ctx;
  const scName = smallcase?.name || 'New smallcase';
  const [form, setForm] = useState({
    email: client?.id ? `${client.name.split(' ')[0].toLowerCase()}@email.com` : '',
    assisted: true, plan: 'Quarterly', pan: '', mobile: '', name: client?.name || '', dob: '', state: 'Karnataka',
  });
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const autofillPan = (v) => {
    const pan = v.toUpperCase();
    const known = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
    setForm((f) => ({ ...f, pan, ...(known ? { name: f.name || client?.name || 'Verified Holder', dob: f.dob || '1990-07-14' } : {}) }));
  };

  if (done) {
    return (
      <Modal title="Subscription link shared" subtitle={scName} onClose={onClose}
        footer={<Btn onClick={onClose}>Done</Btn>}>
        <div className="text-center py-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 grid place-items-center mb-4"><Icon name="checkc" className="w-7 h-7" /></div>
          <p className="text-ink font-semibold">Link sent to {form.email}</p>
          <p className="text-sm text-ink-soft mt-1 max-w-sm mx-auto">The client will review the Terms of Service and complete payment on the broker platform. Status updates here automatically once paid.</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Pill tone="blue"><Icon name="mail" className="w-3 h-3" /> Email</Pill>
            <Pill tone="green"><Icon name="wa" className="w-3 h-3" /> WhatsApp</Pill>
            <Pill tone="orange"><Icon name="link" className="w-3 h-3" /> Awaiting payment</Pill>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Assisted subscription" subtitle={`${scName}${client ? ' · ' + client.name : ''}`} onClose={onClose} wide
      footer={<>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn icon="link" onClick={() => { setDone(true); onShared(ctx, form); }}>Share link</Btn>
      </>}>
      <div className="flex items-center gap-2 mb-4 text-xs text-ink-soft bg-slate-50 ring-1 ring-slate-200 rounded-lg px-3 py-2">
        <Icon name="info" className="w-4 h-4 text-brand-600 flex-none" /> Widget rendered for Broker User ID <b className="font-mono mx-1">{user.brokerUserId}</b> · scid <b className="font-mono mx-1">{smallcase?.scid || 'SCAW0001'}</b>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Client email ID"><input className={inputCls} value={form.email} onChange={set('email')} placeholder="client@email.com" /></Field>
        <Field label="Subscription plan">
          <select className={inputCls} value={form.plan} onChange={set('plan')}>
            <option>Monthly</option><option>Quarterly</option><option>Half-yearly</option><option>Yearly</option>
          </select>
        </Field>
      </div>
      <label className="flex items-center gap-2 mt-3 text-sm text-ink-soft">
        <input type="checkbox" checked={form.assisted} onChange={(e) => setForm({ ...form, assisted: e.target.checked })} className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
        Assisted by <b className="text-ink">{user.name}</b> <span className="font-mono text-xs text-ink-faint">({user.partnerId})</span>
      </label>

      <div className="mt-5 mb-2 text-xs font-semibold text-ink-soft uppercase tracking-wide">Billing details</div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="PAN" hint="Name & DOB auto-populate from PAN"><input className={cx(inputCls, 'font-mono uppercase')} value={form.pan} onChange={(e) => autofillPan(e.target.value)} placeholder="ABCDE1234F" maxLength={10} /></Field>
        <Field label="Mobile number"><input className={inputCls} value={form.mobile} onChange={set('mobile')} placeholder="+91 98xxxxxx21" /></Field>
        <Field label="Name (auto)"><input className={cx(inputCls, 'bg-slate-50')} value={form.name} onChange={set('name')} /></Field>
        <Field label="Date of birth (auto)"><input type="date" className={cx(inputCls, 'bg-slate-50')} value={form.dob} onChange={set('dob')} /></Field>
        <Field label="State">
          <select className={inputCls} value={form.state} onChange={set('state')}>
            {['Karnataka', 'Maharashtra', 'Delhi', 'Tamil Nadu', 'Telangana', 'Gujarat', 'West Bengal'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
      </div>
    </Modal>
  );
}

/* ============================== FLOWS: ORDER FLOW (FR20/FR21) ============================== */
/* ===== Order execution states — official smallcase illustrations (assets/*.svg) ===== */
const ASSET = (name) => `assets/${name}.svg`;
function Illustration({ name, className = 'w-44 h-44 object-contain' }) {
  return <img src={ASSET(name)} alt="" draggable="false" className={className} />;
}
const EXEC = {
  placing:  { img: 'placingOrders',         tone: 'blue',  title: 'Placing orders…',  desc: 'Orders sent to the TCS terminal. Awaiting the broker execution callback.' },
  filled:   { img: 'ordersFilled',          tone: 'green', title: 'Orders filled',     desc: 'Every instrument executed at the broker — the pending action is complete.' },
  partial:  { img: 'ordersPartiallyFilled', tone: 'amber', title: 'Partially filled',  desc: 'Some instruments executed; the remainder is queued for the next batch. The action stays pending.' },
  unfilled: { img: 'ordersUnfilled',        tone: 'red',   title: 'Orders unfilled',   desc: 'No fills yet (rejected / market closed). The action remains pending for a retry.' },
};
function OrderExecutionStatus({ state }) {
  const s = EXEC[state];
  return (
    <div className="text-center py-1 animate-fadein">
      <Illustration name={s.img} className={cx('w-44 h-44 mx-auto object-contain', state === 'placing' && 'animate-pulse')} />
      <div className="mt-1"><Pill tone={s.tone}><span className={cx('w-1.5 h-1.5 rounded-full', TONES[s.tone].dot)} /> {s.title}</Pill></div>
      <p className="text-sm text-ink-soft mt-2 max-w-sm mx-auto leading-relaxed">{s.desc}</p>
    </div>
  );
}

function OrderFlowModal({ ctx, persona, broker, user, onClose, onComplete }) {
  const { client, smallcase, label, action } = ctx;
  const title = label || (action ? PA[action.type].cta : 'Order flow');
  const [step, setStep] = useState(0);
  const [exec, setExec] = useState(null); // null | placing | filled | partial | unfilled

  if (persona === 'rm') {
    return (
      <Modal title={title} subtitle={`${client?.name || ''}${smallcase ? ' · ' + smallcase.name : ''}`} onClose={onClose}
        footer={step === 0
          ? <><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn icon="mail" onClick={() => { setStep(1); }}>Send deep link to client</Btn></>
          : <Btn onClick={() => { onComplete(ctx, 'rm'); onClose(); }}>Done</Btn>}>
        {step === 0 ? (
          <div className="space-y-3 text-sm text-ink-soft">
            <p>As an RM, you'll email the client a <b className="text-ink">deep link</b> that opens this exact step of the order flow on the broker platform.</p>
            <ol className="space-y-2">
              {['Client receives an email with the deep link', 'On click, they log in to the broker if the session expired', 'They land on the right order-flow step and complete the transaction', 'Status updates on partner.smallcase.com automatically'].map((s, i) => (
                <li key={i} className="flex gap-2.5"><span className="flex-none w-5 h-5 rounded-full bg-slate-100 text-ink-soft grid place-items-center text-[11px] font-bold">{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
            <div className="rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2 font-mono text-[11px] text-ink-faint break-all">{`https://${broker}.smallcase.com/order?scid=${smallcase?.scid || 'SCAW0001'}&action=${action?.type || 'buy'}&ref=${user.partnerId}`}</div>
          </div>
        ) : (
          <div className="text-center py-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-sky-600 grid place-items-center mb-4"><Icon name="mail" className="w-7 h-7" /></div>
            <p className="font-semibold text-ink">Deep link emailed to the client</p>
            <p className="text-sm text-ink-soft mt-1">The action stays pending until the client completes it. We'll mark it complete automatically once the broker confirms execution.</p>
          </div>
        )}
      </Modal>
    );
  }

  // Dealer flow
  const steps = ['Obtain consent', 'Generate config', 'Upload & execute'];

  // Execution status — driven by the broker callback (simulated here)
  if (exec) {
    return (
      <Modal title={title} subtitle={`${client?.name || ''}${smallcase ? ' · ' + smallcase.name : ''}`} onClose={onClose} wide
        footer={
          exec === 'placing'
            ? <span className="text-xs text-ink-faint mr-auto flex items-center gap-1.5"><Icon name="info" className="w-3.5 h-3.5" /> Prototype — choose a simulated broker outcome above.</span>
            : <><Btn variant="ghost" onClick={onClose}>Close</Btn>
                <Btn variant={exec === 'unfilled' ? 'outline' : 'primary'} icon={exec === 'filled' ? 'checkc' : exec === 'unfilled' ? 'refresh' : 'check'}
                  onClick={() => { onComplete(ctx, 'dealer', exec); onClose(); }}>
                  {exec === 'filled' ? 'Done' : exec === 'partial' ? 'Acknowledge' : 'Keep pending for retry'}
                </Btn></>
        }>
        <OrderExecutionStatus state={exec} />
        {exec === 'placing' && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide text-center mb-2">Simulate broker callback</div>
            <div className="flex items-center justify-center gap-2">
              <Btn size="sm" variant="soft" icon="check" onClick={() => setExec('filled')}>Filled</Btn>
              <Btn size="sm" variant="outline" onClick={() => setExec('partial')}>Partially filled</Btn>
              <Btn size="sm" variant="outline" onClick={() => setExec('unfilled')}>Unfilled</Btn>
            </div>
          </div>
        )}
      </Modal>
    );
  }

  return (
    <Modal title={title} subtitle={`${client?.name || ''}${smallcase ? ' · ' + smallcase.name : ''}`} onClose={onClose} wide
      footer={
        step < 2
          ? <><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn onClick={() => setStep(step + 1)} icon={step === 1 ? 'download' : undefined}>{step === 0 ? 'Client consented · continue' : 'Download order config'}</Btn></>
          : <><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" icon="ext" onClick={() => setExec('placing')}>Send to broker · track execution</Btn></>
      }>
      <div className="flex items-center gap-2 mb-5">
        {steps.map((s, i) => (
          <React.Fragment key={s}>
            <div className={cx('flex items-center gap-2 text-xs font-semibold', i <= step ? 'text-brand-700' : 'text-ink-faint')}>
              <span className={cx('w-6 h-6 rounded-full grid place-items-center', i < step ? 'bg-brand-600 text-white' : i === step ? 'bg-brand-100 text-brand-700 ring-2 ring-brand-500/30' : 'bg-slate-100 text-ink-faint')}>
                {i < step ? <Icon name="check" className="w-3.5 h-3.5" /> : i + 1}
              </span>{s}
            </div>
            {i < 2 && <div className={cx('flex-1 h-px', i < step ? 'bg-brand-400' : 'bg-slate-200')} />}
          </React.Fragment>
        ))}
      </div>

      {step === 0 && (
        <div className="text-sm text-ink-soft space-y-3">
          <div className="flex items-center gap-2 text-ink"><Icon name="ext" className="w-4 h-4 text-brand-600" /> Redirecting to <b>{broker}</b> in a new tab — logged in with your <b>dealer view</b>.</div>
          <p>Confirm you have the client's consent to place this {action ? PA[action.type].short.toLowerCase() : 'order'} on their behalf.</p>
          <label className="flex items-center gap-2 text-ink"><input type="checkbox" defaultChecked className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" /> Client consent obtained</label>
        </div>
      )}
      {step === 1 && (
        <div className="text-sm text-ink-soft space-y-3">
          <p>Generate the order configuration file for this batch and download it.</p>
          <div className="rounded-xl ring-1 ring-slate-200 bg-slate-50 px-4 py-3 flex items-center gap-3">
            <span className="grid place-items-center w-9 h-9 rounded-lg bg-white ring-1 ring-slate-200 text-ink-soft"><Icon name="file" className="w-4 h-4" /></span>
            <div className="flex-1"><div className="text-sm font-semibold text-ink">order-config-{smallcase?.scid || 'SCAW0001'}.csv</div><div className="text-[11px] text-ink-faint">batch-ready · 1 instrument set</div></div>
            <Pill tone="green"><Icon name="check" className="w-3 h-3" /> Ready</Pill>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="text-sm text-ink-soft space-y-3">
          <p>Upload the downloaded config to the <b>TCS terminal</b> for execution. Once the broker shares the execution status, we'll mark this action complete and update the count.</p>
          <div className="rounded-lg bg-amber-50 ring-1 ring-amber-600/15 text-amber-800 px-3 py-2 flex items-center gap-2"><Icon name="info" className="w-4 h-4" /> Simulating broker execution callback for this prototype.</div>
        </div>
      )}
    </Modal>
  );
}

function ProfileRedirectModal({ ctx, broker, onClose }) {
  return (
    <Modal title="Smallcase profile"
      subtitle={`${ctx.client?.name || ''}${ctx.smallcase ? ' · ' + ctx.smallcase.name : ''}`}
      onClose={onClose} footer={<Btn onClick={onClose}>Close</Btn>}>
      <div className="text-center py-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-50 text-brand-600 grid place-items-center mb-4"><Icon name="ext" className="w-7 h-7" /></div>
        <p className="font-semibold text-ink">Opening {ctx.smallcase?.name || 'smallcase'} profile on {broker}</p>
        <p className="text-sm text-ink-soft mt-1">In production this opens the broker platform in a new tab with the smallcase profile for the client.</p>
      </div>
    </Modal>
  );
}

/* ============================== COLLATERALS (PARTNER · FR23) ============================== */
const EXT_META = {
  pdf: { tone: 'red', label: 'PDF' }, csv: { tone: 'green', label: 'CSV' }, xlsx: { tone: 'green', label: 'XLSX' },
  xls: { tone: 'green', label: 'XLS' }, png: { tone: 'violet', label: 'PNG' }, jpeg: { tone: 'blue', label: 'JPEG' }, jpg: { tone: 'blue', label: 'JPG' },
};
function CollateralsView({ collaterals, onToast }) {
  const [q, setQ] = useState('');
  const [mgr, setMgr] = useState('');
  const [sc, setSc] = useState('');
  const managers = [...new Set(collaterals.map((c) => c.manager).filter(Boolean))].sort();
  const scs = [...new Set(collaterals.map((c) => c.smallcase).filter(Boolean))].sort();
  const list = collaterals.filter((c) =>
    (!q || c.name.toLowerCase().includes(q.toLowerCase())) &&
    (!mgr || c.manager === mgr) && (!sc || c.smallcase === sc));
  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-5">
      <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4 flex flex-wrap items-center gap-3">
        <div className="relative mr-auto">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by collateral name"
            className="w-72 max-w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none" />
        </div>
        <select value={sc} onChange={(e) => setSc(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"><option value="">All smallcases</option>{scs.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={mgr} onChange={(e) => setMgr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"><option value="">All managers</option>{managers.map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {list.map((c) => {
          const m = EXT_META[c.ext] || { tone: 'gray', label: c.ext.toUpperCase() };
          return (
            <div key={c.id} className="group bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4 flex flex-col">
              <div className="flex items-start justify-between">
                <span className={cx('grid place-items-center w-11 h-11 rounded-xl ring-1 ring-inset', TONES[m.tone].chip)}><Icon name="file" className="w-5 h-5" /></span>
                <Pill tone={m.tone}>{m.label}</Pill>
              </div>
              <div className="mt-3 font-semibold text-ink text-sm leading-snug line-clamp-2">{c.name}</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {c.smallcase && <Pill tone="gray">{c.smallcase}</Pill>}
                {c.manager && <Pill tone="gray">{c.manager}</Pill>}
              </div>
              <div className="text-[11px] text-ink-faint mt-2">{c.size} · {fmtDate(c.date)}</div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex gap-2">
                <Btn size="sm" variant="outline" icon="eye" className="flex-1" onClick={() => onToast({ kind: 'info', title: 'Preview', body: `Opening preview of "${c.name}".` })}>Preview</Btn>
                <Btn size="sm" variant="soft" icon="download" className="flex-1" onClick={() => onToast({ kind: 'success', title: 'Download started', body: `"${c.name}" is downloading.` })}>Download</Btn>
              </div>
            </div>
          );
        })}
        {!list.length && <div className="col-span-full text-center text-ink-faint py-12 text-sm">No collaterals match your filters.</div>}
      </div>
    </div>
  );
}

/* ============================== ADMIN: PARTNER ACCESS (FR1–FR6) ============================== */
/* FR2: Dealer CSV = 3 cols (name, email, client_id); RM CSV = 2 cols (name, email) */
function parsePartnerCSV(text, role) {
  const isDealer = role === 'dealer';
  const expectedCols = isDealer ? 3 : 2;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s.trim());
    // skip header: first row where col0≈"name" and col1≈"email"
    if (i === 0 && /name/i.test(parts[0]) && /email/i.test(parts[1] || '')) continue;
    if (parts.length !== expectedCols || !parts[0] || !parts[1] || !parts[1].includes('@')) {
      return { error: true };
    }
    if (isDealer && !parts[2]) return { error: true };
    const row = { name: parts[0], email: parts[1].toLowerCase() };
    if (isDealer) row.clientId = parts[2].toUpperCase();
    rows.push(row);
  }
  return { rows };
}

function AdminPartners({ partners, setPartners, onToast }) {
  const [broker, setBroker] = useState('zerodha');
  const [role, setRole] = useState('dealer');
  const [q, setQ] = useState('');
  const [nm, setNm] = useState('');
  const [em, setEm] = useState('');
  const [cid, setCid] = useState(''); // FR2: client ID for dealer role
  const addRef = useRef(null);
  const rmRef = useRef(null);
  const key = `${broker}|${role}`;
  const rows = partners[key] || [];
  const isDealer = role === 'dealer';

  // FR3: search by name, email, or client ID (dealers)
  const filtered = rows.filter((r) =>
    !q ||
    r.name.toLowerCase().includes(q.toLowerCase()) ||
    r.email.toLowerCase().includes(q.toLowerCase()) ||
    (isDealer && (r.clientId || '').toLowerCase().includes(q.toLowerCase()))
  );

  // FR4a: single inline entry
  const addOne = () => {
    if (!nm.trim() || !em.includes('@')) { onToast({ kind: 'warn', title: 'Enter a valid name and email' }); return; }
    if (isDealer && !cid.trim()) { onToast({ kind: 'warn', title: 'Client ID required', body: 'Each dealer entry must include a mapped client ID (e.g. ZRD10234).' }); return; }
    const email = em.trim().toLowerCase();
    if (rows.some((r) => r.email === email)) { onToast({ kind: 'warn', title: 'Already on the list', body: `${email} already exists for ${broker} · ${role}.` }); return; }
    const entry = { name: nm.trim(), email };
    if (isDealer) entry.clientId = cid.trim().toUpperCase();
    setPartners((p) => ({ ...p, [key]: [...(p[key] || []), entry] }));
    setNm(''); setEm(''); setCid('');
    onToast({ kind: 'success', title: 'Partner added', body: `${email} added to ${broker} · ${role}.` });
  };

  // FR4b / FR6: bulk CSV upload — FR2 format enforced per role
  const bulkAdd = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const res = parsePartnerCSV(String(r.result), role);
      if (res.error) {
        onToast({ kind: 'warn', title: 'Invalid file', body: "We're unable to process the file due to an invalid format. Please check and try uploading it again." });
        e.target.value = ''; return;
      }
      const existing = new Set(rows.map((x) => x.email));
      const fresh = res.rows.filter((x) => !existing.has(x.email));
      setPartners((p) => ({ ...p, [key]: [...(p[key] || []), ...fresh] }));
      onToast({ kind: 'success', title: 'File uploaded successfully', body: `${fresh.length} new partner(s) appended · ${res.rows.length - fresh.length} duplicate(s) skipped.` });
      e.target.value = '';
    };
    r.readAsText(file);
  };

  // FR5b / FR6: bulk removal via CSV — matched by email; login revoked immediately
  const bulkRemove = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const res = parsePartnerCSV(String(r.result), role);
      if (res.error) {
        onToast({ kind: 'warn', title: 'Invalid file', body: "We're unable to process the file due to an invalid format. Please check and try uploading it again." });
        e.target.value = ''; return;
      }
      const drop = new Set(res.rows.map((x) => x.email));
      const removed = rows.filter((x) => drop.has(x.email)).length;
      setPartners((p) => ({ ...p, [key]: (p[key] || []).filter((x) => !drop.has(x.email)) }));
      onToast({ kind: 'success', title: 'File uploaded successfully', body: `Removed ${removed} partner(s). Login eligibility revoked immediately.` });
      e.target.value = '';
    };
    r.readAsText(file);
  };

  // FR5a: single removal
  const removeOne = (email) => {
    setPartners((p) => ({ ...p, [key]: (p[key] || []).filter((x) => x.email !== email) }));
    onToast({ kind: 'success', title: 'Partner removed', body: `${email} can no longer log in.` });
  };

  const downloadList = () => onToast({ kind: 'info', title: 'Download', body: `Exporting ${rows.length} ${role}(s) for ${broker} as CSV.` });

  const csvHint = isDealer
    ? (<>Exactly <b>3 columns</b>: <b>name</b>, <b>email</b>, <b>client_id</b>. Only new unique partners appended.</>)
    : (<>Exactly <b>2 columns</b>: <b>name</b>, <b>email</b>. Only new unique partners appended.</>);

  const colCount = isDealer ? 4 : 3;

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-5">
      {/* Broker + role selector */}
      <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4 flex flex-wrap items-center gap-4">
        <Field label="Broker">
          <select value={broker} onChange={(e) => setBroker(e.target.value)} className={inputCls}>
            <option value="zerodha">Zerodha</option>
            <option value="upstox">Upstox</option>
            <option value="angelone">Angel One</option>
          </select>
        </Field>
        <div>
          <span className="block text-xs font-semibold text-ink-soft mb-1">Role</span>
          <Segmented value={role} onChange={(v) => { setRole(v); setCid(''); setQ(''); }}
            options={[{ value: 'dealer', label: 'Dealer' }, { value: 'rm', label: 'RM' }]} />
        </div>
        {/* CSV format reminder per role */}
        <div className="hidden md:flex flex-1 items-center gap-2 rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2 text-[11px] text-ink-faint">
          <Icon name="info" className="w-3.5 h-3.5 flex-none text-brand-500" />
          {isDealer
            ? <span><b className="text-ink">Dealer CSV:</b> name, email, client_id (3 cols)</span>
            : <span><b className="text-ink">RM CSV:</b> name, email (2 cols)</span>}
        </div>
        <div className="ml-auto self-end">
          <Btn variant="outline" icon="download" onClick={downloadList}>Download list</Btn>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Add partners panel */}
        <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4">
          <h3 className="font-bold text-ink text-sm mb-3 flex items-center gap-2">
            <Icon name="plus" className="w-4 h-4 text-brand-600" /> Add partners
          </h3>
          {/* FR4a: single inline entry */}
          <div className="space-y-3">
            <Field label="Name">
              <input className={inputCls} value={nm} onChange={(e) => setNm(e.target.value)} placeholder="Partner name" />
            </Field>
            <Field label="Email">
              <input className={inputCls} value={em} onChange={(e) => setEm(e.target.value)} placeholder="partner@broker.com" />
            </Field>
            {/* FR2: client ID field only for dealers */}
            {isDealer && (
              <Field label="Client ID" hint="Mapped client for this dealer (required)">
                <input className={cx(inputCls, 'font-mono uppercase')} value={cid}
                  onChange={(e) => setCid(e.target.value.toUpperCase())}
                  placeholder="e.g. ZRD10234" />
              </Field>
            )}
            <Btn className="w-full" icon="plus" onClick={addOne}>Add single partner</Btn>
          </div>

          <div className="my-3 flex items-center gap-2 text-[11px] text-ink-faint">
            <span className="flex-1 h-px bg-slate-200" />OR<span className="flex-1 h-px bg-slate-200" />
          </div>

          {/* FR4b: bulk CSV upload */}
          <input ref={addRef} type="file" accept=".csv" className="hidden" onChange={bulkAdd} />
          <Btn variant="outline" className="w-full" icon="upload" onClick={() => addRef.current.click()}>
            Bulk upload CSV
          </Btn>
          <p className="text-[11px] text-ink-faint mt-2">{csvHint}</p>

          {/* FR5b: bulk remove via CSV */}
          <input ref={rmRef} type="file" accept=".csv" className="hidden" onChange={bulkRemove} />
          <Btn variant="ghost" className="w-full mt-1 text-rose-600 hover:bg-rose-50" icon="trash"
            onClick={() => rmRef.current.click()}>
            Bulk remove via CSV
          </Btn>
        </div>

        {/* Eligible partners list */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
            <h3 className="font-bold text-ink text-sm mr-auto">
              Eligible {role === 'rm' ? 'RMs' : 'dealers'} · {BROKER_LABEL[broker]}
              <span className="text-ink-faint font-medium"> ({rows.length})</span>
            </h3>
            <div className="relative">
              <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
              {/* FR3: search by name, email, or client ID */}
              <input value={q} onChange={(e) => setQ(e.target.value)}
                placeholder={isDealer ? 'Name, email or client ID' : 'Name or email'}
                className="w-56 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none" />
            </div>
          </div>
          <div className="max-h-[440px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50/90 backdrop-blur text-xs border-b border-slate-100">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-ink-soft">Name</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-ink-soft">Email</th>
                  {/* FR2/FR3: client ID column only for dealers */}
                  {isDealer && <th className="px-4 py-2.5 text-left font-semibold text-ink-soft">Client ID</th>}
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.email} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-ink">{r.name}</td>
                    <td className="px-4 py-2.5 text-ink-soft font-mono text-xs">{r.email}</td>
                    {isDealer && (
                      <td className="px-4 py-2.5 text-ink-soft font-mono text-xs">
                        {r.clientId
                          ? <span className="inline-flex items-center gap-1 bg-slate-100 rounded px-1.5 py-0.5">{r.clientId}</span>
                          : <span className="text-ink-faint">—</span>}
                      </td>
                    )}
                    {/* FR5a: single removal */}
                    <td className="px-4 text-right">
                      <button onClick={() => removeOne(r.email)}
                        className="text-ink-faint hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50"
                        title="Remove partner — revokes login immediately">
                        <Icon name="trash" className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={colCount} className="px-4 py-10 text-center text-ink-faint text-sm">
                      {rows.length ? `No matches for "${q}".` : 'No eligible partners yet. Add some on the left.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
const BROKER_LABEL = { zerodha: 'Zerodha', upstox: 'Upstox', angelone: 'Angel One' };

/* ============================== ADMIN: COLLATERAL MANAGER (FR7/FR8) ============================== */
const ALLOWED_EXT = ['pdf', 'csv', 'xls', 'xlsx', 'jpeg', 'jpg', 'png'];
function AdminCollaterals({ collaterals, setCollaterals, onToast }) {
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [scTag, setScTag] = useState('');
  const [mgrTag, setMgrTag] = useState('');
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  const onPick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) { onToast({ kind: 'warn', title: 'Unsupported file', body: 'Allowed: PDF, CSV, XLS/XLSX, JPEG, PNG.' }); e.target.value = ''; return; }
    setFile({ name: f.name, ext, size: (f.size / 1024 > 1024 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') });
    if (!name) setName(f.name.replace(/\.[^.]+$/, ''));
  };

  const upload = () => {
    if (!name.trim()) { onToast({ kind: 'warn', title: 'Collateral name is required' }); return; }
    if (!file) { onToast({ kind: 'warn', title: 'Choose a file to upload' }); return; }
    const item = { id: 'c' + Date.now(), name: name.trim(), ext: file.ext, smallcase: scTag.trim(), manager: mgrTag.trim(), size: file.size, date: '2026-06-02' };
    setCollaterals((p) => [item, ...p]);
    setName(''); setScTag(''); setMgrTag(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
    onToast({ kind: 'success', title: 'File uploaded successfully', body: `"${item.name}" is now available to partners.` });
  };

  const del = (id) => { setCollaterals((p) => p.filter((x) => x.id !== id)); onToast({ kind: 'success', title: 'Collateral deleted' }); };
  const list = collaterals.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.manager || '').toLowerCase().includes(q.toLowerCase()) || (c.smallcase || '').toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="p-6 max-w-[1200px] mx-auto grid lg:grid-cols-3 gap-4">
      <div className="bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 p-4 h-fit">
        <h3 className="font-bold text-ink text-sm mb-3 flex items-center gap-2"><Icon name="upload" className="w-4 h-4 text-brand-600" /> Upload collateral</h3>
        <div className="space-y-3">
          <Field label="Collateral name *"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. All Weather — One Pager" /></Field>
          <Field label="smallcase tag" hint="Optional · for filtering & discovery"><input className={inputCls} value={scTag} onChange={(e) => setScTag(e.target.value)} placeholder="e.g. All Weather Investing" /></Field>
          <Field label="Manager tag" hint="Optional"><input className={inputCls} value={mgrTag} onChange={(e) => setMgrTag(e.target.value)} placeholder="e.g. Windmill Capital" /></Field>
          <input ref={fileRef} type="file" accept=".pdf,.csv,.xls,.xlsx,.jpeg,.jpg,.png" className="hidden" onChange={onPick} />
          <button onClick={() => fileRef.current.click()} className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-brand-400 hover:bg-brand-50/40 px-4 py-5 text-center transition">
            {file ? (
              <span className="flex items-center justify-center gap-2 text-sm font-semibold text-ink"><Icon name="file" className="w-4 h-4 text-brand-600" /> {file.name} <span className="text-ink-faint font-normal">· {file.size}</span></span>
            ) : (
              <span className="text-sm text-ink-soft flex flex-col items-center gap-1"><Icon name="upload" className="w-5 h-5 text-ink-faint" /> Click to choose a file<span className="text-[11px] text-ink-faint">PDF · CSV · XLS/XLSX · JPEG · PNG</span></span>
            )}
          </button>
          <Btn className="w-full" icon="upload" onClick={upload}>Upload collateral</Btn>
        </div>
      </div>

      <div className="lg:col-span-2 bg-white rounded-2xl shadow-card ring-1 ring-slate-200/70 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
          <h3 className="font-bold text-ink text-sm mr-auto">All collaterals <span className="text-ink-faint font-medium">({collaterals.length})</span></h3>
          <div className="relative">
            <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, manager, smallcase" className="w-64 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none" />
          </div>
        </div>
        <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-50">
          {list.map((c) => {
            const m = EXT_META[c.ext] || { tone: 'gray', label: c.ext.toUpperCase() };
            return (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                <span className={cx('grid place-items-center w-9 h-9 rounded-lg ring-1 ring-inset flex-none', TONES[m.tone].chip)}><Icon name="file" className="w-4 h-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-ink text-sm truncate">{c.name}</div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <Pill tone={m.tone}>{m.label}</Pill>
                    {c.smallcase && <Pill tone="gray">{c.smallcase}</Pill>}
                    {c.manager && <Pill tone="gray">{c.manager}</Pill>}
                    <span className="text-[11px] text-ink-faint">{c.size} · {fmtDate(c.date)}</span>
                  </div>
                </div>
                <button onClick={() => onToast({ kind: 'info', title: 'Download', body: `Downloading "${c.name}".` })} className="text-ink-faint hover:text-brand-600 p-1.5 rounded-lg hover:bg-brand-50" title="Download"><Icon name="download" className="w-4 h-4" /></button>
                <button onClick={() => del(c.id)} className="text-ink-faint hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50" title="Delete"><Icon name="trash" className="w-4 h-4" /></button>
              </div>
            );
          })}
          {!list.length && <div className="px-4 py-12 text-center text-ink-faint text-sm">No collaterals match "{q}".</div>}
        </div>
      </div>
    </div>
  );
}

/* ============================== APP ROOT ============================== */
const TITLES = { dashboard: 'Client Dashboard', collaterals: 'Collaterals', partners: 'Partner Access Management', 'admin-collaterals': 'Collateral Manager' };
const USERS = {
  dealer: { name: 'Rohit Deshpande', partnerId: 'DLR-ZRD-0142', brokerUserId: 'ZRDU-77120' },
  rm: { name: 'Sneha Iyer', partnerId: 'RM-ZRD-0391', brokerUserId: 'ZRDU-88455' },
  admin: { name: 'Business Team', partnerId: 'SC-BIZ', brokerUserId: '—' },
};

function App() {
  const [screen, setScreen] = useState('login');
  const [persona, setPersona] = useState('dealer');
  const [nav, setNav] = useState('dashboard');
  const [mtf, setMtf] = useState(false);
  const [toast, setToast] = useState(null);
  const [flow, setFlow] = useState(null); // {kind, ...ctx}

  const [clients, setClients] = useState(RAW_CLIENTS);
  const [extraClients, setExtraClients] = useState([]); // RM-added from broker base
  const [collaterals, setCollaterals] = useState(COLLATERAL_SEED);
  const [partners, setPartners] = useState(PARTNERS_SEED);

  const user = USERS[persona];
  const broker = mtf ? 'angelone-mtf' : 'zerodha';

  const onLogin = (p, name) => { setPersona(p); setNav(p === 'admin' ? 'partners' : 'dashboard'); setScreen('app'); };
  const switchPersona = (p) => { setPersona(p); setNav(p === 'admin' ? 'partners' : 'dashboard'); };

  // mutate a client's smallcase pending action (by client id + smallcase name)
  const updateAction = (clientId, scName, mutator) => {
    setClients((prev) => prev.map((c) => {
      if (c.id !== clientId) return c;
      return { ...c, smallcases: c.smallcases.map((sc) => sc.name === scName ? mutator(sc) : sc) };
    }));
    setExtraClients((prev) => prev.map((c) => {
      if (c.id !== clientId) return c;
      return { ...c, smallcases: c.smallcases.map((sc) => sc.name === scName ? mutator(sc) : sc) };
    }));
  };

  // Pending-action CTA on a smallcase (action = the specific pending action clicked)
  const onAction = (client, sc, action) => {
    const flowType = PA[action.type].flow;
    const scWithId = { ...sc, scid: 'SC' + sc.name.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() };
    if (flowType === 'subscription') setFlow({ kind: 'subscription', client, smallcase: scWithId, action });
    else setFlow({ kind: 'order', client, smallcase: scWithId, action });
  };

  // Fresh action from the wizard — sc is the smallcase selected in step 1 (FR15)
  const onFresh = (client, fresh, sc) => {
    const smallcase = sc ? { ...sc } : { name: fresh.label, scid: 'SCNEW01' };
    if (fresh.flow === 'subscription') setFlow({ kind: 'subscription', client, smallcase });
    else if (fresh.flow === 'profile') setFlow({ kind: 'profile', client, smallcase });
    else setFlow({ kind: 'order', client, label: fresh.label, smallcase });
  };

  const onReport = (client) => setToast({ kind: 'success', title: 'Report generating', body: `Client Investment Report for ${client.name} (broker-platform smallcases only) is being prepared.` });

  // complete an order action
  const completeOrder = (ctx, who, outcome) => {
    const { client, smallcase, action } = ctx;
    const scName = smallcase?.name || 'the smallcase';
    const at = action?.type;
    const dropAction = (sc) => ({ ...sc, pendings: sc.pendings.filter((p) => p.type !== at), iscid: 'valid' });
    const setStatus = (status) => (sc) => ({ ...sc, pendings: sc.pendings.map((p) => p.type === at ? { ...p, status } : p) });
    if (who === 'rm') {
      if (at) updateAction(client.id, smallcase.name, setStatus('link_sent'));
      setToast({ kind: 'info', title: 'Deep link sent to client', body: `${at ? PA[at].short + ' link' : 'Order link'} emailed to ${client.name}. Stays pending until they complete it.` });
      return;
    }
    // Dealer — resolve by broker execution outcome
    if (outcome === 'filled') {
      if (at) updateAction(client.id, smallcase.name, dropAction);
      setToast({ kind: 'success', title: 'Orders filled · action complete', body: `${at ? PA[at].short + ' on ' : ''}${scName} executed at the broker. Pending count updated.` });
    } else if (outcome === 'partial') {
      if (at) updateAction(client.id, smallcase.name, setStatus('partial'));
      setToast({ kind: 'warn', title: 'Partially filled', body: `${scName}: part of the batch executed. The action stays pending for the remainder.` });
    } else if (outcome === 'unfilled') {
      if (at) updateAction(client.id, smallcase.name, (sc) => ({ ...sc, iscid: 'placed' }));
      setToast({ kind: 'warn', title: 'Orders unfilled', body: `${scName}: no fills yet. The action remains pending for a retry.` });
    } else {
      setToast({ kind: 'success', title: 'Action completed', body: `${scName} submitted to the broker.` });
    }
  };

  const sharedSubscription = (ctx, form) => {
    const { client, smallcase, action } = ctx;
    if (action && (action.type === 'renewal_grace' || action.type === 'renewal_unsub')) {
      updateAction(client.id, smallcase.name, (sc) => ({ ...sc, pendings: sc.pendings.map((p) => p.type === action.type ? { ...p, status: 'awaiting_payment' } : p) }));
    }
    setToast({ kind: 'success', title: 'Subscription link shared', body: `Sent to ${form.email} via Email & WhatsApp.` });
  };

  if (screen === 'login') return (<><LoginView onLogin={onLogin} /><Toast toast={toast} onClose={() => setToast(null)} /></>);

  return (
    <div className="h-screen flex bg-[#F3F5F8] text-ink overflow-hidden">
      <Sidebar persona={persona} nav={nav} setNav={setNav} broker={persona === 'admin' ? 'smallcase' : broker} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar persona={persona} setPersona={switchPersona} user={user} title={TITLES[nav]} mtf={mtf} setMtf={setMtf} onLogout={() => setScreen('login')} />
        <main className="flex-1 overflow-y-auto">
          {nav === 'dashboard' && <Dashboard persona={persona} clients={clients} extraClients={extraClients} setExtraClients={setExtraClients} mtf={mtf} onAction={onAction} onFresh={onFresh} onReport={onReport} />}
          {nav === 'collaterals' && <CollateralsView collaterals={collaterals} onToast={setToast} />}
          {nav === 'partners' && <AdminPartners partners={partners} setPartners={setPartners} onToast={setToast} />}
          {nav === 'admin-collaterals' && <AdminCollaterals collaterals={collaterals} setCollaterals={setCollaterals} onToast={setToast} />}
        </main>
      </div>

      {flow?.kind === 'subscription' && <AssistedSubscriptionModal ctx={flow} user={user} onClose={() => setFlow(null)} onShared={sharedSubscription} />}
      {flow?.kind === 'order' && <OrderFlowModal ctx={flow} persona={persona} broker={broker} user={user} onClose={() => setFlow(null)} onComplete={completeOrder} />}
      {flow?.kind === 'profile' && <ProfileRedirectModal ctx={flow} broker={broker} onClose={() => setFlow(null)} />}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
