/* Motion layer for the landing page only (index.html).
   The auth pages and the app don't load this — a form or a ledger
   should never slide around under you.

   Rules it follows:
   - One clock. Lenis is driven from gsap.ticker, never its own raf,
     or scroll and animation drift apart and everything judders.
   - Nothing is hidden until this file has run and found GSAP alive.
     If the CDN is down the page is just the plain site, fully readable.
   - prefers-reduced-motion means no smooth scroll, no reveals —
     the content simply sits there, which is what those users asked for. */

(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.85 });

  /* ---------- smooth scroll ---------- */

  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- hero ---------- */

  // Split the headline into lines and wrap each in a mask, so the lines
  // can rise up from behind it. Words stay identical, and the h1 keeps
  // its full text as an aria-label for screen readers.
  function splitToLines(el) {
    var text = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', text);

    var words = text.split(' ').map(function (word) {
      var s = document.createElement('span');
      s.className = 'w-word';
      s.textContent = word;
      return s;
    });
    el.innerHTML = '';
    words.forEach(function (s) {
      el.appendChild(s);
      el.appendChild(document.createTextNode(' '));
    });

    // group the words into the lines they actually landed on
    var lines = [], line = [], top = null;
    words.forEach(function (s) {
      if (top === null || Math.abs(s.offsetTop - top) <= 2) {
        line.push(s.textContent);
      } else {
        lines.push(line);
        line = [s.textContent];
      }
      top = s.offsetTop;
    });
    if (line.length) lines.push(line);

    el.innerHTML = '';
    return lines.map(function (lineWords) {
      var mask = document.createElement('span');
      mask.className = 'w-mask';
      mask.setAttribute('aria-hidden', 'true');
      var inner = document.createElement('span');
      inner.className = 'w-inner';
      inner.textContent = lineWords.join(' ');
      mask.appendChild(inner);
      el.appendChild(mask);
      return inner;
    });
  }

  var heroH1 = document.querySelector('.hero h1');
  var heroShot = document.querySelector('.hero .browser');
  var heroRest = document.querySelectorAll('.hero .lede, .hero .cta-row, .hero .fineprint, .hero .stats-row');

  if (heroRest.length) {
    gsap.set(heroRest, { opacity: 0, y: 22 });
    gsap.to(heroRest, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, delay: 0.35 });
  }

  if (heroShot) {
    var heroImg = heroShot.querySelector('img');
    gsap.fromTo(heroShot,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'expo.out', delay: 0.15 });
    if (heroImg) {
      // the screenshot is taller than its window (see styles.css), so
      // it can drift up a few percent as the hero scrolls away — the
      // page inside the frame moves slightly slower than the page
      // around it. Kept small: it should feel like depth, not a ride.
      gsap.fromTo(heroImg, { yPercent: 0 }, {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: {
          trigger: heroShot,
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });
    }
  }

  if (heroH1) {
    // hide it until the split is ready so it doesn't flash unsplit first;
    // fonts change line breaks, so split after they've loaded
    gsap.set(heroH1, { opacity: 0 });
    var splitDone = false;
    var runSplit = function () {
      if (splitDone) return;
      splitDone = true;
      var inners = splitToLines(heroH1);
      gsap.set(heroH1, { opacity: 1 });
      gsap.fromTo(inners,
        { yPercent: 115 },
        { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: 0.04 });
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(runSplit);
      setTimeout(runSplit, 900); // fonts.ready is reliable, but never gate the headline on it
    } else {
      runSplit();
    }
  }

  /* ---------- section reveals ---------- */

  // Everything animated registers here first, so a block and its children
  // never get two animations stacked on top of each other.
  var claimed = new Set();
  function claim(el) {
    if (claimed.has(el)) return false;
    claimed.add(el);
    return true;
  }
  function insideClaimed(el) {
    var found = false;
    claimed.forEach(function (c) { if (c !== el && c.contains(el)) found = true; });
    return found;
  }
  function hasClaimedInside(el) {
    var found = false;
    claimed.forEach(function (c) { if (c !== el && el.contains(c)) found = true; });
    return found;
  }

  var HIDDEN = { opacity: 0, y: 30 };

  // grouped things — the three steps, the pricing rows — rise
  // together with a small stagger rather than one lonely fade each
  var groups = [
    { box: '.how', item: ':scope > div' },
    { box: 'table.pricing', item: 'tr' },
    { box: 'table.compare', item: 'tr' }
  ];
  groups.forEach(function (g) {
    document.querySelectorAll(g.box).forEach(function (box) {
      var items = Array.prototype.filter.call(box.querySelectorAll(g.item), claim);
      if (!items.length) return;
      gsap.set(items, HIDDEN);
      ScrollTrigger.batch(items, {
        start: 'top 80%',
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08 });
        }
      });
    });
  });

  // everything else — section headings, intros, the quote, the maker
  // columns, the whole FAQ — fades up on its own as it arrives.
  // .faq comes first so its h2 isn't claimed separately from the block.
  var singleSelectors = [
    '.faq',
    'section.block h2',
    'section.block p.intro',
    '.quotes-wrap',
    '.features-tabs',
    '.maker > div',
    '.pricing .fineprint'
  ];
  var singles = [];
  singleSelectors.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (claimed.has(el) || insideClaimed(el) || hasClaimedInside(el)) return;
      claim(el);
      singles.push(el);
    });
  });
  singles.forEach(function (el) {
    gsap.set(el, HIDDEN);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: function () { gsap.to(el, { opacity: 1, y: 0, duration: 0.85 }); }
    });
  });

  /* ---------- parallax on the wide invoice shot ---------- */
  // Kept small: the image is scaled up a touch so it has room to drift
  // inside its frame without ever showing an edge.
  document.querySelectorAll('.shot-wide img').forEach(function (img) {
    gsap.set(img, { scale: 1.2 });
    gsap.fromTo(img, { yPercent: -9 }, {
      yPercent: 9,
      ease: 'none',
      scrollTrigger: {
        trigger: img.closest('figure') || img,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });
  });
})();
