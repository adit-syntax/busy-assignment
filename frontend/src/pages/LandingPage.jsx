import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  History,
  Menu,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Brand.jsx';

const PREVIEW_MONTH = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
}).format(new Date());

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#workflow', label: 'Workflow' },
  { href: '#roles', label: 'Roles' },
  { href: '#faq', label: 'FAQ' },
];

const FACTS = [
  { icon: ShieldCheck, label: 'Server-enforced access' },
  { icon: Wrench, label: 'Four-step lifecycle' },
  { icon: FileSpreadsheet, label: 'Bulk rent and CSV' },
  { icon: History, label: 'Read-only timeline' },
];

const WORKFLOW = [
  { title: 'Reported', detail: 'A manager or contractor logs the issue against a unit.' },
  { title: 'Triaged', detail: 'The manager sets the priority and decides what happens next.' },
  { title: 'Scheduled', detail: 'At least one contractor is assigned before the move is accepted.' },
  { title: 'Resolved', detail: 'The work is closed. Reopening returns the request to Triaged.' },
];

const RULES = [
  'Scheduled requires at least one contractor.',
  'Skipped or backward moves are rejected.',
  'Resolved reopens to Triaged, never Reported.',
  'The last contractor cannot be removed from a scheduled request.',
];

const MANAGER = [
  'See every unit, payment, and request',
  'Record single or bulk rent',
  'Export the rent roll as CSV',
  'Assign and remove contractors',
  'Review overdue rent alerts',
  'Read the full timeline',
];

const CONTRACTOR = [
  'See assigned requests only',
  'Update status and add notes',
  'Create a new request',
  'Work across multiple units',
  'No rent or tenant finances',
  'No unit management',
];

