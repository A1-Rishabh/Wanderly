import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { useDebounce } from '../../hooks/index.js';
import {
  deleteUser,
  listAdminUsers,
  updateUserStatus,
  verifyProvider,
} from '../../services/api.js';

const ManageUsers = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const debouncedQ = useDebounce(q, 300);
  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listAdminUsers({
      page,
      limit: 12,
      ...(debouncedQ ? { q: debouncedQ } : {}),
      ...(role ? { role } : {}),
    })
      .then((res) => {
        setUsers(res.data.users || []);
        setMeta(res.meta || null);
      })
      .catch((err) => showToast(err.message || 'Failed to load users', 'error'))
      .finally(() => setLoading(false));
  }, [page, debouncedQ, role, reloadTick, showToast]);

  const handleToggleActive = async (u) => {
    try {
      await updateUserStatus(u._id, !u.isActive);
      showToast(`User ${!u.isActive ? 'activated' : 'deactivated'}`, 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Action failed', 'error');
    }
  };

  const handleVerifyProvider = async (id, status) => {
    try {
      await verifyProvider(id, status);
      showToast(`Provider ${status}`, 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this user account?')) return;
    try {
      await deleteUser(id);
      showToast('User deleted', 'info');
      reload();
    } catch (err) {
      showToast(err.message || 'Could not delete user', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink dark:text-white">Manage Users & Providers</h1>
          <p className="text-sm text-muted dark:text-slate-400">
            Approve or reject pending providers, toggle account status, or remove users.
          </p>
        </div>

        <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <Input
            placeholder="Search name, email, or business..."
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
          <Select
            value={role}
            onChange={(e) => {
              setPage(1);
              setRole(e.target.value);
            }}
          >
            <option value="">All Roles</option>
            <option value="traveller">Travellers</option>
            <option value="provider">Providers</option>
            <option value="admin">Admins</option>
          </Select>
        </div>

        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <>
            <div className="space-y-3">
              {users.map((u) => {
                const isSelf = u._id === currentUser?._id;
                return (
                  <div key={u._id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-base font-bold text-ink dark:text-white">
                          {u.name}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-ink dark:bg-slate-800 dark:text-slate-200">
                          {u.role}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-100 text-status-confirmed'
                              : 'bg-red-100 text-status-cancelled'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                        {u.role === 'provider' && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold capitalize text-status-pending">
                            {u.providerProfile?.verificationStatus || 'pending'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted dark:text-slate-400">
                        {u.email}
                        {u.providerProfile?.businessName ? ` • ${u.providerProfile.businessName}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {u.role === 'provider' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleVerifyProvider(u._id, 'approved')}
                            disabled={u.providerProfile?.verificationStatus === 'approved'}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleVerifyProvider(u._id, 'rejected')}
                            disabled={u.providerProfile?.verificationStatus === 'rejected'}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {!isSelf && (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => handleToggleActive(u)}>
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => handleDelete(u._id)}>
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination page={meta?.page || 1} totalPages={meta?.totalPages || 1} onPageChange={setPage} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ManageUsers;
