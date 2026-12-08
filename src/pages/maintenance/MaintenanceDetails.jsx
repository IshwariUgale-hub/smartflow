import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Wrench, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { maintenanceService } from '../../services/maintenanceService';
import { employeeService } from '../../services/employeeService';
import { MAINTENANCE_STATUSES } from '../../utils/constants';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function MaintenanceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDemo, user, can } = useAuth();

  const [request, setRequest] = useState(null);
  const [equipment, setEquipment] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [repairNote, setRepairNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [req, eqList, empList] = await Promise.all([
        maintenanceService.getRequestById(isDemo, id),
        maintenanceService.getEquipment(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setRequest(req);
      setEquipment(eqList);
      setEmployees(empList);
      setStatus(req.status);
      setTechnicianId(req.assignedTechnicianId || '');
    } catch (err) {
      toast.error(err.message);
      navigate('/maintenance/requests');
    } finally {
      setLoading(false);
    }
  }, [id, isDemo, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await maintenanceService.updateRequest(
        isDemo,
        request.id,
        {
          status,
          assignedTechnicianId: technicianId,
          newRepairNote: repairNote,
        },
        user
      );
      setRepairNote('');
      toast.success('Maintenance ticket updated.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !request) return <LoadingSpinner label="Loading maintenance ticket..." />;

  const eq = equipment.find((e) => e.id === request.equipmentId);
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));
  const technicians = employees.filter(
    (e) => e.status === 'Active' && (e.role === 'Maintenance Staff' || e.departmentId === 'dept-maint')
  );
  const canEditRepair = can('maintenance:repair') || can('maintenance:manage');

  return (
    <div className="space-y-6">
      <Link
        to="/maintenance/requests"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Maintenance Requests
      </Link>

      <PageHeader
        title={`${request.requestCode}: ${request.issueTitle}`}
        description={`Asset: ${eq ? `${eq.equipmentCode} — ${eq.name}` : 'Unknown'} · Reported ${formatDate(
          request.reportedDate
        )}`}
        badge={<Badge value={request.status}>{request.status}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Fault Description
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {request.description}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <Wrench className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Technician Repair Log
              </h2>
            </div>

            <div className="space-y-3">
              {(request.repairNotes || []).length === 0 ? (
                <p className="text-xs text-slate-400">No repair notes recorded yet.</p>
              ) : (
                request.repairNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {note.authorName}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(note.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{note.note}</p>
                  </div>
                ))
              )}
            </div>

            {canEditRepair && (
              <form onSubmit={handleUpdate} className="mt-5 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Repair Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                      {MAINTENANCE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Assigned Technician</label>
                    <select
                      value={technicianId}
                      onChange={(e) => setTechnicianId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="">Unassigned</option>
                      {technicians.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">Add Repair Note</label>
                  <textarea
                    rows={2}
                    value={repairNote}
                    onChange={(e) => setRepairNote(e.target.value)}
                    placeholder="Document parts replaced, diagnostics, or test verification..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <Button type="submit" icon={Send} loading={saving}>
                  Save Repair Update
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Ticket Metadata
          </h3>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Priority</dt>
              <dd>
                <Badge value={request.priority}>{request.priority}</Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Reported By</dt>
              <dd className="font-medium">{empMap.get(request.reportedBy) || 'Staff'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Technician</dt>
              <dd className="font-medium">
                {empMap.get(request.assignedTechnicianId) || 'Unassigned'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Reported Date</dt>
              <dd>{formatDate(request.reportedDate)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Due Date</dt>
              <dd>{formatDate(request.dueDate)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Asset Location</dt>
              <dd className="text-right">{eq?.location || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

export default MaintenanceDetails;
