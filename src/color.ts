const COLORS: Record<string, string> = {
  black: '#272727', white: '#f4f1ea', ivory: '#f4f1ea', 'off white': '#f4f1ea',
  cream: '#e9dfc9', beige: '#c7b596', taupe: '#988c7e', stone: '#aaa093',
  navy: '#263b5b', blue: '#6688a4', teal: '#477f7b', green: '#74836e', mint: '#9cbca3',
  olive: '#8a8b58', khaki: '#aa9e72', brown: '#80634f', tan: '#b9946a', camel: '#b9946a',
  rust: '#a8432c', terracotta: '#c56d52', 'burnt orange': '#b65b28', orange: '#e28a2e',
  coral: '#e5806b', peach: '#e8b394', red: '#a34f47', burgundy: '#762c3a', wine: '#762c3a',
  pink: '#d7a6a4', lavender: '#89799e', lilac: '#a994b8', purple: '#89799e',
  grey: '#92918d', gray: '#92918d', charcoal: '#57524e', yellow: '#d0b75b', mustard: '#c3a132',
}

const MODIFIER_EFFECT: Record<string, 'bright' | 'light' | 'muted' | 'dark' | 'neon'> = {
  bright: 'bright', vivid: 'bright', vibrant: 'bright',
  light: 'light', pale: 'light', pastel: 'light',
  soft: 'muted', muted: 'muted', dusty: 'muted',
  dark: 'dark', deep: 'dark', neon: 'neon',
}
const NO_COLOR = '#d4cec3'
const UNKNOWN_COLOR = '#b8afa1'

export function colorSwatch(value: string | null): string {
  if (!value?.trim()) return NO_COLOR
  const normalized = value.toLowerCase().replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
  if (Object.prototype.hasOwnProperty.call(COLORS, normalized)) return COLORS[normalized]

  const words = normalized.split(' ')
  const isModifier = (word: string) => Object.prototype.hasOwnProperty.call(MODIFIER_EFFECT, word)
  const modifier = words.find(isModifier)
  const baseColor = words.filter((word) => !isModifier(word)).join(' ')
  const baseHex = Object.prototype.hasOwnProperty.call(COLORS, baseColor) ? COLORS[baseColor] : undefined
  return baseHex && modifier ? adjustColor(baseHex, modifier) : baseHex || UNKNOWN_COLOR
}

function adjustColor(hex: string, modifier: string): string {
  const [h, s, l] = toHsl(hex)
  const effect = MODIFIER_EFFECT[modifier]
  let saturation = s
  let lightness = l

  if (effect === 'bright') {
    saturation = Math.min(1, s * 1.25 + 0.04)
    lightness = Math.min(0.72, l + 0.06)
  } else if (effect === 'light') {
    saturation = s * 0.7
    lightness = l + (1 - l) * 0.4
  } else if (effect === 'muted') {
    saturation = s * 0.55
    lightness = l + (1 - l) * 0.12
  } else if (effect === 'dark') {
    lightness = l * 0.68
  } else if (effect === 'neon') {
    saturation = 0.96
    lightness = 0.56
  }

  return `hsl(${Math.round(h * 360)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%)`
}

function toHsl(hex: string): [number, number, number] {
  const rgb = hex.slice(1).match(/.{2}/g)!.map((channel) => parseInt(channel, 16) / 255)
  const [r, g, b] = rgb
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const lightness = (max + min) / 2
  if (!delta) return [0, 0, lightness]

  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  const hue = max === r
    ? ((g - b) / delta) % 6
    : max === g
      ? (b - r) / delta + 2
      : (r - g) / delta + 4
  return [(hue / 6 + 1) % 1, saturation, lightness]
}
