import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = [
  {
    key: 'manager',
    label: 'Property manager',
    email: 'manager@vasati.demo',
    pass: 'Manager@123',
    hint: 'Full portfolio, rent, alerts, and assignments',
  },
  {
    key: 'contractor',
    label: 'Maintenance contractor',
    email: 'ravi@vasati.demo',
    pass: 'Contractor@123',
    hint: 'Assigned repairs only, no rent data',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const demo = searchParams.get('demo');
    const match = DEMO_ACCOUNTS.find((a) => a.key === demo);
    if (match) {
      setEmail(match.email);
      setPassword(match.pass);
    }
  }, [searchParams]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  }

  function fillCredentials(demo) {
    setEmail(demo.email);
    setPassword(demo.pass);
    setError('');
  }

  return (
    <div className="min-h-screen bg-cream-50 lg:grid lg:grid-cols-2">
      <aside className="hidden bg-brand-950 p-10 text-cream-100 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div>
          <Link to="/" aria-label="Back to Vasati home">
            <Logo tone="light" />
          </Link>
        </div>

        <div className="max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Property management in one place.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-cream-100/70">
            Track rent, assign repairs, and keep a clear record of every unit and contractor.
          </p>

          <ul className="mt-7 space-y-3">
            {[
              'Rent and payment history',
              'Maintenance workflow',
              'Contractor access',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-cream-100/75">
                <Check className="h-4 w-4 shrink-0 text-brand-300" strokeWidth={2.5} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-cream-200/50">
          <ShieldCheck className="h-4 w-4 text-brand-400" />
          Roles are enforced on the server.
        </div>
      </aside>

      <main className="flex min-h-screen flex-col justify-center px-5 py-12 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" aria-label="Back to Vasati home">
              <Logo />
            </Link>
            <Link to="/" className="btn-ghost">
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-ink/60">Use a demo account or your own credentials.</p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@vasati.demo"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Signing in...' : 'Sign in'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-xs font-medium text-ink/50">Demo accounts</p>

            <div className="mt-3 grid gap-2.5">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => fillCredentials(demo)}
                  className="flex items-center justify-between gap-3 rounded-lg border border-brand-900/10 bg-white p-3.5 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{demo.label}</p>
                    <p className="truncate text-xs text-ink/50">{demo.hint}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-medium text-brand-700">
                    Use
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-3 text-xs text-ink/60">Select an account to fill the form.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
