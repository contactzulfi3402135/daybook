// Daybook data layer.
//
// Everything lives in localStorage under one key. Each user record carries
// its own data (clients, invoices, settings) so switching accounts is just
// switching which record we read. No server — see README.

var DB_KEY = 'daybook_v1';
var SESSION_KEY = 'daybook_session';

function loadDB() {
  try {
    var raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* corrupted storage shouldn't take the app down */ }
  return { users: [] };
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 9);
}

// Not cryptography. Just enough that the password isn't sitting in
// localStorage as readable text if someone opens devtools.
function scramble(pw) {
  var out = '';
  for (var i = 0; i < pw.length; i++) {
    out += String.fromCharCode(pw.charCodeAt(i) ^ 0x5a);
  }
  return btoa(out);
}

function todayISO() {
  var d = new Date();
  return toISO(d);
}

function toISO(d) {
  var m = '' + (d.getMonth() + 1);
  var day = '' + d.getDate();
  if (m.length < 2) m = '0' + m;
  if (day.length < 2) day = '0' + day;
  return d.getFullYear() + '-' + m + '-' + day;
}

function addDaysISO(iso, days) {
  var d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return toISO(d);
}

function daysBetween(aISO, bISO) {
  var a = new Date(aISO + 'T12:00:00');
  var b = new Date(bISO + 'T12:00:00');
  return Math.round((b - a) / 86400000);
}

function defaultSettings(name) {
  return {
    businessName: name || '',
    address: '',
    currency: 'USD',
    taxRate: 0,
    taxLabel: 'Tax',
    dueDays: 14
  };
}

function blankData(name) {
  return {
    clients: [],
    invoices: [],
    settings: defaultSettings(name),
    nextInvoiceNo: 1001
  };
}

function findUser(db, email) {
  email = (email || '').toLowerCase();
  for (var i = 0; i < db.users.length; i++) {
    if (db.users[i].email === email) return db.users[i];
  }
  return null;
}

// ---------------------------------------------------------------- demo seed

// Dates are relative to today on purpose: the demo should always contain
// a couple of overdue invoices and something paid this month, whenever
// anyone opens it. Fixed calendar dates would rot.
function seedDemoUser(db) {
  var email = 'maya@mayachen.design';
  var existing = findUser(db, email);
  if (existing) return existing;

  var t = todayISO();
  function ago(n) { return addDaysISO(t, -n); }

  var clients = [
    { id: 'c_holloway', name: 'Dana Holloway', company: 'Holloway Legal', email: 'dana@hollowaylegal.com', address: '412 Congress Ave, Suite 900\nAustin, TX 78701' },
    { id: 'c_bloom', name: 'Marcus Webb', company: 'Bloom Coffee Roasters', email: 'marcus@bloomcoffee.co', address: '88 Roast Lane\nPortland, OR 97209' },
    { id: 'c_northwind', name: 'Priya Nair', company: 'Northwind Studio', email: 'priya@northwindstudio.com', address: '210 W 5th St\nAustin, TX 78703' },
    { id: 'c_fern', name: 'Tom Ellery', company: 'Fern & Field Landscaping', email: 'tom@fernandfield.com', address: '17 Garden Row\nDenver, CO 80205' },
    { id: 'c_lumen', name: 'Sofia Reyes', company: 'Lumen Yoga', email: 'sofia@lumenyoga.com', address: '630 Sunbeam Blvd\nAustin, TX 78704' },
    { id: 'c_carter', name: 'James Carter', company: 'Carter Real Estate', email: 'james@carterhomes.com', address: '9900 Metric Blvd\nAustin, TX 78758' }
  ];

  // status here is the *stored* status. Overdue is worked out from dates.
  function inv(no, clientId, items, issuedAgo, dueIn, status, paidAgo, notes) {
    return {
      id: uid('inv'),
      number: no,
      clientId: clientId,
      items: items,
      taxRate: 0,
      issueDate: ago(issuedAgo),
      dueDate: addDaysISO(ago(issuedAgo), dueIn),
      status: status,
      paidDate: paidAgo != null ? ago(paidAgo) : null,
      notes: notes || '',
      activity: status === 'paid'
        ? [{ at: ago(paidAgo), text: 'Payment recorded.' }]
        : [{ at: ago(issuedAgo), text: 'Invoice created.' }]
    };
  }

  var invoices = [
    inv(1031, 'c_holloway', [{ desc: 'Brand identity — logo suite', qty: 1, rate: 1800 }], 108, 14, 'paid', 96),
    inv(1032, 'c_bloom', [{ desc: 'Packaging design — 3 bag labels', qty: 3, rate: 350 }], 101, 14, 'paid', 90),
    inv(1033, 'c_northwind', [{ desc: 'Website design, homepage + 2 templates', qty: 1, rate: 2400 }], 94, 14, 'paid', 81),
    inv(1034, 'c_fern', [{ desc: 'Vehicle wrap design', qty: 2, rate: 600 }], 87, 14, 'paid', 70),
    inv(1035, 'c_lumen', [{ desc: 'Class schedule poster series', qty: 4, rate: 150 }], 79, 14, 'paid', 66),
    inv(1036, 'c_carter', [{ desc: 'Listing brochure template', qty: 1, rate: 450 }], 72, 14, 'paid', 61),
    inv(1037, 'c_bloom', [{ desc: 'Menu board redesign', qty: 1, rate: 800 }, { desc: 'Rush fee', qty: 1, rate: 120 }], 58, 14, 'paid', 45),
    inv(1038, 'c_holloway', [{ desc: 'Stationery set — letterhead, cards, email signature', qty: 1, rate: 650 }], 51, 14, 'paid', 33),
    inv(1039, 'c_northwind', [{ desc: 'Social template pack', qty: 10, rate: 60 }], 44, 14, 'sent', null),
    inv(1040, 'c_fern', [{ desc: 'Yard sign design', qty: 6, rate: 85 }], 37, 14, 'sent', null),
    inv(1041, 'c_lumen', [{ desc: 'Gift card design + print setup', qty: 1, rate: 300 }], 29, 14, 'sent', null),
    inv(1042, 'c_carter', [{ desc: 'Open house flyer, 2 versions', qty: 2, rate: 175 }], 16, 14, 'sent', null),
    inv(1043, 'c_holloway', [{ desc: 'Annual report layout, 24 pages', qty: 24, rate: 95 }], 6, 14, 'paid', 0),
    inv(1044, 'c_bloom', [{ desc: 'Holiday gift box sleeve', qty: 1, rate: 520 }], 2, 14, 'draft', null, 'Waiting on final dieline from printer.')
  ];

  var user = {
    id: uid('usr'),
    name: 'Maya Chen',
    email: email,
    pass: scramble('demo'),
    demo: true,
    data: {
      clients: clients,
      invoices: invoices,
      settings: {
        businessName: 'Maya Chen Design',
        address: '1204 E 6th St, Austin, TX 78702',
        currency: 'USD',
        taxRate: 0,
        taxLabel: 'Tax',
        dueDays: 14
      },
      nextInvoiceNo: 1045
    }
  };
  db.users.push(user);
  saveDB(db);
  return user;
}
