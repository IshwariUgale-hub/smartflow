import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, AlertTriangle, Edit3, Eye, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { maintenanceService } from '../../services/maintenanceService';
import { employeeService } from '../../services/employeeService';
import { equipmentSchema } from '../../utils/validators';
import { EQUIPMENT_STATUSES } from '../../utils/constants';
import { formatDate, isTaskOverdue } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Equipment() {
  const { isDemo, user, can } = useAuth();
  const [equipment, setEquipment] = useState([]);
  const [requests, setRequests] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEq, setEditingEq] = useState(null);
  const [detailEq, setDetailEq] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(equipmentSchema) });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [eqList, reqList, dList] = await Promise.all([
        maintenanceService.getEquipment(isDemo),
        maintenanceService.getRequests(isDemo),
        employeeService.getDepartments(isDemo),
      ]);
      setEquipment(eqList);
      setRequests(reqList);
      setDepartments(dList);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const overduePM = useMemo(
    () =>
      equipment.filter(
        (eq) =>
          eq.status !== 'Inactive' &&
          isTaskOverdue(eq.nextScheduledMaintenance, 'In Progress')
      ),
    [equipment]
  );

  const filtered = useMemo(() => {
    return equipment.filter((eq) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        eq.name.toLowerCase().includes(q) ||
        eq.equipmentCode.toLowerCase().includes(q) ||
        eq.category.toLowerCase().includes(q) ||
        eq.location.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || eq.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [equipment, search, statusFilter]);

  const openCreate = () => {
    setEditingEq(null);
    reset({
      equipmentCode: `EQ-NEW-${10 + equipment.length}`,
      name: '',
      category: 'CNC Machining',
      departmentId: departments[0]?.id || '',
      location: '',
      installationDate: new Date().toISOString().slice(0, 10),
      status: 'Operational',
      lastMaintenanceDate: new Date().toISOString().slice(0, 10),
      nextScheduledMaintenance: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEdit = (eq) => {
    setEditingEq(eq);
    reset({
      equipmentCode: eq.equipmentCode,
      name: eq.name,
      category: eq.category,
      departmentId: eq.departmentId,
      location: eq.location,
      installationDate: eq.installationDate,
      status: eq.status,
      lastMaintenanceDate: eq.lastMaintenanceDate || '',
      nextScheduledMaintenance: eq.nextScheduledMaintenance,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editingEq) {
        await maintenanceService.updateEquipment(isDemo, editingEq.id, values, user);
        toast.success('Equipment record updated.');
      } else {
        await maintenanceService.createEquipment(isDemo, values, user);
        toast.success('Equipment registered.');
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'equipmentCode',
      label: 'Asset ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-semibold">{r.equipmentCode}</span>,
    },
    {
      key: 'name',
      label: 'Equipment',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.name}</p>
          <p className="text-xs text-slate-500">
            {r.category} · {r.location}
          </p>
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
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <Badge value={r.status}>{r.status}</Badge>,
    },
    {
      key: 'nextScheduledMaintenance',
      label: 'Next PM Due',
      sortable: true,
      render: (r) => {
        const pmOverdue =
          r.status !== 'Inactive' &&
          isTaskOverdue(r.nextScheduledMaintenance, 'In Progress');
        return (
          <span className={`text-xs font-medium ${pmOverdue ? 'text-red-600' : ''}`}>
            {formatDate(r.nextScheduledMaintenance)}
            {pmOverdue && ' (PM Overdue)'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailEq(r)}
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800"
            title="View equipment details"
          >
            <Eye className="h-4 w-4" />
          </button>
          {(can('maintenance:manage') || can('maintenance:repair')) && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
              title="Edit equipment"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading equipment registry..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment Registry & Preventive Schedule"
        description="Monitor plant machinery health, breakdown status, and scheduled maintenance intervals."
        actions={
          <div className="flex items-center gap-2">
            <Link to="/maintenance/requests">
              <Button variant="secondary" size="sm" icon={Wrench}>
                Maintenance Tickets
              </Button>
            </Link>
            {(can('maintenance:manage') || can('org:manage')) && (
              <Button icon={Plus} size="sm" onClick={openCreate}>
                Register Equipment
              </Button>
            )}
          </div>
        }
      />

      {overduePM.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">
              {overduePM.length} Asset(s) Have Overdue Preventive Maintenance
            </p>
            <p className="mt-0.5">
              {overduePM.map((e) => `${e.equipmentCode} (${e.name})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search asset ID, machine name, bay..."
          className="w-full sm:w-80"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Equipment Statuses</option>
          {EQUIPMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={(eq) => setDetailEq(eq)}
        emptyTitle="No equipment found"
      />

      {/* Add / Edit Equipment Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEq ? `Edit ${editingEq.equipmentCode}` : 'Register Industrial Equipment'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Equipment ID</label>
              <input
                {...register('equipmentCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.equipmentCode && (
                <p className="mt-1 text-xs text-red-600">{errors.equipmentCode.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Equipment Name</label>
              <input
                {...register('name')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Category</label>
              <input
                {...register('category')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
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
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Operational Status</label>
              <select
                {...register('status')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {EQUIPMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Bay / Location</label>
            <input
              {...register('location')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Installation Date</label>
              <input
                type="date"
                {...register('installationDate')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Last Maintenance</label>
              <input
                type="date"
                {...register('lastMaintenanceDate')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Next Scheduled PM</label>
              <input
                type="date"
                {...register('nextScheduledMaintenance')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingEq ? 'Save Equipment' : 'Register Equipment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Equipment Detail & History Modal */}
      <Modal
        isOpen={Boolean(detailEq)}
        onClose={() => setDetailEq(null)}
        title={detailEq ? `${detailEq.equipmentCode} — ${detailEq.name}` : ''}
        size="lg"
      >
        {detailEq && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="text-xs text-slate-500">
                {detailEq.category} · {detailEq.location}
              </div>
              <Badge value={detailEq.status}>{detailEq.status}</Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <span className="text-slate-400">Department</span>
                <p className="font-medium">{deptMap.get(detailEq.departmentId) || '—'}</p>
              </div>
              <div>
                <span className="text-slate-400">Last Maintenance</span>
                <p className="font-medium">{formatDate(detailEq.lastMaintenanceDate)}</p>
              </div>
              <div>
                <span className="text-slate-400">Next Scheduled PM</span>
                <p className="font-medium">{formatDate(detailEq.nextScheduledMaintenance)}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Maintenance History
              </h4>
              <div className="mt-2 space-y-2">
                {requests.filter((r) => r.equipmentId === detailEq.id).length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No maintenance tickets recorded for this asset.
                  </p>
                ) : (
                  requests
                    .filter((r) => r.equipmentId === detailEq.id)
                    .map((req) => (
                      <Link
                        key={req.id}
                        to={`/maintenance/requests/${req.id}`}
                        className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs hover:border-blue-300 dark:border-slate-800"
                      >
                        <div>
                          <span className="font-mono font-semibold text-blue-600">
                            {req.requestCode}
                          </span>{' '}
                          <span className="font-medium">{req.issueTitle}</span>
                          <p className="text-[11px] text-slate-400">
                            Reported {formatDate(req.reportedDate)}
                          </p>
                        </div>
                        <Badge value={req.status}>{req.status}</Badge>
                      </Link>
                    ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Equipment;
