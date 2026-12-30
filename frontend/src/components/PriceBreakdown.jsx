import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Component to display how different property features affect the estimated price
export default function PriceBreakdown({ data }) {
  // Remove the city base value and prepare the remaining data for the chart
  const chartData = data
    .filter((d) => d.type !== 'base')
    .map((d) => ({ name: d.label, value: d.value }));

  return (
    // Main card containing the price breakdown chart
    <div className="card">
      <h3 className="font-semibold mb-4">Why this price?</h3>

      {/* Set the height of the chart container */}
      <div className="h-72">
        {/* Make the chart adjust automatically to the container size */}
        <ResponsiveContainer width="100%" height="100%">
          {/* Display the property price adjustments as a horizontal bar chart */}
          <BarChart data={chartData} layout="vertical" margin={{ left: 120 }}>

            {/* Hide the numerical X-axis */}
            <XAxis type="number" hide />

            {/* Display property features along the Y-axis */}
            <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />

            {/* Show the price adjustment when hovering over a bar */}
            <Tooltip formatter={(v) => `₹${v} L`} />

            {/* Display the price adjustment values as bars */}
            <Bar dataKey="value" radius={[0, 6, 6, 0]}>
              {/* Use green for positive values and rust for negative values */}
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.value >= 0 ? '#0f5132' : '#c0653a'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Explain the meaning of the chart colors */}
      <p className="text-xs text-gray-500 mt-2">
        Green values the price, rust lowers it.
      </p>
    </div>
  );
}