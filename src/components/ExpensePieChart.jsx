import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useApp } from '../context/AppContext';

export const COLORS = ['#E07B27', '#4C8C4A', '#3E2723', '#C4651A', '#8D6E63', '#7CB342', '#BCAAA4'];

export default function ExpensePieChart({ data, maxSlices = 6 }) {
  const { money } = useApp();
  const top = data.slice(0, maxSlices);
  const rest = data.slice(maxSlices).reduce((s, d) => s + d.value, 0);
  const slices = rest > 0 ? [...top, { name: 'Other', value: rest }] : top;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={slices} dataKey="value" nameKey="name" outerRadius={95} label={({ percent }) => `${Math.round(percent * 100)}%`}>
          {slices.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(v) => money(v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
