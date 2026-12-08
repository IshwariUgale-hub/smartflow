import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Cpu } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { maintenanceService } from '../../services/maintenanceService';
import { employeeService } from '../../services/employeeService';
import { maintenanceRequestSchema } from '../../utils/validators';
import { MAINTENANCE_STATUSES, TASK_PRIORITIES } from '../../utils/constants';
import { formatDate, isTaskOverdue } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function MaintenanceRequests() {
  const { isDemo, user } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(maintenanceRequestSchema) });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqList, eqList, empList] = await Promise.all([
        maintenanceService.getRequests(isDemo),
        maintenanceService.getEquipment(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setRequests(reqList);
      setEquipment(eqList);
      setEmployees(empList);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const eqMap = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const technicians = employees.filter(
    (e) => e.status === 'Active' && (e.role === 'Maintenance Staff' || e.departmentId === 'dept-maint')
  );

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const q = search.toLowerCase();
      const eq = eqMap.get(r.equipmentId);
      const matchesSearch =
        !q ||
        r.requestCode.toLowerCase().includes(q) ||
        r.issueTitle.toLowerCase().includes(q) ||
        (eq?.name || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesPriority = priorityFilter === 'ALL' || r.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [requests, search, statusFilter, priorityFilter, eqMap]);

  const openCreate = () => {
    reset({
      equipmentId: equipment[0]?.id || '',
      issueTitle: '',
      description: '',
      priority: 'High',
      assignedTechnicianId: technicians[0]?.id || '',
      dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    });
    setCreateOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const created = await maintenanceService.createRequest(isDemo, values, user);
      toast.success(`Maintenance ticket ${created.requestCode} created.`);
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'requestCode',
      label: 'Ticket ID',
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-semibold">{r.requestCode}</span>,
    },
    {
      key: 'issueTitle',
      label: 'Issue & Equipment',
      sortable: true,
      render: (r) => {
        const eq = eqMap.get(r.equipmentId);
        return (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{r.issueTitle}</p>
            <p className="text-xs text-slate-500">
              {eq ? `${eq.equipmentCode} — ${eq.name}` : 'Unknown Asset'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'assignedTechnicianId',
      label: 'Technician',
      sortable: true,
      render: (r) => empMap.get(r.assignedTechnicianId) || 'Unassigned',
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (r) => <Badge value={r.priority}>{r.priority}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <Badge value={r.status}>{r.status}</Badge>,
    },
    {
      key: 'dueDate',
      label: 'Target Date',
      sortable: true,
      render: (r) => {
        const overdue =
          !['Resolved', 'Closed'].includes(r.status) &&
          isTaskOverdue(r.dueDate, 'In Progress');
        return (
          <span className={`text-xs font-medium ${overdue ? 'text-red-600' : ''}`}>
            {formatDate(r.dueDate)}
            {overdue && ' (Overdue)'}
          </span>
        );
      },
    },
  ];

  if (loading) return <LoadingSpinner label="Loading maintenance tickets..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Requests"
        description="Log equipment faults, assign maintenance technicians, and track repair progress."
        actions={
          <div className="flex items-center gap-2">
            <Link to="/maintenance/equipment">
              <Button variant="secondary" size="sm" icon={Cpu}>
                Equipment Registry
              </Button>
            </Link>
            <Button icon={Plus} size="sm" onClick={openCreate}>
              New Request
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search ticket ID, issue, equipment..."
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Ticket Statuses</option>
          {MAINTENANCE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={(req) => navigate(`/maintenance/requests/${req.id}`)}
        emptyTitle="No maintenance tickets found"
      />

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Maintenance Request"
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Equipment</label>
            <select
              {...register('equipmentId')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.equipmentCode} — {eq.name} ({eq.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Issue Title</label>
            <input
              {...register('issueTitle')}
              placeholder="e.g., Spindle vibration above threshold"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.issueTitle && (
              <p className="mt-1 text-xs text-red-600">{errors.issueTitle.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Fault / Service Description</label>
            <textarea
              rows={3}
              {...register('description')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Priority</label>
              <select
                {...register('priority')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Assign Technician</label>
              <select
                {...register('assignedTechnicianId')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Unassigned</option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Target Due Date</label>
              <input
                type="date"
                {...register('dueDate')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Submit Ticket
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default MaintenanceRequests;
