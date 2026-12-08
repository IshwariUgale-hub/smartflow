import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Layers,
  CheckSquare,
  GitBranch,
  ClipboardCheck,
  Wrench,
  Cpu,
  Bell,
  BarChart3,
  FileSpreadsheet,
  Settings,
  ChevronLeft,
  ChevronRight,
  Factory,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ROLES } from '../../utils/constants';

export const NAV_SECTIONS = [
  {
    label: 'Operations',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
      { to: '/workflows', label: 'Workflows', icon: GitBranch },
      { to: '/approvals', label: 'Approvals', icon: ClipboardCheck },
    ],
  },
  {
    label: 'Facility & Assets',
    items: [
      { to: '/maintenance/equipment', label: 'Equipment', icon: Cpu },
      { to: '/maintenance/requests', label: 'Maintenance', icon: Wrench },
    ],
  },
  {
    label: 'Organization',
    items: [
      { to: '/organization', label: 'Organization', icon: Building2 },
      { to: '/organization/departments', label: 'Departments', icon: Layers },
      { to: '/organization/employees', label: 'Employees', icon: Users },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPERVISOR] },
      { to: '/analytics/reports', label: 'Reports & Export', icon: FileSpreadsheet, roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPERVISOR] },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function Sidebar({ collapsed, onToggleCollapse }) {
  const { user } = useAuth();

  return (
    <aside
      className={`hidden lg:flex flex-col bg-navy-900 text-slate-300 border-r border-slate-800 transition-all duration-200 shrink-0 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <NavLink to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Factory className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">SmartFlow</p>
              <p className="truncate text-[11px] text-slate-400">Industrial Operations</p>
            </div>
          )}
        </NavLink>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.roles || (user && item.roles.includes(user.role))
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.label}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {section.label}
                </p>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/organization' || item.to === '/analytics'}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        } ${collapsed ? 'justify-center' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom user summary */}
      {user && (
        <div className="border-t border-slate-800 p-3">
          <div className={`flex items-center gap-3 rounded-lg bg-slate-800/60 p-2.5 ${collapsed ? 'justify-center' : ''}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-400 border border-blue-500/30">
              {user.fullName
                ?.split(' ')
                .slice(0, 2)
                .map((s) => s[0])
                .join('')}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
                <p className="truncate text-[11px] text-slate-400">{user.role}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
