import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Activity, ShieldCheck, Zap, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [team, setTeam] = useState('Platform Reliability');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const fillDemo = () => {
    setMode('login');
    setEmail('demo@cloudpulse.dev');
    setPassword('Password123!');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          team: team.trim(),
          email: email.trim(),
          password,
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      const detailMsg = err.details?.[0]?.message;
      setError(detailMsg || err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark">
            <Activity size={18} />
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
            CloudPulse
          </span>
        </div>

        <h1>Calm, structured incident response for cloud teams.</h1>
        <p>
          Track production incidents, maintain an auditable timeline, monitor MTTR,
          and keep service-linked remediation runbooks one click away.
        </p>

        <div className="feature-list">
          <div className="feature-item">
            <Zap size={17} color="#38bdf8" />
            <span>Severity triage (P1–P4) with real-time status aggregation</span>
          </div>
          <div className="feature-item">
            <BookOpen size={17} color="#38bdf8" />
            <span>Reusable CLI runbooks auto-linked by affected service</span>
          </div>
          <div className="feature-item">
            <ShieldCheck size={17} color="#38bdf8" />
            <span>JWT-authenticated REST API backed by MongoDB &amp; Zod</span>
          </div>
        </div>
      </section>

      <section className="auth-card-wrap">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab${mode === 'login' ? ' active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab${mode === 'register' ? ' active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create account
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            {error && <div className="alert alert-error">{error}</div>}

            {mode === 'register' && (
              <>
                <div className="field">
                  <label htmlFor="auth-name">Full name</label>
                  <input
                    id="auth-name"
                    className="input"
                    placeholder="Alex Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="auth-team">Team</label>
                  <input
                    id="auth-team"
                    className="input"
                    placeholder="Cloud Reliability"
                    value={team}
                    onChange={(e) => setTeam(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ marginTop: 4 }}
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in to CloudPulse'
                : 'Create account'}
            </button>
          </form>

          <div className="demo-box">
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                Seeded demo account
              </div>
              <div className="mono" style={{ fontSize: 11.5 }}>
                demo@cloudpulse.dev / Password123!
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemo}>
              Use demo
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

