import { describe, expect, it } from 'vitest'
import tokensCss from '../styles/tokens.css?raw'

// WCAG 2.2: text needs 4.5:1 (1.4.3); borders of form controls and other UI parts need 3:1 (1.4.11).

const tokens = Object.fromEntries([...tokensCss.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]!]))

const channel = (c: number) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
const t = (name: string) => {
  const v = tokens[name]
  if (!v) throw new Error(`token ${name} not found as a hex colour`)
  return v
}

describe('colour contrast (WCAG 1.4.3 text, 4.5:1)', () => {
  it.each([
    ['--color-text-muted', '--color-surface'],
    ['--color-text-muted', '--color-bg-app'],
    ['--color-text-muted', '--color-bg-subtle'], // was 4.35:1
    ['--color-text-muted', '--color-bg-focus'], // placeholder when focused, was 3.89:1
    ['--color-text', '--color-surface'],
    ['--color-priority-high', '--color-priority-high-bg'], // was 4.30:1
    ['--color-priority-medium', '--color-priority-medium-bg'],
    ['--color-priority-low', '--color-priority-low-bg'],
    ['--color-overdue', '--color-overdue-bg'],
    ['--color-primary-contrast', '--color-primary'],
    ['--color-accent-contrast', '--color-accent'],
    ['--color-danger-contrast', '--color-danger'], // error toast and danger buttons
    ['--color-avatar-contrast', '--color-avatar'], // was 4.47:1
    ['--color-toast-text', '--color-toast-bg'],
    ['--color-toast-accent', '--color-toast-bg'],
    ['--tag-1-fg', '--tag-1-bg'],
    ['--tag-2-fg', '--tag-2-bg'],
    ['--tag-3-fg', '--tag-3-bg'],
    ['--tag-4-fg', '--tag-4-bg'],
    ['--tag-5-fg', '--tag-5-bg'],
    ['--tag-6-fg', '--tag-6-bg'],
  ])('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(ratio(t(fg), t(bg))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('non-text contrast (WCAG 1.4.11, 3:1)', () => {
  it('form control borders are visible against the page and the focus tint', () => {
    // was rgba(0,0,0,.1), about 1.25:1
    expect(ratio(t('--color-border-control'), t('--color-surface'))).toBeGreaterThanOrEqual(3)
    expect(ratio(t('--color-border-control'), t('--color-bg-focus'))).toBeGreaterThanOrEqual(3)
  })

  it('the dropdown chevron colour matches the muted text colour and is visible', async () => {
    const field = (await import('../components/ui/Field.css?raw')).default
    expect(field).toContain(`stroke='%23${t('--color-text-muted').slice(1)}'`)
    expect(ratio(t('--color-text-muted'), t('--color-surface'))).toBeGreaterThanOrEqual(3)
  })
})
