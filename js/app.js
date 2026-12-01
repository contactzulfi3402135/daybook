// Daybook app shell: hash routing + the four screens.
// Plain string templates and innerHTML. At this size a framework would be
// more ceremony than the app.

// ?demo=1 logs straight into the demo account — used by the landing
// page's "Try the demo" button and handy for screenshots.
if (new URLSearchParams(window.location.search).has('demo')) {
  logInDemo();
}

var user = currentUser();
if (!user) {
  window.location.href = 'login.html';
  throw new Error('not signed in');
}
var data = user.data;

function save() {
  persistUser(user);
  data = user.data;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clientById(id) {
  for (var i = 0; i < data.clients.length; i++) {
    if (data.clients[i].id === id) return data.clients[i];
  }
  return null;
}

function invoiceById(id) {
  for (var i = 0; i < data.invoices.length; i++) {
    if (data.invoices[i].id === id) return data.invoices[i];
  }
  return null;
}

function statusPill(inv) {
  var s = displayStatus(inv);
  var label = s === 'overdue'
    ? 'Overdue ' + daysOverdue(inv) + 'd'
    : s.charAt(0).toUpperCase() + s.slice(1);
  return '<span class="status ' + s + '">' + label + '</span>';
}

function invoiceRow(inv) {
  var c = clientById(inv.clientId);
  var totals = computeTotals(inv);
  return '<tr>' +
    '<td><a href="#/invoices/' + inv.id + '">#' + inv.number + '</a></td>' +
    '<td>' + esc(c ? c.company || c.name : '(deleted client)') + '</td>' +
    '<td>' + prettyDate(inv.issueDate) + '</td>' +
    '<td>' + prettyDate(inv.dueDate) + '</td>' +
    '<td>' + statusPill(inv) + '</td>' +
    '<td class="num">' + money(totals.total, data.settings.currency) + '</td>' +
    '</tr>';
}

function invoiceTable(invoices) {
  if (!invoices.length) return '<p class="empty">Nothing here yet.</p>';
  return '<table class="list"><thead><tr>' +
    '<th>Invoice</th><th>Client</th><th>Issued</th><th>Due</th><th>Status</th>' +
    '<th class="num">Amount</th></tr></thead><tbody>' +
    invoices.map(invoiceRow).join('') + '</tbody></table>';
}

// ------------------------------------------------------------ dashboard

function renderDashboard(view) {
  var cur = data.settings.currency;
  var today = todayISO();
  var monthStart = today.slice(0, 8) + '01';

  var outstanding = 0, paidThisMonth = 0;
  var overdue = [], recent = data.invoices.slice();

  data.invoices.forEach(function (inv) {
    var totals = computeTotals(inv);
    if (inv.status === 'sent') outstanding += totals.total;
    if (inv.status === 'paid' && inv.paidDate && inv.paidDate >= monthStart) {
      paidThisMonth += totals.total;
    }
    if (displayStatus(inv) === 'overdue') overdue.push(inv);
  });
  overdue.sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
  recent.sort(function (a, b) { return a.issueDate < b.issueDate ? 1 : -1; });

  var monthName = new Date(today + 'T12:00:00').toLocaleString('en-US', { month: 'long' });

  view.innerHTML =
    '<div class="page-head"><div><h1>Dashboard</h1>' +
    '<p class="sub">Where the money stands, as of this morning.</p></div>' +
    '<a class="btn" href="#/invoices/new">New invoice</a></div>' +

    '<div class="stats">' +
      '<div class="stat"><div class="figure">' + money(outstanding, cur) + '</div>' +
      '<div class="label">Owed to you right now</div></div>' +
      '<div class="stat"><div class="figure">' + money(paidThisMonth, cur) + '</div>' +
      '<div class="label">Paid in ' + monthName + '</div></div>' +
      '<div class="stat"><div class="figure' + (overdue.length ? ' red' : '') + '">' +
        overdue.length + '</div>' +
      '<div class="label">Overdue invoice' + (overdue.length === 1 ? '' : 's') + '</div></div>' +
    '</div>' +

    (overdue.length
      ? '<div class="panel"><h2>Overdue — chase these first</h2>' +
        invoiceTable(overdue) + '</div>'
      : '') +

    '<div class="panel"><h2>Recent invoices' +
    '<a class="more" href="#/invoices">All invoices</a></h2>' +
    (recent.length ? invoiceTable(recent.slice(0, 5))
                   : '<p class="empty">No invoices yet. Your first one is a click away.</p>') +
    '</div>';
}

// ------------------------------------------------------------ clients

function renderClients(view) {
  var rows = data.clients.map(function (c) {
    var invoiced = 0, owed = 0;
    data.invoices.forEach(function (inv) {
      if (inv.clientId !== c.id) return;
      var t = computeTotals(inv).total;
      if (inv.status !== 'draft') invoiced += t;
      if (inv.status === 'sent') owed += t;
    });
    return '<tr>' +
      '<td><a href="#/clients/' + c.id + '">' + esc(c.name) + '</a>' +
      (c.company ? '<br><span style="color:var(--muted)">' + esc(c.company) + '</span>' : '') + '</td>' +
      '<td>' + esc(c.email) + '</td>' +
      '<td class="num">' + money(invoiced, data.settings.currency) + '</td>' +
      '<td class="num">' + (owed ? money(owed, data.settings.currency) : '—') + '</td>' +
      '<td class="row-actions"><a class="btn small plain" href="#/invoices/new?client=' + c.id + '">New invoice</a></td>' +
      '</tr>';
  }).join('');

  view.innerHTML =
    '<div class="page-head"><div><h1>Clients</h1>' +
    '<p class="sub">' + data.clients.length + ' on the books.</p></div>' +
    '<a class="btn" href="#/clients/new">Add client</a></div>' +
    '<div class="panel">' +
    (data.clients.length
      ? '<table class="list"><thead><tr><th>Client</th><th>Email</th>' +
        '<th class="num">Invoiced</th><th class="num">Still owed</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>'
      : '<p class="empty">No clients yet. Add the first one and you can send them an invoice.</p>') +
    '</div>';
}

function renderClientForm(view, client) {
  var editing = !!client;
  client = client || { name: '', company: '', email: '', address: '' };
  var theirInvoices = editing
    ? data.invoices.filter(function (i) { return i.clientId === client.id; })
    : [];
  theirInvoices.sort(function (a, b) { return a.issueDate < b.issueDate ? 1 : -1; });

  view.innerHTML =
    '<h1>' + (editing ? esc(client.name) : 'Add client') + '</h1>' +
    '<p class="sub"><a href="#/clients">&larr; All clients</a></p>' +
    '<div class="form-error" id="form-error"></div>' +
    '<div class="panel" style="max-width:560px;">' +
    '<form id="client-form">' +
      '<div class="field"><label class="flabel" for="cf-name">Name</label>' +
      '<input id="cf-name" required value="' + esc(client.name) + '"></div>' +
      '<div class="field"><label class="flabel" for="cf-company">Company (optional)</label>' +
      '<input id="cf-company" value="' + esc(client.company) + '"></div>' +
      '<div class="field"><label class="flabel" for="cf-email">Email</label>' +
      '<input id="cf-email" type="email" required value="' + esc(client.email) + '"></div>' +
      '<div class="field"><label class="flabel" for="cf-address">Billing address</label>' +
      '<textarea id="cf-address" rows="3">' + esc(client.address) + '</textarea></div>' +
      '<button class="btn" type="submit">' + (editing ? 'Save changes' : 'Add client') + '</button>' +
      (editing ? ' <button class="btn danger" type="button" id="cf-delete">Delete client</button>' : '') +
    '</form></div>' +
    (editing
      ? '<div class="panel"><h2>Invoices for ' + esc(client.company || client.name) + '</h2>' +
        (theirInvoices.length ? invoiceTable(theirInvoices)
                              : '<p class="empty">None yet.</p>') + '</div>'
      : '');

  document.getElementById('client-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var values = {
      name: document.getElementById('cf-name').value.trim(),
      company: document.getElementById('cf-company').value.trim(),
      email: document.getElementById('cf-email').value.trim(),
      address: document.getElementById('cf-address').value.trim()
    };
    if (editing) {
      Object.assign(client, values);
    } else {
      client = Object.assign({ id: uid('cli') }, values);
      data.clients.push(client);
    }
    save();
    window.location.hash = '#/clients/' + client.id;
  });

  if (editing) {
    document.getElementById('cf-delete').addEventListener('click', function () {
      var n = theirInvoices.length;
      var msg = 'Delete ' + client.name + '?' +
        (n ? ' They have ' + n + ' invoice(s) — those stay, marked with a deleted client.' : '');
      if (!confirm(msg)) return;
      data.clients = data.clients.filter(function (c) { return c.id !== client.id; });
      save();
      window.location.hash = '#/clients';
    });
  }
}

