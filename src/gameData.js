// --- Game balance & content -------------------------------------------------
// "Inspiration" is the currency. You click the canvas to earn it by hand, and
// generators produce it automatically per second. Each generator gets more
// expensive the more you own (classic idle-game exponential cost curve).

export const COST_GROWTH = 1.15 // each purchase costs 15% more than the last

// Auto-producers. baseCost = price of the first one, ips = inspiration/sec each.
export const GENERATORS = [
  { id: 'doodle',    name: 'Krabbel',        icon: '✏️', baseCost: 15,        ips: 0.2,    desc: 'Een snelle schets. Iedereen begint klein.' },
  { id: 'sketch',    name: 'Schetsboek',     icon: '📒', baseCost: 100,       ips: 1,      desc: 'Een trouwe stroom aan ideeën.' },
  { id: 'painter',   name: 'Schilder',       icon: '🖌️', baseCost: 1100,      ips: 8,      desc: 'Verft de hele dag door.' },
  { id: 'gallery',   name: 'Galerie',        icon: '🖼️', baseCost: 12000,     ips: 47,     desc: 'Toont jouw werk aan de wereld.' },
  { id: 'studio',    name: 'Atelier',        icon: '🏛️', baseCost: 130000,    ips: 260,    desc: 'Een heel team aan kunstenaars.' },
  { id: 'museum',    name: 'Museum',         icon: '🏯', baseCost: 1400000,   ips: 1400,   desc: 'Eeuwige roem voor jouw collectie.' },
  { id: 'ai',        name: 'AI-Atelier',     icon: '🤖', baseCost: 20000000,  ips: 7800,   desc: 'Genereert kunst sneller dan het licht.' },
  { id: 'dream',     name: 'Droomdimensie',  icon: '🌌', baseCost: 330000000, ips: 44000,  desc: 'Kunst uit pure verbeelding.' },
]

// One-off upgrades. Multiplies either click power or total production.
// requires: { gen: id, count: n } means it only appears once you own n of gen.
export const UPGRADES = [
  { id: 'u_click1', name: 'Betere kwasten',     icon: '🖊️', cost: 100,        type: 'click', mult: 2,   desc: 'Verdubbelt je klik-inspiratie.' },
  { id: 'u_click2', name: 'Gouden penseel',     icon: '🪙', cost: 5000,       type: 'click', mult: 2,   desc: 'Nogmaals x2 op klikken.' },
  { id: 'u_click3', name: 'Magische muze',      icon: '🧚', cost: 250000,     type: 'click', mult: 3,   desc: 'x3 klik-inspiratie.' },
  { id: 'u_all1',   name: 'Koffie voor iedereen', icon: '☕', cost: 2000,     type: 'all',   mult: 2,   desc: 'Alle producenten x2.', requires: { gen: 'sketch', count: 5 } },
  { id: 'u_all2',   name: 'Inspirerende muziek', icon: '🎶', cost: 90000,    type: 'all',   mult: 2,   desc: 'Alle producenten x2.', requires: { gen: 'painter', count: 5 } },
  { id: 'u_all3',   name: 'Kunstbeurs',         icon: '🎪', cost: 4000000,    type: 'all',   mult: 2,   desc: 'Alle producenten x2.', requires: { gen: 'gallery', count: 10 } },
  { id: 'u_all4',   name: 'Wereldfaam',         icon: '🌍', cost: 80000000,   type: 'all',   mult: 3,   desc: 'Alle producenten x3.', requires: { gen: 'museum', count: 5 } },
]

// Milestone achievements — little dopamine hits for hitting round numbers.
export const ACHIEVEMENTS = [
  { id: 'a_click100',  name: 'Eerste meesterwerk', icon: '🏅', desc: '100 keer geklikt.',          check: (s) => s.totalClicks >= 100 },
  { id: 'a_total1k',   name: 'Opkomend talent',    icon: '🥉', desc: '1.000 inspiratie verdiend.', check: (s) => s.totalEarned >= 1000 },
  { id: 'a_total1m',   name: 'Gevierd kunstenaar',  icon: '🥈', desc: '1 miljoen verdiend.',        check: (s) => s.totalEarned >= 1e6 },
  { id: 'a_total1b',   name: 'Levende legende',    icon: '🥇', desc: '1 miljard verdiend.',        check: (s) => s.totalEarned >= 1e9 },
  { id: 'a_gen10',     name: 'Klein imperium',     icon: '🏰', desc: '10 producenten bezit.',      check: (s) => totalGenerators(s) >= 10 },
  { id: 'a_gen50',     name: 'Kunst-conglomeraat', icon: '👑', desc: '50 producenten bezit.',      check: (s) => totalGenerators(s) >= 50 },
]

export function totalGenerators(state) {
  return GENERATORS.reduce((sum, g) => sum + (state.owned[g.id] || 0), 0)
}

// Cost of the NEXT generator given how many you already own.
export function generatorCost(gen, owned) {
  return Math.ceil(gen.baseCost * Math.pow(COST_GROWTH, owned))
}

// Cost to buy `qty` more at once (geometric series).
export function bulkCost(gen, owned, qty) {
  let total = 0
  for (let i = 0; i < qty; i++) total += generatorCost(gen, owned + i)
  return total
}

// Total inspiration per second from all owned generators × upgrade multipliers.
export function computeIPS(state) {
  const allMult = UPGRADES.reduce(
    (m, u) => (u.type === 'all' && state.upgrades[u.id] ? m * u.mult : m), 1)
  return GENERATORS.reduce(
    (sum, g) => sum + (state.owned[g.id] || 0) * g.ips, 0) * allMult
}

// Inspiration gained per manual click × upgrade multipliers.
export function computeClickPower(state) {
  return UPGRADES.reduce(
    (m, u) => (u.type === 'click' && state.upgrades[u.id] ? m * u.mult : m), 1)
}

// Compact number formatting: 1.23K, 4.56M, 7.89B, ...
const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']
export function fmt(n) {
  if (n < 1000) return Number.isInteger(n) ? String(n) : n.toFixed(1)
  const tier = Math.min(Math.floor(Math.log10(n) / 3), SUFFIXES.length - 1)
  const scaled = n / Math.pow(10, tier * 3)
  return scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0) + SUFFIXES[tier]
}
