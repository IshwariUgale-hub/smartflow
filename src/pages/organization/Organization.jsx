import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Layers, Users, Mail, Phone, MapPin, Edit3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { employeeService } from '../../services/employeeService';
import { organizationSchema } from '../../utils/validators';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Organization() {
  const { isDemo, can } = useAuth();
  const [org, setOrg] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(organizationSchema) });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [orgData, deptData, empData] = await Promise.all([
          employeeService.getOrganization(isDemo),
          employeeService.getDepartments(isDemo),
          employeeService.getEmployees(isDemo),
        ]);
        setOrg(orgData);
        setDepartments(deptData);
        setEmployees(empData);
        reset(orgData);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isDemo, reset]);

  const onSave = async (values) => {
    try {
      const updated = await employeeService.updateOrganization(isDemo, org.id, values);
      setOrg(updated);
      setEditOpen(false);
      toast.success('Organization profile updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading organization profile..." />;

  const activeEmployees = employees.filter((e) => e.status === 'Active').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Profile"
        description="Facility registration details, operational configuration, and workforce summary."
        actions={
          can('org:manage') && (
            <Button
              variant="secondary"
              size="sm"
              icon={Edit3}
              onClick={() => {
                reset(org);
                setEditOpen(true);
              }}
            >
              Edit Profile
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white dark:bg-blue-600">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{org?.name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{org?.industry}</p>
              <p className="mt-1 text-xs font-mono text-slate-400">
                Registration: {org?.registrationCode}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
            <div className="flex items-start gap-2.5 text-sm">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <p className="text-xs font-medium text-slate-500">Plant Headquarters</p>
                <p className="mt-0.5 text-slate-800 dark:text-slate-200">{org?.headquarters}</p>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="text-slate-800 dark:text-slate-200">{org?.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="text-slate-800 dark:text-slate-200">{org?.contactPhone}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Link
            to="/organization/departments"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Departments
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {departments.length}
              </p>
              <p className="mt-1 text-xs text-blue-600">Manage departments →</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Layers className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/organization/employees"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Active Workforce
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {activeEmployees}{' '}
                <span className="text-sm font-normal text-slate-400">/ {employees.length}</span>
              </p>
              <p className="mt-1 text-xs text-blue-600">Manage employees →</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
          </Link>
        </div>
      </div>

      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Organization Profile"
        size="md"
      >
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Organization Name
            </label>
            <input
              {...register('name')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Industry
              </label>
              <input
                {...register('industry')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.industry && (
                <p className="mt-1 text-xs text-red-600">{errors.industry.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Registration Code
              </label>
              <input
                {...register('registrationCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Headquarters Address
            </label>
            <input
              {...register('headquarters')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Email
              </label>
              <input
                {...register('contactEmail')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.contactEmail && (
                <p className="mt-1 text-xs text-red-600">{errors.contactEmail.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Phone
              </label>
              <input
                {...register('contactPhone')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Organization;
