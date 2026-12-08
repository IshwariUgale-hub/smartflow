import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import PageHeader from '../../components/layout/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import TaskForm from '../../features/tasks/TaskForm';

export function CreateTask() {
  const { isDemo, user } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dData, eData, tData] = await Promise.all([
          employeeService.getDepartments(isDemo),
          employeeService.getEmployees(isDemo),
          taskService.getTasks(isDemo),
        ]);
        setDepartments(dData);
        setEmployees(eData);
        setTasks(tData);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isDemo]);

  const handleCreate = async (values) => {
    try {
      const created = await taskService.createTask(isDemo, values, user);
      toast.success(`Task ${created.taskCode} created.`);
      navigate(`/tasks/${created.id}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing task workspace..." />;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tasks
        </Link>
      </div>

      <PageHeader
        title="Create Operational Task"
        description="Assign task ownership, due dates, checklists, and prerequisite dependencies."
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <TaskForm
          departments={departments}
          employees={employees}
          allTasks={tasks}
          onSubmit={handleCreate}
          onCancel={() => navigate('/tasks')}
          submitLabel="Create Task"
        />
      </div>
    </div>
  );
}

export default CreateTask;
