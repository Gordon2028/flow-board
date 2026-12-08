import { Avatar, Badge, Icon, Logo } from '../components/ui'
import { SIGN_IN_PATH } from '../lib/useRoute'
import { usePageTitle } from '../lib/usePageTitle'
import './LandingPage.css'

type Tone = 'high' | 'medium' | 'low'
interface DemoCard {
  title: string
  priority: Tone
  due: string
  assignee: string
}

// Made-up data for the product preview.
const DEMO_COLUMNS: { label: string; cards: DemoCard[] }[] = [
  {
    label: 'Backlog',
    cards: [
      { title: 'Write the pricing page copy', priority: 'medium', due: 'Dec 9', assignee: 'Sam' },
      { title: 'Collect team photos', priority: 'low', due: 'Dec 11', assignee: 'Lena' },
    ],
  },
  {
    label: 'In Progress',
    cards: [
      { title: 'Build the home page', priority: 'high', due: 'Dec 8', assignee: 'Lena' },
      { title: 'Set up the contact form', priority: 'medium', due: 'Dec 10', assignee: 'Sam' },
    ],
  },
  { label: 'In Review', cards: [{ title: 'Review navigation labels', priority: 'medium', due: 'Dec 9', assignee: 'Priya' }] },
  {
    label: 'Done',
    cards: [
      { title: 'Choose a domain name', priority: 'high', due: 'Dec 6', assignee: 'Lena' },
      { title: 'Draft the sitemap', priority: 'low', due: 'Dec 7', assignee: 'Priya' },
    ],
  },
]
const PRIORITY_LABEL: Record<Tone, string> = { high: 'High', medium: 'Medium', low: 'Low' }

const FEATURES = [
  { title: 'Boards for each project', text: 'Create a board and give it a name. Every board has the same four columns.' },
  { title: 'Cards with the essentials', text: 'A card holds a name, description, assignee, priority (High, Medium or Low) and due date.' },
  { title: 'Move work along', text: 'Drag a card to another column, or change its status while editing it.' },
  { title: 'Live updates', text: 'Changes your teammates make appear on your board without reloading the page.' },
]

const STEPS = [
  'Sign up with an email address and a password.',
  'Create a board, or open one that already exists.',
  'Add cards and move them across the columns as work progresses.',
]

const QUESTIONS = [
  {
    q: 'Who can see my boards?',
    a: 'Boards are shared. Everyone who signs in sees the same boards and can work on them, so don’t put private information on them.',
  },
  { q: 'Do I need to install anything?', a: 'No. FlowBoard runs in your web browser.' },
  { q: 'Can I move cards without dragging?', a: 'Yes. Open the card, choose a new status and save.' },
]

export default function LandingPage() {
  usePageTitle('Simple Kanban boards for tasks and projects')
  const demoTotal = DEMO_COLUMNS.reduce((n, c) => n + c.cards.length, 0)

  return (
    <div className="landing">
      <header className="landing-header">
        <span className="landing-brand">
          <Logo />
          <span>FlowBoard</span>
        </span>
        <a className="landing-signin" href={SIGN_IN_PATH}>
          Sign in
        </a>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="landing-hero" aria-labelledby="landing-title">
          <h1 id="landing-title">A shared kanban board for your team</h1>
          <p>
            FlowBoard is a web app for tracking work on boards. Each card moves through four columns: Backlog, In
            Progress, In Review and Done.
          </p>
          <a className="ui-button ui-button-primary landing-cta" href={SIGN_IN_PATH}>
            Open FlowBoard
          </a>
        </section>

        <section className="landing-preview-wrap" aria-label="Product preview">
          <div
            className="landing-preview"
            role="img"
            aria-label={`Example FlowBoard board called Website Launch with ${demoTotal} cards across the Backlog, In Progress, In Review and Done columns.`}
          >
            <div className="landing-app-header">
              <span className="landing-app-left">
                <span className="landing-brand">
                  <Logo />
                  <span>FlowBoard</span>
                </span>
                <span className="landing-app-link">Boards</span>
              </span>
              <span className="landing-app-right">
                <Avatar name="alex@example.com" />
                <span>alex@example.com</span>
                <span>Sign out</span>
              </span>
            </div>
            <div className="landing-workspace">
              <div className="landing-toolbar">
                <span className="landing-crumbs">
                  <span>Boards</span>
                  <span>/</span>
                  <strong>Website Launch</strong>
                </span>
                <span className="ui-button ui-button-primary landing-new-card">
                  <Icon name="plus-white" />
                  New card
                </span>
              </div>
              <div className="landing-columns">
                {DEMO_COLUMNS.map((col) => (
                  <div className="landing-column" key={col.label}>
                    <div className="landing-column-head">
                      <span>{col.label}</span>
                      <span className="landing-count">{col.cards.length}</span>
                    </div>
                    {col.cards.map((c) => (
                      <div className="landing-card" key={c.title}>
                        <span className="landing-card-title">{c.title}</span>
                        <span className="landing-card-meta">
                          <Badge tone={c.priority}>{PRIORITY_LABEL[c.priority]}</Badge>
                          <span>{c.due}</span>
                        </span>
                        <span className="landing-card-assignee">
                          <Avatar name={c.assignee} />
                          <span>{c.assignee}</span>
                        </span>
                      </div>
                    ))}
                    <span className="landing-add">
                      <Icon name="plus-muted" />
                      Add card
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="landing-features">
          <h2 id="landing-features">Features</h2>
          <ul className="landing-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-section" aria-labelledby="landing-how">
          <h2 id="landing-how">How it works</h2>
          <ol className="landing-steps">
            {STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        <section className="landing-section" aria-labelledby="landing-faq">
          <h2 id="landing-faq">Questions</h2>
          <div className="landing-faq">
            {QUESTIONS.map((x) => (
              <div key={x.q}>
                <h3>{x.q}</h3>
                <p>{x.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
