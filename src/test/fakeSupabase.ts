import { vi } from 'vitest'

type Row = Record<string, unknown>
type Op = 'select' | 'insert' | 'update' | 'delete'
type Table = 'boards' | 'cards'

/** Columns the signed-in role may UPDATE, mirroring the real database's column-level grants. */
export const UPDATABLE_COLUMNS: Record<Table, string[]> = {
  boards: ['name'],
  cards: ['title', 'description', 'assignee', 'priority', 'due_date', 'column', 'labels', 'position'],
}

export const USER_ID = 'user-1'

interface Failure {
  op: Op
  table?: Table
  message: string
}

interface Result {
  data: unknown
  error: { message: string } | null
  count?: number
}

export interface RecordedCall {
  table: Table
  op: Op
  payload?: unknown
  filters: [string, unknown][]
}

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T))

/**
 * A tiny in-memory stand-in for the Supabase client. Tests never touch a real database.
 * It supports the query shapes the app uses and enforces the same column grants and
 * "only the creator can delete a board" rule as the real database.
 */
class FakeSupabase {
  db: Record<Table, Row[]> = { boards: [], cards: [] }
  calls: RecordedCall[] = []
  private failures: Failure[] = []
  userId = USER_ID

  reset(seed: Partial<Record<Table, Row[]>> = {}) {
    this.db = { boards: clone(seed.boards ?? []), cards: clone(seed.cards ?? []) }
    this.calls = []
    this.failures = []
    this.userId = USER_ID
    this.client.removeChannel.mockClear()
    this.client.channel.mockClear()
    const { auth } = this.client
    auth.signInWithPassword.mockReset().mockResolvedValue({ data: {}, error: null })
    auth.signUp.mockReset().mockResolvedValue({ data: { session: null }, error: null })
    auth.signOut.mockReset().mockResolvedValue({ error: null })
    auth.getSession.mockReset().mockResolvedValue({ data: { session: null } })
  }

  /** Make the next matching query fail once with `message`. */
  failNext(op: Op, message = 'Network error', table?: Table) {
    this.failures.push({ op, table, message })
  }

  takeFailure(op: Op, table: Table) {
    const i = this.failures.findIndex((f) => f.op === op && (!f.table || f.table === table))
    return i === -1 ? undefined : this.failures.splice(i, 1)[0]
  }

  callsFor(table: Table, op: Op) {
    return this.calls.filter((c) => c.table === table && c.op === op)
  }

  client = {
    from: (table: Table) => new Query(this, table),
    channel: vi.fn(() => {
      const ch = {
        on: vi.fn(() => ch),
        subscribe: vi.fn((cb?: (status: string) => void) => {
          cb?.('SUBSCRIBED')
          return ch
        }),
      }
      return ch
    }),
    removeChannel: vi.fn(),
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
  }
}

class Query implements PromiseLike<Result> {
  private op: Op = 'select'
  private payload: unknown
  private filters: [string, unknown][] = []
  private orders: [string, boolean][] = []
  private returning = false
  private head = false
  private one: 'single' | 'maybe' | null = null

  constructor(
    private fake: FakeSupabase,
    private table: Table,
  ) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === 'select') this.head = Boolean(opts?.head)
    else this.returning = true
    return this
  }
  insert(payload: unknown) {
    this.op = 'insert'
    this.payload = payload
    return this
  }
  update(payload: unknown) {
    this.op = 'update'
    this.payload = payload
    return this
  }
  delete() {
    this.op = 'delete'
    return this
  }
  eq(col: string, val: unknown) {
    this.filters.push([col, val])
    return this
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push([col, opts?.ascending ?? true])
    return this
  }
  single() {
    this.one = 'single'
    return this
  }
  maybeSingle() {
    this.one = 'maybe'
    return this
  }

  then<R1 = Result, R2 = never>(
    onfulfilled?: ((value: Result) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    return Promise.resolve().then(() => this.exec()).then(onfulfilled, onrejected)
  }

  private matches(row: Row) {
    return this.filters.every(([c, v]) => row[c] === v)
  }

  private exec(): Result {
    const { fake, table, op } = this
    fake.calls.push({ table, op, payload: clone(this.payload), filters: [...this.filters] })
    const failure = fake.takeFailure(op, table)
    if (failure) return { data: null, error: { message: failure.message } }
    const rows = fake.db[table]

    if (op === 'select') {
      let found = rows.filter((r) => this.matches(r))
      for (const [col, asc] of [...this.orders].reverse()) {
        found = [...found].sort((a, b) => {
          const x = a[col] as string | number
          const y = b[col] as string | number
          return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1)
        })
      }
      if (this.head) return { data: null, error: null, count: found.length }
      if (this.one === 'single') {
        return found[0] ? { data: clone(found[0]), error: null } : { data: null, error: { message: 'No rows' } }
      }
      if (this.one === 'maybe') return { data: found[0] ? clone(found[0]) : null, error: null }
      return { data: clone(found), error: null }
    }

    if (op === 'insert') {
      const incoming = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Row[]
      const created: Row[] = []
      for (const row of incoming) {
        const full: Row =
          table === 'boards'
            ? { id: crypto.randomUUID(), created_at: new Date().toISOString(), created_by: fake.userId, ...row }
            : { assignee: '', description: '', labels: [], position: 0, created_at: new Date().toISOString(), ...row }
        rows.push(full)
        created.push(full)
      }
      if (!this.returning) return { data: null, error: null }
      return { data: clone(this.one ? created[0] : created), error: null }
    }

    if (op === 'update') {
      const patch = this.payload as Row
      const denied = Object.keys(patch).filter((k) => !UPDATABLE_COLUMNS[table].includes(k))
      if (denied.length) return { data: null, error: { message: `permission denied for table ${table}` } }
      for (const r of rows.filter((row) => this.matches(row))) Object.assign(r, patch)
      return { data: null, error: null }
    }

    // delete: boards can only be deleted by their creator (row-level security); deleting a board removes its cards
    const targets = rows.filter((r) => this.matches(r) && (table !== 'boards' || r.created_by === fake.userId))
    fake.db[table] = rows.filter((r) => !targets.includes(r))
    if (table === 'boards') fake.db.cards = fake.db.cards.filter((c) => !targets.some((b) => b.id === c.board_id))
    return { data: this.returning ? clone(targets.map((t) => ({ id: t.id }))) : null, error: null }
  }
}

export const fake = new FakeSupabase()

// ---------- seed helpers ----------

let seq = 0
export const boardRow = (over: Row = {}): Row => ({
  id: `board-${++seq}`,
  name: 'Website Relaunch',
  created_at: '2026-12-01T00:00:00.000Z',
  created_by: USER_ID,
  ...over,
})

export const cardRow = (over: Row = {}): Row => {
  const n = ++seq
  return {
    id: `card-${n}`,
    board_id: 'b1',
    title: `Card ${n}`,
    description: '',
    assignee: '',
    priority: 'Medium',
    due_date: null,
    column: 'backlog',
    labels: [],
    position: n * 1000,
    created_at: `2026-12-01T00:00:${String(n % 60).padStart(2, '0')}.000Z`,
    ...over,
  }
}