// ------------------------------------------------------------ invoices

function renderInvoices(view) {
  var sorted = data.invoices.slice().sort(function (a, b) {
    return a.issueDate < b.issueDate ? 1 : -1;
  });
  view.innerHTML =
    '<div class="page-head"><div><h1>Invoices</h1>' +
    '<p class="sub">' + sorted.length + ' total. Overdue works itself out from the due dates.</p></div>' +
    '<a class="btn" href="#/invoices/new">New invoice</a></div>' +
    '<div class="panel">' +
    (sorted.length ? invoiceTable(sorted)
                   : '<p class="empty">No invoices yet.</p>') +
    '</div>';
}

function itemRow(item) {
  item = item || { desc: '', qty: 1, rate: 0 };
  return '<tr class="item-row">' +
    '<td style="width:46%"><input class="it-desc" value="' + esc(item.desc) + '" placeholder="What was the work?"></td>' +
    '<td style="width:12%" class="num"><input class="it-qty" type="number" min="0" step="any" value="' + esc(item.qty) + '"></td>' +
    '<td style="width:18%" class="num"><input class="it-rate" type="number" min="0" step="any" value="' + esc(item.rate) + '"></td>' +
    '<td style="width:16%" class="num it-total mono"></td>' +
    '<td><button type="button" class="del" title="Remove line">&times;</button></td></tr>';
}

