(() => {
  const root = document.documentElement;

  // Theme
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const label = () => themeBtn.setAttribute('aria-label',
    root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  label();
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    label();
  });

  // Mobile menu
  const menuBtn = document.querySelector('.menu-btn');
  const links = document.querySelector('.links');
  const setMenu = open => {
    links.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  // Firewall: white packets pass, gold ones break on the wall. The pointer moves the wall.
  const canvas = document.querySelector('.traffic canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const PW = 30, PH = 9, WALL = 14;
    let w = 0, h = 0, lanes = [], packets = [], bits = [];
    let wall = 0, target = .55, last = 0, raf = 0, seen = false;

    const spawn = (lane, x) => ({ lane, x, bad: Math.random() < .35 });
    // Re-enter behind the other packet in the lane so they never overlap.
    const reenter = p => {
      const others = packets.filter(o => o !== p && o.lane === p.lane).map(o => o.x);
      return spawn(p.lane, Math.min(-PW, ...others.map(x => x - PW * 2)) - Math.random() * w * .4);
    };
    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(5, Math.round(h / 34));
      lanes = Array.from({ length: n }, (_, i) => ({ y: (i + .5) * h / n, v: 110 + Math.random() * 130, open: 0, hit: 0 }));
      wall = target * w;
      bits = [];
      packets = lanes.flatMap((_, i) => [spawn(i, Math.random() * w * .5), spawn(i, w * (.6 + Math.random() * .4))]);
      packets.forEach(p => { if (p.x > wall - PW) p.bad = false; });
      draw();
    };
    const step = dt => {
      wall += (target * w - wall) * Math.min(1, dt * 6);
      lanes.forEach(l => { l.want = 0; l.hit = Math.max(0, l.hit - dt * 2.5); });
      packets.forEach((p, i) => {
        const l = lanes[p.lane];
        p.x += l.v * dt;
        if (p.bad && p.x + PW >= wall) {
          l.hit = 1;
          for (let k = 0; k < 7; k++) bits.push({ x: wall - 4, y: l.y, vx: -60 - Math.random() * 190, vy: (Math.random() - .5) * 190, t: 1 });
          packets[i] = reenter(p);
        } else {
          if (!p.bad && p.x + PW > wall - 46 && p.x < wall + WALL + 6) l.want = 1;
          if (p.x > w) packets[i] = reenter(p);
        }
      });
      lanes.forEach(l => { l.open += (l.want - l.open) * Math.min(1, dt * 14); });
      bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt * 1.7; });
      bits = bits.filter(b => b.t > 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const gap = h / lanes.length;
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      lanes.forEach(l => ctx.fillRect(0, l.y - .5, w, 1));
      packets.forEach(p => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.x / 70));
        ctx.fillStyle = p.bad ? '#f7bd2e' : '#fff';
        ctx.fillRect(p.x, lanes[p.lane].y - PH / 2, PW, PH);
      });
      ctx.fillStyle = '#f7bd2e';
      bits.forEach(b => { ctx.globalAlpha = b.t; ctx.fillRect(b.x, b.y - 2, 4, 4); });
      ctx.globalAlpha = 1;
      // Each lane has a two-part gate that parts for allowed traffic.
      lanes.forEach(l => {
        const half = (gap - 3) / 2, len = half - l.open * Math.min(half - 2, PH / 2 + 4), x = wall - l.hit * 3;
        ctx.fillStyle = l.hit > .05 ? '#f7bd2e' : '#0b1622';
        ctx.fillRect(x, l.y - half, WALL, len);
        ctx.fillRect(x, l.y + half - len, WALL, len);
      });
    };
    const loop = t => {
      step(Math.min(.05, (t - last) / 1000)); last = t;
      draw();
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (seen && !document.hidden && !still.matches) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    setup();
    new ResizeObserver(() => { if (canvas.clientWidth !== w || canvas.clientHeight !== h) setup(); }).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
    canvas.addEventListener('pointermove', e => {
      target = Math.min(.85, Math.max(.25, (e.clientX - canvas.getBoundingClientRect().left) / w));
    });
    canvas.addEventListener('pointerleave', () => { target = .55; });
  }

  // Motion. Everything is visible without it.
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({ anchors: true });
    const tick = t => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const originals = [];

    // Hero: letters rise in, then the two names slide apart as you scroll away.
    const names = document.querySelectorAll('.hero h1 span');
    if (names.length) {
      names.forEach(n => {
        const text = n.textContent;
        originals.push([n, text]);
        n.replaceChildren(...[...text].map(ch => Object.assign(document.createElement('b'), { textContent: ch })));
      });
      gsap.from('.hero h1 b', { yPercent: 70, rotation: 9, opacity: 0, duration: .9, ease: 'power4.out', stagger: .035 });
      const away = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to(names[0], { xPercent: -22, ease: 'none', scrollTrigger: { ...away } });
      gsap.to(names[1], { xPercent: 45, ease: 'none', scrollTrigger: { ...away } });
    }

    // Career steps: the page holds still while the years travel past.
    const journey = document.querySelector('.journey');
    if (journey) {
      journey.classList.add('live');
      const track = journey.querySelector('.track');
      const distance = () => track.scrollWidth - journey.clientWidth + parseFloat(getComputedStyle(journey).paddingLeft) * 2;
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: journey, start: 'top top', end: () => '+=' + distance(), pin: true, scrub: true, invalidateOnRefresh: true } })
        .to(track, { x: () => -distance() }, 0)
        .from('.wire i', { scaleX: 0 }, 0);
    }

    // Section headings, word by word. Screen readers get the whole sentence.
    document.querySelectorAll('[data-words]').forEach(h => {
      const text = h.textContent;
      originals.push([h, text]);
      const full = Object.assign(document.createElement('span'), { className: 'vh', textContent: text });
      const split = document.createElement('span');
      split.setAttribute('aria-hidden', 'true');
      text.split(' ').forEach((w, i) => {
        const s = document.createElement('span');
        s.style.display = 'inline-block';
        s.textContent = w;
        split.append(i ? ' ' : '', s);
      });
      h.replaceChildren(full, split);
      gsap.from(split.children, { y: 28, opacity: 0, duration: .6, ease: 'power3.out', stagger: .05,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // Career rail fills as you read through the roles.
    if (document.querySelector('.rail i')) {
      gsap.from('.rail i', { scaleY: 0, ease: 'none',
        scrollTrigger: { trigger: '.career', start: 'top 70%', end: 'bottom 70%', scrub: true } });
    }

    // Rows and certificates arrive in small groups.
    const arrive = (selector, from) => {
      const items = gsap.utils.toArray(selector);
      if (!items.length) return;
      gsap.set(items, from);
      ScrollTrigger.batch(items, { start: 'top 92%', once: true, onEnter: group =>
        gsap.to(group, { x: 0, y: 0, rotationX: 0, opacity: 1, duration: .7, ease: 'power3.out', stagger: .07, clearProps: 'transform,opacity' }) });
    };
    arrive('.row, .role li', { x: 48, opacity: 0 });

    // Certificates ride a 3D ring that turns with the scroll.
    const gallery = document.querySelector('.gallery');
    let closeRing = null;
    if (gallery) {
      const cards = [...gallery.querySelectorAll('.certs li')];
      const count = gallery.querySelector('.count');
      const toggle = gallery.querySelector('.view-toggle');
      const n = cards.length;
      const STEP = 42;
      let trigger = null, at = 0;
      gallery.classList.add('has-3d');
      toggle.hidden = false;
      cards.forEach(c => { c.querySelector('img').loading = 'eager'; });

      const place = progress => {
        // Ease between cards so each one settles facing you for a moment.
        const raw = progress * (n - 1), base = Math.floor(raw), f = raw - base;
        at = base + f * f * f * (f * (f * 6 - 15) + 10);
        const radius = cards[0].offsetWidth * 1.45;
        cards.forEach((card, i) => {
          const d = i - at, away = Math.abs(d), a = d * STEP * Math.PI / 180;
          const show = away < 2.4;
          card.style.visibility = show ? 'visible' : 'hidden';
          if (!show) return;
          card.style.transform = `translate3d(${Math.sin(a) * radius}px, ${d * 34}px, ${(Math.cos(a) - 1) * radius}px) rotateY(${d * STEP}deg)`;
          card.style.opacity = Math.min(1, Math.max(0, 2.3 - away));
          card.style.zIndex = 100 - Math.round(away * 10);
          card.lastElementChild.querySelectorAll('h2, p').forEach(t => { t.style.opacity = Math.max(0, 1 - away * 1.8); });
        });
        count.textContent = `${Math.round(at) + 1} / ${n}`;
      };
      const goTo = (i, immediate) => trigger &&
        lenis.scrollTo(trigger.start + (trigger.end - trigger.start) * i / (n - 1), { immediate, force: true, duration: .9 });

      const open = () => {
        gallery.classList.add('ring');
        toggle.textContent = 'Show as grid';
        trigger = ScrollTrigger.create({ trigger: gallery, start: 'top top', end: () => '+=' + innerHeight * .5 * (n - 1),
          pin: true, invalidateOnRefresh: true, refreshPriority: 1,
          onUpdate: self => place(self.progress), onRefresh: self => place(self.progress) });
        place(trigger.progress);
      };
      const close = () => {
        trigger?.kill(true); trigger = null;
        gallery.classList.remove('ring');
        toggle.textContent = 'Show in 3D';
        count.textContent = `${n} certificates`;
        cards.forEach(c => { c.removeAttribute('style'); c.querySelectorAll('h2, p').forEach(t => t.removeAttribute('style')); });
      };
      const onToggle = () => {
        trigger ? close() : open();
        ScrollTrigger.refresh();
        lenis.resize();
        lenis.scrollTo(gallery, { immediate: true, force: true });
      };
      // A side card comes to the front first; the front card opens its PDF.
      const onClick = e => {
        const i = cards.indexOf(e.target.closest('li'));
        if (trigger && i >= 0 && e.detail > 0 && Math.abs(i - at) > .5) { e.preventDefault(); goTo(i); }
      };
      // Hidden cards cannot take focus, so arrow and Tab movement is handled here.
      const onKey = e => {
        if (!trigger) return;
        const i = cards.indexOf(document.activeElement.closest('li'));
        if (i < 0) return;
        const by = e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey) ? 1
          : e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey) ? -1 : 0;
        const next = cards[i + by];
        if (!by || !next) return;
        e.preventDefault();
        next.style.visibility = 'visible';
        next.querySelector('a').focus({ preventScroll: true });
        goTo(i + by, true);
      };
      const onFocus = e => {
        const i = cards.indexOf(e.target.closest('li'));
        if (trigger && i >= 0 && e.target.matches(':focus-visible') && Math.abs(i - at) > .5) goTo(i, true);
      };
      toggle.addEventListener('click', onToggle);
      gallery.addEventListener('click', onClick);
      gallery.addEventListener('keydown', onKey);
      gallery.addEventListener('focusin', onFocus);
      open();
      closeRing = () => {
        close();
        toggle.removeEventListener('click', onToggle);
        gallery.removeEventListener('click', onClick);
        gallery.removeEventListener('keydown', onKey);
        gallery.removeEventListener('focusin', onFocus);
        gallery.classList.remove('has-3d');
        toggle.hidden = true;
      };
    }

    // Closing panel widens to the full page as it arrives.
    const closing = document.querySelector('.closing');
    if (closing) {
      gsap.fromTo(closing, { clipPath: 'inset(0% 9% 0% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: closing, start: 'top bottom', end: 'top 35%', scrub: true } });
    }

    // The pinned section adds height, so land on #links again once it is measured.
    let active = true;
    const land = () => {
      if (!active) return;
      ScrollTrigger.refresh();
      lenis.resize();
      const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (el) lenis.scrollTo(el, { immediate: true, force: true });
    };
    const loaded = document.readyState === 'complete' ? null : new Promise(r => addEventListener('load', r, { once: true }));
    Promise.all([loaded, document.fonts?.ready]).then(land);

    return () => {
      active = false;
      closeRing?.();
      journey?.classList.remove('live');
      gsap.ticker.remove(tick);
      lenis.destroy();
      originals.forEach(([h, text]) => { h.textContent = text; });
    };
  });
})();
