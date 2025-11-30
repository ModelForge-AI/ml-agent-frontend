import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function DataQualityReport({ report }) {
  if (!report) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Data Quality Report</h3>
        <p className="text-gray-600">No quality report available</p>
      </div>
    );
  }

  // Missing values chart data
  const missingData = Object.entries(report.missing_values || {})
    .map(([col, data]) => ({
      column: col,
      percentage: data.percentage
    }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 10);

  // Outliers data
  const outliersData = Object.entries(report.outliers || {})
    .map(([col, data]) => ({
      column: col,
      percentage: data.percentage
    }))
    .slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Data Overview</h3>
        <div className="grid md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Rows</p>
            <p className="text-2xl font-bold">{report.total_rows?.toLocaleString() || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Columns</p>
            <p className="text-2xl font-bold">{report.total_columns || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Duplicates</p>
            <p className="text-2xl font-bold">{report.duplicates || 0}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Memory Usage</p>
            <p className="text-2xl font-bold">
              {report.memory_usage_mb ? `${report.memory_usage_mb.toFixed(2)} MB` : 'N/A'}
            </p>
          </div>
        </div>
      </div>

      {/* Missing Values */}
      {missingData.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Missing Values</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={missingData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="column" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toFixed(2)}%`} />
              <Bar dataKey="percentage" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Outliers */}
      {outliersData.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Outliers Detected</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={outliersData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="column" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toFixed(2)}%`} />
              <Bar dataKey="percentage" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* High Correlations */}
      {report.correlations?.high_correlations?.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">High Correlations</h3>
          <div className="space-y-2">
            {report.correlations.high_correlations.map((corr, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm">
                  <span className="font-medium">{corr.feature1}</span> ↔{' '}
                  <span className="font-medium">{corr.feature2}</span>
                </span>
                <span className="font-semibold">{corr.correlation.toFixed(3)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

