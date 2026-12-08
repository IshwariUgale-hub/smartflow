import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Layers, MapPin, UserCheck, Edit3, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { employeeService } from '../../services/employeeService';
import { departmentSchema } from '../../utils/validators';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchBar from '../../components/common/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

export function Departments() {
  const { isDemo, user, can } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(departmentSchema),
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [depts, emps] = await Promise.all([
        employeeService.getDepartments(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setDepartments(depts);
      setEmployees(emps);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingDept(null);
    reset({ name: '', code: '', headName: '', location: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    reset({
      name: dept.name,
      code: dept.code,
      headName: dept.headName,
      location: dept.location,
      description: dept.description,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editingDept) {
        await employeeService.updateDepartment(isDemo, editingDept.id, values, user);
        toast.success('Department updated.');
      } else {
        await employeeService.createDepartment(isDemo, values, user);
        toast.success('Department created.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await employeeService.deleteDepartment(isDemo, deleteTarget.id, user);
      toast.success('Department removed.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtered = departments.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.code.toLowerCase().includes(search.toLowerCase()) ||
      d.location.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner label="Loading departments..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Manage manufacturing units, shop floor bays, and department leadership."
        actions={
          can('departments:manage') && (
            <Button icon={Plus} onClick={openCreate}>
              Add Department
            </Button>
          )
        }
      />

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search by department name, code, or floor location..."
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState icon={Layers} title="No departments match your search" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dept) => {
            const memberCount = employees.filter(
              (e) => e.departmentId === dept.id && e.status === 'Active'
            ).length;
            return (
              <div
                key={dept.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {dept.code}
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                        {dept.name}
                      </h3>
                    </div>
                    {can('departments:manage') && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(dept)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          title="Edit department"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(dept)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          title="Delete department"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    {dept.description}
                  </p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                    <span>
                      Lead: <strong className="text-slate-800 dark:text-slate-200">{dept.headName}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{dept.location}</span>
                  </div>
                  <div className="pt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {memberCount} Active Employee{memberCount === 1 ? '' : 's'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department Name
              </label>
              <input
                {...register('name')}
                placeholder="e.g., CNC Machining"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department Code
              </label>
              <input
                {...register('code')}
                placeholder="e.g., CNC-06"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department Head
              </label>
              <input
                {...register('headName')}
                placeholder="Head name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.headName && (
                <p className="mt-1 text-xs text-red-600">{errors.headName.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Location / Floor
              </label>
              <input
                {...register('location')}
                placeholder="e.g., Shop Floor B"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-red-600">{errors.location.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              {...register('description')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingDept ? 'Save Department' : 'Create Department'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Department"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Departments with active employees cannot be removed.`}
        confirmLabel="Delete Department"
      />
    </div>
  );
}

export default Departments;
