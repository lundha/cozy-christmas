import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const PLUGIN = 'cozy-christmas'
const SCENE = 'hearth'
const STEP = 5
const TILE = 1400

const percent = atom({ plugin: 'cozy-christmas', key: 'percent' } as const, 0)

const { theme } = makeColors({
  label: 'Cozy Christmas',
  only: 'dark',
  roles: { accent: '#d9a441', danger: '#c8423a', success: '#3f8f5a', warning: '#d08a1e', pro: '#8d7cc4' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f1829',
        'surface-1': '#142036',
        'surface-2': '#18263f',
        'surface-3': '#1b2a45',
        'text-primary': '#f6ecd9',
        'text-secondary': '#d5c8b2',
        'text-muted': '#aca392',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE, glass: { blur: 8, tint: '#0c1424', opacity: 0.5 } },
}

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t

const SNOW_FROM = 20

/** How strong the snow is, 0 to 1: 0 up to the fill where snow starts, 1 at a full context. */
const storm = (fill: number) => Math.min(1, Math.max(0, (fill - SNOW_FROM) / (100 - SNOW_FROM)))

/** The name of the weather at a context fill of 0 to 100 percent. */
export const weather = (fill: number): string => {
  if (fill < SNOW_FROM) return 'clear night'
  if (fill < 40) return 'light snow'
  if (fill < 60) return 'steady snow'
  if (fill < 80) return 'heavy snow'

  return 'blizzard'
}

type Layer = { id: string; seed: number; few: number; many: number; small: number; large: number; slow: number; fast: number; opacity: number }

const LAYERS: Layer[] = [
  { id: 'far', seed: 11, few: 70, many: 420, small: 1.2, large: 2, slow: 30, fast: 10, opacity: 0.6 },
  { id: 'mid', seed: 23, few: 45, many: 260, small: 2, large: 3.2, slow: 21, fast: 7, opacity: 0.8 },
  { id: 'near', seed: 37, few: 20, many: 120, small: 3.2, large: 5, slow: 14, fast: 5, opacity: 0.95 },
]

// Each layer is one tile of flakes drawn three times in a column. The column
// moves down by one tile per loop, so the loop has no visible seam.
const snowLayer = (layer: Layer, t: number, angle: number) => {
  const next = random(layer.seed)
  const count = Math.round(mix(layer.few, layer.many, t))
  const seconds = mix(layer.slow, layer.fast, t).toFixed(1)
  let flakes = ''

  for (let i = 0; i < count; i += 1) {
    const x = Math.round(mix(-150, 1750, next()))
    const y = Math.round(next() * TILE)
    const r = mix(layer.small, layer.large, next()).toFixed(1)
    flakes += `<circle cx="${x}" cy="${y}" r="${r}"/>`
  }

  return (
    `<g transform="rotate(${angle} 800 450)"><g class="s" style="animation-duration:${seconds}s">` +
    `<g id="${layer.id}" fill="#fff" opacity="${layer.opacity}">${flakes}</g>` +
    `<use href="#${layer.id}" y="-${TILE}"/><use href="#${layer.id}" y="-${TILE * 2}"/></g></g>`
  )
}

const stars = (opacity: number) => {
  const next = random(5)
  let out = ''

  for (let i = 0; i < 40; i += 1) {
    out += `<circle cx="${Math.round(next() * 1600)}" cy="${Math.round(next() * 520)}" r="${mix(0.8, 1.7, next()).toFixed(1)}"/>`
  }

  return `<g fill="#fff" opacity="${opacity.toFixed(2)}">${out}</g>`
}

const pine = (x: number, y: number, s: number) => {
  const p = (dx: number, dy: number) => `${Math.round(x + dx * s)},${Math.round(y + dy * s)}`

  return (
    `<polygon points="${p(0, -150)} ${p(-34, -80)} ${p(34, -80)}" fill="#163a29"/>` +
    `<polygon points="${p(0, -115)} ${p(-46, -40)} ${p(46, -40)}" fill="#12301f"/>` +
    `<polygon points="${p(0, -75)} ${p(-58, 0)} ${p(58, 0)}" fill="#0f2a1b"/>` +
    `<polygon points="${p(0, -150)} ${p(-15, -118)} ${p(15, -118)}" fill="#dfe8f5"/>`
  )
}

const LIGHTS = ['#ff5a4d', '#ffd54f', '#6fe08a', '#6fb7ff']

const lights = (points: [number, number][], r: number) =>
  points
    .map(
      ([x, y], i) =>
        `<circle class="tw" cx="${x}" cy="${y}" r="${r}" fill="${LIGHTS[i % LIGHTS.length]}" style="animation-delay:-${((i * 1.3) % 4).toFixed(1)}s"/>`,
    )
    .join('')

const STYLE =
  '<style>' +
  '.s{animation:fall linear infinite}' +
  `@keyframes fall{to{transform:translateY(${TILE}px)}}` +
  '.fl{transform-box:fill-box;transform-origin:50% 100%;animation:flick 2.6s ease-in-out infinite alternate}' +
  '.f2{animation-duration:1.9s}.f3{animation-duration:3.1s}' +
  '@keyframes flick{from{transform:scale(1,1) skewX(0deg)}to{transform:scale(.94,1.1) skewX(-3deg)}}' +
  '.gl{animation:glow 3.4s ease-in-out infinite alternate}' +
  '@keyframes glow{from{opacity:.55}to{opacity:.9}}' +
  '.tw{animation:tw 4s ease-in-out infinite alternate}' +
  '@keyframes tw{from{opacity:.45}to{opacity:1}}' +
  '.sp{animation:rise 6s ease-out infinite}' +
  '@keyframes rise{from{transform:translate(0px,0px);opacity:.9}to{transform:translate(16px,-150px);opacity:0}}' +
  '@media (prefers-reduced-motion:reduce){.s,.fl,.gl,.tw,.sp{animation:none}}' +
  '</style>'

const DEFS =
  '<defs>' +
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d1f"/><stop offset=".6" stop-color="#14244a"/><stop offset="1" stop-color="#2a3d68"/></linearGradient>' +
  '<radialGradient id="warm"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="moon"><stop offset="0" stop-color="#f4ecd0" stop-opacity=".5"/><stop offset="1" stop-color="#f4ecd0" stop-opacity="0"/></radialGradient>' +
  '</defs>'

const PINES = pine(120, 705, 1) + pine(215, 695, 0.7) + pine(700, 708, 0.9) + pine(790, 698, 0.6) + pine(1010, 702, 0.8) + pine(1110, 694, 1.1)

const TREE =
  '<circle class="gl" cx="440" cy="660" r="250" fill="url(#warm)" opacity=".2"/>' +
  '<rect x="428" y="808" width="24" height="42" fill="#4a2e1a"/>' +
  '<polygon points="440,620 300,820 580,820" fill="#17492c"/>' +
  '<polygon points="440,540 325,710 555,710" fill="#1a5231"/>' +
  '<polygon points="440,470 350,610 530,610" fill="#1c5a36"/>' +
  '<g fill="none" stroke="#e8c558" stroke-width="3" opacity=".75"><path d="M372 600Q440 640 512 596"/><path d="M350 700Q440 748 535 694"/><path d="M325 805Q440 850 560 798"/></g>' +
  '<g><circle cx="410" cy="575" r="7" fill="#c62828"/><circle cx="470" cy="590" r="7" fill="#e8c558"/><circle cx="385" cy="675" r="8" fill="#e8c558"/><circle cx="450" cy="690" r="8" fill="#c62828"/><circle cx="510" cy="668" r="7" fill="#4f8fd6"/><circle cx="360" cy="785" r="8" fill="#4f8fd6"/><circle cx="430" cy="770" r="8" fill="#e8c558"/><circle cx="500" cy="790" r="8" fill="#c62828"/></g>' +
  lights([[395, 612], [440, 620], [488, 611], [372, 713], [440, 722], [510, 711], [350, 815], [405, 826], [475, 826], [535, 812], [425, 530], [458, 548]], 4) +
  '<path class="tw" d="M440 438l7 15 16 2-12 11 3 17-14-9-14 9 3-17-12-11 16-2z" fill="#ffd54f"/>' +
  '<rect x="560" y="800" width="62" height="50" rx="3" fill="#b3261e"/><rect x="586" y="800" width="10" height="50" fill="#e8c558"/><rect x="560" y="820" width="62" height="8" fill="#e8c558"/>' +
  '<rect x="282" y="812" width="50" height="38" rx="3" fill="#2e7d4f"/><rect x="303" y="812" width="8" height="38" fill="#f4f1ea"/>' +
  '<rect x="628" y="820" width="38" height="30" rx="3" fill="#d9a441"/><rect x="643" y="820" width="7" height="30" fill="#b3261e"/>'

const STOCKING = '<path d="M0 0h28v44q14 10 22 18q8 12-4 20q-12 6-28-6q-18-12-18-28z"/><rect x="-3" y="-4" width="34" height="14" rx="5" fill="#f4f1ea"/>'

const candle = (x: number) =>
  `<circle class="gl" cx="${x}" cy="498" r="30" fill="url(#warm)" opacity=".5"/>` +
  `<rect x="${x - 7}" y="510" width="14" height="42" rx="2" fill="#efe3c8"/>` +
  `<ellipse class="fl f2" cx="${x}" cy="499" rx="5" ry="10" fill="#ffcf5a"/>`

const HEARTH =
  '<ellipse class="gl" cx="1380" cy="874" rx="420" ry="46" fill="url(#warm)" opacity=".5"/>' +
  '<path d="M1380 0V392" stroke="#b3261e" stroke-width="6"/>' +
  '<circle cx="1380" cy="440" r="52" fill="none" stroke="#1e5b35" stroke-width="24"/>' +
  '<circle cx="1380" cy="440" r="52" fill="none" stroke="#2f7d4a" stroke-width="10" stroke-dasharray="5 9"/>' +
  '<g fill="#d32f2f"><circle cx="1340" cy="412" r="5"/><circle cx="1424" cy="420" r="5"/><circle cx="1352" cy="478" r="5"/><circle cx="1414" cy="476" r="5"/></g>' +
  '<path d="M1380 392l-22-12v24zM1380 392l22-12v24zM1376 392l-8 30h8zM1384 392l8 30h-8z" fill="#c62828"/>' +
  '<rect x="1200" y="578" width="360" height="272" rx="6" fill="#5d4f49"/>' +
  '<path d="M1200 622H1560M1200 668H1560M1200 714H1560M1200 760H1560M1200 806H1560M1232 578V622M1228 668V714M1236 760V806M1530 622V668M1526 714V760M1534 806V850M1300 578V622M1460 578V622M1380 578V622" stroke="#4a3e39" stroke-width="3"/>' +
  '<path d="M1265 850V710Q1265 650 1380 650Q1495 650 1495 710V850Z" fill="#120a08"/>' +
  '<ellipse class="gl" cx="1380" cy="790" rx="112" ry="92" fill="url(#warm)"/>' +
  '<rect x="1300" y="826" width="160" height="20" rx="10" fill="#3b2314" transform="rotate(-6 1380 836)"/>' +
  '<path class="fl" d="M1380 838C1320 838 1300 790 1330 750C1338 772 1350 770 1352 752C1356 715 1376 700 1384 672C1392 706 1420 722 1422 756C1430 748 1434 738 1432 728C1462 768 1458 838 1380 838Z" fill="#e8591a"/>' +
  '<path class="fl f2" d="M1380 838C1338 838 1326 800 1348 772C1354 786 1362 784 1366 770C1370 746 1380 734 1384 716C1392 742 1408 754 1408 780C1414 776 1416 770 1416 764C1434 796 1424 838 1380 838Z" fill="#f9a11b"/>' +
  '<path class="fl f3" d="M1380 838C1356 838 1350 814 1362 796C1368 806 1372 800 1374 790C1378 776 1382 770 1384 760C1390 778 1400 786 1400 804C1406 822 1398 838 1380 838Z" fill="#ffe08a"/>' +
  '<g fill="#ffc266"><circle class="sp" cx="1350" cy="770" r="2.5" opacity=".6"/><circle class="sp" cx="1392" cy="750" r="2" opacity=".6" style="animation-delay:-2s"/><circle class="sp" cx="1410" cy="776" r="2.5" opacity=".6" style="animation-delay:-4s"/></g>' +
  '<rect x="1296" y="830" width="168" height="20" rx="10" fill="#4a2c19" transform="rotate(5 1380 840)"/>' +
  '<rect x="1178" y="850" width="404" height="16" rx="3" fill="#4a3d38"/>' +
  `<g fill="#c62828" transform="translate(1208 592)">${STOCKING}</g>` +
  `<g fill="#2e7d4f" transform="translate(1552 592) scale(-1 1)">${STOCKING}</g>` +
  '<rect x="1175" y="552" width="410" height="28" rx="5" fill="#6a4226"/><rect x="1175" y="552" width="410" height="6" rx="3" fill="#855634"/>' +
  '<path d="M1180 580Q1245 640 1310 588Q1380 640 1450 588Q1515 640 1580 580" fill="none" stroke="#1e5b35" stroke-width="18" stroke-linecap="round"/>' +
  '<path d="M1180 580Q1245 640 1310 588Q1380 640 1450 588Q1515 640 1580 580" fill="none" stroke="#2f7d4a" stroke-width="8" stroke-dasharray="3 10" stroke-linecap="round"/>' +
  lights([[1212, 603], [1245, 612], [1278, 607], [1345, 607], [1380, 614], [1415, 607], [1482, 607], [1515, 612], [1548, 603]], 5) +
  '<path d="M1310 588l-18-11v22zM1310 588l18-11v22zM1450 588l-18-11v22zM1450 588l18-11v22z" fill="#c62828"/>' +
  candle(1205) +
  candle(1555)

/** The whole scene as SVG markup, for a context fill of 0 to 100 percent. */
export const drawScene = (fill: number): string => {
  const t = storm(fill)
  const angle = Math.round(mix(3, 32, t))
  const drift = Math.round(30 * t)

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice">' +
    STYLE +
    DEFS +
    '<rect width="1600" height="900" fill="url(#sky)"/>' +
    stars(0.8 * (1 - t)) +
    `<g opacity="${mix(1, 0.2, t).toFixed(2)}"><circle cx="1510" cy="130" r="110" fill="url(#moon)"/><circle cx="1510" cy="130" r="38" fill="#f4ecd0"/></g>` +
    '<path d="M0 640Q200 560 420 610T860 590T1300 600T1600 570V900H0Z" fill="#2c406b"/>' +
    '<path d="M0 720Q260 650 520 700T1040 690T1600 680V900H0Z" fill="#8ea3c9"/>' +
    PINES +
    `<path d="M0 790Q300 750 640 780T1600 770V900H0Z" fill="#c3d0e6" transform="translate(0 -${drift})"/>` +
    (fill < SNOW_FROM ? '' : LAYERS.map(layer => snowLayer(layer, t, angle)).join('')) +
    `<rect width="1600" height="900" fill="#dfe8f5" opacity="${(0.28 * t).toFixed(2)}"/>` +
    '<rect y="842" width="1600" height="8" fill="#4a3020"/><rect y="850" width="1600" height="50" fill="#2a1a11"/>' +
    TREE +
    HEARTH +
    '</svg>'
  )
}

