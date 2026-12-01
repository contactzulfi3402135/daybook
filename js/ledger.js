/* The landing page's ledger. This is not a picture of the product —
   it runs the app's own data layer (js/store.js) and maths
   (js/invoices.js) on the demo account's real data, and renders what
   they return.

   Two deliberate choices:
   - The interaction works on an in-memory copy. Marking #1039 paid
     here never writes to the stored demo account, so the demo itself
     always loads clean at $1,760 owed.
   - Motion is rationed (see DESIGN.md): chapter rules draw once,
     the owed figure ticks when the payment lands, the PAID stamp
     lands at 160ms. Nothing else moves. Reduced-motion visitors get
     the same page, still. */

(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------- rule-draw reveals */
  if (!reduced && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('inview');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.entry').forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------ ledger */
  var db = loadDB();
  var demo = seedDemoUser(db);
  // in-memory copy — the stored demo account is never mutated by this page
  var data = JSON.parse(JSON.stringify(demo.data));
  var settings = data.settings;

  function clientOf(inv) {
    for (var i = 0; i < data.clients.length; i++) {
      if (data.clients[i].id === inv.clientId) return data.clients[i];
    }
    return { name: '', company: '' };
  }
  function totalOf(inv) { return computeTotals(inv).total; }

  var overdue = data.invoices
    .filter(function (inv) { return displayStatus(inv) === 'overdue'; })
    .sort(function (a, b) { return daysOverdue(b) - daysOverdue(a); });

  var owedTotal = overdue.reduce(function (s, inv) { return s + totalOf(inv); }, 0);

  function fmtWhole(n) { return money(n, settings.currency).replace(/\.00$/, ''); }
  function setOwed(n) {
    document.getElementById('owed-total').textContent = money(n, settings.currency);
    document.getElementById('hero-figure').textContent = fmtWhole(n);
  }

  // Refresh the static rows with the live figures (the static HTML
  // already carries them; this keeps the printed dates honest on any
  // day the page is opened, because the seed's dates are relative).
  overdue.forEach(function (inv) {
    var row = document.querySelector('[data-row="' + inv.number + '"]');
    if (!row) return;
    var due = row.querySelector('[data-due]');
    if (due) due.textContent = prettyDate(inv.dueDate);
    var late = row.querySelector('[data-late]');
    if (late) late.textContent = daysOverdue(inv) + ' days';
    var meta = row.querySelector('.c-meta');
    if (meta) meta.textContent = 'Due ' + prettyDate(inv.dueDate) + ' · ' +
      daysOverdue(inv) + ' days late';
    var amt = row.querySelector('.c-amount');
    if (amt) amt.textContent = money(totalOf(inv), settings.currency);
  });
  setOwed(owedTotal);

  /* ------------------------------------------------------------- letter */
  var inv1039 = null;
  data.invoices.forEach(function (inv) { if (inv.number === 1039) inv1039 = inv; });
  if (inv1039) {
    document.getElementById('reminder-letter').textContent =
      reminderDraft(inv1039, clientOf(inv1039), settings, 'friendly');
  }

  /* ---------------------------------------------------------- mark paid */
  var btn = document.getElementById('mark-paid');
  if (btn && inv1039) {
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.textContent = 'Recorded';

      var row = document.querySelector('[data-row="1039"]');
      var amount = totalOf(inv1039);
      var from = owedTotal;
      var to = owedTotal - amount;

      // the stamp lands first — it is the moment
      row.classList.add('is-paid');

      // then the number ticks down to the new truth
      if (reduced) {
        setOwed(to);
        finish();
      } else {
        var t0 = null;
        var DURATION = 450;
        function tick(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / DURATION, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          setOwed(from - (from - to) * eased);
          if (p < 1) requestAnimationFrame(tick); else finish();
        }
        requestAnimationFrame(tick);
      }

      function finish() {
        setOwed(to);
        // the row moves to the paid side of the book
        var action = row.querySelector('.c-action');
        if (action) action.innerHTML = '<span class="row-status">Social template pack</span>';
        var due = row.querySelector('[data-due]');
        if (due) due.textContent = 'Paid today';
        var late = row.querySelector('[data-late]');
        if (late) late.textContent = '';
        var meta = row.querySelector('.c-meta');
        if (meta) meta.textContent = 'Paid today';
        document.getElementById('paid-zone').appendChild(row);
      }
    });
  }

  /* ---------------------------------------------------------- accordion */
  var accBtns = document.querySelectorAll('.acc-btn');
  accBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var item = b.closest('.acc-item');
      var panel = item.querySelector('.acc-panel');
      var wasOpen = b.getAttribute('aria-expanded') === 'true';
      accBtns.forEach(function (other) {
        other.setAttribute('aria-expanded', 'false');
        other.closest('.acc-item').querySelector('.acc-panel').style.maxHeight = '0px';
      });
      if (!wasOpen) {
        b.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });
})();
