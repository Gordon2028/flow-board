import type { CardData } from '../types'

export const MAX_LABELS = 5
export const MAX_LABEL_LENGTH = 24
/** One-click suggestions in the card modal; any other text can still be typed as a custom label. */
export const PRESET_LABELS = ['design', 'bug', 'research']

const TONE_COUNT = 6
const PRESET_TONES: Record<string, number> = { design: 1, bug: 2, research: 3 }

/** Labels are stored lowercase, trimmed, single-spaced. */
export function normalizeLabel(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, MAX_LABEL_LENGTH)
}

/** Stable 1..6 color index: presets get fixed colors, other labels hash to one. */
export function labelTone(label: string): number {
  const preset = PRESET_TONES[label]
  if (preset !== undefined) return preset
  let h = 0
  for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (h % TONE_COUNT) + 1
}

/** Card matches when no labels are selected, or it has at least one selected label. */
export function matchesLabels(card: Pick<CardData, 'labels'>, selected: string[]): boolean {
  return selected.length === 0 || card.labels.some((l) => selected.includes(l))
}

export function collectLabels(cards: Pick<CardData, 'labels'>[]): string[] {
  return [...new Set(cards.flatMap((c) => c.labels))].sort()
}
