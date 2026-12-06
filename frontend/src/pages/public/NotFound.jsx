import { Link } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import Button from '../../components/ui/Button.jsx';

const NotFound = () => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold text-ink dark:text-white">Page not found</h1>
      <p className="mt-2 text-sm text-muted dark:text-slate-400">
        The route you requested does not exist.
      </p>
      <Link to="/" className="mt-6">
        <Button>Back to Home</Button>
      </Link>
    </main>
    <Footer />
  </div>
);

export default NotFound;