function renderInvoiceForm(view, inv, presetClientId) {
  var isNew = !inv;
  var s = data.settings;
  inv = inv || {
    id: null, number: data.nextInvoiceNo, clientId: presetClientId || '',
    items: [{ desc: '', qty: 1, rate: 0 }],
    taxRate: s.taxRate || 0,
    issueDate: todayISO(),
    dueDate: addDaysISO(todayISO(), s.dueDays || 14),
    status: 'draft', paidDate: null, notes: '', activity: []
  };

  if (!data.clients.length) {
    view.innerHTML = '<h1>New invoice</h1><div class="panel">' +
      '<p>An invoice needs a client first.</p>' +
      '<a class="btn" href="#/clients/new">Add a client</a></div>';
    return;
  }

  var clientOptions = data.clients.map(function (c) {
    return '<option value="' + c.id + '"' +
      (c.id === inv.clientId ? ' selected' : '') + '>' +
      esc(c.company || c.name) + '</option>';
  }).join('');

  view.innerHTML =
    '<h1>' + (isNew ? 'New invoice' : 'Edit invoice #' + inv.number) + '</h1>' +
    '<p class="sub"><a href="#/invoices">&larr; All invoices</a></p>' +
    '<div class="form-error" id="form-error"></div>' +
    '<div class="panel"><form id="inv-form">' +
      '<div class="form-grid">' +
        '<div class="field"><label class="flabel" for="iv-client">Client</label>' +
        '<select id="iv-client">' + clientOptions + '</select></div>' +
        '<div class="field"><label class="flabel">Invoice number</label>' +
        '<input value="' + inv.number + '" disabled class="mono"></div>' +
        '<div class="field"><label class="flabel" for="iv-issue">Issue date</label>' +
        '<input id="iv-issue" type="date" value="' + inv.issueDate + '"></div>' +
        '<div class="field"><label class="flabel" for="iv-due">Due date</label>' +
        '<input id="iv-due" type="date" value="' + inv.dueDate + '"></div>' +
      '</div>' +

      '<table class="items-table"><thead><tr>' +
      '<th>Description</th><th style="text-align:right">Qty</th>' +
      '<th style="text-align:right">Rate</th><th style="text-align:right">Amount</th><th></th>' +
      '</tr></thead><tbody id="items-body">' +
      inv.items.map(itemRow).join('') +
      '</tbody></table>' +
      '<button type="button" class="linklike" id="add-item">+ Add a line</button>' +

      '<div class="totals-box" style="margin-top:18px;"><table>' +
        '<tr><td>Subtotal</td><td class="num" id="t-sub">—</td></tr>' +
        '<tr><td><span class="tax-row"><input type="checkbox" id="iv-taxon"' +
          (inv.taxRate ? ' checked' : '') + '> ' + esc(s.taxLabel || 'Tax') +
          ' <input type="number" id="iv-taxrate" min="0" step="any" style="width:70px" value="' +
          esc(inv.taxRate || '') + '"> %</span></td>' +
          '<td class="num" id="t-tax">—</td></tr>' +
        '<tr class="grand"><td>Total</td><td class="num" id="t-total">—</td></tr>' +
      '</table></div>' +

      '<div class="field" style="margin-top:22px; max-width:560px;">' +
      '<label class="flabel" for="iv-notes">Notes on the invoice (payment details, thanks, terms)</label>' +
      '<textarea id="iv-notes" rows="3">' + esc(inv.notes) + '</textarea></div>' +

      '<button class="btn" type="submit">' + (isNew ? 'Save invoice' : 'Save changes') + '</button>' +
    '</form></div>';

  var body = document.getElementById('items-body');

  function readItems() {
    var items = [];
    body.querySelectorAll('.item-row').forEach(function (row) {
      items.push({
        desc: row.querySelector('.it-desc').value.trim(),
        qty: parseFloat(row.querySelector('.it-qty').value) || 0,
        rate: parseFloat(row.querySelector('.it-rate').value) || 0
      });
    });
    return items;
  }

  function refreshTotals() {
    var taxOn = document.getElementById('iv-taxon').checked;
    var probe = {
      items: readItems(),
      taxRate: taxOn ? parseFloat(document.getElementById('iv-taxrate').value) || 0 : 0
    };
    var totals = computeTotals(probe);
    document.getElementById('t-sub').textContent = money(totals.subtotal, s.currency);
    document.getElementById('t-tax').textContent = money(totals.tax, s.currency);
    document.getElementById('t-total').textContent = money(totals.total, s.currency);
    body.querySelectorAll('.item-row').forEach(function (row) {
      var q = parseFloat(row.querySelector('.it-qty').value) || 0;
      var r = parseFloat(row.querySelector('.it-rate').value) || 0;
      row.querySelector('.it-total').textContent = money(q * r, s.currency);
    });
  }

  body.addEventListener('input', refreshTotals);
  body.addEventListener('click', function (e) {
    if (e.target.classList.contains('del')) {
      e.target.closest('.item-row').remove();
      refreshTotals();
    }
  });
  document.getElementById('add-item').addEventListener('click', function () {
    body.insertAdjacentHTML('beforeend', itemRow());
  });
  document.getElementById('iv-taxon').addEventListener('change', refreshTotals);
  document.getElementById('iv-taxrate').addEventListener('input', refreshTotals);
  refreshTotals();

  document.getElementById('inv-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var items = readItems().filter(function (i) { return i.desc || i.rate; });
    if (!items.length) {
      var err = document.getElementById('form-error');
      err.textContent = 'Add at least one line with a description.';
      err.style.display = 'block';
      return;
    }
    var taxOn = document.getElementById('iv-taxon').checked;
    var values = {
      clientId: document.getElementById('iv-client').value,
      items: items,
      taxRate: taxOn ? parseFloat(document.getElementById('iv-taxrate').value) || 0 : 0,
      issueDate: document.getElementById('iv-issue').value,
      dueDate: document.getElementById('iv-due').value,
      notes: document.getElementById('iv-notes').value.trim()
    };
    if (isNew) {
      inv = Object.assign(inv, values);
      inv.id = uid('inv');
      inv.activity = [{ at: todayISO(), text: 'Invoice created.' }];
      data.invoices.push(inv);
      data.nextInvoiceNo += 1;
    } else {
      Object.assign(inv, values);
    }
    save();
    window.location.hash = '#/invoices/' + inv.id;
  });
}

