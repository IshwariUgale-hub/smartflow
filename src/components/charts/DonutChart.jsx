import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';

const DEFAULT_COLORS = ['#64748b', '#2563eb', '#f59e0b', '#ef4444', '#10b981'];

export function DonutChart({ data = [], height = 260 }) {
  const nonZero = data.filter((d) => d.value > 0);
  if (!nonZero || nonZero.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-xs text-slate-400">
        No distribution data available
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            innerRadius={56}
            outerRadius={82}
            paddingAngle={3}
          >
            {nonZero.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={entry.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              border: 'none',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default DonutChart;
