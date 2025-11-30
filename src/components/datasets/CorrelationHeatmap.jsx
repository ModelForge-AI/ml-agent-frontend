import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getDatasetCorrelation } from '../../services';
import toast from 'react-hot-toast';
import { TrendingUp, Loader2 } from 'lucide-react';

export default function CorrelationHeatmap({ datasetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (datasetId) {
      loadData();
    }
  }, [datasetId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await getDatasetCorrelation(datasetId);
      setData(response.data);
    } catch (error) {
      console.error('Failed to load correlation data:', error);
      toast.error('Failed to load correlation matrix');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Correlation Matrix</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Correlation Matrix</h3>
        </div>
        <p className="text-gray-600">No correlation data available. Need at least 2 numeric columns.</p>
      </div>
    );
  }

  const matrix = data.matrix || [];
  const columns = data.columns || [];
  const correlations = data.correlations || [];

  // Helper function to get color based on correlation value
  const getColor = (value) => {
    const absValue = Math.abs(value);
    if (absValue > 0.7) return 'bg-red-600';
    if (absValue > 0.5) return 'bg-orange-500';
    if (absValue > 0.3) return 'bg-yellow-400';
    if (absValue > 0.1) return 'bg-blue-300';
    return 'bg-gray-200';
  };

  // Helper function to get text color
  const getTextColor = (value) => {
    const absValue = Math.abs(value);
    return absValue > 0.3 ? 'text-white' : 'text-gray-900';
  };

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">Correlation Matrix</h3>
      </div>

      {/* Legend */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-700 mb-2">
          <strong>Correlation Strength:</strong> Measures how strongly two features are related.
          Values range from -1 (perfect negative) to +1 (perfect positive).
        </p>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-red-600"></div>
            <span>Strong (&gt;0.7)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-orange-500"></div>
            <span>Moderate (0.5-0.7)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-yellow-400"></div>
            <span>Weak (0.3-0.5)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-gray-200"></div>
            <span>Very Weak (&lt;0.3)</span>
          </div>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left text-xs font-medium text-gray-600 border-b border-gray-300 sticky left-0 bg-white z-10">
                  Column
                </th>
                {columns.map((col) => (
                  <th
                    key={col}
                    className="p-2 text-xs font-medium text-gray-600 border-b border-gray-300 min-w-[100px]"
                  >
                    <div className="transform -rotate-45 origin-left whitespace-nowrap">
                      {col.substring(0, 15)}
                      {col.length > 15 ? '...' : ''}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {columns.map((rowCol, i) => (
                <tr key={rowCol}>
                  <td className="p-2 text-xs font-medium text-gray-700 border-r border-gray-300 sticky left-0 bg-white z-10 whitespace-nowrap">
                    {rowCol}
                  </td>
                  {columns.map((colCol, j) => {
                    const value = (matrix[i] && matrix[i][j] !== undefined && matrix[i][j] !== null) ? matrix[i][j] : (i === j ? 1.0 : 0.0);
                    const displayValue = typeof value === 'number' ? value.toFixed(2) : '-';
                    
                    return (
                      <td
                        key={colCol}
                        className={`p-2 text-center text-xs border border-gray-200 ${getColor(value)} ${getTextColor(value)} font-medium`}
                        title={`${rowCol} vs ${colCol}: ${displayValue}`}
                      >
                        {displayValue}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Significant Correlations List */}
      {correlations.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-3">Significant Correlations (|r| &gt; 0.3)</h4>
          <div className="space-y-2">
            {correlations.slice(0, 10).map((corr, idx) => {
              const corrValue = corr.value !== undefined ? corr.value : (corr.correlation !== undefined ? corr.correlation : 0);
              const col1 = corr.feature1 || corr.column1 || 'Unknown';
              const col2 = corr.feature2 || corr.column2 || 'Unknown';
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between text-sm bg-white p-2 rounded"
                >
                  <span className="text-gray-700">
                    <strong>{col1}</strong> ↔ <strong>{col2}</strong>
                  </span>
                  <span
                    className={`font-semibold ${
                      Math.abs(corrValue) > 0.7
                        ? 'text-red-600'
                        : Math.abs(corrValue) > 0.5
                        ? 'text-orange-600'
                        : 'text-yellow-600'
                    }`}
                  >
                    {corrValue > 0 ? '+' : ''}
                    {typeof corrValue === 'number' ? corrValue.toFixed(3) : 'N/A'}
                  </span>
                </div>
              );
            })}
            {correlations.length > 10 && (
              <p className="text-xs text-gray-600 mt-2">
                Showing top 10 of {correlations.length} significant correlations
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

