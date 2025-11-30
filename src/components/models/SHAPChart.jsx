import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SHAPChart({ shapData }) {
  if (!shapData || !shapData.mean_shap_values) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">SHAP Values</h3>
        <p className="text-gray-600">SHAP values not available for this model</p>
      </div>
    );
  }

  // Convert SHAP data to chart format
  const chartData = Object.entries(shapData.mean_shap_values)
    .map(([feature, value]) => ({
      feature,
      value: Math.abs(value) // Use absolute value for visualization
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15); // Top 15 features

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">SHAP Feature Importance</h3>
      <p className="text-sm text-gray-600 mb-4">
        Mean absolute SHAP values showing feature contribution to predictions
        {shapData.sample_size && ` (based on ${shapData.sample_size} samples)`}
      </p>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" />
          <YAxis dataKey="feature" type="category" width={150} />
          <Tooltip />
          <Bar dataKey="value" fill="#6366f1" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

