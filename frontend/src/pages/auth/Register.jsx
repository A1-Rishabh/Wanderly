import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import siteConfig from '../../config/siteConfig.js';
import { isValidEmail, isValidIndianPhone } from '../../utils/format.js';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  role: 'traveller',
  businessName: '',
  businessDescription: '',
};

const Register = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters.');
    if (!isValidEmail(form.email)) return setError('Please enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.phone && !isValidIndianPhone(form.phone)) {
      return setError('Please enter a valid 10-digit Indian mobile number.');
    }
    if (form.role === 'provider' && form.businessName.trim().length < 2) {
      return setError('Business name is required for provider accounts.');
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    };
    if (form.phone.trim()) payload.phone = form.phone.trim();
    if (form.role === 'provider') {
      payload.providerProfile = {
        businessName: form.businessName.trim(),
        description: form.businessDescription.trim(),
      };
    }

    setSubmitting(true);
    try {
      const user = await register(payload);
      showToast('Account created successfully!', 'success');
      navigate(user.role === 'provider' ? '/provider/dashboard' : '/traveller/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="card w-full max-w-lg p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-ink dark:text-white">
            Create your {siteConfig.brandName} account
          </h1>
          <p className="mt-1 text-sm text-muted dark:text-slate-400">
            Join as a Traveller to plan & book trips, or as a Provider to host tours and stays.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-status-cancelled dark:border-red-900 dark:bg-red-950/60">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {['traveller', 'provider'].map((roleOption) => (
                <button
                  key={roleOption}
                  type="button"
                  onClick={() => updateField('role', roleOption)}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                    form.role === roleOption
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-subtle-border text-muted hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {roleOption}
                </button>
              ))}
            </div>

            <Input
              label="Full Name"
              name="name"
              placeholder="Riya Sharma"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              required
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              placeholder="riya@example.com"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              required
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Password (min 8 chars)"
                name="password"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                required
              />
              <Input
                label="Mobile Number (optional)"
                name="phone"
                placeholder="9876543210"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
              />
            </div>

            {form.role === 'provider' && (
              <div className="space-y-4 rounded-lg border border-subtle-border bg-slate-bg p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <Input
                  label="Business / Agency Name"
                  name="businessName"
                  placeholder="Saffron Trails India"
                  value={form.businessName}
                  onChange={(e) => updateField('businessName', e.target.value)}
                  required
                />
                <Textarea
                  label="Business Description"
                  name="businessDescription"
                  placeholder="Tell travellers about your tours, stays, or local experiences..."
                  value={form.businessDescription}
                  onChange={(e) => updateField('businessDescription', e.target.value)}
                />
                <p className="text-xs text-muted dark:text-slate-400">
                  Note: Provider accounts start in pending verification until approved by an admin.
                </p>
              </div>
            )}

            <Button type="submit" loading={submitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Register;
