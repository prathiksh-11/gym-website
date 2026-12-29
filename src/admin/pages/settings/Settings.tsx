import { Button, Input, Select, Switch, Upload, message } from 'antd';
import axios from 'axios';
import {
  BellRing,
  Building2,
  CalendarCheck2,
  Shield,
  Trash2,
  UploadCloud,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '@/api/auth.api';
import { PageHeader } from '@/components/common';
import { useBranches } from '@/hooks/useBranches';
import { useAuthStore } from '@/store/auth.store';
import { useSettingsStore } from '@/store/settings.store';
import { LeavePolicySettingsTab } from './LeavePolicySettingsTab';
import { SettingRow, SettingsPanel } from './SettingsParts';

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

const errorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    return String(error.response?.data?.message || error.message || fallback);
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: string }).message || fallback);
  }
  return fallback;
};

const splitName = (full?: string, lastName?: string) => {
  if (lastName) {
    const first = (full || '').trim();
    const lower = first.toLowerCase();
    const last = lastName.trim();
    const stripped = lower.endsWith(last.toLowerCase())
      ? first.slice(0, first.length - last.length).trim()
      : first;
    return { first: stripped || first, last };
  }
  const parts = (full || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: '', last: '' };
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
};

type SettingsTab = 'notifications' | 'leave' | 'workspace' | 'account';

const TABS: Array<{ key: SettingsTab; label: string; hint: string; icon: LucideIcon }> = [
  { key: 'notifications', label: 'Notifications', hint: 'Alerts you receive', icon: BellRing },
  { key: 'leave', label: 'Leave & Holidays', hint: 'Deductions, overtime, holidays', icon: CalendarCheck2 },
  { key: 'workspace', label: 'Workspace', hint: 'Default branch', icon: Building2 },
  { key: 'account', label: 'Account', hint: 'Name, photo, password', icon: UserRound },
];