function renderInvoiceDetail(view, inv) {
  var s = data.settings;
  var c = clientById(inv.clientId);
  var totals = computeTotals(inv);
  var st = displayStatus(inv);

  var itemRows = inv.items.map(function (item) {
    return '<tr><td>' + esc(item.desc) + '</td>' +
      '<td class="num">' + esc(item.qty) + '</td>' +
      '<td class="num">' + money(item.rate, s.currency) + '</td>' +
      '<td class="num">' + money(lineTotal(item), s.currency) + '</td></tr>';
  }).join('');

  var actions = '';
  if (inv.status === 'draft') {
    actions += '<button class="btn" data-act="send">Mark as sent</button>';
  }
  if (inv.status === 'sent') {
    actions += '<button class="btn" data-act="pay">Record payment</button>' +
               '<button class="btn plain" data-act="remind">Remind</button>';
  }
  if (inv.status === 'paid') {
    actions += '<span style="align-self:center;color:var(--paid)">Paid ' +
      (inv.paidDate ? prettyDate(inv.paidDate) : '') + '</span>';
  }
  actions += '<span class="spacer"></span>' +
    '<a class="btn plain" href="#/invoices/' + inv.id + '/edit">Edit</a>' +
    '<button class="btn plain" data-act="print">Print / PDF</button>' +
    '<button class="btn plain" data-act="dup">Duplicate</button>' +
    '<button class="btn danger" data-act="del">Delete</button>';

  var activity = (inv.activity || []).slice().reverse().map(function (a) {
    return '<li><span class="when">' + prettyDate(a.at) + '</span>' + esc(a.text) +
      (a.body ? '<pre>' + esc(a.body) + '</pre>' : '') + '</li>';
  }).join('');

  view.innerHTML =
    '<p class="sub no-print"><a href="#/invoices">&larr; All invoices</a></p>' +
    '<div class="toolbar no-print">' + actions + '</div>' +
    '<div id="reminder-slot"></div>' +

    '<div class="invoice-doc">' +
      '<div class="doc-head"><div class="biz">' + esc(s.businessName || user.name) +
        (s.address ? '<small>' + esc(s.address) + '</small>' : '') + '</div>' +
        '<div class="doc-title"><div class="t">INVOICE</div>' +
        '<div class="n">#' + inv.number + '</div></div></div>' +

      '<div class="doc-meta">' +
        '<div><div class="k">BILLED TO</div><div class="billto">' +
          esc(c ? c.name : '(deleted client)') +
          (c && c.company ? '\n' + esc(c.company) : '') +
          (c && c.address ? '\n' + esc(c.address) : '') + '</div></div>' +
        '<div><div class="k">ISSUED</div>' + prettyDate(inv.issueDate) + '</div>' +
        '<div><div class="k">DUE</div>' + prettyDate(inv.dueDate) + '</div>' +
      '</div>' +

      '<table class="doc-items"><thead><tr><th>Description</th>' +
      '<th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>' +
      '<tbody>' + itemRows + '</tbody></table>' +

      '<div class="totals-box"><table>' +
        '<tr><td>Subtotal</td><td class="num">' + money(totals.subtotal, s.currency) + '</td></tr>' +
        (totals.tax ? '<tr><td>' + esc(s.taxLabel || 'Tax') + ' (' + inv.taxRate + '%)</td>' +
          '<td class="num">' + money(totals.tax, s.currency) + '</td></tr>' : '') +
        '<tr class="grand"><td>Total due</td><td class="num">' + money(totals.total, s.currency) + '</td></tr>' +
      '</table></div>' +

      (inv.notes ? '<div class="doc-notes">' + esc(inv.notes) + '</div>' : '') +
      '<div class="doc-status" style="color:' +
        (st === 'paid' ? 'var(--paid)' : st === 'overdue' ? 'var(--accent)' : 'var(--muted)') +
        '">' + (st === 'paid' ? 'Paid' : st === 'overdue' ? 'Overdue' : st === 'sent' ? 'Payment due' : 'Draft') +
      '</div>' +
    '</div>' +

    '<div class="panel no-print" style="margin-top:20px; max-width:780px;">' +
    '<h2>Activity</h2><ul class="activity">' + activity + '</ul></div>';

  view.querySelectorAll('[data-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.getAttribute('data-act');
      if (act === 'send') {
        inv.status = 'sent';
        inv.activity.push({ at: todayISO(), text: 'Marked as sent.' });
        save(); route();
      } else if (act === 'pay') {
        inv.status = 'paid';
        inv.paidDate = todayISO();
        inv.activity.push({ at: todayISO(), text: 'Payment recorded — ' +
          money(computeTotals(inv).total, s.currency) + '.' });
        save(); route();
      } else if (act === 'print') {
        window.print();
      } else if (act === 'dup') {
        var copy = JSON.parse(JSON.stringify(inv));
        copy.id = uid('inv');
        copy.number = data.nextInvoiceNo;
        data.nextInvoiceNo += 1;
        copy.status = 'draft';
        copy.paidDate = null;
        copy.issueDate = todayISO();
        copy.dueDate = addDaysISO(todayISO(), s.dueDays || 14);
        copy.activity = [{ at: todayISO(), text: 'Duplicated from invoice #' + inv.number + '.' }];
        data.invoices.push(copy);
        save();
        window.location.hash = '#/invoices/' + copy.id;
      } else if (act === 'del') {
        if (!confirm('Delete invoice #' + inv.number + '? This cannot be undone.')) return;
        data.invoices = data.invoices.filter(function (i) { return i.id !== inv.id; });
        save();
        window.location.hash = '#/invoices';
      } else if (act === 'remind') {
        renderReminder(inv, c);
      }
    });
  });
}

