/* Estilo Dinámico Premium. Sin librerías. Cada pieza se activa por su atributo data-dp-*. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sale = t => 1 - Math.pow(1 - t, 4);
  document.documentElement.classList.add('dp-js');

  // Aparición una sola vez
  const llega = (es, o) => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('es-visible'); e.target.dispatchEvent(new Event('dp-visto')); o.unobserve(e.target);
  });
  const ver = new IntersectionObserver(llega, { threshold: .18 });
  const abre = new IntersectionObserver(llega, { rootMargin: '0px 0px -14%' });   // una rendija nunca llega al 18 %
  $$('[data-dp-entra],[data-dp-revela],[data-dp-nucleo]').forEach(e => ver.observe(e));
  $$('[data-dp-abre]').forEach(e => abre.observe(e));

  // Bucle que solo corre con la pieza en pantalla
  const bucle = (el, pinta) => {
    let id = 0; const paso = t => { pinta(t / 1000); id = quieto ? 0 : requestAnimationFrame(paso); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(id); id = 0; if (e.isIntersecting) id = requestAnimationFrame(paso); }).observe(el);
    return () => { if (!id) requestAnimationFrame(t => pinta(t / 1000)); };
  };
  const lienzo = (el, alCambiar) => {
    const c = el.querySelector('canvas'), x = c.getContext('2d'), m = { x, w: 0, h: 0 };
    new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2); m.w = el.clientWidth; m.h = el.clientHeight;
      c.width = m.w * d; c.height = m.h * d; x.setTransform(d, 0, 0, d, 0, 0); alCambiar();
    }).observe(el);
    return m;
  };

  // 1. Escena: profundidad con el ratón y con el desplazamiento
  $$('[data-dp-escena]').forEach(el => {
    $$('.dp-palabra', el).forEach(p => {
      const t = p.textContent.trim(); p.setAttribute('aria-hidden', 'true');
      p.replaceChildren(...[...t].map((l, i) => { const s = document.createElement('span'); s.style.setProperty('--i', i); s.textContent = l; return s; }));
    });
    const puntos = $$('.dp-punto', el);
    puntos.forEach(p => p.addEventListener('click', () => {
      const abre = p.getAttribute('aria-expanded') !== 'true';
      puntos.forEach(o => o.setAttribute('aria-expanded', String(o === p && abre)));
    }));
    if (quieto) return;
    let mx = 0, my = 0, x = 0, y = 0;
    if (matchMedia('(hover:hover)').matches) el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1;
    });
    bucle(el, () => {
      x += (mx - x) * .07; y += (my - y) * .07;
      el.style.setProperty('--mx', x.toFixed(4)); el.style.setProperty('--my', y.toFixed(4));
      el.style.setProperty('--sy', lim(scrollY / innerHeight).toFixed(4));
    });
  });

  // 2. Revela: barrido automático la primera vez; después se arrastra
  $$('[data-dp-revela]').forEach(el => {
    const r = el.querySelector('input'), fin = +(el.dataset.dpRevela || 62); let vivo = true;
    const pon = v => { el.style.setProperty('--p', v + '%'); r.value = v; };
    r.addEventListener('input', () => { vivo = false; pon(+r.value); });
    pon(fin);
    el.addEventListener('dp-visto', () => {
      if (quieto) return; const t0 = performance.now();
      const paso = t => { if (!vivo) return; const k = lim((t - t0) / 2400); pon(k < .6 ? sale(k / .6) * 100 : 100 - (100 - fin) * sale((k - .6) / .4)); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    });
  });

  // 3. Pantalla viva: encaja el HTML en las cuatro esquinas medidas por escena.py
  const encaja = (w, h, q) => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, i = (dx1 * sy - sx * dy1) / d;
    return [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
  };
  $$('[data-dp-esquinas]').forEach(el => {
    const p = el.querySelector('.dp-pantalla'), q = el.dataset.dpEsquinas.split(' ').map(s => s.split(',').map(Number));
    new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight, s = 2;   // 2 px de solape para que no asome una rendija
      const m = q.map(([a, b], i) => [a * W + (i === 0 || i === 3 ? -s : s), b * H + (i < 2 ? -s : s)]);
      p.style.transform = `matrix3d(${encaja(p.offsetWidth, p.offsetHeight, m).map(n => n.toFixed(8)).join()})`;
    }).observe(el);
  });

  // 4. Rueda: cada botón lleva data-v y data-t
  $$('[data-dp-rueda]').forEach(el => {
    const b = $$('button', el), o = el.querySelector('output');
    b.forEach((k, i) => {
      k.style.setProperty('--a', `${i * 360 / b.length - 90}deg`);
      k.addEventListener('click', () => { b.forEach(n => n.setAttribute('aria-pressed', String(n === k))); o.innerHTML = '<b></b>'; o.firstChild.textContent = k.dataset.v; o.append(k.dataset.t); });
    });
  });

  // 5. Onda: data-dp-onda="0,3,9,8,6" son los valores reales, repartidos a lo ancho
  $$('[data-dp-onda]').forEach(el => {
    const v = el.dataset.dpOnda.split(',').map(Number), max = Math.max(...v), r = el.querySelector('input'), col = getComputedStyle(el).getPropertyValue('--dp-luz').trim();
    const en = k => { const p = lim(k) * (v.length - 1), i = Math.min(v.length - 2, Math.floor(p)), f = p - i, s = f * f * (3 - 2 * f); return v[i] + (v[i + 1] - v[i]) * s; };
    const m = lienzo(el, () => pide()); let k = r.value / 100;
    const pinta = t => {
      const { x, w, h } = m; if (!w) return; x.clearRect(0, 0, w, h);
      const alto = h - 110, y = u => 26 + alto * (1 - en(u) / max), n = Math.min(260, w / 3.2 | 0);
      for (let c = 0; c < 5; c++) for (let i = 0; i < n; i++) {
        const u = i / (n - 1), cerca = Math.exp(-Math.pow((u - k) * 9, 2));
        const Y = y(u) + Math.sin(u * 13 + t * (.7 + c * .16) + c * 1.3) * (4 + c * 5) * (1 - cerca * .85);
        x.globalAlpha = (1 - c * .13) * (.55 + cerca * .45); x.fillStyle = c % 2 ? '#fff4e4' : col;
        x.beginPath(); x.arc(u * w, Y, c ? 1.2 : 2, 0, 7); x.fill();
      }
      x.globalAlpha = .4; x.fillStyle = '#fff';
      for (let i = 0; i <= 56; i++) x.fillRect(i / 56 * w, h - 46, 1, i % 7 ? 8 : 16);
      const X = k * w, Yk = y(k), g = x.createLinearGradient(0, Yk, 0, h - 60); g.addColorStop(0, '#ffffffcc'); g.addColorStop(1, '#ffffff00');
      x.globalAlpha = 1; x.fillStyle = g; x.fillRect(X - .5, Yk, 1, Math.max(0, h - 60 - Yk));
      x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Yk, 5, 0, 7); x.fill();
    };
    const pide = bucle(el, pinta);
    const cambia = () => {
      k = r.value / 100; el.style.setProperty('--p', `clamp(43px,${r.value}%,calc(100% - 43px))`);
      el.dispatchEvent(new CustomEvent('dp-onda', { bubbles: true, detail: { k, valor: en(k) } })); pide();
    };
    r.addEventListener('input', cambia); addEventListener('load', cambia); cambia();
  });

  // 6. Núcleo: nace de un punto; mantener pulsado lo enciende y emite dp-nucleo {progreso}
  $$('[data-dp-nucleo]').forEach(el => {
    const N = innerWidth < 700 ? 1500 : 3000, seg = +(el.dataset.dpNucleo || 2), col = getComputedStyle(el).getPropertyValue('--dp-luz').trim();
    const P = Array.from({ length: N }, (_, i) => { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s, y, Math.sin(a) * s, Math.random()]; });
    let nace = quieto ? 1 : 0, visto = quieto, aprieta = false, e = 0, giro = 0, antes = 0, ultimo = -1;
    const m = lienzo(el, () => pide());
    const pide = bucle(el, t => {
      const { x, w, h } = m, dt = Math.min(.2, t - antes || 0); antes = t; if (!w) return;
      if (visto) nace = Math.min(1, nace + dt / 1.6);
      e = quieto ? (aprieta ? 1 : 0) : lim(e + (aprieta ? dt / seg : -dt / .7)); giro += dt * (.25 + e * 2.6);
      const p = Math.round(e * 100); if (p !== ultimo) { ultimo = p; el.dispatchEvent(new CustomEvent('dp-nucleo', { bubbles: true, detail: { progreso: p } })); }
      x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
      const R = w * .36 * (.06 + .94 * sale(nace)) * (1 + e * .14), c = Math.cos(giro), s = Math.sin(giro);
      const luz = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); luz.addColorStop(0, col); luz.addColorStop(1, 'transparent');
      x.globalAlpha = (.28 + e * .45) * nace; x.fillStyle = luz; x.fillRect(0, 0, w, h);
      for (const [a, b, d, z] of P) {
        const o = 1 + Math.sin(b * 6 + a * 4 + t * (1.4 + e * 4)) * (.05 + e * .07) + (z > .93 ? (z - .93) * (3 + e * 7) : 0);
        const X = (a * c - d * s) * o, Z = (a * s + d * c) * o, q = (Z + 1.4) / 2.4;
        x.globalAlpha = lim(q * 1.05, .1, 1) * nace; x.fillStyle = z > .55 ? '#fff0da' : col;
        const g = (.7 + q * 1.9) * (1 + e * .5); x.fillRect(w / 2 + X * R, h / 2 + b * R * o, g, g);
      }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    });
    el.addEventListener('dp-visto', () => { visto = true; });
    const si = () => { aprieta = true; pide(); }, no = () => { aprieta = false; pide(); };
    el.addEventListener('pointerdown', si); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(n => el.addEventListener(n, no));
    el.addEventListener('keydown', k => { if (k.key === ' ' || k.key === 'Enter') { k.preventDefault(); si(); } }); el.addEventListener('keyup', no);
    el.addEventListener('contextmenu', k => k.preventDefault());
  });
})();
