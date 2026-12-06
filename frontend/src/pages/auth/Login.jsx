import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import siteConfig from '../../config/siteConfig.js';
import { isValidEmail } from '../../utils/format.js';

const ROLE_REDIRECT = {
  traveller: '/traveller/dashboard',
  provider: '/provider/dashboard',
  admin: '/admin/dashboard',
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email) || !password) {
      return setError('Please enter a valid email and password.');
    }

    setSubmitting(true);
    try {
      const user = await login({ email, password });
      showToast(`Welcome back, ${user.name}!`, 'success');
      const fromPath = location.state?.from?.pathname;
      navigate(fromPath || ROLE_REDIRECT[user.role] || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10">
        <div className="card grid w-full overflow-hidden md:grid-cols-2">
          <div className="relative hidden flex-col justify-between bg-slate-900 p-8 text-white md:flex">
            <img
              src="https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80"
              alt="Kerala Backwaters"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-teal-950/60 to-slate-950/50" />
            <div className="relative">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur">
                Welcome Back
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight">
                Your next Indian journey starts here.
              </h2>
            </div>
            <p className="relative text-sm text-slate-200">
              {siteConfig.tagline}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold text-ink dark:text-white">
              Sign in to {siteConfig.brandName}
            </h1>
            <p className="mt-1 text-sm text-muted dark:text-slate-400">
              Sign in with your email and password to continue.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-status-cancelled dark:border-red-900 dark:bg-red-950/60">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Email address"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button type="submit" loading={submitting} size="lg" className="w-full">
                Sign in
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted dark:text-slate-400">
              New to {siteConfig.brandName}?{' '}
              <Link to="/register" className="font-semibold text-primary hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Login;
