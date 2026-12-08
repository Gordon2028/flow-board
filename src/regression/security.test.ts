import { describe, expect, it } from 'vitest'
import gitignore from '../../.gitignore?raw'
import envExample from '../../.env.example?raw'

const migrations = import.meta.glob<string>('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true })
const sources = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '../**/*.css'], { query: '?raw', import: 'default', eager: true })

const allSql = Object.entries(migrations)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, sql]) => sql)
  .join('\n')
const normalized = allSql.replace(/\s+/g, ' ').toLowerCase()
const appSource = Object.entries(sources).filter(([path]) => !/\.test\.|\/test\/|\/regression\//.test(path))

describe('database migrations lock in the security hardening', () => {
  it('has migration files, in order', () => {
    expect(Object.keys(migrations).length).toBeGreaterThanOrEqual(3)
  })

  it('removes anonymous access and the privileges that bypass row-level security', () => {
    expect(normalized).toContain('revoke all on public.boards from anon')
    expect(normalized).toContain('revoke all on public.cards from anon')
    expect(normalized).toContain('revoke truncate, trigger, references on public.boards from authenticated')
    expect(normalized).toContain('revoke truncate, trigger, references on public.cards from authenticated')
  })

  it('lets signed-in users change only a board’s name (no ownership takeover)', () => {
    expect(normalized).toContain('revoke update on public.boards from authenticated')
    expect(normalized).toContain('grant update (name) on public.boards to authenticated')
    expect(normalized).not.toMatch(/grant update \([^)]*created_by/)
  })

  it('only the creator can delete a board, and only signed-in users are considered', () => {
    expect(normalized).toContain('create policy boards_delete_own on public.boards for delete to authenticated using ((select auth.uid()) = created_by)')
  })

  it('caps text sizes in the database', () => {
    expect(normalized).toContain('check (char_length(name) <= 80)')
    expect(normalized).toContain('check (char_length(title) <= 200)')
    expect(normalized).toContain('check (char_length(description) <= 5000)')
    expect(normalized).toContain('check (char_length(assignee) <= 80)')
    expect(normalized).toContain("check (char_length(array_to_string(labels, ',')) <= 150)")
  })

  it('grants update on the columns the app writes (position, assignee)', () => {
    expect(normalized).toContain('grant update (position) on public.cards to authenticated')
    expect(normalized).toContain('grant update (assignee) on public.cards to authenticated')
  })

  it('never grants anything to anon', () => {
    expect(normalized).not.toMatch(/grant [^;]* to anon/)
  })
})

describe('secrets and unsafe code', () => {
  it('ignores local env files but keeps the example', () => {
    expect(gitignore).toMatch(/^\.env$/m)
    expect(gitignore).toMatch(/^\.env\.\*$/m) // covers .env.local, .env.production, ...
    expect(gitignore).toMatch(/^!\.env\.example$/m)
  })

  it('.env.example only holds placeholders', () => {
    expect(envExample).toContain('<project-ref>')
    expect(envExample).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/)
    expect(envExample).not.toMatch(/service_role|sb_secret/i)
  })

  it('application source never contains a service-role key, secret key or JWT', () => {
    expect(appSource.length).toBeGreaterThan(20)
    for (const [path, text] of appSource) {
      expect(text, path).not.toMatch(/service_role|sb_secret_/i)
      expect(text, path).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/)
    }
  })

  it('application source never injects raw HTML or evaluates strings', () => {
    for (const [path, text] of appSource) {
      expect(text, path).not.toMatch(/dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\(|new Function\(/)
    }
  })
})
