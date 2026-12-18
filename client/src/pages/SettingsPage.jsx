import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, Monitor, KeyRound, User as UserIcon, LogOut } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { themePreference, setThemePreference } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    title: user?.title || '',
    department: user?.department || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.patch('/users/profile', profile);
      updateUser(res.data.data.user);
      addToast({ title: 'Profile updated', type: 'success' });
    } catch (err) {
      addToast({ title: 'Update failed', description: err.message, type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (pref) => {
    setThemePreference(pref);
    try {
      const res = await api.patch('/users/profile', { themePreference: pref });
      updateUser(res.data.data.user);
    } catch {
      // Local theme still applies even if profile sync fails
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (passwords.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.patch('/users/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      addToast({ title: 'Password changed', description: 'Your password has been updated.', type: 'success' });
    } catch (err) {
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Profile &amp; Settings</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your account details, appearance, and security credentials
        </p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Profile Information</CardTitle>
          </div>
          <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium uppercase text-muted-foreground">
            {user?.role}
          </span>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="flex items-center gap-4 pb-2">
              <Avatar name={user?.name} color={user?.avatarColor} size="lg" />
              <div>
                <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-foreground mb-1.5">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label htmlFor="prof-title" className="block text-xs font-medium text-foreground mb-1.5">
                  Job Title
                </label>
                <input
                  id="prof-title"
                  type="text"
                  value={profile.title}
                  onChange={(e) => setProfile((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-dept" className="block text-xs font-medium text-foreground mb-1.5">
                Department
              </label>
              <input
                id="prof-dept"
                type="text"
                value={profile.department}
                onChange={(e) => setProfile((p) => ({ ...p, department: e.target.value }))}
                className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={savingProfile}>
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ].map(({ id, label, icon: Icon }) => {
              const active = themePreference === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleThemeSelect(id)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Security / Change Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Change Password</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {passwordError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                {passwordError}
              </div>
            )}

            <div>
              <label htmlFor="cur-pw" className="block text-xs font-medium text-foreground mb-1.5">
                Current Password
              </label>
              <input
                id="cur-pw"
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="new-pw" className="block text-xs font-medium text-foreground mb-1.5">
                  New Password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
                />
              </div>
              <div>
                <label htmlFor="conf-pw" className="block text-xs font-medium text-foreground mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="conf-pw"
                  type="password"
                  required
                  value={passwords.confirmNewPassword}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, confirmNewPassword: e.target.value }))
                  }
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={savingPassword}>
                Update Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Session */}
      <Card>
        <CardContent className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-foreground">Sign out of CloudDesk</p>
            <p className="text-xs text-muted-foreground">
              End your current session on this browser.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
