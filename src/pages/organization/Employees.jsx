import { useEffect, useState, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Eye, Edit3, UserX, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { employeeService } from '../../services/employeeService';
import { employeeSchema } from '../../utils/validators';
import { ROLE_LIST, EMPLOYMENT_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Employees() {
  const { isDemo, user, can } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [viewingEmp, setViewingEmp] = useState(null);
  const [statusToggleTarget, setStatusToggleTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(employeeSchema) });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empData, deptData] = await Promise.all([
        employeeService.getEmployees(isDemo),
        employeeService.getDepartments(isDemo),
      ]);
      setEmployees(empData);
      setDepartments(deptData);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments]
  );

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        emp.fullName.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.designation.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'ALL' || emp.departmentId === deptFilter;
      const matchesRole = roleFilter === 'ALL' || emp.role === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || emp.status === statusFilter;
      return matchesSearch && matchesDept && matchesRole && matchesStatus;
    });
  }, [employees, search, deptFilter, roleFilter, statusFilter]);

  const openCreate = () => {
    setEditingEmp(null);
    reset({
      employeeCode: `BF-${1001 + employees.length}`,
      fullName: '',
      email: '',
      departmentId: departments[0]?.id || '',
      designation: '',
      role: 'Employee',
      joiningDate: new Date().toISOString().slice(0, 10),
      status: 'Active',
    });
    setFormModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditingEmp(emp);
    reset({
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      email: emp.email,
      departmentId: emp.departmentId,
      designation: emp.designation,
      role: emp.role,
      joiningDate: emp.joiningDate,
      status: emp.status,
    });
    setFormModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editingEmp) {
        await employeeService.updateEmployee(isDemo, editingEmp.id, values, user);
        toast.success('Employee record updated.');
      } else {
        await employeeService.createEmployee(isDemo, values, user);
        toast.success('Employee onboarded.');
      }
      setFormModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusToggleTarget) return;
    const nextStatus = statusToggleTarget.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await employeeService.toggleEmployeeStatus(isDemo, statusToggleTarget.id, nextStatus, user);
      toast.success(`${statusToggleTarget.fullName} marked as ${nextStatus}.`);
      setStatusToggleTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'employeeCode',
      label: 'Emp ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-semibold">{r.employeeCode}</span>,
    },
    {
      key: 'fullName',
      label: 'Employee',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.fullName}</p>
          <p className="text-xs text-slate-500">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'departmentId',
      label: 'Department',
      sortable: true,
      sortValue: (r) => deptMap.get(r.departmentId) || '',
      render: (r) => deptMap.get(r.departmentId) || '—',
    },
    { key: 'designation', label: 'Designation', sortable: true },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (r) => <Badge tone="info">{r.role}</Badge>,
    },
    {
      key: 'joiningDate',
      label: 'Joined',
      sortable: true,
      render: (r) => formatDate(r.joiningDate),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <Badge value={r.status}>{r.status}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setViewingEmp(r)}
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800"
            title="View profile"
          >
            <Eye className="h-4 w-4" />
          </button>
          {can('employees:manage') && (
            <>
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                title="Edit employee"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setStatusToggleTarget(r)}
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                title={r.status === 'Active' ? 'Deactivate employee' : 'Reactivate employee'}
              >
                {r.status === 'Active' ? (
                  <UserX className="h-4 w-4" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading employee directory..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        description="Manage facility workforce, department assignments, system roles, and employment status."
        actions={
          can('employees:manage') && (
            <Button icon={Plus} onClick={openCreate}>
              Add Employee
            </Button>
          )
        }
      />

      {/* Filter Bar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search name, ID, email..."
        />
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Roles</option>
          {ROLE_LIST.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Statuses</option>
          {EMPLOYMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filteredEmployees}
        onRowClick={(emp) => setViewingEmp(emp)}
        emptyTitle="No employees found"
        emptyDescription="Try adjusting your search or filter criteria."
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingEmp ? 'Edit Employee' : 'Onboard New Employee'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Employee ID</label>
              <input
                {...register('employeeCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.employeeCode && (
                <p className="mt-1 text-xs text-red-600">{errors.employeeCode.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Full Name</label>
              <input
                {...register('fullName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Work Email</label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Department</label>
              <select
                {...register('departmentId')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="mt-1 text-xs text-red-600">{errors.departmentId.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Designation</label>
              <input
                {...register('designation')}
                placeholder="e.g., CNC Machinist"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.designation && (
                <p className="mt-1 text-xs text-red-600">{errors.designation.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">System Role</label>
              <select
                {...register('role')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {ROLE_LIST.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Joining Date</label>
              <input
                type="date"
                {...register('joiningDate')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Employment Status</label>
              <select
                {...register('status')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {EMPLOYMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingEmp ? 'Save Employee' : 'Add Employee'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Profile Modal */}
      <Modal
        isOpen={Boolean(viewingEmp)}
        onClose={() => setViewingEmp(null)}
        title="Employee Profile"
        subtitle={viewingEmp?.employeeCode}
      >
        {viewingEmp && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {viewingEmp.fullName}
                </h3>
                <p className="text-xs text-slate-500">{viewingEmp.designation}</p>
              </div>
              <Badge value={viewingEmp.status}>{viewingEmp.status}</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <span className="text-slate-400">Email</span>
                <p className="font-medium text-slate-800 dark:text-slate-200">{viewingEmp.email}</p>
              </div>
              <div>
                <span className="text-slate-400">Role</span>
                <p className="font-medium text-slate-800 dark:text-slate-200">{viewingEmp.role}</p>
              </div>
              <div>
                <span className="text-slate-400">Department</span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {deptMap.get(viewingEmp.departmentId) || '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Joining Date</span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDate(viewingEmp.joiningDate)}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusToggleTarget)}
        onClose={() => setStatusToggleTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        title={
          statusToggleTarget?.status === 'Active'
            ? 'Deactivate Employee'
            : 'Reactivate Employee'
        }
        description={`Confirm changing ${statusToggleTarget?.fullName}'s employment status to ${
          statusToggleTarget?.status === 'Active' ? 'Inactive' : 'Active'
        }?`}
        confirmLabel={
          statusToggleTarget?.status === 'Active' ? 'Deactivate' : 'Activate'
        }
        variant={statusToggleTarget?.status === 'Active' ? 'danger' : 'success'}
      />
    </div>
  );
}

export default Employees;
