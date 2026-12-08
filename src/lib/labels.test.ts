import { describe, expect, it } from 'vitest'
import { collectLabels, labelTone, matchesLabels, MAX_LABEL_LENGTH, normalizeLabel } from './labels'

describe('labels', () => {
  it('normalizes to lowercase, trimmed and single-spaced, capped in length', () => {
    expect(normalizeLabel('  Front   End ')).toBe('front end')
    expect(normalizeLabel('x'.repeat(100))).toHaveLength(MAX_LABEL_LENGTH)
  })

  it('gives preset labels fixed tones and other labels a stable tone from 1 to 6', () => {
    expect(labelTone('design')).toBe(1)
    expect(labelTone('bug')).toBe(2)
    expect(labelTone('research')).toBe(3)
    const tone = labelTone('marketing')
    expect(tone).toBeGreaterThanOrEqual(1)
    expect(tone).toBeLessThanOrEqual(6)
    expect(labelTone('marketing')).toBe(tone)
  })

  it('matches when nothing is selected or when any selected label is on the card', () => {
    expect(matchesLabels({ labels: ['a'] }, [])).toBe(true)
    expect(matchesLabels({ labels: ['a', 'b'] }, ['b', 'z'])).toBe(true)
    expect(matchesLabels({ labels: ['a'] }, ['b'])).toBe(false)
  })

  it('collects unique labels sorted', () => {
    expect(collectLabels([{ labels: ['b', 'a'] }, { labels: ['a', 'c'] }])).toEqual(['a', 'b', 'c'])
  })
})