function renderReminder(inv, client) {
  var slot = document.getElementById('reminder-slot');
  var tone = 'friendly';
  slot.innerHTML =
    '<div class="panel reminder-box no-print" style="max-width:780px;">' +
    '<h2>Payment reminder — invoice #' + inv.number + '</h2>' +
    '<p style="color:var(--muted); margin-top:0;">Drafted from the invoice. ' +
    'Edit it however you like — sending saves it to the activity log below ' +
    '(this demo build doesn\'t email anyone).</p>' +
    '<div class="tone-row">' +
      '<button class="btn small plain" data-tone="friendly">Friendly</button>' +
      '<button class="btn small plain" data-tone="firm">Firm</button>' +
      '<button class="btn small plain" data-tone="final">Final notice</button>' +
    '</div>' +
    '<textarea id="reminder-text"></textarea>' +
    '<div style="margin-top:12px;">' +
      '<button class="btn" id="reminder-send">Send reminder</button> ' +
      '<button class="btn plain" id="reminder-close">Close</button>' +
    '</div></div>';

  var text = document.getElementById('reminder-text');
  function fill() { text.value = reminderDraft(inv, client, data.settings, tone); }
  fill();

  slot.querySelectorAll('[data-tone]').forEach(function (b) {
    b.addEventListener('click', function () {
      tone = b.getAttribute('data-tone');
      fill();
    });
  });
  document.getElementById('reminder-close').addEventListener('click', function () {
    slot.innerHTML = '';
  });
  document.getElementById('reminder-send').addEventListener('click', function () {
    inv.activity.push({
      at: todayISO(),
      text: 'Reminder sent (' + tone + ').',
      body: text.value
    });
    save();
    route();
  });
}

