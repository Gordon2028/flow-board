import { useState } from 'react'
import { Avatar, Badge, Button, Field, Icon, Input, Logo, Navbar, SearchInput, Select, SubNavbar, Tabs, Tag, TagInput, Textarea } from '../components/ui'
import './DesignSystemPage.css'

const COLORS = [
  ['primary', '--color-primary'], ['accent', '--color-accent'], ['text', '--color-text'], ['text-muted', '--color-text-muted'],
  ['border', '--color-border'], ['surface', '--color-surface'], ['bg-app', '--color-bg-app'], ['bg-subtle', '--color-bg-subtle'],
  ['bg-focus', '--color-bg-focus'], ['danger', '--color-danger'], ['avatar', '--color-avatar'],
]
const RADII = ['--radius-sm', '--radius-md', '--radius-lg', '--radius-xl', '--radius-full']
const SHADOWS = ['--shadow-toggle', '--shadow-card', '--shadow-modal']

export default function DesignSystemPage() {
  const [tab, setTab] = useState<'a' | 'b'>('a')
  const [q, setQ] = useState('')
  const [labels, setLabels] = useState<string[]>(['design'])
  const [picked, setPicked] = useState(true)
  return (
    <div className="ds">
      <h1>FlowBoard design system</h1>
      <p className="ds-lead">Tokens live in <code>src/styles/tokens.css</code>; components in <code>src/components/ui/</code>.</p>

      <section>
        <h2>Colors</h2>
        <div className="ds-swatches">
          {COLORS.map(([name, v]) => (
            <div key={v} className="ds-swatch">
              <span style={{ background: `var(${v})` }} />
              <b>{name}</b><code>{v}</code>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Radius &amp; elevation</h2>
        <div className="ds-row">
          {RADII.map((r) => <span key={r} className="ds-box" style={{ borderRadius: `var(${r})` }}>{r.replace('--radius-', '')}</span>)}
          {SHADOWS.map((s) => <span key={s} className="ds-box" style={{ boxShadow: `var(${s})` }}>{s.replace('--shadow-', '')}</span>)}
        </div>
      </section>

      <section>
        <h2>Buttons</h2>
        <div className="ds-row">
          <Button>Primary</Button>
          <Button variant="accent" icon={<Icon name="plus-white" />}>New Board</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="text-danger">Delete card</Button>
          <Button variant="text-muted" icon={<Icon name="plus-muted" />}>Add card</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section>
        <h2>Form controls</h2>
        <div className="ds-form">
          <Field label="Name"><Input placeholder="Enter card name..." /></Field>
          <Field label="Description" variant="small"><Textarea placeholder="Add a description..." /></Field>
          <SearchInput aria-label="Search" placeholder="Search cards by keyword…" value={q} onChange={setQ} />
          <div className="ui-field ui-field-small">
            <span className="ui-field-label">Labels</span>
            <TagInput value={labels} onChange={setLabels} suggestions={['design', 'bug', 'research']} />
          </div>
          <Field label="Priority" variant="small"><Select><option>High</option><option>Medium</option><option>Low</option></Select></Field>
        </div>
      </section>

      <section>
        <h2>Tabs, badges, identity</h2>
        <div className="ds-row">
          <div style={{ width: 280 }}>
            <Tabs items={[{ id: 'a', label: 'Password' }, { id: 'b', label: 'Sign up' }]} value={tab} onChange={setTab} label="Sign in mode" />
          </div>
          <Badge tone="high">High</Badge><Badge tone="medium">Medium</Badge><Badge tone="low">Low</Badge>
          <Logo /><Logo size={48} /><Avatar name="user@example.com" />
          <Tag label="design" /><Tag label="bug" /><Tag label="research" /><Tag label="ops" />
          <Tag label="bug" onClick={() => setPicked((v) => !v)} selected={picked} />
        </div>
      </section>

      <section>
        <h2>Navigation</h2>
        <div className="ds-nav">
          <Navbar email="user@example.com" onSignOut={() => {}} />
          <SubNavbar title="Product Roadmap" meta="3 columns" />
        </div>
      </section>
    </div>
  )
}
