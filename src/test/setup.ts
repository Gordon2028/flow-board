import '@testing-library/jest-dom/vitest'
import * as axeMatchers from 'vitest-axe/matchers'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

expect.extend(axeMatchers)

// Every test runs against an in-memory fake, so no test can ever reach the real database.
vi.mock('../lib/supabase', async () => {
  const { fake } = await import('./fakeSupabase')
  return { supabase: fake.client, isSupabaseConfigured: true }
})

beforeEach(async () => {
  const { fake } = await import('./fakeSupabase')
  fake.reset()
})

// jsdom has no layout: make elements count as rendered so focus-trap logic (which skips hidden controls) works.
Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
  configurable: true,
  get() {
    return this.parentNode
  },
})

// axe probes <canvas>, which jsdom doesn't implement; answering "no context" keeps the output clean.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  document.title = ''
  window.location.hash = ''
})