// ------------------------------------------------------------ settings

function renderSettings(view) {
  var s = data.settings;
  var currencyOptions = Object.keys(CURRENCIES).map(function (code) {
    return '<option value="' + code + '"' + (s.currency === code ? ' selected' : '') + '>' +
      code + ' (' + CURRENCIES[code].trim() + ')</option>';
  }).join('');

  view.innerHTML =
    '<h1>Settings</h1>' +
    '<p class="sub">These show up on every invoice you send.</p>' +
    '<div class="panel" style="max-width:560px;"><form id="settings-form">' +
      '<div class="field"><label class="flabel" for="st-biz">Business name</label>' +
      '<input id="st-biz" value="' + esc(s.businessName) + '"></div>' +
      '<div class="field"><label class="flabel" for="st-addr">Business address</label>' +
      '<textarea id="st-addr" rows="3">' + esc(s.address) + '</textarea></div>' +
      '<div class="form-grid">' +
        '<div class="field"><label class="flabel" for="st-cur">Currency</label>' +
        '<select id="st-cur">' + currencyOptions + '</select></div>' +
        '<div class="field"><label class="flabel" for="st-due">Payment terms (days)</label>' +
        '<input id="st-due" type="number" min="0" value="' + esc(s.dueDays) + '"></div>' +
        '<div class="field"><label class="flabel" for="st-taxlabel">Tax label</label>' +
        '<input id="st-taxlabel" value="' + esc(s.taxLabel) + '"></div>' +
        '<div class="field"><label class="flabel" for="st-tax">Default tax rate (%)</label>' +
        '<input id="st-tax" type="number" min="0" step="any" value="' + esc(s.taxRate) + '"></div>' +
      '</div>' +
      '<button class="btn" type="submit">Save settings</button>' +
      ' <span id="st-saved" style="color:var(--paid); display:none;">Saved.</span>' +
    '</form></div>';

  document.getElementById('settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    s.businessName = document.getElementById('st-biz').value.trim();
    s.address = document.getElementById('st-addr').value.trim();
    s.currency = document.getElementById('st-cur').value;
    s.dueDays = parseInt(document.getElementById('st-due').value, 10) || 14;
    s.taxLabel = document.getElementById('st-taxlabel').value.trim() || 'Tax';
    s.taxRate = parseFloat(document.getElementById('st-tax').value) || 0;
    save();
    document.getElementById('who-biz').textContent = s.businessName || '';
    var saved = document.getElementById('st-saved');
    saved.style.display = 'inline';
    setTimeout(function () { saved.style.display = 'none'; }, 2000);
  });
}

