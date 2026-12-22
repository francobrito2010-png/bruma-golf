/* Bruma: une el campo, el caddie y tu tarjeta. La vuelta se guarda solo en este navegador. */
(() => {
  const $ = s => document.querySelector(s), H = CAMPO.hoyos, C = CADDIE, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const crea = (t, o = {}, ...h) => { const e = document.createElement(t); for (const k in o) k in e && k !== 'style' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...h); return e; };
  const num = (e, n, u) => e.replaceChildren(String(n), ...(u ? [crea('small', { textContent: u })] : []));
  const RUMBOS = [['N', 0, 'norte'], ['NE', 45, 'noreste'], ['E', 90, 'este'], ['SE', 135, 'sureste'], ['S', 180, 'sur'], ['SO', 225, 'suroeste'], ['O', 270, 'oeste'], ['NO', 315, 'noroeste']];
  const E = { golpes: [5, 6, 4, 6, 4, 7, ...Array(12).fill(0)], h7: 133, hcp: 20, viento: { dir: 315, vel: 12 }, ejemplo: true };
  try {
    const g = JSON.parse(localStorage.getItem('bruma') || 'null');
    if (g && Array.isArray(g.golpes) && g.golpes.length === 18 && g.golpes.every(n => Number.isInteger(n) && n >= 0 && n < 30) && g.h7 >= 70 && g.h7 <= 175 && g.hcp >= 0 && g.hcp <= 54 && g.viento && isFinite(g.viento.dir) && isFinite(g.viento.vel)) Object.assign(E, g);
  } catch { /* sin memoria: se usa el ejemplo */ }
  const guarda = () => { try { localStorage.setItem('bruma', JSON.stringify(E)); } catch { /* navegación privada */ } };
  const falta = () => H.filter(h => !E.golpes[h.n - 1]);
  const extra = h => Math.floor(E.hcp / 18) + (h.si <= E.hcp % 18 ? 1 : 0);
  let act = (falta()[0] || H[0]).n, bola, plan = [], dados = 0, apunte = 4, vuela = false;

  /* ---- Vuelta ---- */
  const NS = 'http://www.w3.org/2000/svg', svg = (t, o) => { const e = document.createElementNS(NS, t); for (const k in o) e.setAttribute(k, o[k]); return e; };
  $('#mapa-svg').setAttribute('viewBox', `0 0 ${CAMPO.W} ${CAMPO.H}`);
  const pines = H.map(h => {
    const m = h.mapa[Math.floor(h.mapa.length * (h.par === 3 ? 0 : .42))], b = crea('button', { className: 'pin', style: `left:${m[0] / CAMPO.W * 100}%;top:${m[1] / CAMPO.H * 100}%` }, crea('span', { textContent: h.n }));
    b.onclick = () => ve(h.n, true); $('#pines').append(b); return b;
  });
  const filas = H.map(h => { const b = crea('button', {}, crea('small', { textContent: h.n }), crea('b'), crea('small', { textContent: 'par ' + h.par })); b.onclick = () => ve(h.n, true); $('#tarjeta').append(b); return b; });
  const firma = n => n === 0 ? 'Par' : n > 0 ? '+' + n : '−' + -n;
  const pintaVuelta = () => {
    const f = falta(), hechos = H.filter(h => E.golpes[h.n - 1]), t = hechos.reduce((s, h) => s + E.golpes[h.n - 1], 0), p = t - hechos.reduce((s, h) => s + h.par, 0);
    $('#v-faltan').textContent = f.length ? `${f.length} ${f.length === 1 ? 'hoyo' : 'hoyos'}` : 'cero hoyos';
    $('#hero-faltan').textContent = f.length === 18 ? 'Tienes 18 hoyos por delante.' : f.length ? `Te ${f.length === 1 ? 'falta 1 hoyo' : `faltan ${f.length} hoyos`}.` : 'Has terminado la vuelta.';
    const sig = f[0], cta = !sig ? 'Repasar la vuelta' : f.length === 18 ? 'Salir al hoyo 1' : `Seguir en el hoyo ${sig.n}`; $('#hero-cta').textContent = $('#fin-cta').textContent = cta;
    $('#v-golpes').textContent = `${t} golpes`; $('#v-par').textContent = hechos.length ? firma(p) : '–';
    $('#v-metros').textContent = `${(f.reduce((s, h) => s + h.m, 0) / 1000).toFixed(1).replace('.', ',')} km`;
    const min = Math.round(f.length * 240 / 18 / 5) * 5; $('#v-tiempo').textContent = min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? min % 60 + ' min' : ''}` : `${min} min`;
    $('#ejemplo').textContent = E.ejemplo ? 'Esta es una vuelta de ejemplo con seis hoyos jugados.' : 'Tu tarjeta se guarda en este dispositivo.';
    $('#mapa-svg').replaceChildren(...H.map(h => svg('path', { d: 'M' + h.mapa.map(q => q.join(' ')).join('L'), stroke: h.n === act ? '#ff5a2e' : '#fff', 'stroke-width': h.n === act ? 5 : 2.5, 'stroke-dasharray': E.golpes[h.n - 1] ? '1 9' : '', opacity: h.n === act ? 1 : E.golpes[h.n - 1] ? .5 : .85 })));
    H.forEach((h, i) => {
      const g = E.golpes[i], d = g - h.par, est = g ? `jugado en ${g} golpes` : 'por jugar';
      pines[i].className = 'pin' + (g ? ' hecho' : '') + (h.n === act ? ' ahora' : ''); pines[i].setAttribute('aria-label', `Hoyo ${h.n}, ${h.nombre}, par ${h.par}, ${est}`);
      filas[i].className = (h.n === act ? 'ahora ' : '') + (g ? d < 0 ? 'menos' : d > 0 ? 'mas' : '' : ''); filas[i].children[1].textContent = g || '·'; filas[i].setAttribute('aria-label', `Hoyo ${h.n}, par ${h.par}, ${est}`);
    });
  };
  $('#cero').onclick = () => { if (!E.ejemplo && E.golpes.some(Boolean) && !confirm('¿Borrar los golpes apuntados y empezar de cero?')) return; E.golpes.fill(0); E.ejemplo = false; guarda(); ve(1); };

  /* ---- Caddie ---- */
  const h = () => H[act - 1], lienzo = $('#plano-svg'), bt = $('#bola');
  const ponBola = p => { bola = p; bt.style.left = p[0] / h().w * 100 + '%'; bt.style.top = p[1] / h().h * 100 + '%'; };
  const arco = (a, b) => { const d = C.dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = d * .13 * (b[0] >= a[0] ? 1 : -1); return [m[0] + (b[1] - a[1]) / d * -k || m[0], m[1] + (b[0] - a[0]) / d * k || m[1]]; };
  const dibuja = () => {
    const o = h(), u = o.h / 100, l = []; let p = bola;
    plan.forEach((g, i) => {
      if (g.palo.nombre === 'Putter' && i) return;
      const m = arco(p, g.cae);
      if (g.sl) l.push(svg('ellipse', { cx: g.cae[0], cy: g.cae[1], rx: g.sl * 1.6, ry: g.sw * 1.6, transform: `rotate(${g.ang * 180 / Math.PI} ${g.cae[0]} ${g.cae[1]})`, fill: i ? '#ffffff1c' : '#ff5a2e42', stroke: i ? '#ffffff80' : '#ff5a2e', 'stroke-width': u * .22 }));
      l.push(svg('path', { d: `M${p}Q${m} ${g.cae}`, fill: 'none', stroke: i ? '#ffffffb0' : '#fff', 'stroke-width': u * (i ? .3 : .55), 'stroke-dasharray': i ? `${u} ${u}` : '', 'stroke-linecap': 'round' }));
      if (g.sl) { const t = svg('text', { x: g.cae[0] + (g.cae[0] > o.w * .62 ? -1 : 1) * (g.sw * 1.6 + u * 1.6), y: g.cae[1] + u * .9, fill: '#fff', 'font-size': u * 2.7, 'font-weight': 500, 'text-anchor': g.cae[0] > o.w * .62 ? 'end' : 'start', 'paint-order': 'stroke', stroke: '#0d1f18b0', 'stroke-width': u * .5 }); t.textContent = `${Math.round(g.vuelo)} m`; l.push(t); }
      p = g.cae;
    });
    const f = C.pin(o); l.push(svg('path', { d: `M${f[0]} ${f[1]}v${-u * 5}l${u * 2.6} ${u * 1.1}l${-u * 2.6} ${u * 1.1}`, fill: '#ff5a2e', stroke: '#fff', 'stroke-width': u * .28, 'stroke-linejoin': 'round' }));
    lienzo.setAttribute('viewBox', `0 0 ${o.w} ${o.h}`); lienzo.replaceChildren(...l);
  };
  const EN = { calle: 'Calle', green: 'Green', tee: 'Salida', rough: 'Rough', arboles: 'Árboles', bunker: 'Búnker', agua: 'Agua' }, DESDE = { tee: 'Desde la salida', calle: 'Desde la calle', rough: 'Desde el rough', arboles: 'Entre los árboles', bunker: 'Desde el búnker', green: 'En el green', agua: 'En el agua' };
  let fotoYa = '';
  const cuenta = (rapido) => {
    const o = h(), s = C.sitio(o, bola); $('#pega').disabled = s === 'agua';
    if (s === 'agua') { plan = []; dibuja(); $('#c-donde').textContent = `${DESDE.agua}, a ${Math.round(C.dist(bola, C.pin(o)))} m de la bandera`; $('#c-palo').textContent = 'Un golpe de penalización'; num($('#c-m'), '+1'); $('#c-porque').textContent = 'Deja caer otra bola fuera del agua y arrástrala hasta ese punto: te digo qué palo toca desde allí.'; $('#c-riesgo').replaceChildren(); $('#c-ley').replaceChildren(); $('#c-plan').replaceChildren(); $('#c-foto').style.visibility = 'hidden'; return; }
    plan = rapido ? [C.golpe(o, bola, E)] : C.plan(o, bola, E); const g = plan[0]; dibuja();
    $('#c-foto').style.visibility = ''; $('#c-donde').textContent = `${DESDE[s]}, a ${Math.round(g.d)} m de la bandera`; $('#c-palo').textContent = g.palo.nombre;
    num($('#c-m'), Math.round(g.vuelo), 'm'); $('#c-porque').textContent = C.porque(g);
    if (fotoYa !== g.palo.foto) { fotoYa = g.palo.foto; const i = $('#c-foto'); i.classList.add('cambia'); i.src = `img/${fotoYa}.webp`; requestAnimationFrame(() => requestAnimationFrame(() => i.classList.remove('cambia'))); }
    const r = g.sl ? Object.entries(g.r).map(([k, v]) => [k, C.pc(v)]).filter(x => x[1] >= 5).sort((a, b) => b[1] - a[1]) : [];
    $('#c-riesgo').replaceChildren(...r.map(([k, v]) => crea('span', { className: k, style: `--v:${v}` }))); $('#c-ley').replaceChildren(...r.map(([k, v]) => crea('span', { textContent: `${EN[k]} ${v} %` }))); $('#c-riesgo').setAttribute('role', 'img'); $('#c-riesgo').setAttribute('aria-label', r.length ? 'Dónde puede caer: ' + r.map(([k, v]) => `${EN[k]} ${v} %`).join(', ') : 'Rueda hacia el hoyo');
    if (!rapido) $('#c-plan').replaceChildren(...plan.map((x, i) => crea('li', {}, crea('b', { textContent: dados + i + 1 }), x.palo.nombre + (x.palo.nombre === 'Putter' ? '' : `, ${Math.round(x.vuelo)} m`))));
  };
  const ve = (n, baja) => {
    act = n; dados = 0; const o = h(), img = $('#plano-img'), g = E.golpes[n - 1]; img.style.opacity = .25; img.onload = () => { img.style.opacity = 1; }; img.src = `img/h${n}.webp`; img.alt = `Vista aérea del hoyo ${n}, ${o.nombre}`;
    $('#plano').style.aspectRatio = o.w / o.h; $('#h-n').textContent = `${n}. ${o.nombre}`; $('#h-d').textContent = `Par ${o.par}, ${o.m} m. Tu par con hándicap: ${o.par + extra(o)}`;
    apunte = g || o.par + extra(o); $('#a-n').textContent = apunte; $('#a-txt').textContent = g ? `Apuntaste ${g} golpes` : '¿Cuántos golpes has hecho?'; ponBola([...o.c[0]]); cuenta(); pintaVuelta();
    if (baja) $('#caddie').scrollIntoView();
  };
  $('#ant').onclick = () => ve(act === 1 ? 18 : act - 1); $('#sig').onclick = () => ve(act === 18 ? 1 : act + 1); $('#reini').onclick = () => ve(act);
  const mueve = (x, y, rapido) => { const o = h(); ponBola([Math.max(2, Math.min(o.w - 2, x)), Math.max(2, Math.min(o.h - 2, y))]); cuenta(rapido); };
  let coge = false, pide = 0;
  bt.addEventListener('pointerdown', e => { if (vuela) return; coge = true; bt.setPointerCapture(e.pointerId); $('.plano__nota').style.opacity = 0; });
  bt.addEventListener('pointermove', e => { if (!coge) return; const r = $('#plano').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * h().w, y = (e.clientY - r.top) / r.height * h().h; cancelAnimationFrame(pide); pide = requestAnimationFrame(() => coge && mueve(x, y, true)); });
  const suelta = () => { if (coge) { coge = false; cancelAnimationFrame(pide); cuenta(); } }; bt.addEventListener('pointerup', suelta); bt.addEventListener('pointercancel', suelta);
  bt.addEventListener('keydown', e => { const d = { ArrowUp: [0, -5], ArrowDown: [0, 5], ArrowLeft: [-5, 0], ArrowRight: [5, 0] }[e.key]; if (d && !vuela) { e.preventDefault(); mueve(bola[0] + d[0], bola[1] + d[1]); } });
  $('#pega').onclick = () => {
    if (vuela || !plan.length) return; const g = plan[0], a = bola, b = g.cae, m = arco(a, b), n0 = act;
    if (g.palo.nombre === 'Putter') { apunte = dados + 2; $('#a-n').textContent = apunte; $('#a-txt').textContent = `Con dos putts serían ${apunte} golpes`; $('.apunta').scrollIntoView({ block: 'nearest' }); $('#guarda').focus({ preventScroll: true }); return; }
    vuela = true; const t0 = performance.now(), ms = quieto ? 1 : 1100 + g.vuelo * 3;
    const paso = t => {
      if (act !== n0) { vuela = false; bt.style.scale = ''; return; }
      const k = Math.min(1, (t - t0) / ms), q = 1 - k; ponBola([q * q * a[0] + 2 * q * k * m[0] + k * k * b[0], q * q * a[1] + 2 * q * k * m[1] + k * k * b[1]]); bt.style.scale = 1 + Math.sin(k * Math.PI) * .9;
      if (k < 1) requestAnimationFrame(paso); else { vuela = false; bt.style.scale = ''; dados++; cuenta(); }
    }; requestAnimationFrame(paso);
  };
  const ajusta = d => { apunte = Math.max(1, Math.min(20, apunte + d)); $('#a-n').textContent = apunte; }; $('#menos').onclick = () => ajusta(-1); $('#mas').onclick = () => ajusta(1);
  $('#guarda').onclick = () => { E.golpes[act - 1] = apunte; E.ejemplo = false; guarda(); const f = falta(), s = f.find(x => x.n > act) || f[0]; if (s) ve(s.n, true); else { ve(act); $('#vuelta').scrollIntoView(); } };

  /* ---- Ajustes ---- */
  const pintaAjustes = () => {
    $('#h7').value = E.h7; $('#h7-v').textContent = `${E.h7} m`; $('#vel').value = E.viento.vel; $('#hcp').value = E.hcp; $('#hcp-v').textContent = E.hcp;
    const r = RUMBOS.find(x => x[1] === E.viento.dir) || RUMBOS[0]; $('#vel-v').textContent = E.viento.vel ? `${E.viento.vel} km/h del ${r[2]}` : 'Sin viento';
    document.querySelectorAll('#atajos button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === E.h7)); document.querySelectorAll('#rosa button').forEach((b, i) => b.setAttribute('aria-pressed', RUMBOS[i][1] === E.viento.dir));
  };
  let espera; const cambia = f => { f(); pintaAjustes(); guarda(); clearTimeout(espera); espera = setTimeout(() => { cuenta(); pintaPalo(); const o = h(); $('#h-d').textContent = `Par ${o.par}, ${o.m} m. Tu par con hándicap: ${o.par + extra(o)}`; }, 60); };
  $('#h7').oninput = e => cambia(() => { E.h7 = +e.target.value; }); $('#vel').oninput = e => cambia(() => { E.viento.vel = +e.target.value; }); $('#hcp').oninput = e => cambia(() => { E.hcp = +e.target.value; });
  document.querySelectorAll('#atajos button').forEach(b => { b.onclick = () => cambia(() => { E.h7 = +b.dataset.v; }); });
  RUMBOS.forEach(([t, d, n]) => { const b = crea('button', { textContent: t }); b.setAttribute('aria-label', 'Del ' + n); b.onclick = () => cambia(() => { E.viento.dir = d; }); $('#rosa').append(b); });

  /* ---- Bolsa ---- */
  const PALOS = [
    ['driver', 'Driver', 'El más largo y el más difícil de controlar. Solo desde la salida, con la bola en un tee alto. Si la calle es estrecha, déjalo en la bolsa.', () => [C.BOLSA[0].r]],
    ['hibrido', 'Madera e híbrido', 'Para golpes largos desde la calle. El híbrido levanta la bola con más facilidad que un hierro largo y se defiende bien en el rough.', () => [1.18, 1.32]],
    ['hierro', 'Hierros', 'Del 5 al 9. Cuanto más alto el número, más sube la bola y menos avanza. Baja la cabeza contra el suelo: primero bola, después hierba.', () => [.84, 1.13]],
    ['wedge', 'Wedges', 'Los de los últimos metros. El sand wedge tiene la suela gorda para salir de la arena: pega unos centímetros detrás de la bola.', () => [.55, .76]],
    ['putter', 'Putter', 'El que más vas a usar. La bola rueda, no vuela. En putts largos importa más la fuerza que la línea.', () => null]
  ]; let pal = 0;
  const pintaPalo = () => { const [, n, t, f] = PALOS[pal], r = f(); $('#p-n').textContent = n; $('#p-t').textContent = t; if (r) num($('#p-m'), r.map(x => Math.round(x * E.h7)).join('–'), 'm'); else num($('#p-m'), 'Green'); $('#p-nota').textContent = `Metros de vuelo calculados con tu hierro 7 a ${E.h7} m. Cámbialo en el caddie. De media, un hándicap 20 lo vuela 133 m y un hándicap 10, 147 m.`; [...$('#palos').children].forEach((b, i) => b.setAttribute('aria-pressed', i === pal)); };
  PALOS.forEach(([f, n], i) => { const b = crea('button', {}, crea('img', { src: `img/${f}.webp`, alt: n, loading: 'lazy' })); b.onclick = () => { pal = i; pintaPalo(); }; $('#palos').append(b); });

  /* ---- Reglas (R&A, reglas 12, 13, 16, 17, 18 y 19) ---- */
  const CASOS = [
    ['Búnker', '0', 'de penalización', 'Juégala como está', ['No toques la arena con el palo delante ni detrás de la bola, ni en el swing de prueba.', 'Si la tocas ahí, son dos golpes de penalización.', '¿Imposible sacarla? Por dos golpes puedes dejarla caer fuera, hacia atrás en línea con la bandera.'], 'Reglas 12 y 19'],
    ['Agua', '+1', 'de penalización', 'Sal del agua por un golpe', ['Mira las estacas: amarillas o rojas.', 'Con cualquiera: repite desde donde pegaste, o deja caer la bola detrás del agua, en línea con la bandera y el punto por donde entró.', 'Solo con rojas: también a dos palos de distancia de donde entró, sin acercarte al hoyo.', 'Si se puede jugar desde dentro, juégala sin penalización.'], 'Regla 17'],
    ['No la encuentro', '+1', 'de penalización', 'Tienes tres minutos para buscarla', ['Si no aparece, vuelve a donde pegaste y repite. Cuenta un golpe más.', 'Para no volver andando: si dudas al pegarla, di «juego una provisional» y pega otra antes de ir a buscar.'], 'Regla 18'],
    ['Fuera de límites', '+1', 'de penalización', 'Repite desde el mismo sitio', ['Las estacas blancas marcan el final del campo.', 'Vuelve a donde pegaste y suma un golpe. Aquí también vale la bola provisional.'], 'Regla 18'],
    ['Injugable', '+1', 'de penalización', 'Tú decides cuándo no se puede jugar', ['Repite desde donde pegaste.', 'O déjala caer hacia atrás, en línea con la bandera.', 'O a dos palos de distancia, sin acercarte al hoyo.', 'No vale si la bola está en una zona de agua marcada: ahí manda la regla del agua.'], 'Regla 19'],
    ['Camino', '0', 'de penalización', 'Te mueves gratis', ['Busca el punto más cercano donde el camino ya no moleste, sin acercarte al hoyo.', 'Deja caer la bola a un palo de distancia de ahí.', 'Lo mismo si se clava en su propio hoyo en la hierba.'], 'Regla 16'],
    ['Green', '0', 'de penalización', 'Marca, levanta y limpia', ['Pon una moneda detrás de la bola antes de levantarla.', 'Puedes arreglar marcas y pisadas en tu línea.', 'La bandera puede quedarse puesta: si la bola le da, no pasa nada.'], 'Regla 13']
  ];
  const caso = i => { const [, n, u, t, l, r] = CASOS[i]; num($('#k-n'), n, u); $('#k-t').textContent = t; $('#k-l').replaceChildren(...l.map(x => crea('li', { textContent: x }))); $('#k-r').textContent = `${r} de la R&A`; [...$('#casos').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); };
  CASOS.forEach(([t], i) => { const b = crea('button', { className: 'dp-pildora', textContent: t }); b.onclick = () => caso(i); $('#casos').append(b); });

  /* ---- Aprender ---- */
  const NOM = { 2: 'Eagle', 3: 'Birdie', 4: 'Par', 5: 'Bogey', 6: 'Doble bogey', 7: 'Triple bogey' };
  $('#n-r').oninput = e => { $('#n-g').textContent = e.target.value; $('#n-n').textContent = NOM[e.target.value]; e.target.setAttribute('aria-valuetext', `${e.target.value} golpes, ${NOM[e.target.value]}`); };
  [['Par', 'Los golpes que se esperan de un buen jugador en ese hoyo. En Bruma suman 72.'], ['Hándicap', 'Los golpes de ventaja que recibes para competir con cualquiera. El índice máximo es 54.'], ['Calle', 'La hierba corta entre la salida y el green. Es donde quieres estar.'], ['Rough', 'La hierba alta de los lados. Frena el palo y la bola sale con menos control.'], ['Approach', 'El golpe que busca el green.'], ['Chip', 'Golpe corto y bajo junto al green: vuela poco y rueda mucho.'], ['Putt', 'Golpe rodado dentro del green.'], ['Draw y fade', 'Para un diestro, la curva suave a la izquierda es draw y a la derecha, fade.'], ['Slice', 'La curva exagerada a la derecha de un diestro. El fallo más típico al empezar.'], ['Stableford', 'Se juega por puntos en cada hoyo. Un hoyo malo no te arruina el día.'], ['Mulligan', 'Repetir un golpe sin contarlo. Entre amigos vale; en el reglamento no existe.'], ['Tee time', 'Tu hora de salida. Llega con tiempo para calentar.']]
    .forEach(([a, b]) => $('#glosario').append(crea('div', {}, crea('dt', { textContent: a }), crea('dd', { textContent: b }))));

  caso(0); pintaAjustes(); pintaPalo(); ve(act);
  if (innerWidth <= 900) { const m = $('#mapa'); m.scrollLeft = h().mapa[0][0] / CAMPO.W * 820 - innerWidth / 2; const t = $('#tarjeta'); t.scrollLeft = (act - 2) * 56; }
})();
