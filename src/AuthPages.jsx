import { useState } from 'react';
import './AuthPages.css';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ page, navigate, onDemo, onAuthenticated }) {
  const isSignup = page === '/signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState('employee');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (isSignup && !name.trim()) {
      setError('Enter your full name.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your work email and password.');
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setError('Enter a valid work email address.');
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (isSignup && (password.length < 12 || password.length > 128)) {
      setError('Password must be 12–128 characters.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(isSignup ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isSignup
          ? { fullName: name.trim(), email: email.trim(), password, confirmPassword, accountType }
          : { email: email.trim(), password, accountType }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Authentication request failed.');
      const selectedRole = accountType === 'engineer' ? 'engineer' : 'employee';
      if (!result.user || !['employee', 'engineer'].includes(result.user.role) || result.user.role !== selectedRole) {
        throw new Error('The authentication service returned an invalid account profile.');
      }
      onAuthenticated(result.user, { registered: isSignup });
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the authentication service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <a className="auth-wordmark" href="/login" onClick={(event) => { event.preventDefault(); navigate('/login'); }}>
            AutoResolve <b>AI</b>
          </a>

          <div className="auth-heading">
            <h1>{isSignup ? 'Create Your Account' : 'Welcome Back!'}</h1>
            <p>{isSignup ? 'Join AutoResolve AI and simplify IT support.' : 'Sign in to continue to your workspace.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isSignup && (
              <label className="auth-field">
                <span>Full Name</span>
                <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" required />
              </label>
            )}
            <label className="auth-field">
              <span>Work Email</span>
              <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your work email" required />
            </label>
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-password-control">
                <input type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'Create a password' : 'Enter your password'} required />
                <button type="button" className="auth-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
            </label>
            <label className="auth-field">
              <span>{isSignup ? 'I am creating an account as' : 'I am signing in as'}</span>
              <select value={accountType} onChange={(event) => setAccountType(event.target.value)}>
                <option value="employee">Employee</option>
                <option value="engineer">IT Professional</option>
              </select>
            </label>
            {isSignup && (
              <label className="auth-field">
                <span>Confirm Password</span>
                <div className="auth-password-control">
                  <input type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm your password" required />
                  <button type="button" className="auth-toggle" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}>{showConfirmPassword ? 'Hide' : 'Show'}</button>
                </div>
              </label>
            )}

            {error && <p className="auth-message" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Please wait…' : isSignup ? 'Create Account' : 'Login'}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <a href={isSignup ? '/login' : '/signup'} onClick={(event) => { event.preventDefault(); navigate(isSignup ? '/login' : '/signup'); }}>
              {isSignup ? 'Login' : 'Sign Up'}
            </a>
          </p>
          <button className="auth-demo-link" type="button" onClick={onDemo}>Continue to demo workspace</button>
        </div>
      </section>

      <aside className="auth-image-side" aria-label="AutoResolve AI branding">
        <img src="/assets/autoresolve-logo.png" alt="AutoResolve AI — From IT Incident to Intelligent Resolution" />
      </aside>
    </main>
  );
}
