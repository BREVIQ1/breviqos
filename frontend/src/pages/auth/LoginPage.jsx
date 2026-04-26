import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { login as loginApi } from '../../api/auth.api';
import { useQueryClient } from '@tanstack/react-query';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginApi(email, password);
      const { accessToken, user } = res.data.data;
      localStorage.setItem('accessToken', accessToken);
      login(user, accessToken);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      if (user.role === 'CLIENT') {
        navigate('/portal');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="font-display font-bold text-2xl text-text-primary mb-1">Welcome back</h1>
      <p className="text-text-secondary text-sm mb-4">Sign in to your BreviqOS account</p>

      <div className="bg-accent/10 border border-accent/20 rounded-lg px-4 py-3 mb-5">
        <p className="text-xs font-semibold text-accent mb-1.5">Demo credentials</p>
        <div className="space-y-0.5 text-xs text-text-muted font-mono">
          <p>admin@breviq.ai · <span className="text-text-secondary">Password123!</span> <span className="text-text-muted">(Partner)</span></p>
          <p>pm@breviq.ai · <span className="text-text-secondary">Password123!</span> <span className="text-text-muted">(Project Manager)</span></p>
          <p>client@breviq.ai · <span className="text-text-secondary">Password123!</span> <span className="text-text-muted">(Client portal)</span></p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-danger/10 border border-danger/30 rounded-lg px-4 py-3 mb-5">
          <AlertCircle size={15} className="text-danger flex-shrink-0 mt-0.5" />
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Email address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@company.com"
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-text-secondary">Password</label>
            <Link
              to="/change-password"
              className="text-xs text-accent hover:text-accent-hover transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 pr-10 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-lg px-4 py-2.5 transition-colors"
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="text-center text-xs text-text-muted mt-6">
        Client?{' '}
        <Link to="/client-login" className="text-accent hover:text-accent-hover transition-colors">
          Use the client portal
        </Link>
      </p>
    </>
  );
}
