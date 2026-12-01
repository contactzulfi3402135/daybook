/* Landing-page controls: the feature tabs, the testimonial carousel
   and the FAQ accordion. These are working controls, not decoration,
   so this file runs for everybody — motion.js stays in charge of the
   things that merely move, and it is the one that opts out for
   reduced-motion visitors. */

(function () {
  /* ---------------------------------------------------------- tabs */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.tab-panel');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('is-active',
          p.getAttribute('data-panel') === tab.getAttribute('data-tab'));
      });
    });
  });

  /* ------------------------------------------------------- quotes */
  var track = document.querySelector('.quotes-track');
  if (track) {
    var slides = track.children.length;
    var qi = 0, timer = null;
    var count = document.getElementById('q-count');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function show(n) {
      qi = ((n % slides) + slides) % slides;
      track.style.transform = 'translateX(' + (-qi * 100) + '%)';
      if (count) count.textContent = (qi + 1) + ' / ' + slides;
    }
    function play() {
      if (reduced || timer) return; // reduced motion: no auto-advance, ever
      timer = setInterval(function () { show(qi + 1); }, 6000);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    document.getElementById('q-prev').addEventListener('click', function () { show(qi - 1); });
    document.getElementById('q-next').addEventListener('click', function () { show(qi + 1); });
    var wrap = document.querySelector('.quotes-wrap');
    wrap.addEventListener('mouseenter', stop);
    wrap.addEventListener('mouseleave', play);
    wrap.addEventListener('focusin', stop);
    wrap.addEventListener('focusout', play);
    show(0);
    play();
  }

  /* ------------------------------------------------------ accordion */
  var accBtns = document.querySelectorAll('.acc-btn');
  accBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.acc-item');
      var panel = item.querySelector('.acc-panel');
      var wasOpen = btn.getAttribute('aria-expanded') === 'true';
      // one open at a time — a wall of open answers helps nobody
      accBtns.forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        b.closest('.acc-item').querySelector('.acc-panel').style.maxHeight = '0px';
      });
      if (!wasOpen) {
        btn.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });
})();
