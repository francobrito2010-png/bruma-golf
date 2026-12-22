/* Caddie: decide el golpe. Todo en metros, sobre la geometría de campo.js. No toca la página. */
const CADDIE = (() => {
  // Vuelo de cada palo respecto a tu hierro 7. Reparto habitual de una bolsa (~10 m entre hierros).
  const BOLSA = [
    ['Driver', 1.45, 'driver'], ['Madera 3', 1.32, 'hibrido'], ['Híbrido 4', 1.18, 'hibrido'], ['Hierro 5', 1.13, 'hierro'], ['Hierro 6', 1.07, 'hierro'],
    ['Hierro 7', 1, 'hierro'], ['Hierro 8', .92, 'hierro'], ['Hierro 9', .84, 'hierro'], ['Pitching wedge', .76, 'wedge'], ['Gap wedge', .66, 'wedge'], ['Sand wedge', .55, 'wedge']
  ].map(([nombre, r, foto]) => ({ nombre, r, foto }));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const dentro = (p, q) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, e] = q[j]; if (b > p[1] !== e > p[1] && p[0] < (c - a) * (p[1] - b) / (e - b) + a) d = !d; } return d; };
  const alEje = (h, p) => { let m = 1e9; for (let i = 1; i < h.c.length; i++) { const [a, b] = h.c[i - 1], [c, d] = h.c[i], x = c - a, y = d - b, t = Math.max(0, Math.min(1, ((p[0] - a) * x + (p[1] - b) * y) / (x * x + y * y))); m = Math.min(m, Math.hypot(p[0] - a - t * x, p[1] - b - t * y)); } return m; };
  const pin = h => h.c[h.c.length - 1];
  const LISTA = ['tee', 'calle', 'rough', 'arboles', 'bunker', 'agua', 'green'];
  const sitio = (h, p) => {                       // memoria por casillas de 1 m: evita repetir cuentas
    const w = Math.ceil(h.w) + 1, x = Math.round(p[0]), y = Math.round(p[1]);
    if (x < 0 || y < 0 || x >= w || y > h.h) return 'arboles';
    h.memo = h.memo || new Uint8Array(w * (Math.ceil(h.h) + 2)); const i = y * w + x;
    if (!h.memo[i]) h.memo[i] = 1 + LISTA.indexOf(mira(h, p));
    return LISTA[h.memo[i] - 1];
  };
  const mira = (h, p) => {
    for (const [k, z] of h.z) if (dentro(p, z)) return k === 'b' ? 'bunker' : 'agua';
    if (dentro(p, h.green)) return 'green';
    if (dist(p, h.c[0]) < 8) return 'tee';
    if (dentro(p, h.calle)) return 'calle';
    return alEje(h, p) < 31 ? 'rough' : 'arboles';
  };
  const NOMBRES = { tee: 'la salida', calle: 'la calle', rough: 'el rough', arboles: 'los árboles', bunker: 'un búnker', agua: 'el agua', green: 'el green' };
  // Golpes que faltan, a ojo de caddie: sirve para comparar opciones, no para predecir tu tarjeta
  const faltan = (h, p, largo, s = sitio(h, p)) => {
    const d = dist(p, pin(h)); if (s === 'green') return 1.75 + Math.min(.5, d / 30);
    const base = 2.35 + d / (largo * 1.05);
    return base + ({ rough: .22, arboles: .85, bunker: .6, agua: 1.35 }[s] || 0);
  };
  // Viento: +1 % por milla/h en contra y -0,5 % a favor (regla de caddie)
  const conViento = (h, v, dir) => {
    const [nx, ny] = h.norte, a = v.dir * Math.PI / 180, ex = -ny, ey = nx;              // norte y este en el plano del hoyo
    const wx = -(Math.sin(a) * ex + Math.cos(a) * nx), wy = -(Math.sin(a) * ey + Math.cos(a) * ny);
    const mph = (wx * dir[0] + wy * dir[1]) * v.vel / 1.609, lado = (wx * -dir[1] + wy * dir[0]) * v.vel;
    return { k: mph < 0 ? 1 / (1 - mph * .01) : 1 + mph * .005, favor: mph * 1.609, lado };
  };
  const MUESTRA = []; for (const i of [-1.6, -.8, 0, .8, 1.6]) for (const j of [-1.6, -.8, 0, .8, 1.6]) MUESTRA.push([i, j, Math.exp(-(i * i + j * j) / 2)]);
  const TOTAL = MUESTRA.reduce((s, m) => s + m[2], 0);

  const prueba = (h, p, c, ang, largo, k = 1) => {                // k: cuánto se te dispersa la bola (estimación por nivel y sitio)
    const u = [Math.cos(ang), Math.sin(ang)], cae = [p[0] + u[0] * c, p[1] + u[1] * c], sl = k * (3.5 + c * .055), sw = k * (3 + c * .06), r = {}; let e = 0;
    for (const [i, j, w] of MUESTRA) { const q = [cae[0] + u[0] * i * sl - u[1] * j * sw, cae[1] + u[1] * i * sl + u[0] * j * sw], s = sitio(h, q); r[s] = (r[s] || 0) + w / TOTAL; e += w / TOTAL * faltan(h, q, largo, s); }
    for (const t of [.35, .55, .75]) if (alEje(h, [p[0] + u[0] * c * t, p[1] + u[1] * c * t]) > 40) e += .3;   // no volar por encima del bosque
    return { cae, e, r, sl, sw, ang };
  };
  const golpe = (h, p, perfil) => {
    const s = sitio(h, p), d = dist(p, pin(h)), al = Math.atan2(pin(h)[1] - p[1], pin(h)[0] - p[0]), largo = perfil.h7 * BOLSA[0].r;
    if (s === 'green') return { palo: { nombre: 'Putter', foto: 'putter' }, cae: pin(h), d, vuelo: d, sitio: s, r: { green: 1 }, sl: 0, sw: 0, ang: al };
    const lie = { rough: .92, arboles: .85, bunker: .85 }[s] || 1; let mejor = null; const porPalo = [];
    for (const palo of BOLSA) {
      if (palo.nombre === 'Driver' && s !== 'tee') continue;
      if ((s === 'bunker' || s === 'arboles') && palo.r > 1.07) continue;
      if (s === 'rough' && palo.r > 1.2) continue;
      let top = null; const lleno = perfil.h7 * palo.r * lie;
      for (let g = -44; g <= 44; g += 4) {
        const a = al + g * Math.PI / 180, v = conViento(h, perfil.viento, [Math.cos(a), Math.sin(a)]); let c = lleno * v.k;
        const suave = palo.nombre === 'Sand wedge' && c > d; if (suave) c = d; if (c > d + 14) continue;
        const o = prueba(h, p, c, a, largo, Math.max(.8, 2.9 - perfil.h7 / 80) * (s === 'tee' || s === 'calle' ? 1 : 1.25)); o.v = v; o.palo = palo; o.vuelo = c; o.suave = suave && d < lleno * .85; o.e += Math.abs(g) * .0008;
        if (!top || o.e < top.e) top = o;
      }
      if (top) { porPalo.push(top); if (!mejor || top.e < mejor.e - .015) mejor = top; }
    }
    mejor.d = d; mejor.sitio = s; mejor.largo = porPalo[0]; return mejor;
  };
  const plan = (h, p, perfil) => {
    const l = []; let q = p;
    for (let i = 0; i < 9; i++) { const g = golpe(h, q, perfil); l.push(g); if (g.palo.nombre === 'Putter') break; q = g.cae; if (sitio(h, q) !== 'green' && dist(q, pin(h)) < 4) q = pin(h); }
    return l;
  };
  const pc = x => Math.round(x * 20) * 5;
  const porque = g => {
    if (g.palo.nombre === 'Putter') return 'Ya estás en el green. Lee la caída desde detrás de la bola y piensa en dejarla cerca, no en meterla.';
    const f = [], m = g.r, llega = (m.green || 0) > .3;
    if (llega) f.push(`Apunta al centro del green, no a la bandera.`);
    else if (g.largo && g.largo.palo !== g.palo) {
      const L = g.largo, peor = ['agua', 'bunker', 'arboles', 'rough'].find(k => (L.r[k] || 0) - (m[k] || 0) > .12);
      f.push(peor ? `Con ${L.palo.nombre.toLowerCase()} llegarías más lejos, pero hay más peligro de acabar en ${NOMBRES[peor]}.` : `Más palo no te ahorra ningún golpe aquí.`);
    } else f.push('Es el palo más largo que puedes jugar con seguridad desde aquí.');
    if (g.suave) f.push('Swing corto: no hace falta pegarle entera.');
    if (g.sitio === 'bunker') f.push('Desde la arena, primero sal: la distancia va después.');
    if (g.sitio === 'rough') f.push('La hierba alta frena el palo; ya he descontado un 8 %.');
    if (g.sitio === 'arboles') f.push('Entre árboles, busca el hueco más ancho hacia la calle.');
    const { favor, lado } = g.v; if (favor < -6) f.push('Tienes viento en contra: la bola volará menos.'); else if (favor > 6) f.push('El viento te empuja.');
    if (Math.abs(lado) > 9) f.push(`El viento cruza hacia la ${lado > 0 ? 'derecha' : 'izquierda'}: apunta un poco al otro lado.`);
    return f.join(' ');
  };
  return { BOLSA, NOMBRES, sitio, dist, pin, golpe, plan, porque, pc, dentro };
})();
if (typeof module !== 'undefined') module.exports = CADDIE;
