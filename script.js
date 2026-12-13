/* =============================================================================
   ÁRBOL DE NAVIDAD INTERACTIVO · script.js
   -----------------------------------------------------------------------------
   Índice
     1.  ⚙️ CONFIGURACIÓN  ← lo único que necesitas editar
     2.  Utilidades
     3.  Reloj (fecha real o simulada)
     4.  Fondo: estrellas y luces desenfocadas
     5.  Nieve
     6.  Árbol: luces, guirnaldas, esferas y destellos
     7.  Regalos: construcción y estados
     8.  Audio: música ambiental y canciones de los regalos
     9.  Ventanas emergentes
     10. Efectos: partículas y corazones
     11. Inicio de la experiencia
   ============================================================================= */
(() => {
  'use strict';

  /* ===========================================================================
     1. ⚙️ CONFIGURACIÓN — Edita solo esta sección
     =========================================================================== */
  const CONFIG = {
    // 📅 Año de la Navidad. Cambia SOLO este número para usarlo otro año.
    ANIO: 2026,

    // ⏰ Hora del día (0-23) en la que se desbloquea cada regalo. 0 = medianoche.
    HORA_DESBLOQUEO: 0,

    // 🧪 Modo de prueba: escribe una fecha y hora para simularla,
    //    por ejemplo "2026-12-25T10:00" (incluye siempre la hora).
    //    Déjalo en null para usar la fecha real del dispositivo.
    FECHA_SIMULADA: null,

    // 🎵 Música ambiental del árbol
    MUSICA_AMBIENTAL: 'assets/musica/navidad.mp3',

    // 🔊 Volúmenes iniciales (de 0 a 1)
    VOLUMEN_AMBIENTAL: 0.45,
    VOLUMEN_REGALOS: 0.9,

    // 🎁 Los tres regalos especiales
    REGALOS: [
      {
        dia: 24,
        mes: 12,
        foto: 'assets/fotos/regalo1.jpg',
        cancion: 'assets/musica/regalo1.mp3',
        enlace: 'https://regalo1-cihlllo3y-ronaldos-projects-022ab2f4.vercel.app/',
        textoEnlace: 'Ver sorpresa especial',
        nombreCancion: 'Nuestra canción de Nochebuena',
        etiqueta: 'Nochebuena',
        titulo: 'Una noche para recordar',
        mensaje: 'Esta Nochebuena quería regalarte un recuerdo. Cada luz de este árbol brilla un poquito más porque estás tú.'
      },
      {
        dia: 25,
        mes: 12,
        foto: 'assets/fotos/regalo2.jpg',
        cancion: 'assets/musica/regalo2.mp3',
        enlace: 'https://regalo2-a8mgy88pu-ronaldos-projects-022ab2f4.vercel.app/',
        textoEnlace: 'Ver sorpresa especial',
        nombreCancion: 'Nuestra canción de Navidad',
        etiqueta: 'Navidad',
        titulo: 'Mi regalo favorito eres tú',
        mensaje: 'En el día más bonito del año quiero que sepas algo: de todos los regalos que existen, tú siempre serás el mejor.'
      },
      {
        dia: 26,
        mes: 12,
        foto: 'assets/fotos/regalo3.jpg',
        cancion: 'assets/musica/regalo3.mp3',
        enlace: 'https://regalo3-aha8psb8s-ronaldos-projects-022ab2f4.vercel.app/',
        textoEnlace: 'Ver sorpresa especial',
        nombreCancion: 'Una canción para siempre',
        etiqueta: 'La magia continúa',
        titulo: 'Para siempre, Navidad',
        mensaje: 'La Navidad se despide, pero lo que siento por ti se queda conmigo todos los días del año.'
      }
    ],

    // 💌 Frases que aparecen al tocar un regalo que aún está bloqueado
    FRASES_ESPERA: [
      'Las cosas más bonitas merecen esperar un poquito ✨',
      'La paciencia también es parte de la magia 🎄',
      'Algo especial te está esperando… ❤',
      'Cada día que pasa, la sorpresa brilla más ✨'
    ]
  };


  /* ===========================================================================
     2. UTILIDADES
     =========================================================================== */
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /** Generador pseudoaleatorio con semilla: el árbol se decora igual en cada visita. */
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const between = (r, a, b) => a + r() * (b - a);
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const f2 = (n) => n.toFixed(2);

  function make(tag, className, cssText) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (cssText) node.style.cssText = cssText;
    return node;
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    return `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;
  }

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* modo privado */ }
    }
  };

  function setRangeFill(input, fraction) {
    input.style.setProperty('--p', `${clamp(fraction, 0, 1) * 100}%`);
  }


  /* ===========================================================================
     3. RELOJ — fecha del dispositivo (o simulada para pruebas)
     =========================================================================== */
  const Clock = (() => {
    let offset = 0;
    if (CONFIG.FECHA_SIMULADA) {
      const simulated = new Date(CONFIG.FECHA_SIMULADA);
      if (!isNaN(simulated.getTime())) {
        offset = simulated.getTime() - Date.now();
        console.info('🧪 Fecha simulada activa:', simulated.toString());
      } else {
        console.warn('FECHA_SIMULADA no es válida. Usa el formato "2026-12-25T10:00".');
      }
    }
    return {
      simulated: offset !== 0,
      now: () => new Date(Date.now() + offset)
    };
  })();


  /* ===========================================================================
     4. FONDO — estrellas y luces desenfocadas
     =========================================================================== */
  function buildSky() {
    const r = seeded(7);

    // Estrellas: muchas sombras sobre un único punto (muy ligero para el navegador)
    $$('.sky__stars').forEach((layer, li) => {
      const shadows = [];
      const count = li === 0 ? 80 : 50;
      for (let i = 0; i < count; i++) {
        const x = f2(r() * 100);
        const y = f2(r() * 72);
        const alpha = f2(0.3 + r() * 0.7);
        const spread = r() < 0.12 ? 1 : 0;
        shadows.push(`${x}vw ${y}vh 0 ${spread}px rgba(255,248,230,${alpha})`);
      }
      layer.style.boxShadow = shadows.join(',');
    });

    // Luces desenfocadas (bokeh)
    const bokeh = $('#bokeh');
    const colors = ['255,200,110', '255,120,130', '255,230,170', '140,230,170'];
    for (let i = 0; i < 12; i++) {
      const size = 40 + r() * 150;
      bokeh.appendChild(make('span', 'bokeh__dot',
        `left:${f2(r() * 100)}%;top:${f2(r() * 100)}%;width:${size | 0}px;height:${size | 0}px;` +
        `--c:${pick(r, colors)};--o:${f2(0.07 + r() * 0.15)};--dur:${f2(18 + r() * 22)}s;` +
        `--delay:${f2(-r() * 30)}s;--dx:${(r() * 70 - 35) | 0}px;--dy:${(r() * 70 - 35) | 0}px`));
    }
  }


  /* ===========================================================================
     5. NIEVE — dos capas en <canvas> (lejana y cercana) para dar profundidad
     =========================================================================== */
  class Snowfall {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = options;
      this.flakes = [];
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const o = this.o;
      let target = clamp((this.w * this.h) / o.area, o.min, o.max);
      if (REDUCED_MOTION) target *= 0.35;
      target = Math.round(target);
      while (this.flakes.length < target) this.flakes.push(this.createFlake(true));
      this.flakes.length = target;
    }

    createFlake(randomY) {
      const o = this.o;
      const r = between(Math.random, o.minR, o.maxR);
      const depth = (r - o.minR) / (o.maxR - o.minR || 1);
      return {
        x: Math.random() * this.w,
        y: randomY ? Math.random() * this.h : -10 - Math.random() * 40,
        r,
        vy: o.speed * (0.55 + depth * 0.9) * (0.8 + Math.random() * 0.4),
        sway: 8 + Math.random() * 26,
        freq: 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: o.alpha * (0.45 + Math.random() * 0.55)
      };
    }

    step(dt) {
      const { ctx, w, h, o } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';

      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.y += f.vy * dt;
        f.x += o.wind * dt;
        f.phase += f.freq * dt;
        if (f.y - f.r > h) { this.flakes[i] = this.createFlake(false); continue; }
        if (f.x > w + 40) f.x -= w + 80;

        const x = f.x + Math.sin(f.phase) * f.sway;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();

        if (o.soft) { // halo suave para los copos cercanos
          ctx.globalAlpha = f.alpha * 0.22;
          ctx.beginPath();
          ctx.arc(x, f.y, f.r * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function startSnow() {
    const layers = [
      new Snowfall($('#snow-back'),  { area: 6500,  min: 50, max: 220, minR: 0.6, maxR: 2.1, speed: 30, alpha: 0.85, wind: 6 }),
      new Snowfall($('#snow-front'), { area: 42000, min: 10, max: 42,  minR: 2.2, maxR: 4.2, speed: 62, alpha: 0.9,  wind: 10, soft: true })
    ];

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => layers.forEach((l) => l.resize()), 150);
    });

    let last = performance.now();
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!document.hidden) layers.forEach((l) => l.step(dt));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }


  /* ===========================================================================
     6. ÁRBOL — decoraciones generadas dentro de la silueta
     =========================================================================== */

  // Geometría de los niveles en % del árbol (igual que en style.css)
  const TIERS = [
    { top: 7,  h: 22, w: 36 },
    { top: 16, h: 25, w: 52 },
    { top: 27, h: 27, w: 68 },
    { top: 40, h: 29, w: 84 },
    { top: 54, h: 32, w: 100 }
  ];
  const TREE_ASPECT = 0.8; // ancho / alto del árbol (80u × 100u)

  const LIGHT_COLORS = [
    { c: '#ff3b4f', g: 'rgba(255,59,79,.55)' },
    { c: '#ffd24a', g: 'rgba(255,210,74,.55)' },
    { c: '#fff2cc', g: 'rgba(255,240,200,.6)' },
    { c: '#4be38c', g: 'rgba(75,227,140,.5)' },
    { c: '#ff7ac0', g: 'rgba(255,122,192,.5)' },
    { c: '#69c3ff', g: 'rgba(105,195,255,.5)' }
  ];

  const ORNAMENT_PALETTES = [
    ['#ff6b7d', '#d0142f', '#5c0412'],  // rojo
    ['#fff1b3', '#e2a92a', '#6d4806'],  // dorado
    ['#ffffff', '#d5dde8', '#6b7a90'],  // plata / blanco
    ['#ffc2d4', '#e2537f', '#6a1131'],  // rosa
    ['#ff9a8a', '#b3122e', '#3d0510']   // carmín
  ];

  /** Medio ancho visible del árbol a una altura y (en %). */
  function halfWidthAt(y) {
    let hw = 0;
    for (const t of TIERS) {
      const v = (y - t.top) / t.h;
      if (v >= 0 && v <= 0.86) hw = Math.max(hw, (t.w / 2) * v);
    }
    return hw;
  }

  // Franja visible de cada nivel (lo que no queda tapado por el nivel superior)
  const BANDS = TIERS.map((t, i) => {
    const v0 = i === 0 ? t.top + t.h * 0.32 : TIERS[i - 1].top + TIERS[i - 1].h + 1;
    const v1 = t.top + t.h * 0.84;
    return { v0, v1, H: v1 - v0, t, i };
  });

  /** Curva cuadrática que cruza el nivel de lado a lado (para luces y guirnaldas). */
  function makeCurve(band, fromF, toF, sagF, leftHigh, inset = 0.9) {
    const yHigh = band.v0 + band.H * fromF;
    const yLow = band.v0 + band.H * toF;
    const yL = leftHigh ? yHigh : yLow;
    const yR = leftHigh ? yLow : yHigh;
    const p0 = { x: 50 - halfWidthAt(yL) * inset, y: yL };
    const p2 = { x: 50 + halfWidthAt(yR) * inset, y: yR };
    const c = { x: (p0.x + p2.x) / 2, y: (yL + yR) / 2 + band.H * sagF * 2 };
    return (t) => {
      const u = 1 - t;
      return {
        x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x,
        y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y
      };
    };
  }

  function ornamentBackground([hi, mid, dark], style) {
    const shine = 'radial-gradient(circle at 32% 28%, rgba(255,255,255,.95) 0 6%, rgba(255,255,255,.4) 13%, transparent 30%)';
    const body = `radial-gradient(circle at 45% 40%, ${hi} 0%, ${mid} 50%, ${dark} 100%)`;
    if (style === 'band') {
      return `${shine}, linear-gradient(180deg, transparent 40%, rgba(255,232,170,.85) 40% 45%, transparent 45% 55%, rgba(255,232,170,.85) 55% 60%, transparent 60%), ${body}`;
    }
    if (style === 'glitter') {
      return `${shine}, radial-gradient(circle, rgba(255,255,255,.6) 0 1px, transparent 1.5px) 0 0 / 22% 22%, ${body}`;
    }
    return `${shine}, ${body}`;
  }

  const lights = [];

  function buildTree() {
    const decor = $('#tree-decor');
    const sparkLayer = $('#tree-sparkles');
    const r = seeded(2412);
    const frag = document.createDocumentFragment();
    const occupied = []; // posiciones ocupadas (en unidades del árbol) para evitar choques

    const isFree = (x, y, radU) =>
      occupied.every((o) => Math.hypot((o.x - x) * TREE_ASPECT, o.y - y) > o.radU + radU + 1.2);

    const totalWeight = BANDS.reduce((s, b) => s + b.H * b.t.w, 0);
    const randomBand = () => {
      let n = r() * totalWeight;
      for (const b of BANDS) { n -= b.H * b.t.w; if (n <= 0) return b; }
      return BANDS[BANDS.length - 1];
    };
    const randomSpot = (radU) => {
      for (let tries = 0; tries < 90; tries++) {
        const b = randomBand();
        const y = between(r, b.v0 + 1, b.v1 - 0.5);
        const hw = halfWidthAt(y) * 0.8;
        const x = 50 + between(r, -hw, hw);
        if (isFree(x, y, radU)) return { x, y };
      }
      return null;
    };

    // a) Guirnaldas de cuentas doradas y perladas
    BANDS.forEach((b, i) => {
      const curve = makeCurve(b, 0.04, 0.42, 0.07, i % 2 === 1);
      const n = Math.round(b.t.w * 0.5) + 8;
      const cls = i % 2 === 1 ? 'bead bead--pearl' : 'bead';
      for (let k = 0; k <= n; k++) {
        const p = curve(k / n);
        frag.appendChild(make('span', cls, `left:${f2(p.x)}%;top:${f2(p.y)}%`));
      }
    });

    // b) Luces de colores (se encienden de abajo hacia arriba)
    const yMin = BANDS[0].v0;
    const yMax = BANDS[BANDS.length - 1].v1;
    BANDS.forEach((b, i) => {
      const curve = makeCurve(b, 0.32, 0.86, 0.07, i % 2 === 0);
      const n = Math.round(5 + b.t.w * 0.12);
      for (let k = 0; k < n; k++) {
        const p = curve((k + 0.5) / n);
        const col = LIGHT_COLORS[(k + i * 2) % LIGHT_COLORS.length];
        const onDelay = ((yMax - p.y) / (yMax - yMin)) * 1.7 + r() * 0.25;
        const light = make('span', 'light',
          `left:${f2(p.x)}%;top:${f2(p.y)}%;--c:${col.c};--g:${col.g};` +
          `--anim:${r() < 0.3 ? 'flicker' : 'twinkle'};--dur:${f2(between(r, 1.4, 3.6))}s;` +
          `--delay:${f2(-r() * 4)}s;--on:${f2(onDelay)}s`);
        light.appendChild(make('i', 'light__bulb'));
        light.addEventListener('animationend', (e) => {
          if (e.pseudoElement) light.classList.remove('is-flash');
        });
        lights.push(light);
        frag.appendChild(light);
      }
    });

    // c) Esferas colgando de las puntas de las ramas
    const addOrnament = (x, y, s, palette, hanging) => {
      const style = pick(r, ['plain', 'plain', 'band', 'glitter']);
      const o = make('span', 'ornament', `left:${f2(x)}%;top:${f2(y)}%;--s:${f2(s)}%;--hook:${hanging ? '62%' : '20%'}`);
      o.appendChild(make('i', 'ornament__ball',
        `background:${ornamentBackground(palette, style)};--dur:${f2(between(r, 2.6, 4.4))}s;--delay:${f2(-r() * 4)}s`));
      frag.appendChild(o);
      occupied.push({ x, y, radU: (s / 2) * TREE_ASPECT });
    };

    const TIPS = [[13, 97], [29, 100], [71, 100], [87, 97]];
    let paletteIndex = 0;
    TIERS.forEach((t, i) => {
      const tips = i < 2 ? [TIPS[1], TIPS[2]] : TIPS;
      tips.forEach(([px, py]) => {
        const s = between(r, 3.6, 5.2) * (i < 2 ? 0.85 : 1);
        const x = 50 + ((px - 50) / 100) * t.w;
        const y = t.top + (py / 100) * t.h + s * TREE_ASPECT * 0.95;
        addOrnament(x, y, s, ORNAMENT_PALETTES[paletteIndex++ % ORNAMENT_PALETTES.length], true);
      });
    });

    // d) Esferas repartidas por el follaje
    for (let k = 0; k < 10; k++) {
      const s = between(r, 3.4, 5.4);
      const spot = randomSpot((s / 2) * TREE_ASPECT);
      if (spot) addOrnament(spot.x, spot.y, s, ORNAMENT_PALETTES[paletteIndex++ % ORNAMENT_PALETTES.length], false);
    }

    // e) Estrellitas doradas
    for (let k = 0; k < 6; k++) {
      const s = between(r, 3, 4.2);
      const spot = randomSpot((s / 2) * TREE_ASPECT);
      if (!spot) continue;
      frag.appendChild(make('span', 'deco-star',
        `left:${f2(spot.x)}%;top:${f2(spot.y)}%;--s:${f2(s)}%;--r:${(r() * 40 - 20) | 0}deg;--delay:${f2(-r() * 3)}s`));
      occupied.push({ x: spot.x, y: spot.y, radU: (s / 2) * TREE_ASPECT });
    }

    // f) Moñitos rojos
    for (let k = 0; k < 4; k++) {
      const s = between(r, 4.5, 5.5);
      const spot = randomSpot((s / 2) * TREE_ASPECT);
      if (!spot) continue;
      const bow = make('span', 'deco-bow', `left:${f2(spot.x)}%;top:${f2(spot.y)}%;--s:${f2(s)}%;--r:${(r() * 24 - 12) | 0}deg`);
      bow.innerHTML = '<i></i><i></i><b></b>';
      frag.appendChild(bow);
      occupied.push({ x: spot.x, y: spot.y, radU: (s / 2) * TREE_ASPECT });
    }

    decor.appendChild(frag);

    // g) Destellos que aparecen y desaparecen
    for (let k = 0; k < 16; k++) {
      const b = randomBand();
      const y = between(r, b.v0, b.v1);
      const hw = halfWidthAt(y) * 0.85;
      sparkLayer.appendChild(make('span', 'sparkle',
        `left:${f2(50 + between(r, -hw, hw))}%;top:${f2(y)}%;--s:${f2(between(r, 3, 5.5))}%;` +
        `--dur:${f2(between(r, 3.5, 7))}s;--delay:${f2(-r() * 7)}s`));
    }
  }

  /** Partículas doradas que flotan alrededor del árbol. */
  function buildGlitter() {
    const layer = $('#glitter');
    const r = seeded(99);
    for (let i = 0; i < 22; i++) {
      layer.appendChild(make('span', '',
        `left:${f2(between(r, 4, 96))}%;top:${f2(between(r, 6, 82))}%;--s:${f2(between(r, 3, 7))}px;` +
        `--dur:${f2(between(r, 5, 10))}s;--delay:${f2(-r() * 10)}s;--dx:${(r() * 40 - 20) | 0}px`));
    }
  }

  /** Destellos aleatorios extra en las luces. */
  function startLightFlashes() {
    setInterval(() => {
      if (document.hidden || !stage.classList.contains('is-lit')) return;
      const light = lights[Math.floor(Math.random() * lights.length)];
      if (light && !light.classList.contains('is-flash')) light.classList.add('is-flash');
    }, REDUCED_MOTION ? 2500 : 260);
  }

  function lightUpTree() {
    stage.classList.add('is-lit');
    setTimeout(() => {
      stage.classList.add('star-on');
      spawnBurst($('.tree__star'), 'star');
    }, REDUCED_MOTION ? 0 : 2100);
  }


  /* ===========================================================================
     7. REGALOS — construcción, fechas y estados
     =========================================================================== */
  const ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="2.6" fill="currentColor"/></svg>';
  const ICON_SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor"/></svg>';
  const ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3.1 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.8 0 5.9 3.9 4.5 7.2C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';

  /** Construye el interior visual (caja, tapa, moño…) de cada regalo. */
  function buildGiftMarkup() {
    $$('.gift').forEach((gift) => {
      const special = gift.classList.contains('gift--special');
      const bow =
        '<span class="gift__bow">' +
          '<i class="bow__loop bow__loop--l"></i><i class="bow__loop bow__loop--r"></i>' +
          '<i class="bow__tail bow__tail--l"></i><i class="bow__tail bow__tail--r"></i>' +
          '<i class="bow__knot"></i>' +
        '</span>';

      if (!special) {
        gift.innerHTML =
          '<span class="gift__shadow"></span>' +
          '<span class="gift__art">' +
            '<span class="gift__body"></span>' +
            `<span class="gift__lid">${bow}</span>` +
          '</span>';
        return;
      }

      const cfg = CONFIG.REGALOS[Number(gift.dataset.gift) - 1];
      const tag = cfg ? `${cfg.dia} ${MESES_CORTOS[cfg.mes - 1]}` : '';
      gift.innerHTML =
        '<span class="gift__glow"></span>' +
        '<span class="gift__shadow"></span>' +
        '<span class="gift__art">' +
          '<span class="gift__beam"></span>' +
          '<span class="gift__body"><span class="gift__shine"></span></span>' +
          `<span class="gift__lid">${bow}</span>` +
          '<span class="gift__lock"><i class="lock__shackle"></i><i class="lock__body"></i></span>' +
          `<span class="gift__tag">${tag}</span>` +
        '</span>' +
        '<span class="gift__chip"><span class="gift__chip-icon"></span><span class="gift__chip-text"></span></span>';
    });
  }

  const OPENED_KEY = `arbol-navidad-${CONFIG.ANIO}-abiertos`;

  const state = {
    started: false,
    busy: false,          // hay un regalo abriéndose o abierto
    current: null,        // regalo abierto actualmente
    lockedGift: null,     // regalo mostrado en la ventana de "bloqueado"
    bgUserOn: false,      // el usuario quiere oír la música ambiental
    heartTimer: null,
    opened: new Set(store.get(OPENED_KEY, []))
  };

  let gifts = [];
  let firstTick = true;
  const stage = $('#stage');

  function initGifts() {
    gifts = CONFIG.REGALOS.map((cfg, index) => {
      const el = $(`.gift--special[data-gift="${index + 1}"]`);
      if (!el) return null;
      return {
        cfg,
        index,
        el,
        // Fecha de desbloqueo: día, mes y año (+ hora configurable)
        unlockAt: new Date(CONFIG.ANIO, cfg.mes - 1, cfg.dia, CONFIG.HORA_DESBLOQUEO, 0, 0, 0),
        unlocked: null,
        chipMode: '',
        chipText: '',
        chipTextEl: $('.gift__chip-text', el),
        chipIconEl: $('.gift__chip-icon', el)
      };
    }).filter(Boolean);

    gifts.forEach((g) => g.el.addEventListener('click', () => onGiftClick(g)));
  }

  function shortCountdown(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function dateLabel(g) {
    return `${g.cfg.dia} de ${MESES[g.cfg.mes - 1]}`;
  }

  /** Actualiza el contador / estado que aparece bajo cada regalo. */
  function updateChip(g, now) {
    let mode;
    let text;
    if (!g.unlocked) { mode = 'locked'; text = shortCountdown(g.unlockAt - now); }
    else if (state.opened.has(g.index)) { mode = 'opened'; text = 'Ver de nuevo'; }
    else { mode = 'ready'; text = '¡Ábreme!'; }

    if (mode !== g.chipMode) {
      g.chipMode = mode;
      g.chipIconEl.innerHTML = mode === 'locked' ? ICON_LOCK : mode === 'opened' ? ICON_HEART : ICON_SPARK;
      g.el.classList.toggle('is-opened', mode === 'opened');
      g.el.setAttribute('aria-label', mode === 'locked'
        ? `Regalo especial ${g.index + 1}, bloqueado. Se abrirá el ${dateLabel(g)}.`
        : `Regalo especial ${g.index + 1}, disponible. Toca para abrirlo.`);
    }
    if (text !== g.chipText) {
      g.chipText = text;
      g.chipTextEl.textContent = text;
    }
  }

  function applyGiftState(g, animate) {
    const el = g.el;
    if (!g.unlocked) {
      el.classList.add('is-locked');
      el.classList.remove('is-unlocked');
      return;
    }
    if (!animate) {
      el.classList.remove('is-locked');
      el.classList.add('is-unlocked');
      return;
    }
    // ¡Llegó el día mientras la página estaba abierta!
    el.classList.add('is-unlocking');
    spawnBurst(el, 'unlock');
    toast(`🎁 ¡El regalo ${g.index + 1} ya se puede abrir!`);
    setTimeout(() => {
      el.classList.remove('is-unlocking', 'is-locked');
      el.classList.add('is-unlocked');
    }, REDUCED_MOTION ? 100 : 1500);
  }

  /** Se ejecuta cada segundo: comprueba fechas y actualiza contadores. */
  function tick() {
    const now = Clock.now();
    gifts.forEach((g) => {
      const unlocked = now >= g.unlockAt;
      if (unlocked !== g.unlocked) {
        g.unlocked = unlocked;
        applyGiftState(g, !firstTick && unlocked);
      }
      updateChip(g, now);
    });

    if (state.lockedGift) {
      if (state.lockedGift.unlocked) closeLocked();
      else updateLockedCountdown(now);
    }

    updateHint();
    firstTick = false;
  }

  function updateHint() {
    const hint = $('#hint');
    const ready = gifts.find((g) => g.unlocked && !state.opened.has(g.index));
    const next = gifts.find((g) => !g.unlocked);
    let text;

    if (ready) {
      text = '🎁 Hay un regalo esperándote… tócalo';
    } else if (next && !gifts.some((g) => g.unlocked)) {
      const days = gifts.map((g) => g.cfg.dia);
      const list = days.length > 1 ? `${days.slice(0, -1).join(', ')} y ${days[days.length - 1]}` : `${days[0]}`;
      text = `Los regalos brillantes se abrirán el ${list} de ${MESES[gifts[0].cfg.mes - 1]} ✨`;
    } else if (next) {
      text = `Tu próxima sorpresa se abrirá el ${dateLabel(next)} ✨`;
    } else {
      text = 'Gracias por abrir cada sorpresa ♥';
    }
    if (hint.textContent !== text) hint.textContent = text;
  }

  function onGiftClick(g) {
    if (!state.started || state.busy) return;
    if (!g.unlocked) {
      shake(g.el);
      showLocked(g);
      return;
    }
    openGift(g);
  }

  function shake(el) {
    el.classList.remove('is-shaking');
    void el.offsetWidth; // reinicia la animación
    el.classList.add('is-shaking');
    setTimeout(() => el.classList.remove('is-shaking'), 650);
  }

  /** Animación de apertura → ventana con la foto y la canción. */
  function openGift(g) {
    state.busy = true;
    state.current = g;

    primeGiftSong(g.cfg.cancion);  // prepara el audio dentro del clic (requisito de iOS)
    duckBackground();              // baja la música ambiental

    g.el.classList.remove('is-closing');
    g.el.classList.add('is-opening');
    setTimeout(() => spawnBurst(g.el, 'open'), REDUCED_MOTION ? 0 : 450);
    setTimeout(() => showGiftModal(g), REDUCED_MOTION ? 250 : 1350);
  }


  /* ===========================================================================
     8. AUDIO
     =========================================================================== */

  /** Canal de audio con volumen independiente y fundidos suaves. */
  class AudioChannel {
    constructor(el, volume) {
      this.el = el;
      this.volume = volume;
      this.gain = 1;
      this.raf = 0;
      this.token = 0;
      this.apply();
    }

    apply() { this.el.volume = clamp(this.volume * this.gain, 0, 1); }

    setVolume(v) { this.volume = v; this.apply(); }

    fade(to, ms) {
      cancelAnimationFrame(this.raf);
      const from = this.gain;
      const t0 = performance.now();
      return new Promise((resolve) => {
        if (ms <= 0) { this.gain = to; this.apply(); resolve(); return; }
        const step = (now) => {
          const k = clamp((now - t0) / ms, 0, 1);
          this.gain = from + (to - from) * (k * k * (3 - 2 * k));
          this.apply();
          if (k < 1) this.raf = requestAnimationFrame(step);
          else resolve();
        };
        this.raf = requestAnimationFrame(step);
      });
    }

    /** Reproduce con fundido de entrada. Devuelve el error si falla (o null). */
    async play(fadeMs = 800) {
      const token = ++this.token;
      cancelAnimationFrame(this.raf);
      this.gain = fadeMs ? 0 : 1;
      this.apply();
      try {
        await this.el.play();
      } catch (err) {
        if (token === this.token) { this.gain = 1; this.apply(); }
        return err;
      }
      if (token === this.token && fadeMs) this.fade(1, fadeMs);
      return null;
    }

    /** Detiene con fundido de salida; opcionalmente vuelve al inicio. */
    async stop({ fadeMs = 500, reset = false } = {}) {
      const token = ++this.token;
      if (fadeMs && !this.el.paused) await this.fade(0, fadeMs);
      if (token !== this.token) return;
      this.el.pause();
      if (reset) { try { this.el.currentTime = 0; } catch (e) { /* sin metadatos */ } }
      this.gain = 1;
      this.apply();
    }
  }

  const bgAudio = $('#bg-audio');
  const giftAudio = $('#gift-audio');
  const bg = new AudioChannel(bgAudio, store.get('volumen-ambiental', CONFIG.VOLUMEN_AMBIENTAL));
  const song = new AudioChannel(giftAudio, store.get('volumen-regalos', CONFIG.VOLUMEN_REGALOS));
  let bgMissingNotified = false;
  let songMissing = false;
  let seeking = false;

  // ---- Música ambiental ----
  function updateMusicUI() {
    const on = state.bgUserOn;
    const control = $('#music-control');
    const btn = $('#bg-toggle');
    control.classList.toggle('is-playing', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Pausar música navideña' : 'Reproducir música navideña');
  }

  async function startBackground(fadeMs = 1500) {
    state.bgUserOn = true;
    updateMusicUI();
    const err = await bg.play(fadeMs);
    if (err) handleBgError(err);
  }

  function handleBgError(err) {
    if (err && err.name === 'AbortError') return;
    if (err && err.name === 'NotAllowedError') {
      // El navegador exige otra interacción: se reintenta con el siguiente toque
      document.addEventListener('pointerdown', () => {
        if (state.bgUserOn && bgAudio.paused && !state.current) startBackground(1200);
      }, { once: true });
      return;
    }
    state.bgUserOn = false;
    updateMusicUI();
    if (!bgMissingNotified) {
      bgMissingNotified = true;
      toast(`🎵 Agrega tu música navideña en <code>${CONFIG.MUSICA_AMBIENTAL}</code>`, 6000);
    }
  }

  function toggleBackground() {
    if (state.bgUserOn) {
      state.bgUserOn = false;
      updateMusicUI();
      bg.stop({ fadeMs: 600 });
    } else {
      startBackground(900);
    }
  }

  /** Pausa la música ambiental mientras suena la canción de un regalo. */
  function duckBackground() {
    if (!bgAudio.paused) bg.stop({ fadeMs: 700 });
  }

  /** Reanuda la música ambiental al cerrar la sorpresa (si el usuario la tenía activa). */
  function restoreBackground() {
    if (!state.bgUserOn) return;
    setTimeout(() => {
      if (state.bgUserOn && !state.current) {
        bg.play(1600).then((err) => { if (err) handleBgError(err); });
      }
    }, 450);
  }

  // ---- Canción de cada regalo ----
  function showSongStatus(html) {
    const status = $('#gift-status');
    status.innerHTML = html;
    status.hidden = false;
  }
  function hideSongStatus() { $('#gift-status').hidden = true; }

  function songMissingMessage() {
    const path = state.current ? state.current.cfg.cancion : '';
    return `🎵 Aún no hay canción. Colócala en <code>${path}</code>`;
  }

  giftAudio.addEventListener('error', () => {
    if (!state.current || !giftAudio.getAttribute('src')) return;
    songMissing = true;
    $('#gift-play').disabled = true;
    showSongStatus(songMissingMessage());
  });

  /** Se llama dentro del clic: carga la canción y la "desbloquea" en silencio. */
  function primeGiftSong(src) {
    songMissing = false;
    hideSongStatus();
    $('#gift-play').disabled = false;
    song.token++;                // cancela cualquier fundido pendiente
    giftAudio.pause();
    giftAudio.src = src;         // siempre se recarga → empieza desde el principio
    giftAudio.muted = true;
    const p = giftAudio.play();
    if (p && p.catch) p.catch(() => {});
  }

  /** Inicia la canción del regalo desde el principio cuando aparece la foto. */
  async function playGiftSong(g) {
    try { giftAudio.currentTime = 0; } catch (e) { /* aún sin metadatos */ }
    giftAudio.muted = false;
    if (songMissing) return;
    const err = await song.play(600);
    if (!err || state.current !== g) return;
    if (err.name === 'NotAllowedError') {
      showSongStatus('Toca ▶ para escuchar tu canción');
    } else if (err.name !== 'AbortError') {
      songMissing = true;
      $('#gift-play').disabled = true;
      showSongStatus(songMissingMessage());
    }
  }

  /** Detiene por completo la canción del regalo. */
  function stopGiftSong() {
    song.stop({ fadeMs: 250, reset: true });
  }

  function renderProgress() {
    const d = giftAudio.duration;
    const t = giftAudio.currentTime;
    const fraction = isFinite(d) && d > 0 ? t / d : 0;
    $('#gift-time').textContent = formatTime(t);
    $('#gift-duration').textContent = formatTime(d);
    const seek = $('#gift-seek');
    seek.value = Math.round(fraction * 1000);
    setRangeFill(seek, fraction);
  }

  function setupAudioControls() {
    bgAudio.src = CONFIG.MUSICA_AMBIENTAL;

    // Música ambiental
    $('#bg-toggle').addEventListener('click', toggleBackground);
    const bgVol = $('#bg-volume');
    bgVol.value = bg.volume;
    setRangeFill(bgVol, bg.volume);
    bgVol.addEventListener('input', () => {
      const v = Number(bgVol.value);
      bg.setVolume(v);
      setRangeFill(bgVol, v);
      store.set('volumen-ambiental', v);
    });

    // Reproductor del regalo
    const player = $('#gift-player');
    giftAudio.addEventListener('play', () => { if (!giftAudio.muted) player.classList.add('is-playing'); });
    giftAudio.addEventListener('playing', () => { if (!giftAudio.muted) player.classList.add('is-playing'); });
    giftAudio.addEventListener('volumechange', () => {
      player.classList.toggle('is-playing', !giftAudio.paused && !giftAudio.muted);
    });
    giftAudio.addEventListener('pause', () => player.classList.remove('is-playing'));
    giftAudio.addEventListener('timeupdate', () => { if (!seeking) renderProgress(); });
    giftAudio.addEventListener('loadedmetadata', renderProgress);
    giftAudio.addEventListener('durationchange', renderProgress);
    giftAudio.addEventListener('playing', hideSongStatus);

    const playBtn = $('#gift-play');
    playBtn.addEventListener('click', () => {
      if (songMissing) return;
      if (giftAudio.paused) {
        giftAudio.muted = false;
        hideSongStatus();
        song.play(300).then((err) => {
          if (err && err.name !== 'AbortError') { songMissing = true; showSongStatus(songMissingMessage()); }
        });
        playBtn.setAttribute('aria-label', 'Pausar canción');
      } else {
        song.stop({ fadeMs: 200 });
        playBtn.setAttribute('aria-label', 'Reanudar canción');
      }
    });

    const seek = $('#gift-seek');
    seek.addEventListener('input', () => {
      seeking = true;
      const fraction = seek.value / 1000;
      setRangeFill(seek, fraction);
      if (isFinite(giftAudio.duration)) $('#gift-time').textContent = formatTime(fraction * giftAudio.duration);
    });
    seek.addEventListener('change', () => {
      if (isFinite(giftAudio.duration)) giftAudio.currentTime = (seek.value / 1000) * giftAudio.duration;
      seeking = false;
    });

    const songVol = $('#gift-volume');
    songVol.value = song.volume;
    setRangeFill(songVol, song.volume);
    songVol.addEventListener('input', () => {
      const v = Number(songVol.value);
      song.setVolume(v);
      setRangeFill(songVol, v);
      store.set('volumen-regalos', v);
    });
  }


  /* ===========================================================================
     9. VENTANAS EMERGENTES
     =========================================================================== */
  const giftModal = $('#gift-modal');
  const lockedModal = $('#locked-modal');

  function openModal(modal) {
    clearTimeout(modal._hideTimer);
    modal.hidden = false;
    void modal.offsetWidth; // permite que la transición se ejecute
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeModal(modal) {
    modal.classList.remove('is-open');
    clearTimeout(modal._hideTimer);
    modal._hideTimer = setTimeout(() => {
      modal.hidden = true;
      if (!$('.modal.is-open')) document.body.classList.remove('modal-open');
    }, 480);
  }

  /** Carga la fotografía con su transición (o un marcador si aún no existe). */
  function loadPhoto(cfg) {
    const figure = $('#gift-photo');
    const frame = $('#gift-frame');
    figure.classList.remove('is-revealed', 'is-missing');
    $('#gift-img-path').textContent = cfg.foto;

    const reveal = () => {
      void figure.offsetWidth;
      figure.classList.add('is-revealed');
    };

    // Se crea una imagen nueva cada vez para que la animación se repita siempre
    const img = new Image();
    img.className = 'photo__img';
    img.alt = cfg.titulo;
    img.decoding = 'async';
    img.onload = reveal;
    img.onerror = () => { figure.classList.add('is-missing'); reveal(); };
    frame.replaceChild(img, $('.photo__img', frame));
    img.src = cfg.foto;
  }

  function showGiftModal(g) {
    const { cfg, index } = g;
    $('#gift-eyebrow').textContent = `Regalo ${index + 1} · ${cfg.etiqueta}`;
    $('#gift-title').textContent = cfg.titulo;
    $('#gift-message').textContent = cfg.mensaje;
    $('#gift-song').textContent = cfg.nombreCancion || 'Nuestra canción';
    $('#gift-play').setAttribute('aria-label', 'Pausar canción');

    const link = $('#gift-link');
    if (cfg.enlace) {
      link.href = cfg.enlace;
      $('#gift-link-text').textContent = cfg.textoEnlace || 'Ver sorpresa especial';
      link.hidden = false;
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }

    renderProgress();

    loadPhoto(cfg);
    openModal(giftModal);
    setTimeout(() => $('.modal__close', giftModal).focus({ preventScroll: true }), 120);

    startHearts();
    playGiftSong(g);

    state.opened.add(index);
    store.set(OPENED_KEY, [...state.opened]);
  }

  function closeGift() {
    const g = state.current;
    if (!g || !giftModal.classList.contains('is-open')) return;

    stopHearts();
    stopGiftSong();          // la canción se detiene por completo
    closeModal(giftModal);

    setTimeout(() => {       // la tapa vuelve a su sitio
      g.el.classList.remove('is-opening');
      g.el.classList.add('is-closing');
      setTimeout(() => g.el.classList.remove('is-closing'), 900);
    }, 250);

    state.current = null;
    state.busy = false;
    restoreBackground();
    updateChip(g, Clock.now());
    updateHint();
    g.el.focus({ preventScroll: true });
  }

  function updateLockedCountdown(now) {
    const g = state.lockedGift;
    if (!g) return;
    const total = Math.max(0, Math.floor((g.unlockAt - now) / 1000));
    $('#cd-d').textContent = pad(Math.floor(total / 86400));
    $('#cd-h').textContent = pad(Math.floor((total % 86400) / 3600));
    $('#cd-m').textContent = pad(Math.floor((total % 3600) / 60));
    $('#cd-s').textContent = pad(total % 60);
  }

  function showLocked(g) {
    state.lockedGift = g;
    $('#locked-eyebrow').textContent = `Regalo ${g.index + 1} · ${g.cfg.etiqueta}`;
    let dateText;
    try {
      dateText = g.unlockAt.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) {
      dateText = `${dateLabel(g)} de ${CONFIG.ANIO}`;
    }
    $('#locked-date').textContent = dateText;
    $('#locked-quote').textContent = pick(Math.random, CONFIG.FRASES_ESPERA);
    updateLockedCountdown(Clock.now());
    openModal(lockedModal);
    setTimeout(() => $('.btn', lockedModal).focus({ preventScroll: true }), 120);
  }

  function closeLocked() {
    const g = state.lockedGift;
    if (!g) return;
    state.lockedGift = null;
    closeModal(lockedModal);
    g.el.focus({ preventScroll: true });
  }

  function setupModals() {
    $$('[data-close]', giftModal).forEach((b) => b.addEventListener('click', closeGift));
    $$('[data-close]', lockedModal).forEach((b) => b.addEventListener('click', closeLocked));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (giftModal.classList.contains('is-open')) closeGift();
      else if (lockedModal.classList.contains('is-open')) closeLocked();
    });
  }

  let toastTimer;
  function toast(html, ms = 4200) {
    const t = $('#toast');
    t.innerHTML = html;
    t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-visible'), ms);
  }


  /* ===========================================================================
     10. EFECTOS — partículas y corazones
     =========================================================================== */
  const fxLayer = $('#fx-layer');

  /** Explosión de destellos desde un elemento (regalo o estrella). */
  function spawnBurst(target, kind = 'open') {
    if (REDUCED_MOTION || !target) return;
    const rect = target.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * (kind === 'star' ? 0.5 : 0.25);
    const count = kind === 'star' ? 26 : 34;
    const chars = kind === 'open' ? ['✦', '✧', '♥', '•', '★', '❤'] : ['✦', '✧', '•', '★'];
    const colors = ['#fff1c4', '#f3c969', '#ff6b7d', '#ffffff', '#ffd1dc'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 120;
      const p = make('span', 'fx-p',
        `left:${cx | 0}px;top:${cy | 0}px;color:${pick(Math.random, colors)};` +
        `font-size:${(8 + Math.random() * 16) | 0}px;--dx:${(Math.cos(angle) * dist) | 0}px;` +
        `--dy:${(Math.sin(angle) * dist - 40) | 0}px;--rot:${(Math.random() * 360 - 180) | 0}deg;` +
        `--dur:${f2(0.9 + Math.random() * 0.8)}s`);
      p.textContent = pick(Math.random, chars);
      p.addEventListener('animationend', () => p.remove());
      fxLayer.appendChild(p);
    }
  }

  const HEART_COLORS = ['#ff4d6d', '#ff8fab', '#ffd1dc', '#f3c969', '#fff1c4', '#e5383b'];

  function spawnHeart(container, burst) {
    const h = make('span', burst ? 'heart heart--burst' : 'heart');
    h.textContent = pick(Math.random, ['♥', '♥', '❤', '✦', '✧']);
    const size = burst ? 14 + Math.random() * 22 : 12 + Math.random() * 20;
    let css = `font-size:${size | 0}px;color:${pick(Math.random, HEART_COLORS)};--rot:${(Math.random() * 60 - 30) | 0}deg;`;
    if (burst) {
      const a = Math.random() * Math.PI * 2;
      const d = 120 + Math.random() * 220;
      css += `--tx:${(Math.cos(a) * d) | 0}px;--ty:${(Math.sin(a) * d) | 0}px;--dur:${f2(1.2 + Math.random() * 0.8)}s`;
    } else {
      css += `left:${f2(Math.random() * 100)}%;--dx:${(Math.random() * 140 - 70) | 0}px;--dur:${f2(4.5 + Math.random() * 4)}s`;
    }
    h.style.cssText = css;
    h.addEventListener('animationend', () => h.remove());
    container.appendChild(h);
  }

  function startHearts() {
    const fx = $('#gift-fx');
    fx.innerHTML = '';
    if (REDUCED_MOTION) return;
    for (let i = 0; i < 26; i++) spawnHeart(fx, true);
    clearInterval(state.heartTimer);
    state.heartTimer = setInterval(() => { if (!document.hidden) spawnHeart(fx, false); }, 420);
  }

  function stopHearts() {
    clearInterval(state.heartTimer);
    state.heartTimer = null;
    setTimeout(() => { if (!state.heartTimer) $('#gift-fx').innerHTML = ''; }, 500);
  }


  /* ===========================================================================
     11. INICIO DE LA EXPERIENCIA
     =========================================================================== */
  function startExperience() {
    if (state.started) return;
    state.started = true;
    $('#intro').classList.add('is-hidden');
    document.body.classList.add('is-started');
    startBackground(2500);               // la música empieza tras el primer clic
    setTimeout(lightUpTree, REDUCED_MOTION ? 0 : 700);
  }

  function init() {
    $('#year').textContent = CONFIG.ANIO;

    buildSky();
    buildTree();
    buildGlitter();
    buildGiftMarkup();
    initGifts();
    setupAudioControls();
    setupModals();
    updateMusicUI();

    tick();
    setInterval(tick, 1000);

    startSnow();
    startLightFlashes();

    $('#intro-start').addEventListener('click', startExperience);

    if (Clock.simulated) {
      const badge = make('div', 'test-badge');
      badge.textContent = `🧪 Fecha simulada: ${Clock.now().toLocaleString('es-ES')}`;
      document.body.appendChild(badge);
    }
  }

  init();
})();
