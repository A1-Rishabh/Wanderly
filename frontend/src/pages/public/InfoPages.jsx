import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import siteConfig from '../../config/siteConfig.js';
import { getPublicStats } from '../../services/api.js';

const FEATURES = [
  {
    title: 'Curated Destinations',
    description:
      'Explore heritage cities, Himalayan valleys, backwaters, and islands with clear seasonal and budget guidance.',
  },
  {
    title: 'Verified Providers',
    description:
      'Every provider is reviewed and approved by platform administrators before publishing packages.',
  },
  {
    title: 'No Double Bookings',
    description:
      'Live seat tracking per start date prevents overbooking in our booking system. Book in minutes, and the provider confirms your booking.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Explore',
    description: 'Browse Indian destinations and packages filtered by season, budget, and travel style.',
  },
  {
    step: '02',
    title: 'Plan',
    description: 'Shortlist destinations and organize your day-by-day itinerary with activities and costs.',
  },
  {
    step: '03',
    title: 'Book',
    description: 'Pick an available date and book in minutes, and the provider confirms your booking.',
  },
  {
    step: '04',
    title: 'Travel & Review',
    description: 'Enjoy your trip and share a verified rating and review once your journey is completed.',
  },
];

export const About = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    getPublicStats()
      .then((res) => {
        if (active) setStats(res.data || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    { label: 'Destinations', value: stats?.destinations },
    { label: 'Packages', value: stats?.packages },
    { label: 'Providers', value: stats?.providers },
    { label: 'Bookings', value: stats?.bookings },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip">
      <Navbar />
      <main className="flex-1">
        {/* 1. Intro / Centered Hero + India Photo */}
        <section className="bg-canvas py-10 sm:py-12">
          <div className="mx-auto max-w-[1600px] space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-4 text-center">
              <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                Our Story
              </span>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                About {siteConfig.brandName}.
              </h1>
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                {siteConfig.brandName} helps travellers across India discover destinations, build
                day-by-day trip plans, and book verified local tours and stays in one place. We focus
                on clear pricing, reliable providers, and a simple booking system from planning to
                return.
              </p>
            </div>

            <figure className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-subtle-border bg-surface shadow-sm">
              <div className="h-64 w-full sm:h-80">
                <img
                  src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=80"
                  alt="Hawa Mahal in Jaipur, Rajasthan, India"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-muted">
                <span>Hawa Mahal, Jaipur — Curated travel across India</span>
                <span>
                  Photo credit:{' '}
                  <a
                    href="https://unsplash.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    Unsplash
                  </a>
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* 2. Three Feature Cards */}
        <section className="border-y border-subtle-border bg-surface/70 py-10 sm:py-12">
          <div className="mx-auto max-w-[1600px] space-y-6 px-4 sm:px-6 lg:px-8">
            <h2 className="text-center font-heading text-2xl font-bold text-ink">
              Why {siteConfig.brandName}
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {FEATURES.map((feat) => (
                <div key={feat.title} className="card flex h-full flex-col p-6">
                  <h3 className="font-heading text-base font-bold text-primary">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feat.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. How It Works (4 steps) */}
        <section className="bg-canvas py-10 sm:py-12">
          <div className="mx-auto max-w-[1600px] space-y-6 px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-bold text-ink">How It Works</h2>
              <p className="mt-1 text-sm text-muted">
                From discovering your next spot to sharing your review.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="card flex h-full flex-col p-5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 font-heading text-xs font-extrabold text-primary">
                    {item.step}
                  </span>
                  <h3 className="mt-3 font-heading text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Live Platform Numbers */}
        <section className="border-y border-subtle-border bg-surface/70 py-10 sm:py-12">
          <div className="mx-auto max-w-[1600px] space-y-6 px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-bold text-ink">Platform Snapshot</h2>
              <p className="mt-1 text-sm text-muted">
                Live numbers pulled directly from our active travel catalog.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {statCards.map((stat) => (
                <div
                  key={stat.label}
                  className="card flex h-full flex-col items-center justify-center p-6 text-center"
                >
                  <p className="font-heading text-3xl font-extrabold text-primary">
                    {typeof stat.value === 'number' ? stat.value.toLocaleString('en-IN') : '—'}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Audience Cards: For Travellers & For Providers */}
        <section className="bg-canvas py-10 sm:py-12">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="card flex h-full flex-col justify-between gap-5 p-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    For Travellers
                  </span>
                  <h3 className="font-heading text-xl font-bold text-ink">
                    Plan and book with clarity
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">
                    Explore Indian destinations, save your shortlist, build day-by-day itineraries,
                    and book packages with transparent INR pricing and live seat availability.
                  </p>
                </div>
                <div>
                  <Link to="/destinations">
                    <Button>Start Exploring</Button>
                  </Link>
                </div>
              </div>

              <div className="card flex h-full flex-col justify-between gap-5 p-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-accent-hover dark:text-accent">
                    For Providers
                  </span>
                  <h3 className="font-heading text-xl font-bold text-ink">
                    Host verified tours, stays, and activities
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">
                    Apply as a travel provider, get approved by administrators, publish your packages
                    with date capacities, and confirm traveller bookings from one dashboard.
                  </p>
                </div>
                <div>
                  <Link
                    to={
                      user?.role === 'provider'
                        ? '/provider/packages'
                        : user?.role === 'admin'
                        ? '/admin/packages'
                        : '/register'
                    }
                  >
                    <Button variant="secondary">
                      {user?.role === 'provider'
                        ? 'Manage My Packages'
                        : user?.role === 'admin'
                        ? 'Review Packages'
                        : 'List Your Tours'}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Contact Line & Image Credits / Libraries Link */}
        <section className="border-t border-subtle-border bg-surface/70 py-8">
          <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-4 text-center text-sm text-muted sm:flex-row sm:px-6 sm:text-left lg:px-8">
            <p>
              Have questions or feedback?{' '}
              <Link to="/contact" className="font-semibold text-primary hover:underline">
                Get in touch via our Contact page →
              </Link>
            </p>
            <Link to="/terms#credits" className="text-xs font-medium text-muted hover:text-primary hover:underline">
              Image credits and libraries
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    showToast('Thank you! Your inquiry has been logged for our support team.', 'success');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-ink">Contact Us</h1>
          <p className="mt-1 text-sm text-muted">
            Questions about a booking or provider onboarding? Reach us at {siteConfig.supportEmail}.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <Input
            label="Your Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Textarea
            label="Message"
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />
          <Button type="submit">Send Message</Button>
        </form>
      </main>
      <Footer />
    </div>
  );
};

const FAQS = [
  {
    q: 'What payment methods are supported?',
    a: 'Wanderly supports UPI, Credit/Debit Cards, and Net Banking during checkout in Indian Rupees (INR), including 5% GST.',
  },
  {
    q: 'What is the booking cancellation policy?',
    a: 'Pending or Confirmed bookings can be cancelled at least 3 days before startDate. Reserved seats are released automatically and eligible refunds are initiated to your original payment method.',
  },
  {
    q: 'How do providers get approved?',
    a: 'Providers register in a pending state. An admin reviews and approves or rejects them from the Admin Users console before they can publish packages.',
  },
  {
    q: 'When can I write a review?',
    a: 'You can submit one verified review per booking once the booking status reaches Completed (after endDate).',
  },
];

export const FAQ = () => {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-extrabold text-ink">Frequently Asked Questions</h1>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left font-heading text-base font-semibold text-ink"
              >
                <span>{item.q}</span>
                <span className="text-primary">{openIdx === idx ? '−' : '+'}</span>
              </button>
              {openIdx === idx && (
                <div className="border-t border-subtle-border px-5 py-3 text-sm text-muted">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const Terms = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#credits') {
      document.getElementById('credits')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-extrabold text-ink">Terms & Policies</h1>
        <div className="card space-y-4 p-6 text-sm leading-relaxed text-muted">
          <p>
            <strong className="text-ink">1. Booking & Payments:</strong> {siteConfig.brandName} connects
            travellers with curated Indian tour and stay providers. Payments reserve seats and remain
            Pending until confirmed by the provider.
          </p>
          <p>
            <strong className="text-ink">2. Pricing & Taxes:</strong> All prices are stored and
            displayed in whole Indian Rupees (INR), with 5% GST calculated server-side.
          </p>
          <p>
            <strong className="text-ink">3. Cancellations & Refunds:</strong> Travellers may cancel
            eligible Pending or Confirmed bookings at least 3 days prior to startDate.
          </p>
        </div>

        <section id="credits" className="card space-y-3 p-6 text-sm leading-relaxed text-muted">
          <h2 className="font-heading text-lg font-bold text-ink">Image Credits & Libraries</h2>
          <p>
            <strong className="text-ink">Photography:</strong> Destination and package photography is
            sourced from{' '}
            <a
              href="https://unsplash.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              Unsplash
            </a>{' '}
            under the Unsplash License.
          </p>
          <p>
            <strong className="text-ink">Open-Source Libraries:</strong> Built with React, React
            Router, Vite, Tailwind CSS, Axios, Express, Mongoose, JSON Web Tokens (`jsonwebtoken`),
            and `bcryptjs`.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
};
