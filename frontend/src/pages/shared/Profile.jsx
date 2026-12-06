import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatDate } from '../../utils/format.js';
import { changePassword } from '../../services/api.js';
import {
  addSavedTraveller,
  deleteSavedTraveller,
  updateProfile,
  updateSavedTraveller,
} from '../../services/api.js';

const compressAvatarFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

const Profile = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({
    name: '',
    phone: '',
    bio: '',
    avatarUrl: '',
    interestsText: '',
    budgetRange: '',
    preferredSeason: '',
    businessName: '',
    description: '',
    website: '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [traveller, setTraveller] = useState({ name: '', age: '', relation: '' });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      phone: user.phone || '',
      bio: user.bio || '',
      avatarUrl: user.avatarUrl || '',
      interestsText: (user.preferences?.interests || []).join(', '),
      budgetRange: user.preferences?.budgetRange || '',
      preferredSeason: user.preferences?.preferredSeason || '',
      businessName: user.providerProfile?.businessName || '',
      description: user.providerProfile?.description || '',
      website: user.providerProfile?.website || '',
    });
  }, [user]);

  const initials = (profile.name || user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return showToast('Please select a valid image file (PNG, JPG, WebP).', 'error');
    }
    if (file.size > 5 * 1024 * 1024) {
      return showToast('Image must be under 5 MB.', 'error');
    }

    setSaving('avatar');
    try {
      const dataUrl = await compressAvatarFile(file);
      const res = await updateProfile({ avatarUrl: dataUrl });
      setUser(res.data.user);
      setProfile((prev) => ({ ...prev, avatarUrl: dataUrl }));
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to upload photo', 'error');
    } finally {
      setSaving('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setSaving('avatar');
    try {
      const res = await updateProfile({ avatarUrl: '' });
      setUser(res.data.user);
      setProfile((prev) => ({ ...prev, avatarUrl: '' }));
      showToast('Profile photo removed', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove photo', 'error');
    } finally {
      setSaving('');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving('profile');
    try {
      const payload = {
        name: profile.name,
        phone: profile.phone,
        bio: profile.bio,
      };
      if (user?.role === 'traveller') {
        payload.preferences = {
          interests: profile.interestsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          budgetRange: profile.budgetRange,
          preferredSeason: profile.preferredSeason,
        };
      }
      if (user?.role === 'provider') {
        payload.providerProfile = {
          businessName: profile.businessName,
          description: profile.description,
          website: profile.website,
        };
      }
      const res = await updateProfile(payload);
      setUser(res.data.user);
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving('');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving('password');
    try {
      await changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update password', 'error');
    } finally {
      setSaving('');
    }
  };

  const handleSaveTraveller = async (e) => {
    e.preventDefault();
    setSaving('traveller');
    try {
      const payload = { name: traveller.name, age: Number(traveller.age), relation: traveller.relation };
      const res = editingId
        ? await updateSavedTraveller(editingId, payload)
        : await addSavedTraveller(payload);
      setUser((prev) => ({ ...prev, savedTravellers: res.data.travellers }));
      setTraveller({ name: '', age: '', relation: '' });
      setEditingId(null);
      showToast(editingId ? 'Traveller updated' : 'Traveller added', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save traveller', 'error');
    } finally {
      setSaving('');
    }
  };

  const handleDeleteTraveller = async (id) => {
    if (!window.confirm('Remove this saved companion?')) return;
    try {
      const res = await deleteSavedTraveller(id);
      setUser((prev) => ({ ...prev, savedTravellers: res.data.travellers }));
      showToast('Traveller removed', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to remove traveller', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Profile Header & Photo Uploader */}
        <div className="card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#164E63] via-primary to-accent/70 dark:from-slate-800 dark:via-primary/40 dark:to-accent/30" />
          <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6 -mt-12">
            <div className="flex flex-wrap items-end gap-4">
              <div className="relative h-24 w-24 overflow-hidden rounded-2xl border-4 border-surface bg-primary shadow-md">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-heading text-2xl font-extrabold text-white">
                    {initials}
                  </div>
                )}
              </div>
              <div className="pt-2">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-ink">{user?.name}</h1>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold capitalize text-primary">
                    {user?.role}
                  </span>
                </div>
                <p className="text-sm text-muted">
                  {user?.email} • Joined {formatDate(user?.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <Button
                size="sm"
                loading={saving === 'avatar'}
                onClick={() => fileInputRef.current?.click()}
              >
                {profile.avatarUrl ? 'Change Photo' : 'Upload Photo'}
              </Button>
              {profile.avatarUrl && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={saving === 'avatar'}
                  onClick={handleRemoveAvatar}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Account Details */}
        <form onSubmit={handleProfileSave} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-ink">Account Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
            <Input
              label="Mobile Number"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>
          <Textarea
            label="Bio"
            placeholder="Tell fellow travellers or guests a bit about yourself..."
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
          />

          {user?.role === 'traveller' && (
            <div className="space-y-4 border-t border-subtle-border pt-4">
              <h3 className="text-sm font-bold text-ink">Travel Preferences</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Interests (comma-separated)"
                  placeholder="Heritage, Hill Station, Nature"
                  value={profile.interestsText}
                  onChange={(e) => setProfile({ ...profile, interestsText: e.target.value })}
                />
                <Input
                  label="Budget Range"
                  placeholder="₹3,000 - ₹7,000/day"
                  value={profile.budgetRange}
                  onChange={(e) => setProfile({ ...profile, budgetRange: e.target.value })}
                />
                <Input
                  label="Preferred Season"
                  placeholder="Winter"
                  value={profile.preferredSeason}
                  onChange={(e) => setProfile({ ...profile, preferredSeason: e.target.value })}
                />
              </div>
            </div>
          )}

          {user?.role === 'provider' && (
            <div className="space-y-4 border-t border-subtle-border pt-4">
              <h3 className="text-sm font-bold text-ink">Provider Business Details</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Business Name"
                  value={profile.businessName}
                  onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                />
                <Input
                  label="Website"
                  value={profile.website}
                  onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                />
              </div>
              <Input
                label="Business Description"
                value={profile.description}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" loading={saving === 'profile'}>
              Save Changes
            </Button>
          </div>
        </form>

        {/* Password Security */}
        <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-ink">Security & Password</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Current Password"
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              required
            />
            <Input
              label="New Password (min 8 chars)"
              type="password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={saving === 'password'}>
              Update Password
            </Button>
          </div>
        </form>

        {/* Saved Travellers */}
        {user?.role === 'traveller' && (
          <div className="card space-y-4 p-6">
            <div>
              <h2 className="text-lg font-bold text-ink">Saved Companions</h2>
              <p className="text-xs text-muted">
                Quick-fill frequent co-travellers during checkout.
              </p>
            </div>

            <form onSubmit={handleSaveTraveller} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Input
                placeholder="Full Name"
                value={traveller.name}
                onChange={(e) => setTraveller({ ...traveller, name: e.target.value })}
                required
              />
              <Input
                type="number"
                min={0}
                max={120}
                placeholder="Age"
                value={traveller.age}
                onChange={(e) => setTraveller({ ...traveller, age: e.target.value })}
                required
              />
              <Input
                placeholder="Relation (e.g. Spouse)"
                value={traveller.relation}
                onChange={(e) => setTraveller({ ...traveller, relation: e.target.value })}
              />
              <div className="flex gap-2">
                <Button type="submit" loading={saving === 'traveller'} className="flex-1">
                  {editingId ? 'Update' : 'Add'}
                </Button>
                {editingId && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingId(null);
                      setTraveller({ name: '', age: '', relation: '' });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(user.savedTravellers || []).length === 0 ? (
                <p className="py-3 text-sm text-muted">No saved companions yet.</p>
              ) : (
                user.savedTravellers.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between rounded-xl border border-subtle-border bg-canvas p-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 font-heading text-xs font-bold text-primary">
                        {t.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-semibold text-ink">{t.name}</p>
                        <p className="text-xs text-muted">
                          Age {t.age} {t.relation ? `• ${t.relation}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(t._id);
                          setTraveller({ name: t.name, age: String(t.age), relation: t.relation || '' });
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDeleteTraveller(t._id)}>
                        Remove
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Profile;
