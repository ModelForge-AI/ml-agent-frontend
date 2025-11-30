import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function FeatureImportance({ data }) {
  if (!data || Object.keys(data).length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Feature Importance</h3>
        <p className="text-gray-600">Feature importance not available</p>
      </div>
    );
  }

  // Convert to chart format and get top 15
  const chartData = Object.entries(data)
    .map(([feature, importance]) => ({
      feature,
      importance: importance * 100 // Convert to percentage
    }))
    .slice(0, 15);

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Feature Importance</h3>
      <p className="text-sm text-gray-600 mb-4">
        Top features ranked by importance in model predictions
      </p>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" />
          <YAxis dataKey="feature" type="category" width={150} />
          <Tooltip formatter={(value) => `${value.toFixed(2)}%`} />
          <Bar dataKey="importance" fill="#8b5cf6" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

