import { Link } from 'react-router-dom';
import siteConfig from '../../config/siteConfig.js';
import { useAuth } from '../../hooks/index.js';
import { MountainLogoIcon } from '../ui/Icons.jsx';

const EXPLORE_GROUP = {
  title: 'Explore',
  links: [
    { label: 'Destinations', to: '/destinations' },
    { label: 'Packages', to: '/packages' },
    { label: 'Heritage', to: '/destinations?category=Heritage' },
  ],
};

const ROLE_MIDDLE_GROUP = {
  admin: {
    title: 'Admin',
    links: [
      { label: 'Overview', to: '/admin/dashboard' },
      { label: 'Manage Users', to: '/admin/users' },
      { label: 'Manage Bookings', to: '/admin/bookings' },
    ],
  },
  provider: {
    title: 'Provider',
    links: [
      { label: 'Dashboard', to: '/provider/dashboard' },
      { label: 'My Packages', to: '/provider/packages' },
      { label: 'Booking Requests', to: '/provider/bookings' },
    ],
  },
  traveller: {
    title: 'Plan',
    links: [
      { label: 'Trip Planner', to: '/traveller/trips' },
      { label: 'My Bookings', to: '/traveller/bookings' },
      { label: 'Saved Places', to: '/traveller/saved' },
    ],
  },
  guest: {
    title: 'Get Started',
    links: [
      { label: 'Browse Trips', to: '/packages' },
      { label: 'Sign In', to: '/login' },
      { label: 'List Your Tours', to: '/register' },
    ],
  },
};

const COMPANY_GROUP = {
  title: 'Company',
  links: [
    { label: 'About', to: '/about' },
    { label: 'FAQ', to: '/faq' },
    { label: 'Contact & Support', to: '/contact' },
  ],
};

const Footer = () => {
  const { user } = useAuth();
  const middleGroup = ROLE_MIDDLE_GROUP[user?.role] || ROLE_MIDDLE_GROUP.guest;
  const navGroups = [EXPLORE_GROUP, middleGroup, COMPANY_GROUP];

  return (
    <footer className="border-t border-subtle-border bg-surface text-muted">
      <div className="h-[2px] w-full bg-gradient-to-r from-primary/70 via-accent/80 to-primary/50" />
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
          <div className="space-y-2 md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-xl font-extrabold text-ink transition-opacity hover:opacity-85"
            >
              <MountainLogoIcon className="h-5 w-6 text-primary" />
              <span>{siteConfig.brandName}.</span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-muted">{siteConfig.tagline}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[11px]">
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="font-semibold text-ink transition-colors hover:text-primary"
              >
                {siteConfig.supportEmail}
              </a>
              <span aria-hidden="true" className="text-muted/50">
                •
              </span>
              <span>All prices in INR ({siteConfig.currencySymbol})</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 md:col-span-7">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-2">
                <h4 className="font-heading text-[11px] font-bold uppercase tracking-wider text-ink">
                  {group.title}
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {group.links.map((item) => (
                    <li key={item.to}>
                      <Link to={item.to} className="transition-colors hover:text-primary">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-subtle-border pt-4 text-[11px] sm:flex-row">
          <p>
            © {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/terms" className="transition-colors hover:text-primary">
              Terms & Policies
            </Link>
            <span className="hidden text-muted/70 sm:inline">India</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
