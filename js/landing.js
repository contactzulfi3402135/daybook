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
})();
