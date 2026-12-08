import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, BellRing, RefreshCw, LogOut, User, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import { analyticsService } from '../../services/analyticsService';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';

export function Settings() {
  const { user, isDemo, can, resetDemoWorkspace, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [overdueDigest, setOverdueDigest] = useState(true);
  const [rules, setRules] = useState(null);
  const [savingRules, setSavingRules] = useState(false);

  useEffect(() => {
    if (can('settings:manage') || can('escalation:trigger')) {
      analyticsService
        .getEscalationRules(isDemo)
        .then(setRules)
        .catch(() => {});
    }
  }, [isDemo, can]);

  const handleSaveRules = async (e) => {
    e.preventDefault();
    if (!rules) return;
    setSavingRules(true);
    try {
      const updated = await analyticsService.updateEscalationRules(isDemo, rules);
      setRules(updated);
      toast.success('Overdue escalation rules updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingRules(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Preferences"
        description="Manage workspace appearance, notification preferences, and role-authorized system rules."
        actions={
          <Link to="/settings/profile">
            <Button variant="secondary" size="sm" icon={User}>
              Edit My Profile
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Theme & Notification Preferences */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Interface & Notifications
          </h2>

          <div className="flex items-center justify-between rounded-lg border border-slate-100 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Color Theme</p>
              <p className="text-xs text-slate-500">
                Current theme: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={theme === 'dark' ? Sun : Moon}
              onClick={toggleTheme}
            >
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </Button>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-slate-100 p-4 cursor-pointer dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Task & Approval Alerts
              </p>
              <p className="text-xs text-slate-500">
                Receive alerts when tasks are assigned or approvals are pending.
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => {
                setEmailAlerts(e.target.checked);
                toast.success('Notification preference saved.');
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-slate-100 p-4 cursor-pointer dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Overdue Shift Digest
              </p>
              <p className="text-xs text-slate-500">
                Daily summary of overdue tasks and preventive maintenance alerts.
              </p>
            </div>
            <input
              type="checkbox"
              checked={overdueDigest}
              onChange={(e) => {
                setOverdueDigest(e.target.checked);
                toast.success('Digest preference saved.');
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>
        </div>

        {/* Role-gated Escalation Rules */}
        {can('settings:manage') || can('escalation:trigger') ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Overdue Escalation Rules
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Configure how overdue tasks trigger supervisor and manager escalations. In production,
              a scheduled Firebase Cloud Function evaluates these rules automatically every hour.
            </p>

            {rules && (
              <form onSubmit={handleSaveRules} className="mt-4 space-y-4">
                <label className="flex items-center justify-between text-xs font-medium">
                  <span>Enable Automated Escalation Engine</span>
                  <input
                    type="checkbox"
                    checked={rules.enabled}
                    onChange={(e) => setRules({ ...rules, enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Overdue Threshold (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={rules.overdueThresholdHours}
                      onChange={(e) =>
                        setRules({ ...rules, overdueThresholdHours: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Escalate to Manager (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={rules.escalateToManagerAfterHours}
                      onChange={(e) =>
                        setRules({
                          ...rules,
                          escalateToManagerAfterHours: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <Button type="submit" size="sm" loading={savingRules}>
                  Save Escalation Rules
                </Button>
              </form>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
              <Shield className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold">System Administration</h2>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              System-wide escalation rules and organization settings are restricted to Super Admin
              and Manager roles. Your current role is <strong>{user?.role}</strong>.
            </p>
          </div>
        )}
      </div>

      {/* Session & Demo Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Session Controls</p>
          <p className="text-xs text-slate-500">
            Signed in as {user?.fullName} ({user?.role})
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isDemo && (
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={resetDemoWorkspace}>
              Reset Demo Data
            </Button>
          )}
          <Button variant="danger" size="sm" icon={LogOut} onClick={logout}>
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Settings;
