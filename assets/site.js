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

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const css = name => getComputedStyle(root).getPropertyValue(name).trim();
  const onTheme = fn => new MutationObserver(fn).observe(root, { attributeFilter: ['data-theme'] });
  let lenis = null;

  // Back to top: appears after the first screen.
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4m0 0 6 6m-6-6-6 6"/></svg>';
  toTop.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
  });
  document.body.append(toTop);
  const showTop = () => toTop.classList.toggle('on', scrollY > innerHeight * .8);
  addEventListener('scroll', showTop, { passive: true });
  showTop();

  // Background: a dressed bundle of network cables that runs down the page and turns as you scroll.
  const net = document.querySelector('.net');
  if (net) {
    const ctx = net.getContext('2d');
    const hero = document.querySelector('.hero');
    let w, h, margin, cables = [], end = 0, color, clock = 0, last = 0, raf = 0, lastY = scrollY, push = 0;
    // Cables fade where they pass behind text.
    const shown = new Set(), range = document.createRange();
    const watch = new IntersectionObserver(list => {
      list.forEach(e => shown[e.isIntersecting ? 'add' : 'delete'](e.target));
      if (still.matches) requestAnimationFrame(draw);
    }, { rootMargin: '80px' });
    document.querySelectorAll('h1, h2, h3, p, li, dt, dd, figcaption, footer a').forEach(el => {
      if (!el.closest('.term, nav')) watch.observe(el);
    });
    const speed = () => still.matches ? 1 : .5;
    const build = () => {
      // Vertical runs stay inside the page margin; only the crossings pass behind content.
      margin = Math.max(20, w * .04);
      const n = w < 700 ? 3 : 8, gap = Math.min(7, (margin - 6) / n);
      const edge = margin / 2, R = w < 700 ? 60 : 90, run = Math.max(620, h * .85);
      end = Math.max(document.documentElement.scrollHeight, scrollY + h * 2) * speed() + h * 2;
      cables = Array.from({ length: n }, (_, i) => {
        const o = (i - (n - 1) / 2) * gap, path = new Path2D();
        let x = w - edge, y = run * .95, side = 1;
        path.moveTo(x + o, -40);
        while (y < end) {
          const nx = side > 0 ? edge : w - edge, yy = y + o * side;
          path.arcTo(x + o, yy, nx + o, yy, R + o * side);
          path.arcTo(nx + o, yy, nx + o, yy + 400, R - o * side);
          x = nx; side = -side; y += run;
        }
        path.lineTo(x + o, end);
        return { path, v: 150 + (i * 53 % 90), at: i * 677 % 1900 };
      });
    };
    const draw = () => {
      if (scrollY * speed() + h > end) build();
      ctx.clearRect(0, 0, w, h);
      // Quieter behind the hero, which has its own traffic.
      const level = hero ? Math.min(1, .3 + scrollY / h) : 1;
      ctx.save();
      ctx.translate(0, -scrollY * speed());
      ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = w < 700 ? 1.5 : 2.5;
      cables.forEach(c => {
        ctx.setLineDash([]); ctx.globalAlpha = .16 * level; ctx.stroke(c.path);
        if (still.matches) return;
        ctx.setLineDash([46, 1900]); ctx.lineDashOffset = -(clock * c.v + c.at);
        ctx.globalAlpha = .6 * level; ctx.stroke(c.path);
      });
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.rect(margin, 0, w - margin * 2, h); ctx.clip();
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = .38;
      shown.forEach(el => {
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        if (r.width) [22, 15, 8, 2].forEach(m => ctx.fillRect(r.left - m, r.top - m, r.width + m * 2, r.height + m * 2));
      });
      ctx.restore();
    };
    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      net.width = w * dpr; net.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      color = css('--net');
      build(); draw();
    };
    const loop = t => {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      push += (Math.min(60, Math.abs(scrollY - lastY)) - push) * .12; lastY = scrollY;
      clock += dt * (1 + push * .06);
      draw();
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      if (still.matches) requestAnimationFrame(draw);
      else { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    setup(); sync();
    // Phone address bars change the height while scrolling; only rebuild for real resizes.
    addEventListener('resize', () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 120) setup(); });
    addEventListener('scroll', () => { if (still.matches) requestAnimationFrame(draw); }, { passive: true });
    addEventListener('load', () => { if (still.matches) setTimeout(draw, 100); });
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', () => { build(); sync(); });
    onTheme(() => { color = css('--net'); draw(); });
  }

  // Firewall and terminal share one rule set, so typed commands change the traffic.
  const canvas = document.querySelector('.traffic canvas');
  if (canvas) {
    const services = {
      web: { port: 'tcp/443', deny: false }, dns: { port: 'udp/53', deny: false }, mail: { port: 'tcp/587', deny: false },
      ssh: { port: 'tcp/22', deny: true }, telnet: { port: 'tcp/23', deny: true }, rdp: { port: 'tcp/3389', deny: true }, smb: { port: 'tcp/445', deny: true } };
    const names = Object.keys(services);

    const log = document.querySelector('.log');
    const form = document.querySelector('.term form');
    const input = form.querySelector('input');
    const status = document.querySelector('.term [role=status]');
    const pauseBtn = document.querySelector('[data-pause]');
    let paused = false, quietUntil = 0, lastAllow = 0;

    const print = (text, cls, strong) => {
      const p = document.createElement('p');
      if (cls) p.className = cls;
      if (strong) p.append(Object.assign(document.createElement('b'), { textContent: strong }));
      p.append(text);
      log.append(p);
      while (log.children.length > 60) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
    };
    const record = (name, deny) => {
      const now = performance.now();
      // Hold the log while someone is typing or reading a reply.
      if (now < quietUntil || document.activeElement === input || log.matches(':hover, :focus')) return;
      if (!deny && now - lastAllow < 900) return;
      if (!deny) lastAllow = now;
      print(`  ${services[name].port.padEnd(9)} ${name}`, deny ? 'no' : 'ok', deny ? 'DENY ' : 'ALLOW');
    };

    const ctx = canvas.getContext('2d');
    const PW = 30, PH = 9, WALL = 14;
    let w = 0, h = 0, lanes = [], packets = [], bits = [], colors = {};
    let wall = 0, target = .55, last = 0, raf = 0, seen = false;

    const pick = () => {
      const pool = Math.random() < .68 ? ['web', 'web', 'dns', 'mail'] : ['ssh', 'telnet', 'rdp', 'smb'];
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const spawn = (lane, x) => ({ lane, x, name: pick(), passed: false });
    const blocked = p => !p.passed && services[p.name].deny;
    // Re-enter behind the other packet in the lane so they never overlap.
    const reenter = p => {
      const others = packets.filter(o => o !== p && o.lane === p.lane).map(o => o.x);
      return spawn(p.lane, Math.min(-PW, ...others.map(x => x - PW * 2)) - Math.random() * w * .4);
    };
    const paint = () => { colors = { ok: css('--accent'), no: css('--blocked'), wall: css('--text'), line: css('--line') }; };
    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(3, Math.round(h / 34));
      lanes = Array.from({ length: n }, (_, i) => ({ y: (i + .5) * h / n, v: 90 + Math.random() * 110, open: 0, hit: 0 }));
      wall = target * w;
      bits = [];
      packets = lanes.flatMap((_, i) => [spawn(i, Math.random() * w * .45), spawn(i, w * (.6 + Math.random() * .4))]);
      packets.forEach(p => { if (p.x > wall - PW) { p.name = 'web'; p.passed = true; } });
      paint();
      draw();
    };
    const step = dt => {
      wall += (target * w - wall) * Math.min(1, dt * 6);
      lanes.forEach(l => { l.want = 0; l.hit = Math.max(0, l.hit - dt * 2.5); });
      packets.forEach((p, i) => {
        const l = lanes[p.lane];
        p.x += l.v * dt;
        const touching = p.x + PW >= wall;
        if (touching && blocked(p)) {
          l.hit = 1;
          record(p.name, true);
          for (let k = 0; k < 7; k++) bits.push({ x: wall - 4, y: l.y, vx: -60 - Math.random() * 190, vy: (Math.random() - .5) * 190, t: 1 });
          packets[i] = reenter(p);
          return;
        }
        if (touching && !p.passed) { p.passed = true; record(p.name, false); }
        if (!blocked(p) && p.x + PW > wall - 46 && p.x < wall + WALL + 6) l.want = 1;
        if (p.x > w) packets[i] = reenter(p);
      });
      lanes.forEach(l => { l.open += (l.want - l.open) * Math.min(1, dt * 14); });
      bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt * 1.7; });
      bits = bits.filter(b => b.t > 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const gap = h / lanes.length;
      ctx.fillStyle = colors.line;
      lanes.forEach(l => ctx.fillRect(0, l.y - .5, w, 1));
      packets.forEach(p => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.x / 70));
        ctx.fillStyle = blocked(p) ? colors.no : colors.ok;
        ctx.fillRect(p.x, lanes[p.lane].y - PH / 2, PW, PH);
      });
      ctx.fillStyle = colors.no;
      bits.forEach(b => { ctx.globalAlpha = Math.max(0, b.t); ctx.fillRect(b.x, b.y - 2, 4, 4); });
      ctx.globalAlpha = 1;
      // Each lane has a two-part gate that parts for allowed traffic.
      lanes.forEach(l => {
        const half = (gap - 3) / 2, len = half - l.open * Math.min(half - 2, PH / 2 + 4), x = wall - l.hit * 3;
        ctx.fillStyle = l.hit > .05 ? colors.no : colors.wall;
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
      if (seen && !paused && !document.hidden && !still.matches) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    setup();
    new ResizeObserver(() => { if (canvas.clientWidth !== w || canvas.clientHeight !== h) setup(); }).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
    onTheme(() => { paint(); draw(); });
    canvas.addEventListener('pointermove', e => {
      target = Math.min(.85, Math.max(.25, (e.clientX - canvas.getBoundingClientRect().left) / w));
    });
    canvas.addEventListener('pointerleave', () => { target = .55; });

    const jump = id => {
      const el = document.getElementById(id);
      lenis ? lenis.scrollTo(el) : el.scrollIntoView();
      return `Going to ${id}.`;
    };
    const visit = (url, text) => { setTimeout(() => { location.href = url; }, 450); return text; };
    const setRule = (name, deny) => {
      if (!services[name]) return `Pick a service: ${names.join(', ')}`;
      services[name].deny = deny;
      draw();
      return `${name} (${services[name].port}) is now ${deny ? 'blocked. Watch it turn gold.' : 'allowed.'}`;
    };
    const commands = {
      help: () => 'certs, tools          open a page\nexperience, skills,\nlabs, about, contact  jump to a section\nrules                 list firewall rules\nblock web, allow ssh  change a rule',
      certs: () => visit('certifications.html', 'Opening certificates.'),
      tools: () => visit('tools.html', 'Opening tools.'),
      experience: () => jump('experience'), skills: () => jump('skills'), labs: () => jump('labs'),
      about: () => jump('about'), contact: () => jump('contact'),
      whoami: () => 'A visitor. I’m Shehzaad, Information Technology Specialist.',
      rules: () => names.map(n => `${services[n].deny ? 'DENY ' : 'ALLOW'}  ${services[n].port.padEnd(9)} ${n}`).join('\n'),
      block: arg => setRule(arg, true), allow: arg => setRule(arg, false),
      clear: () => { log.replaceChildren(); return ''; },
    };
    const alias = { cert: 'certs', certificates: 'certs', certifications: 'certs', ls: 'help', '?': 'help', deny: 'block', jobs: 'experience', work: 'experience', email: 'contact', projects: 'labs' };
    const run = text => {
      const [word, arg] = text.trim().toLowerCase().split(/\s+/);
      if (!word) return;
      const key = Object.hasOwn(alias, word) ? alias[word] : word;
      print(`visitor> ${text.trim()}`, 'you');
      const reply = Object.hasOwn(commands, key) ? commands[key](arg) : `I don’t know “${word}”. Type help to see what works.`;
      const asked = log.lastChild;
      if (reply) print(reply);
      // Long replies start at the question instead of scrolling past it.
      if (asked?.isConnected) log.scrollTop = Math.min(log.scrollTop, asked.offsetTop - log.offsetTop - 6);
      status.textContent = reply;
      quietUntil = performance.now() + (/^(block|allow|clear)$/.test(key) ? 1800 : 9000);
    };
    form.addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
    document.querySelector('.tips').addEventListener('click', e => { if (e.target.closest('button')) run(e.target.textContent); });
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.textContent = paused ? 'Resume' : 'Pause';
      sync();
    });
    print('Type certs to view certificates, or help for more.');
    if (still.matches) { pauseBtn.hidden = true; print(commands.rules()); }
  }

  // Motion. Everything is visible without it.
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    lenis = new Lenis({ anchors: true });
    const tick = t => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const originals = [];

    // Hero: letters glide up (CSS, so page loading can't make it stutter), then the two names slide apart as you scroll away.
    const names = document.querySelectorAll('.hero h1 span');
    if (names.length) {
      let i = 0;
      names.forEach(n => {
        const text = n.textContent;
        originals.push([n, text]);
        n.replaceChildren(...[...text].map(ch => {
          const b = Object.assign(document.createElement('b'), { textContent: ch });
          b.style.setProperty('--i', i++);
          return b;
        }));
      });
      // Start once the font is in, so the letters don't change shape partway.
      const title = names[0].parentElement;
      const font = document.fonts?.load('800 1em Archivo').catch(() => {});
      Promise.race([font, new Promise(r => setTimeout(r, 1200))])
        .then(() => requestAnimationFrame(() => title.classList.add('rise')));
      title.addEventListener('animationend', e => { if (e.target === title.querySelector('span:last-child b:last-child')) title.classList.add('done'); });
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
        gsap.to(group, { x: 0, y: 0, opacity: 1, duration: .7, ease: 'power3.out', stagger: .07, clearProps: 'transform,opacity' }) });
    };
    arrive('.row, .role li', { x: 48, opacity: 0 });
    arrive('.certs li', { y: 48, opacity: 0 });

    // Closing panel widens to the full page as it arrives.
    const closing = document.querySelector('.closing');
    if (closing) {
      gsap.fromTo(closing, { clipPath: 'inset(0% 9% 0% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: closing, start: 'top bottom', end: 'clamp(top 35%)', scrub: true } });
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
      journey?.classList.remove('live');
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
      originals.forEach(([h, text]) => { h.textContent = text; });
    };
  });
})();