const DEFAULT_COLOR = 0x01000000
const CLEAR = -1
const FIRE = -2
const TICK_MS = 125
const TREE_GREEN = 0x1c5a36
const GARLAND_GREEN = 0x1e5b35
const FLAME_DIM = 0xf9a11b
const SNOW_WHITE = 0xffffff
const MAX_FLAKES = 2400

const PALETTE: Record<string, number> = {
  '.': CLEAR,
  F: FIRE,
  M: 0x855634,
  m: 0x6a4226,
  S: 0x6b5c55,
  s: 0x574a44,
  k: 0x1a0e0a,
  H: 0x4a3d38,
  L: 0x4a2c19,
  w: 0xefe3c8,
  y: 0xffcf5a,
  g: GARLAND_GREEN,
  R: 0xff5a4d,
  U: 0xffd54f,
  B: 0x6fb7ff,
  E: 0x6fe08a,
  r: 0xc62828,
  n: 0x2e7d4f,
  G: TREE_GREEN,
  o: 0xd32f2f,
  b: 0x4f8fd6,
  T: 0x4a2e1a,
  P: 0xb3261e,
  Q: 0xd9a441,
  Y: 0xffd54f,
  c: 0xf4ecd0,
  C: 0xd9cfae,
}

// Two sprite pixels make one terminal cell: the top half and the bottom half.
const TREE_ART = [
  '......Y......',
  '.....YYY.....',
  '......G......',
  '.....GGG.....',
  '....GGoGG....',
  '...GGGGGGG...',
  '....GGGGG....',
  '...GGbGGGG...',
  '..GGGGGGoGG..',
  '.GGGGGGGGGGG.',
  '...GGGGGGG...',
  '..GoGGGGGbGG.',
  '.GGGGGbGGGGG.',
  'GGGGGGGGGGGGG',
  '.....TTT.....',
  '.PP..TTT..QQ.',
]