export const Settings = () => {
  const [tab, setTab] = useState<SettingsTab>('notifications');

  useEffect(() => {
    document.title = 'Settings | Game On Fitness Admin';
  }, []);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const {
    defaultBranchId,
    pushEnabled,
    emailExpiryAlerts,
    dailySessionSummary,
    eventAlerts,
    setDefaultBranchId,
    setPushEnabled,
    setEmailExpiryAlerts,
    setDailySessionSummary,
    setEventAlerts,
  } = useSettingsStore();

  const { data: branchesData } = useBranches({ page: 1, pageSize: 200 });
  const [draftBranchId, setDraftBranchId] = useState(defaultBranchId);
  const [savingWorkspace, setSavingWorkspace] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar);
  const [avatarFile, setAvatarFile] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);

  const pushBlocked =
    typeof Notification !== 'undefined' && Notification.permission === 'denied';

  useEffect(() => {
    setDraftBranchId(defaultBranchId);
  }, [defaultBranchId]);

  useEffect(() => {
    if (tab !== 'account') return;
    let cancelled = false;

    const load = async () => {
      setLoadingProfile(true);
      try {
        const profile = await authApi.me();
        if (cancelled) return;
        setUser(profile);
        setAvatarPreview(profile.avatar);
        setAvatarFile(null);
        const names = splitName(profile.name, profile.lastName);
        setFirstName(names.first);
        setLastName(names.last);
      } catch {
        if (cancelled) return;
        setAvatarPreview(user?.avatar);
        setAvatarFile(null);
        const names = splitName(user?.name, user?.lastName);
        setFirstName(names.first);
        setLastName(names.last);
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [tab, setUser, user?.avatar, user?.lastName, user?.name]);

  const saveWorkspace = () => {
    setSavingWorkspace(true);
    setDefaultBranchId(draftBranchId);
    try {
      if (draftBranchId && draftBranchId !== 'all') {
        sessionStorage.setItem('dashboard-branch-id', draftBranchId);
      } else {
        sessionStorage.removeItem('dashboard-branch-id');
      }
    } catch {
      /* ignore */
    }
    setSavingWorkspace(false);
    message.success('Default branch will apply on dashboard and lists');
  };

  const handleAvatarChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.error('Please select an image file (PNG, JPG, WEBP)');
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('Image size must be less than 5MB');
      return false;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setAvatarFile(base64);
      setAvatarPreview(base64);
    };
    reader.readAsDataURL(file);
    return false;
  };

  const handleRemoveAvatar = () => {
    setAvatarFile('');
    setAvatarPreview(undefined);
  };

  const saveAccount = async () => {
    if (!firstName.trim()) {
      message.error('Enter your first name');
      return;
    }
    if (password && !/^\d{4}$/.test(password)) {
      message.error('Password must be 4 digits');
      return;
    }

    setSavingAccount(true);
    try {
      const next = await authApi.updateProfile({
        name: firstName.trim(),
        lastName: lastName.trim(),
        password: password || undefined,
        image: avatarFile !== null ? avatarFile : undefined,
      });
      setUser(next);
      setAvatarPreview(next.avatar);
      setAvatarFile(null);
      setPassword('');
      message.success('Account updated successfully');
    } catch (error) {
      message.error(errorMessage(error, 'Could not update account'));
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <div className="set">
      <PageHeader
        title="Settings"
        subtitle="Alerts, leave rules, workspace defaults and your account."
        extra={
          <span className="set__role">
            <Shield size={16} />
            {user?.role ?? 'Admin'}
          </span>
        }
      />

      <div className="set__layout">
        <nav className="set__nav" aria-label="Settings sections">
          {TABS.map(({ key, label, hint, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={tab === key ? 'set__nav-item is-active' : 'set__nav-item'}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
            >
              <Icon size={18} />
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="set__content">
          {tab === 'notifications' && (
            <SettingsPanel
              icon={<BellRing size={18} />}
              title="Notifications"
              hint="Choose which alerts reach you. Changes apply right away on this browser."
            >
              <SettingRow
                title="Browser push"
                hint={
                  pushBlocked
                    ? 'Blocked in this browser. Allow notifications in your site settings.'
                    : 'Get live admin alerts on this device'
                }
                muted={pushBlocked}
              >
                <Switch
                  aria-label="Browser push"
                  checked={pushEnabled}
                  disabled={pushBlocked}
                  onChange={setPushEnabled}
                />
              </SettingRow>
              <SettingRow
                title="Expiring subscriptions"
                hint="Show alerts when memberships are ending soon"
              >
                <Switch
                  aria-label="Expiring subscriptions"
                  checked={emailExpiryAlerts}
                  onChange={setEmailExpiryAlerts}
                />
              </SettingRow>
              <SettingRow title="Session alerts" hint="PT session reminders and session-end notices">
                <Switch
                  aria-label="Session alerts"
                  checked={dailySessionSummary}
                  onChange={setDailySessionSummary}
                />
              </SettingRow>
              <SettingRow title="Special event alerts" hint="Notify when new events are published">
                <Switch
                  aria-label="Special event alerts"
                  checked={eventAlerts}
                  onChange={setEventAlerts}
                />
              </SettingRow>
            </SettingsPanel>
          )}

          {tab === 'leave' && <LeavePolicySettingsTab />}

          {tab === 'workspace' && (
            <SettingsPanel
              icon={<Building2 size={18} />}
              title="Workspace"
              hint="The branch picked for you on the dashboard and list filters"
            >
              <div className="set__form">
                <label className="set-field">
                  <span>Default branch</span>
                  <Select
                    size="large"
                    value={draftBranchId}
                    onChange={setDraftBranchId}
                    options={[
                      { value: 'all', label: 'All branches' },
                      ...(branchesData?.data.map((b) => ({
                        value: b.id,
                        label: shortBranch(b.name),
                      })) ?? []),
                    ]}
                  />
                </label>
              </div>

              <div className="set__actions">
                <Button
                  type="primary"
                  size="large"
                  loading={savingWorkspace}
                  onClick={saveWorkspace}
                >
                  Save workspace
                </Button>
              </div>
            </SettingsPanel>
          )}

          {tab === 'account' && (
            <SettingsPanel
              icon={<UserRound size={18} />}
              title="Account"
              hint="Your name, photo and sign-in password"
            >
              <div className="set-account">
                <div className="set-account__avatar">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Profile" />
                  ) : (
                    <UserRound size={28} />
                  )}
                </div>
                <div className="set-account__info">
                  <h3>{user?.name ?? 'Admin user'}</h3>
                  <p>{[user?.role, user?.phone].filter(Boolean).join(' · ') || '—'}</p>
                </div>
                <div className="set-account__photo">
                  <Upload
                    showUploadList={false}
                    beforeUpload={handleAvatarChange}
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                  >
                    <Button icon={<UploadCloud size={16} />}>Change photo</Button>
                  </Upload>
                  {avatarPreview ? (
                    <Button danger icon={<Trash2 size={16} />} onClick={handleRemoveAvatar}>
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="set__form">
                <label className="set-field">
                  <span>First name</span>
                  <Input
                    size="large"
                    value={firstName}
                    disabled={loadingProfile}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </label>
                <label className="set-field">
                  <span>Last name</span>
                  <Input
                    size="large"
                    value={lastName}
                    disabled={loadingProfile}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </label>
                <label className="set-field">
                  <span>New 4-digit password</span>
                  <Input.Password
                    size="large"
                    maxLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value.replace(/\D/g, ''))}
                    placeholder="Leave blank to keep current"
                  />
                </label>
              </div>

              <div className="set__actions">
                <Button
                  type="primary"
                  size="large"
                  loading={savingAccount}
                  onClick={() => void saveAccount()}
                >
                  Save account
                </Button>
                <Link to="/profile">
                  <Button size="large">Open profile</Button>
                </Link>
              </div>
            </SettingsPanel>
          )}
        </div>
      </div>
    </div>
  );
};
