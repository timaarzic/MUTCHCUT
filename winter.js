(() => {
  'use strict';

  const main = document.querySelector('main');
  const footer = document.querySelector('.site-footer');
  const toggle = document.querySelector('.snow-switch');
  if (!main || !footer || !toggle) return;

  function decoration(tag, className) {
    const element = document.createElement(tag);
    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    main.append(element);
    return element;
  }

  decoration('div', 'winter-lights');
  const canvas = decoration('canvas', 'winter-snow');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = 'matchcut.winter.snow';
  const progress = 'matchcut.winter.depth';
  const duration = 42;
  let enabled = !reduced.matches;
  let elapsed = 0;

  // Storage may be disabled. The toggle still works for the current page.
  try {
    const saved = localStorage.getItem(preference);
    enabled = enabled && saved !== 'off';
  } catch {}
  try {
    elapsed = Math.min(duration, Math.max(0, Number(sessionStorage.getItem(progress)) || 0));
  } catch {}

  // Reuse the same small textures for distant snow, soft flakes and six-point crystals.
  function sprite(kind) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const brush = tile.getContext('2d');
    brush.translate(32,32);
    const glow = brush.createRadialGradient(0,0,0,0,0,31);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(.35, kind === 'crystal' ? '#e0faff31' : '#f1fbffdb');
    glow.addColorStop(.58, kind === 'flake' ? '#e6f4ff96' : '#d5edff28');
    glow.addColorStop(1, '#e8f3ff00');
    brush.fillStyle = glow;
    brush.fillRect(-32,-32,64,64);
    if (kind === 'crystal') {
      brush.lineWidth = 4.6;
      brush.strokeStyle = '#f6fdff';
      brush.lineCap = 'round';
      for (let side = 0; side < 6; side++) {
        brush.rotate(Math.PI / 3);
        brush.beginPath();
        brush.moveTo(0,0);
        brush.lineTo(0,27);
        brush.moveTo(-6,20);
        brush.lineTo(0,14);
        brush.lineTo(6,20);
        brush.stroke();
      }
    }
    return tile;
  }

  const flakes = ['flake', 'mist', 'crystal'].map(sprite);
  let width, height, particles, frame, previous;
  let clock = 0;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === width && h === height) return;
    width = w;
    height = h;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5, 2300 / Math.max(w,h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const count = Math.min(285, Math.max(46, Math.round(w*h/5400)));
    particles = Array.from({length: count}, (_, i) => {
      const depth = Math.random();
      const kind = i % 18 === 0 ? 2 : i % 8 === 0 ? 1 : 0;
      const size = kind === 2 ? 9 + depth*7 : kind === 1 ? 5 + depth*7 : 1.6 + depth*3.6;
      return {
        x: Math.random() * (width + 40) - 20,
        y: Math.random() * (height + 40) - 20,
        phase: Math.random() * Math.PI * 2,
        speed: 10 + depth*19 + Math.random()*6,
        size: width < 600 ? size*.86 : size,
        opacity: kind === 1 ? .31 : kind === 2 ? .61 : .35 + depth*.49,
        kind
      };
    });
  }

  function setDepth() {
    // Ease out to a shallow, fixed maximum. Keep progress when navigating within this tab.
    const depth = .21 + .79 * (1 - (1 - elapsed / duration) ** 2);
    footer.style.setProperty('--snow-depth', depth.toFixed(4));
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (previous !== undefined && now - previous < 32) return;
    const dt = previous === undefined ? 0 : Math.min((now - previous) / 1000, .085);
    previous = now;
    clock += dt;
    if (elapsed < duration) {
      elapsed = Math.min(duration, elapsed + dt);
      setDepth();
    }
    ctx.clearRect(0,0,width,height);
    const wind = 3.5 + Math.sin(clock * .35) * 4;
    for (const flake of particles) {
      const swing = Math.sin(clock * .78 + flake.phase);
      flake.x += (wind + swing * 10) * dt;
      flake.y += flake.speed * dt;
      if (flake.y > height + 14) {
        flake.y = -12;
        flake.x = Math.random() * width;
      }
      if (flake.x > width + 14) flake.x = -12;
      if (flake.x < -14) flake.x = width + 12;
      ctx.globalAlpha = flake.opacity * (.92 + swing*.08);
      const s = flake.size;
      if (flake.kind === 2) {
        ctx.save();
        ctx.translate(flake.x,flake.y);
        ctx.rotate(flake.phase + clock * .21);
        ctx.drawImage(flakes[2],-s/2,-s/2,s,s);
        ctx.restore();
      } else {
        ctx.drawImage(flakes[flake.kind],flake.x-s/2,flake.y-s/2,s,s);
      }
    }
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    const running = enabled && !document.hidden;
    document.documentElement.classList.toggle('snowing', running);
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = enabled ? 'Выключить снегопад' : 'Включить снегопад';
    canvas.hidden = !enabled;
    if (elapsed > 0 || running) setDepth();
    if (!running) return;
    resize();
    frame = requestAnimationFrame(paint);
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
    sync();
  });
  reduced.addEventListener('change', event => {
    enabled = !event.matches;
    try { enabled = enabled && localStorage.getItem(preference) !== 'off'; } catch {}
    sync();
  });
  window.addEventListener('resize', () => { if (enabled) resize(); });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    try { sessionStorage.setItem(progress, String(elapsed)); } catch {}
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      elapsed = Math.max(elapsed, Math.min(duration, Number(sessionStorage.getItem(progress)) || 0));
      enabled = !reduced.matches && localStorage.getItem(preference) !== 'off';
    } catch {}
    sync();
  });
  sync();
})();