const HEARTH_ART = [
  '.y..............y.',
  '.w..............w.',
  'MMMMMMMMMMMMMMMMMM',
  'mmmmmmmmmmmmmmmmmm',
  'gRgEgUgBgRgEgUgBgg',
  'SrrSsSSSSSSSsSnnSS',
  'SrrkkkkkkkkkkkknnS',
  'srrkFFFFFFFFFFknns',
  'SrrrFFFFFFFFFFnnnS',
  'SsSkFFFFFFFFFFkSsS',
  'SSSkFFFFFFFFFFkSSS',
  'sSSkFFFFFFFFFFkSSs',
  'SSSkFFFFFFFFFFkSSS',
  'SsSkLLLLLLLLLLkSsS',
  'HHHHHHHHHHHHHHHHHH',
  'HHHHHHHHHHHHHHHHHH',
]

const TREE_WIDTH = 13
const GAP = 2
const ART_WIDTH = TREE_WIDTH + GAP + 18
const ART_ROWS = 8
const ART_RIGHT_MARGIN = 3
const ART_BOTTOM_MARGIN = 10

const hash = (a: number, b: number, c: number) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)

  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const fireColor = (x: number, y: number, tick: number) => {
  const centre = 1 - Math.abs(x - 8.5) / 5.5
  const heat = centre * ((y - 6) / 6) + 0.35 * hash(x, y, tick >> 2) - 0.1

  if (heat > 0.75) return 0xffe08a
  if (heat > 0.5) return 0xf9a11b
  if (heat > 0.28) return 0xe8591a
  if (heat > 0.15) return 0x8a2a12

  return 0x1a0e0a
}