// ------------------------------------------------------------ router

var view = document.getElementById('view');
document.getElementById('who-name').textContent = user.name;
document.getElementById('who-biz').textContent = data.settings.businessName || '';
document.getElementById('logout-btn').addEventListener('click', logOut);

function route() {
  var hash = window.location.hash || '#/dashboard';
  var parts = hash.replace(/^#\//, '').split('/');
  var page = parts[0] || 'dashboard';

  document.querySelectorAll('#side-nav a').forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('data-route') === page);
  });

  if (page === 'dashboard') renderDashboard(view);
  else if (page === 'clients' && parts[1] === 'new') renderClientForm(view, null);
  else if (page === 'clients' && parts[1]) {
    var c = clientById(parts[1]);
    if (c) renderClientForm(view, c); else renderClients(view);
  }
  else if (page === 'clients') renderClients(view);
  else if (page === 'invoices' && parts[1] === 'new') {
    var q = new URLSearchParams(window.location.hash.split('?')[1] || '');
    renderInvoiceForm(view, null, q.get('client'));
  }
  else if (page === 'invoices' && parts[1] && parts[2] === 'edit') {
    var inv = invoiceById(parts[1]);
    if (inv) renderInvoiceForm(view, inv); else renderInvoices(view);
  }
  else if (page === 'invoices' && parts[1]) {
    var inv2 = invoiceById(parts[1]);
    if (inv2) renderInvoiceDetail(view, inv2); else renderInvoices(view);
  }
  else if (page === 'invoices') renderInvoices(view);
  else if (page === 'settings') renderSettings(view);
  else renderDashboard(view);

  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
