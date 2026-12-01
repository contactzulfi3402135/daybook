// Invoice maths and wording. Pure functions — no DOM, no storage — so the
// numbers can be tested outside the browser (and were).

var CURRENCIES = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  PKR: 'Rs ',
  INR: '₹'
};

function money(amount, currency) {
  var sym = CURRENCIES[currency] || '$';
  var n = Math.round((+amount || 0) * 100) / 100;
  var parts = n.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sym + parts.join('.');
}

function lineTotal(item) {
  return (parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0);
}

function computeTotals(inv) {
  var subtotal = 0;
  (inv.items || []).forEach(function (item) { subtotal += lineTotal(item); });
  var tax = inv.taxRate ? subtotal * (parseFloat(inv.taxRate) / 100) : 0;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    total: Math.round((subtotal + tax) * 100) / 100
  };
}

// The status a human should see. "overdue" is never stored — an invoice is
// overdue because the calendar says so, not because someone remembered
// to flip a switch.
function displayStatus(inv, today) {
  today = today || todayISO();
  if (inv.status === 'paid') return 'paid';
  if (inv.status === 'sent' && inv.dueDate < today) return 'overdue';
  return inv.status;
}

function daysOverdue(inv, today) {
  today = today || todayISO();
  if (displayStatus(inv, today) !== 'overdue') return 0;
  return daysBetween(inv.dueDate, today);
}

function prettyDate(iso) {
  if (!iso) return '';
  var d = new Date(iso + 'T12:00:00');
  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

// Payment reminder drafts. Written from the invoice's real numbers, in the
// voice of a person who'd like to keep working with this client.
function reminderDraft(inv, client, settings, tone) {
  var totals = computeTotals(inv);
  var amount = money(totals.total, settings.currency);
  var first = (client.name || '').split(' ')[0] || 'there';
  var overdue = daysOverdue(inv);
  var biz = settings.businessName || 'me';

  if (tone === 'firm') {
    return 'Hi ' + first + ',\n\n' +
      'Invoice #' + inv.number + ' for ' + amount + ' was due on ' +
      prettyDate(inv.dueDate) + ' and is now ' + overdue + ' days overdue. ' +
      'I need to get this closed out — please arrange payment this week, or ' +
      'let me know today if something is holding it up.\n\n' +
      'If payment is already on its way, ignore this and thank you.\n\n' +
      '— ' + biz;
  }
  if (tone === 'final') {
    return 'Hi ' + first + ',\n\n' +
      'This is the third note about invoice #' + inv.number + ' (' + amount +
      '), due ' + prettyDate(inv.dueDate) + ' — ' + overdue + ' days ago. ' +
      'Until this is settled I have to pause any new work, which I don\'t ' +
      'want to do. Please pay by Friday, or write back so we can agree a date.\n\n' +
      '— ' + biz;
  }
  // friendly (default)
  return 'Hi ' + first + ',\n\n' +
    'Hope you\'re well. A quick nudge about invoice #' + inv.number + ' for ' +
    amount + ' — it was due ' + prettyDate(inv.dueDate) +
    (overdue > 0 ? ', so it\'s ' + overdue + ' days past due' : '') +
    '. No rush to reply, just the payment whenever you get a moment.\n\n' +
    'Thanks again for the work — happy to help with the next thing once ' +
    'this one\'s squared away.\n\n' +
    '— ' + biz;
}
