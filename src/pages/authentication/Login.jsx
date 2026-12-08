import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Factory, Lock, Mail, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { loginSchema } from '../../utils/validators';
import { ROLE_LIST, ROLE_DESCRIPTIONS, ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';

export function Login() {
  const { loginWithFirebase, enterDemoMode, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [selectedDemoRole, setSelectedDemoRole] = useState(ROLES.SUPER_ADMIN);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await loginWithFirebase(values.email, values.password);
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.message);
      toast.error(err.message);
    }
  };

  const handleLaunchDemo = () => {
    enterDemoMode(selectedDemoRole);
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-4xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-white shadow-md dark:bg-blue-600">
            <Factory className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            SmartFlow Operations Platform
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Industrial Task, Workflow Approval & Equipment Maintenance Management
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: Firebase Auth Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Organization Sign In
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Authenticate via Firebase Authentication & Express RBAC API
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Firebase Web SDK Not Configured</p>
                  <p className="mt-0.5">
                    Set <code className="font-mono">VITE_FIREBASE_*</code> variables in{' '}
                    <code className="font-mono">.env</code> to enable live Firebase login, or use
                    Demo Mode on the right.
                  </p>
                </div>
              </div>
            )}

            {serverError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    placeholder="name@company.com"
                    {...register('email')}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password')}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                loading={isSubmitting}
                disabled={!isFirebaseConfigured}
              >
                Sign In with Firebase
              </Button>
            </form>
          </div>

          {/* Right: Interactive Demo Mode Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-gradient-to-br from-navy-900 to-navy-800 p-6 text-white shadow-md sm:p-8">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/20 px-3 py-1 text-xs font-medium text-blue-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Prototype Demo Workspace
              </div>
              <h2 className="mt-4 text-lg font-semibold">Explore SmartFlow Without Setup</h2>
              <p className="mt-1 text-xs text-slate-300">
                Test role-based dashboards, task dependencies, multi-stage approvals, and
                equipment maintenance using realistic seed data for{' '}
                <strong>BharatForge Precision Systems</strong>.
              </p>

              <div className="mt-5 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Select Demo Role
                </p>
                {ROLE_LIST.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedDemoRole(role)}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      selectedDemoRole === role
                        ? 'border-blue-400 bg-blue-600/25 shadow-sm'
                        : 'border-slate-700 bg-slate-800/40 hover:border-slate-600 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{role}</span>
                      {selectedDemoRole === role && (
                        <span className="rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      {ROLE_DESCRIPTIONS[role]}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={handleLaunchDemo}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-500"
              size="lg"
            >
              <span>Launch Demo as {selectedDemoRole}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
