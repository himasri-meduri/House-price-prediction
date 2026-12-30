import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function PriceBreakdown({ data }) {
  const chartData = data
    .filter((d) => d.type !== 'base')
    .map((d) => ({ name: d.label, value: d.value }));

  return (
    <div className="card">
      <h3 className="font-semibold mb-4">Why this price?</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 120 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => `₹${v} L`} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.value >= 0 ? '#0f5132' : '#c0653a'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-gray-500 mt-2">
        Green values the price, rust lowers it.
      </p>
    </div>
  );
}