const artPixel = (x: number, y: number, tick: number): number => {
  if (x < TREE_WIDTH) {
    const color = PALETTE[TREE_ART[y]?.[x] ?? '.'] ?? CLEAR
    const isLit = color === TREE_GREEN && hash(x, y, tick >> 3) < 0.07

    return isLit ? 0xffd54f : color
  }

  const hx = x - TREE_WIDTH - GAP

  if (hx < 0) return CLEAR

  const code = HEARTH_ART[y]?.[hx] ?? '.'
  const color = PALETTE[code] ?? CLEAR

  if (color === FIRE) return fireColor(hx, y, tick)

  const isGarlandLight = y === 4 && code !== 'g'
  const isFlame = code === 'y'

  if ((isGarlandLight && ((tick >> 3) + hx) % 4 === 0) || (isFlame && hash(hx, 0, tick >> 2) < 0.3)) {
    return isFlame ? FLAME_DIM : GARLAND_GREEN
  }

  return color
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

// The cell buffer is 12 bytes per cell, so its length is always a multiple of 3 and needs no padding.
const toBase64 = (bytes: Uint8Array) => {
  const parts: string[] = []
  let chunk = ''

  for (let i = 0; i + 2 < bytes.length; i += 3) {
    const n = ((bytes[i] ?? 0) << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0)
    chunk += BASE64.charAt(n >> 18) + BASE64.charAt((n >> 12) & 63) + BASE64.charAt((n >> 6) & 63) + BASE64.charAt(n & 63)

    if (chunk.length >= 8192) {
      parts.push(chunk)
      chunk = ''
    }
  }

  return parts.join('') + chunk
}

const PILE_SIDE = 3
const SKY_ROWS = 5
const MOON_WIDTH = 6
const MOON_RIGHT_MARGIN = 4

const MOON_ART = ['.cccc.', 'cccccc', 'ccCccc', 'cccccC', 'cCcccc', '.cccc.']

/** The height of the snow pile in sprite pixels at a sprite column: it grows as the context fills. */
const pileHeight = (x: number, percent: number) => {
  const fromEdge = Math.min(x + PILE_SIDE, ART_WIDTH + PILE_SIDE - 1 - x)
  const waves = Math.sin(x * 0.7) * 0.8 + Math.sin(x * 0.23 + 1) * 0.8
  const height = Math.round(2 + (4 * Math.min(100, Math.max(0, percent))) / 100 + waves)

  return Math.max(1, Math.min(height, fromEdge + 1))
}

// The pile is in front of the tree and the fireplace, one cell row below them and up.
const scenePixel = (x: number, y: number, tick: number, percent: number) => {
  if (y >= (ART_ROWS + 1) * 2 - pileHeight(x, percent)) return SNOW_WHITE
  if (x < 0 || x >= ART_WIDTH || y >= ART_ROWS * 2) return CLEAR

  return artPixel(x, y, tick)
}

const cell = (words: Uint32Array, index: number, glyph: number, color: number, background: number) => {
  words[index * 3] = glyph
  words[index * 3 + 1] = color
  words[index * 3 + 2] = background
}

// One cell from two sprite pixels. A clear half keeps the background of the terminal.
const put = (words: Uint32Array, index: number, upper: number, lower: number) => {
  const isUpperClear = upper === CLEAR

  cell(words, index, isUpperClear ? 0x2584 : 0x2580, isUpperClear ? lower : upper, isUpperClear || lower === CLEAR ? DEFAULT_COLOR : lower)
}

type Flake = { x: number; y: number; speed: number; layer: number }

const FLAKES: Flake[] = Array.from({ length: MAX_FLAKES }, (_, i) => ({
  x: hash(i, 1, 7),
  y: hash(i, 2, 7),
  speed: 0.7 + 0.6 * hash(i, 3, 7),
  layer: i % 6 === 0 ? 2 : i % 2,
}))

const FLAKE_LOOK = [
  { glyph: 0x00b7, color: 0xc4cfde, slow: 1.5, fast: 6 },
  { glyph: 0x2022, color: 0xe9eff7, slow: 2.5, fast: 10 },
  { glyph: 0x002a, color: SNOW_WHITE, slow: 4, fast: 16 },
]

/** How far each snow layer has fallen, in rows. A layer adds its speed each tick, so a change of speed does not move the flakes. */
export type Fall = [number, number, number]

/** The fall after one more tick at a context fill of 0 to 100 percent. */
export const advance = (fall: Fall, fill: number): Fall => {
  const t = storm(fill)
  const step = (layer: number) => (fall[layer] ?? 0) + (mix(FLAKE_LOOK[layer]?.slow ?? 0, FLAKE_LOOK[layer]?.fast ?? 0, t) * TICK_MS) / 1000

  return [step(0), step(1), step(2)]
}

/** One frame of the terminal layer as packed `Raster` cells: snow, plus the tree, the fireplace and the moon when the window has room. `fill` sets the snow, `percent` the snow pile. */
export const terminalFrame = (columns: number, rows: number, fill: number, tick: number, fallen: Fall, percent: number): string => {
  const t = storm(fill)
  const seconds = (tick * TICK_MS) / 1000
  const words = new Uint32Array(columns * rows * 3)

  for (let i = 0; i < columns * rows; i += 1) {
    words[i * 3] = 0x20
    words[i * 3 + 1] = DEFAULT_COLOR
    words[i * 3 + 2] = DEFAULT_COLOR
  }

  const count = fill < SNOW_FROM ? 0 : Math.min(MAX_FLAKES, Math.round(columns * rows * mix(0.008, 0.09, t)))
  const wind = mix(0.1, 1.6, t)

  for (let i = 0; i < count; i += 1) {
    const flake = FLAKES[i]
    const look = flake && FLAKE_LOOK[flake.layer]

    if (!flake || !look) continue

    const fall = (flake.y * rows + (fallen[flake.layer] ?? 0) * flake.speed) % rows
    const sway = Math.sin(seconds * 0.8 + i) * 1.2 * (1 - t)
    const x = Math.floor((((flake.x * columns - fall * wind + sway) % columns) + columns) % columns)
    const at = (Math.floor(fall) * columns + x) * 3

    words[at] = look.glyph
    words[at + 1] = look.color
  }

  const left = columns - ART_WIDTH - ART_RIGHT_MARGIN
  const top = rows - ART_ROWS - ART_BOTTOM_MARGIN

  if (left >= 40 && top >= 2) {
    for (let row = 0; row <= ART_ROWS; row += 1) {
      for (let x = -PILE_SIDE; x < ART_WIDTH + PILE_SIDE; x += 1) {
        if (left + x >= columns) continue

        const upper = scenePixel(x, row * 2, tick, percent)
        const lower = scenePixel(x, row * 2 + 1, tick, percent)

        if (upper !== CLEAR || lower !== CLEAR) {
          put(words, (top + row) * columns + left + x, upper, lower)
        }
      }
    }
  }

  if (left >= 40 && top >= SKY_ROWS + 2) {
    for (let row = 0; row < MOON_ART.length / 2; row += 1) {
      for (let x = 0; x < MOON_WIDTH; x += 1) {
        const upper = PALETTE[MOON_ART[row * 2]?.[x] ?? '.'] ?? CLEAR
        const lower = PALETTE[MOON_ART[row * 2 + 1]?.[x] ?? '.'] ?? CLEAR

        if (upper !== CLEAR || lower !== CLEAR) {
          put(words, (1 + row) * columns + columns - MOON_WIDTH - MOON_RIGHT_MARGIN + x, upper, lower)
        }
      }
    }
  }

  return toBase64(new Uint8Array(words.buffer))
}

let isOn = false
let isBusy = false
let isInteractive = true
let fillNow = 0
let percentNow = 0
let tick = 0
let fallen: Fall = [0, 0, 0]
let size: { columns: number; rows: number } | null = null
let timer: { cancel: () => void } | null = null

const refresh = async ($: EngineInterface) => {
  const { context } = await $.session.usage()
  const fill = Math.round((context.percent ?? 0) / STEP) * STEP

  fillNow = fill
  percentNow = context.percent ?? 0

  if (fill !== (await read($, percent))) {
    await update($, percent, () => fill)
  }
}

// A blit that the surface denies means the layer is not shown now. The next draw of the layer sets the size again.
const paint = async ($: EngineInterface) => {
  tick += 1
  fallen = advance(fallen, fillNow)

  if (isBusy || size === null) return

  const sent = size
  const { columns, rows } = sent
  isBusy = true

  try {
    const cells = terminalFrame(columns, rows, fillNow, tick, fallen, percentNow)
    const result = await $.ui.blit({ requestId: 'site:underlay', key: 'snow', columns, rows, cells })

    // A resize while the blit was in transit set a new size: keep that one.
    if ('deny' in result && size === sent) {
      size = null
      $.ui.invalidate('ui.render')
    }
  } catch (error) {
    $.ui.log(`cozy-christmas: ${String(error)}`)
  } finally {
    isBusy = false
  }
}

const start = async ($: EngineInterface) => {
  timer?.cancel()
  timer = isInteractive ? $.clock.every(TICK_MS, () => void paint($)) : null
  await $.theme.set(LOOK)
  await refresh($).catch(() => undefined)
}

const stop = async ($: EngineInterface) => {
  timer?.cancel()
  timer = null
  size = null
  isBusy = false
  await $.theme.clear()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    isInteractive = e.isInteractive

    try {
      await $.command.register({ name: 'cozy', description: 'Turn the cozy Christmas scene on or off' })
      isOn = (await $.store.get('isOn')) !== false

      if (isOn) {
        await start($)
      }
    } catch (error) {
      $.ui.log(`cozy-christmas: ${String(error)}`)
    }

    $.ui.invalidate('ui.render')

    return next(e)
  })

  on('ui.render', { component: 'Underlay' }, ($, e, next) => {
    if (!isOn || e.surface !== 'terminal' || e.plugin !== PLUGIN) {
      return next(e)
    }

    const { Box, Raster } = $.ui.resolve(e)
    const columns = Math.min(512, Math.max(1, e.props.columns))
    const rows = Math.min(256, Math.max(1, e.props.rows))
    size = { columns, rows }

    return (
      <Box>
        <Raster key="snow" columns={columns} rows={rows} cells={terminalFrame(columns, rows, fillNow, tick, fallen, percentNow)} />
      </Box>
    )
  })

  on('command.run', { command: 'cozy' }, async $ => {
    const willBeOn = !isOn

    try {
      await $.store.set('isOn', willBeOn)
      isOn = willBeOn
      await (willBeOn ? start($) : stop($))
    } finally {
      $.ui.invalidate('ui.render')
    }

    return { text: isOn ? 'Cozy Christmas is on.' : 'Cozy Christmas is off. Type /cozy to turn it on again.' }
  })

  on('turn.complete', async ($, e, next) => {
    if (isOn) {
      await refresh($).catch(() => undefined)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const isMine = e.props.plugin === PLUGIN && e.props.scene === SCENE

    if (!isMine || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const fill = await read($, percent)

    return (
      <Svg
        source={drawScene(fill)}
        alt={`A fireplace with Christmas decorations and a lit tree in front of a snowy night: ${weather(fill)}`}
        isInteractive
      />
    )
  })
}
