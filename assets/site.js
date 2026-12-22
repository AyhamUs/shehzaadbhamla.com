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

  // Motion. Everything is visible without it.
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({ anchors: true });
    const tick = t => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Hero: the name lands first, then he steps in front of it.
    if (document.querySelector('.figure')) {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.hero h1 span', { yPercent: 28, duration: .9, stagger: .08 })
        .from('.figure', { yPercent: 14, duration: 1.1 }, .1);
      gsap.to('.hero h1', { y: 90, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    // Section headings, word by word. Screen readers get the whole sentence.
    const originals = [];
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

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    addEventListener('load', refresh);

    return () => {
      removeEventListener('load', refresh);
      gsap.ticker.remove(tick);
      lenis.destroy();
      originals.forEach(([h, text]) => { h.textContent = text; });
    };
  });
})();
