import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/index.js';
import { listNotifications } from '../../services/api.js';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import {
  BellIcon,
  BriefcaseIcon,
  CalendarIcon,
  ChartIcon,
  CompassIcon,
  CreditCardIcon,
  GridIcon,
  HeartIcon,
  MapPinIcon,
  StarIcon,
  TicketIcon,
  UserIcon,
  UsersIcon,
} from '../ui/Icons.jsx';

const NAV_BY_ROLE = {
  traveller: [
    { to: '/traveller/dashboard', label: 'Overview', Icon: GridIcon },
    { to: '/traveller/trips', label: 'My Trips', Icon: CalendarIcon },
    { to: '/traveller/saved', label: 'Saved Places', Icon: HeartIcon },
    { to: '/traveller/checkout', label: 'Checkout', Icon: CreditCardIcon },
    { to: '/traveller/bookings', label: 'My Bookings', Icon: TicketIcon },
  ],
  provider: [
    { to: '/provider/dashboard', label: 'Overview', Icon: GridIcon },
    { to: '/provider/packages', label: 'My Packages', Icon: BriefcaseIcon },
    { to: '/provider/bookings', label: 'Bookings', Icon: TicketIcon },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', Icon: GridIcon },
    { to: '/admin/destinations', label: 'Destinations', Icon: MapPinIcon },
    { to: '/admin/packages', label: 'Packages', Icon: CompassIcon },
    { to: '/admin/users', label: 'Users', Icon: UsersIcon },
    { to: '/admin/bookings', label: 'Bookings', Icon: TicketIcon },
    { to: '/admin/reviews', label: 'Reviews', Icon: StarIcon },
    { to: '/admin/reports', label: 'Reports', Icon: ChartIcon },
  ],
};

const DashboardLayout = ({ children }) => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const workspaceLinks = NAV_BY_ROLE[user?.role] || [];

  useEffect(() => {
    if (!user) return;
    listNotifications({ limit: 1 })
      .then((res) => setUnreadCount(res.meta?.unreadCount || 0))
      .catch(() => {});
  }, [user]);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive ? 'bg-primary text-white shadow-sm' : 'text-muted hover:bg-canvas hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-canvas">
      <Navbar />
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col md:flex-row">
        <aside className="w-full shrink-0 border-b border-subtle-border bg-surface p-3.5 md:w-60 md:border-b-0 md:border-r">
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-[#164E63] p-3.5 text-white shadow-sm dark:bg-slate-800/90">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-2 ring-white/25"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 font-heading text-sm font-bold text-white">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
                {user?.role} workspace
              </p>
              <p className="truncate font-heading text-sm font-bold">{user?.name}</p>
              <p className="truncate text-xs text-slate-200/80">{user?.email}</p>
            </div>
          </div>

          <p className="mb-1.5 hidden px-2 text-[10px] font-bold uppercase tracking-wider text-muted/80 md:block">
            Workspace
          </p>
          <nav className="flex flex-row gap-1.5 overflow-x-auto pb-1 md:flex-col md:pb-0">
            {workspaceLinks.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}

            <div className="my-2 hidden border-t border-subtle-border md:block" />
            <p className="mb-1 hidden px-2 text-[10px] font-bold uppercase tracking-wider text-muted/80 md:block">
              Account
            </p>

            <NavLink to="/notifications" className={linkClass}>
              <BellIcon className="h-4 w-4 shrink-0" />
              <span className="flex-1">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  {unreadCount}
                </span>
              )}
            </NavLink>

            <NavLink to="/profile" className={linkClass}>
              <UserIcon className="h-4 w-4 shrink-0" />
              <span>Profile</span>
            </NavLink>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-5 lg:p-6">{children}</main>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