const PREVIEW_ROWS = [
  {
    unit: 'A-101',
    tenant: 'Asha Rao',
    rent: '₹18,000',
    status: 'Paid',
    tone: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  {
    unit: 'A-103',
    tenant: 'Vikram Shah',
    rent: '₹20,000',
    status: 'Overdue',
    tone: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  {
    unit: 'B-202',
    tenant: 'Neha Iyer',
    rent: '₹16,000',
    status: 'Partial',
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  {
    unit: 'D-401',
    tenant: 'Archived',
    rent: '₹22,000',
    status: 'Archived',
    tone: 'border-brand-900/10 bg-cream-100 text-ink/60',
  },
];

const FAQS = [
  {
    q: 'Do I need an account?',
    a: 'No. Use the manager or contractor demo account on the login screen.',
  },
  {
    q: 'Can contractors see rent?',
    a: 'No. Contractors only see maintenance requests assigned to them.',
  },
  {
    q: 'What happens when a resolved request is reopened?',
    a: 'It returns to Triaged. Every change is written to the timeline.',
  },
  {
    q: 'Why do rent alerts return?',
    a: 'A dismissal is stored per unit and month. If rent is still unpaid next month, the alert returns.',
  },
  {
    q: 'Is the data real?',
    a: 'No. It is seeded demo data.',
  },
];

function StatusPill({ tone, children }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tone}`}
    >
      {children}
    </span>
  );
}

function SectionHeading({ title, description, align = 'left' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink/65">{description}</p>
      )}
    </div>
  );
}

function PortfolioPreview() {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-brand-900/15 bg-white shadow-[0_28px_70px_-32px_rgba(18,52,40,0.45)]">
      <div className="flex items-center justify-between gap-3 border-b border-brand-900/10 bg-cream-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand-600" />
          <span className="text-xs font-semibold text-ink">Portfolio</span>
          <span className="rounded-full border border-brand-900/10 bg-white px-2 py-0.5 text-[10px] font-medium text-ink/50">
            Live demo
          </span>
        </div>
        <span className="hidden text-xs text-ink/50 sm:inline">{PREVIEW_MONTH}</span>
      </div>

      <div className="grid grid-cols-3 divide-x divide-brand-900/10 border-b border-brand-900/10">
        {[
          ['Open', '6'],
          ['Overdue', '4'],
          ['Collected', '₹1.48L'],
        ].map(([label, value]) => (
          <div key={label} className="px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/45">
              {label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</p>
          </div>
        ))}
      </div>

      <div className="px-4 py-3">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/40">
          <span>Unit and tenant</span>
          <span>Rent and status</span>
        </div>
        <div className="mt-2 divide-y divide-brand-900/5">
          {PREVIEW_ROWS.map((row) => (
            <div key={row.unit} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">
                  {row.unit}{' '}
                  <span className="font-normal text-ink/50">{row.tenant}</span>
                </p>
                <p className="text-[11px] tabular-nums text-ink/50 sm:hidden">{row.rent}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden text-xs tabular-nums text-ink/70 sm:inline">
                  {row.rent}
                </span>
                <StatusPill tone={row.tone}>{row.status}</StatusPill>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-brand-900/10 bg-cream-50 px-4 py-2.5 text-[11px] text-ink/50">
        Rent alerts are stored per unit and month.
      </div>
    </div>
  );
}

function BentoCard({ className = '', dark = false, icon: Icon, title, body, children }) {
  return (
    <div
      className={`${
        dark
          ? 'rounded-2xl border border-brand-900/10 bg-brand-950 text-cream-100'
          : 'card'
      } min-w-0 p-6 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            dark ? 'bg-white/10 text-cream-50' : 'bg-brand-50 text-brand-700'
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </span>
        <h3 className={`text-base font-semibold ${dark ? 'text-cream-50' : 'text-ink'}`}>
          {title}
        </h3>
      </div>
      {body && (
        <p
          className={`mt-3 text-sm leading-relaxed ${
            dark ? 'text-cream-100/65' : 'text-ink/60'
          }`}
        >
          {body}
        </p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

function FaqItem({ q, children }) {
  return (
    <details className="group border-b border-brand-900/10 py-5 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-ink">
        {q}
        <ChevronDown className="h-4 w-4 shrink-0 text-brand-700 transition-transform group-open:rotate-180" />
      </summary>
      <p className="mt-2 max-w-[65ch] pr-8 text-sm leading-relaxed text-ink/60">{children}</p>
    </details>
  );
}

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div id="top" className="min-h-screen bg-cream-50">
      <header className="sticky top-0 z-50 border-b border-brand-900/10 bg-cream-50">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#top" aria-label="Vasati home">
            <Logo />
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-ink/60 transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost hidden sm:inline-flex">
              Sign in
            </Link>
            <Link to="/login" className="btn-primary hidden sm:inline-flex">
              Open demo
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="ml-1 rounded-lg p-2 text-ink/70 hover:bg-brand-900/5 md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-brand-900/10 bg-cream-50 px-5 py-3 md:hidden">
            <nav className="flex flex-col" aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-2 py-2.5 text-sm font-medium text-ink/70 hover:bg-brand-900/5"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to="/login"
                className="mt-1 rounded-lg px-2 py-2.5 text-sm font-medium text-brand-800 hover:bg-brand-900/5"
              >
                Sign in
              </Link>
              <Link to="/login" className="btn-primary mt-2 justify-center">
                Open demo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main>
        <section className="ledger-lines border-b border-brand-900/10">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
            <div className="min-w-0 lg:col-span-6">
              <h1 className="max-w-[15ch] text-balance font-display text-4xl font-semibold leading-[0.95] tracking-[-0.04em] text-ink sm:text-6xl lg:text-7xl">
                Run the building, not the spreadsheet.
              </h1>
              <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink/70">
                Vasati keeps rent, repairs, and contractor work in one ledger. Managers see the
                portfolio. Contractors see only their jobs.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/login" className="btn-primary px-5 py-3 text-base">
                  Open the demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#features" className="btn-secondary px-5 py-3 text-base">
                  See the system
                </a>
              </div>
              <p className="mt-4 text-sm text-ink/50">Two demo accounts. No signup.</p>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <PortfolioPreview />
            </div>
          </div>
        </section>

        <section className="border-b border-brand-900/10 bg-white">
          <div className="mx-auto grid max-w-7xl gap-4 px-5 py-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {FACTS.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2.5 text-sm text-ink/70">
                <Icon className="h-4 w-4 shrink-0 text-brand-600" strokeWidth={1.75} />
                {label}
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="scroll-mt-20 border-b border-brand-900/10 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <SectionHeading
              title="One record for rent, repairs, and people."
              description="Every screen is backed by the same data. No duplicate spreadsheets, no separate contractor list."
            />

            <div className="mt-10 grid gap-4 lg:grid-cols-12">
              <BentoCard
                className="lg:col-span-7"
                icon={CircleDollarSign}
                title="Rent, month by month"
                body="Record payments against the right month. Keep the history when a unit is archived."
              >
                <div className="divide-y divide-brand-900/5 border-y border-brand-900/10">
                  {[
                    ['A-101', 'Asha Rao', '₹18,000', 'Paid', 'border-emerald-200 bg-emerald-50 text-emerald-700'],
                    ['A-103', 'Vikram Shah', '₹20,000', 'Overdue', 'border-rose-200 bg-rose-50 text-rose-700'],
                    ['B-202', 'Neha Iyer', '₹16,000', 'Partial', 'border-amber-200 bg-amber-50 text-amber-700'],
                  ].map(([unit, tenant, rent, status, tone]) => (
                    <div key={unit} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {unit} <span className="font-normal text-ink/50">{tenant}</span>
                        </p>
                        <p className="text-[11px] tabular-nums text-ink/50 sm:hidden">{rent}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-sm tabular-nums text-ink/70 sm:inline">
                          {rent}
                        </span>
                        <StatusPill tone={tone}>{status}</StatusPill>
                      </div>
                    </div>
                  ))}
                </div>
              </BentoCard>

              <BentoCard
                className="lg:col-span-5"
                dark
                icon={Wrench}
                title="The workflow has rules"
                body="The API enforces the lifecycle. The UI cannot talk it into a state that should not exist."
              >
                <div className="space-y-3">
                  {WORKFLOW.map((step, index) => (
                    <div key={step.title} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 text-[10px] font-semibold text-cream-200/70">
                        {index + 1}
                      </span>
                      <span className="text-sm text-cream-100/75">{step.title}</span>
                      {index < WORKFLOW.length - 1 && (
                        <span className="ml-auto h-px w-8 bg-white/15" />
                      )}
                    </div>
                  ))}
                </div>
              </BentoCard>

              <BentoCard
                className="lg:col-span-4"
                icon={FileSpreadsheet}
                title="Bulk rent"
                body="Record a month of payments in one batch. Each row is classified before anything is written."
              >
                <div className="divide-y divide-brand-900/5 border-y border-brand-900/10">
                  {[
                    ['A-104', 'Matched', 'border-emerald-200 bg-emerald-50 text-emerald-700'],
                    ['B-203', 'Overpaid', 'border-sky-200 bg-sky-50 text-sky-700'],
                    ['Z-999', 'Unmatched', 'border-brand-900/10 bg-cream-100 text-ink/60'],
                  ].map(([unit, status, tone]) => (
                    <div key={unit} className="flex items-center justify-between py-2.5">
                      <span className="text-sm font-medium text-ink">{unit}</span>
                      <StatusPill tone={tone}>{status}</StatusPill>
                    </div>
                  ))}
                </div>
              </BentoCard>

              <BentoCard
                className="lg:col-span-4"
                icon={Users}
                title="Contractor view"
                body="Contractors get a short list of assigned work, not the portfolio."
              >
                <ul className="space-y-2.5">
                  {[
                    ['A-101', 'Kitchen sink P-trap'],
                    ['A-103', 'Bedroom AC'],
                    ['B-203', 'Exhaust fan'],
                  ].map(([unit, job]) => (
                    <li
                      key={unit}
                      className="flex items-center justify-between gap-3 border-b border-brand-900/5 pb-2.5 last:border-0 last:pb-0"
                    >
                      <span className="text-sm text-ink/70">{job}</span>
                      <span className="text-[11px] font-semibold text-brand-700">{unit}</span>
                    </li>
                  ))}
                </ul>
              </BentoCard>

              <BentoCard
                className="lg:col-span-4"
                icon={Download}
                title="CSV export"
                body="The manager can take the rent roll out without retyping it."
              >
                <div className="flex items-center justify-between border-y border-brand-900/10 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-ink/40" />
                    <span className="truncate text-sm text-ink/70">rent-roll-2026-03.csv</span>
                  </div>
                  <Download className="h-4 w-4 shrink-0 text-ink/40" />
                </div>
                <p className="mt-3 text-xs text-ink/50">Manager only. One row per active unit.</p>
              </BentoCard>

              <BentoCard
                className="lg:col-span-6"
                icon={Search}
                title="Search and filters"
                body="Search descriptions and filter by unit, status, priority, or contractor. Paging and totals come from the server."
              >
                <div className="border-y border-brand-900/10 py-3">
                  <div className="flex items-center gap-2 rounded-lg border border-brand-900/10 bg-cream-50 px-3 py-2 text-sm text-ink/45">
                    <Search className="h-4 w-4" />
                    Search requests
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['Unit', 'Status', 'Priority', 'Contractor'].map((filter) => (
                      <span
                        key={filter}
                        className="rounded-md border border-brand-900/10 bg-white px-2 py-1 text-[11px] font-medium text-ink/60"
                      >
                        {filter}
                      </span>
                    ))}
                  </div>
                </div>
              </BentoCard>

              <BentoCard
                className="lg:col-span-6"
                icon={History}
                title="Read-only timeline"
                body="Every status change, assignment, and note is appended. There is no edit or delete route."
              >
                <ol className="space-y-3 border-l border-brand-900/10 pl-4">
                  {[
                    ['Created', 'Reported with High priority'],
                    ['Contractor assigned', 'Ravi Kumar'],
                    ['Status changed', 'Triaged to Scheduled'],
                  ].map(([title, detail]) => (
                    <li key={title} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-600 ring-4 ring-white" />
                      <p className="text-xs font-semibold text-ink">{title}</p>
                      <p className="text-xs text-ink/50">{detail}</p>
                    </li>
                  ))}
                </ol>
              </BentoCard>
            </div>
          </div>
        </section>

        <section id="workflow" className="scroll-mt-20 border-b border-brand-900/10">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <SectionHeading
                  title="The lifecycle is not a suggestion."
                  description="Every request follows the same four steps. The API rejects skipped or backward moves, so the record stays honest."
                />

                <div className="mt-8">
                  {WORKFLOW.map((step, index) => (
                    <div key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
                      {index < WORKFLOW.length - 1 && (
                        <span className="absolute left-4 top-8 h-full w-px bg-brand-900/10" />
                      )}
                      <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-900/15 bg-cream-50 text-xs font-semibold text-brand-700">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold text-ink">{step.title}</h3>
                        <p className="mt-1 max-w-[45ch] text-sm leading-relaxed text-ink/60">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-brand-900/10 bg-brand-950 p-6 text-cream-100 sm:p-8">
                  <h3 className="font-display text-2xl font-semibold tracking-tight">
                    Rules the API enforces
                  </h3>
                  <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
                    {RULES.map((rule) => (
                      <li
                        key={rule}
                        className="flex gap-3 py-3.5 text-sm leading-relaxed text-cream-100/75"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" strokeWidth={2.5} />
                        {rule}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 border-t border-white/10 pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cream-200/50">
                      Example event
                    </p>
                    <p className="mt-2 text-sm text-cream-50">
                      Status changed from Triaged to Scheduled by John Doe.
                    </p>
                    <p className="mt-1 text-xs text-cream-200/50">
                      Written to the timeline. No edit or delete route.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="roles" className="scroll-mt-20 border-b border-brand-900/10 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <SectionHeading
              title="Two roles. One record."
              description="Managers get the portfolio. Contractors get the work assigned to them. The boundary is enforced on the server."
            />

            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              <div className="card p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Building2 className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold text-ink">Property manager</h3>
                    <p className="text-sm text-ink/50">The whole portfolio</p>
                  </div>
                </div>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {MANAGER.map((item) => (
                    <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-ink/65">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" strokeWidth={2.5} />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-brand-900/10 bg-brand-950 p-6 text-cream-100 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-cream-50">
                    <Wrench className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold text-cream-50">
                      Maintenance contractor
                    </h3>
                    <p className="text-sm text-cream-200/50">Only assigned work</p>
                  </div>
                </div>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {CONTRACTOR.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2.5 text-sm leading-relaxed text-cream-100/65"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" strokeWidth={2.5} />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="demo" className="scroll-mt-20 border-b border-brand-900/10">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <div className="overflow-hidden rounded-3xl bg-brand-950 text-cream-50">
              <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                    Open the demo. Poke at the record.
                  </h2>
                  <p className="mt-4 max-w-[55ch] text-base leading-relaxed text-cream-100/70">
                    Sign in as a manager to see rent, alerts, and the portfolio. Sign in as a
                    contractor to see only assigned work.
                  </p>
                  <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                    <Link
                      to="/login?demo=manager"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cream-50 px-4 py-2.5 text-sm font-semibold text-brand-900 transition-colors hover:bg-white"
                    >
                      Manager demo
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login?demo=contractor"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cream-100/25 px-4 py-2.5 text-sm font-semibold text-cream-50 transition-colors hover:bg-white/10"
                    >
                      Contractor demo
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="border-t border-white/10">
                    <div className="border-b border-white/10 py-4">
                      <p className="text-xs font-semibold text-cream-50">Property manager</p>
                      <p className="mt-1 text-sm text-cream-200/70">manager@vasati.demo</p>
                      <p className="text-sm text-cream-200/70">Manager@123</p>
                    </div>
                    <div className="border-b border-white/10 py-4">
                      <p className="text-xs font-semibold text-cream-50">Contractor (Ravi)</p>
                      <p className="mt-1 text-sm text-cream-200/70">ravi@vasati.demo</p>
                      <p className="text-sm text-cream-200/70">Contractor@123</p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs text-cream-200/50">
                    The login page fills these for you.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-20 border-b border-brand-900/10 bg-white">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-24">
            <SectionHeading title="Questions, answered." align="center" />
            <div className="mt-8 border-t border-brand-900/10">
              {FAQS.map((item) => (
                <FaqItem key={item.q} q={item.q}>
                  {item.a}
                </FaqItem>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-brand-950 text-cream-100">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
            <div>
              <Logo tone="light" />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream-200/60">
                Rent, repairs, and records for small property teams.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cream-200/40">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-sm text-cream-200/60">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="transition-colors hover:text-cream-50">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cream-200/40">
                Access
              </p>
              <ul className="mt-3 space-y-2 text-sm text-cream-200/60">
                <li>
                  <Link to="/login" className="transition-colors hover:text-cream-50">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/login?demo=manager" className="transition-colors hover:text-cream-50">
                    Manager demo
                  </Link>
                </li>
                <li>
                  <Link to="/login?demo=contractor" className="transition-colors hover:text-cream-50">
                    Contractor demo
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-cream-100/10 pt-5 text-xs text-cream-200/50 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Vasati.</p>
            <p>Rent, repairs, and records.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
