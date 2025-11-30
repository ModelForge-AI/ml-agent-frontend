import { useState, useEffect } from 'react';
import { getDatasetScatter } from '../../services';
import toast from 'react-hot-toast';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ScatterChart as ScatterIcon, Loader2, RefreshCw } from 'lucide-react';

export default function ScatterPlot({ datasetId, numericColumns = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [xColumn, setXColumn] = useState('');
  const [yColumn, setYColumn] = useState('');

  useEffect(() => {
    if (datasetId && numericColumns.length >= 2) {
      // Auto-select first two numeric columns
      setXColumn(numericColumns[0] || '');
      setYColumn(numericColumns[1] || '');
    }
  }, [datasetId, numericColumns]);

  useEffect(() => {
    if (datasetId && xColumn && yColumn && xColumn !== yColumn) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, xColumn, yColumn]);

  const loadData = async () => {
    if (!xColumn || !yColumn || xColumn === yColumn) {
      return;
    }

    try {
      setLoading(true);
      const response = await getDatasetScatter(datasetId, xColumn, yColumn);
      setData(response.data);
    } catch (error) {
      console.error('Failed to load scatter plot data:', error);
      toast.error('Failed to load scatter plot data');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  if (numericColumns.length < 2) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <ScatterIcon className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Scatter Plot</h3>
        </div>
        <p className="text-gray-600">
          Need at least 2 numeric columns to create a scatter plot.
        </p>
      </div>
    );
  }

  // Handle both formats: {points: [{x, y}]} and {data: [{x, y}]}
  const scatterData = (data?.points || data?.data || []).map(point => ({
    x: typeof point.x === 'number' ? point.x : parseFloat(point.x) || 0,
    y: typeof point.y === 'number' ? point.y : parseFloat(point.y) || 0
  })).filter(point => !isNaN(point.x) && !isNaN(point.y));

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ScatterIcon className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Scatter Plot</h3>
        </div>
        <button
          onClick={loadData}
          disabled={loading || !xColumn || !yColumn}
          className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Column Selectors */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            X-Axis (Horizontal)
          </label>
          <select
            value={xColumn}
            onChange={(e) => setXColumn(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Select column...</option>
            {numericColumns.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Y-Axis (Vertical)
          </label>
          <select
            value={yColumn}
            onChange={(e) => setYColumn(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Select column...</option>
            {numericColumns.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Correlation Info */}
      {data?.correlation !== null && data?.correlation !== undefined && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-700">
              <strong>Correlation Coefficient (r):</strong>
            </span>
            <span
              className={`text-lg font-bold ${
                Math.abs(data.correlation) > 0.7
                  ? 'text-red-600'
                  : Math.abs(data.correlation) > 0.5
                  ? 'text-orange-600'
                  : Math.abs(data.correlation) > 0.3
                  ? 'text-yellow-600'
                  : 'text-gray-600'
              }`}
            >
              {data.correlation > 0 ? '+' : ''}
              {data.correlation.toFixed(3)}
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-1">
            {Math.abs(data.correlation) > 0.7
              ? 'Strong correlation'
              : Math.abs(data.correlation) > 0.5
              ? 'Moderate correlation'
              : Math.abs(data.correlation) > 0.3
              ? 'Weak correlation'
              : 'Very weak or no correlation'}
          </p>
        </div>
      )}

      {/* Chart */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : scatterData.length > 0 ? (
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="x"
              name={xColumn}
              label={{ value: xColumn, position: 'insideBottom', offset: -5 }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name={yColumn}
              label={{ value: yColumn, angle: -90, position: 'insideLeft' }}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value, name) => [value.toFixed(2), name]}
              labelFormatter={(label) => `${xColumn}: ${label}`}
            />
            <Scatter
              name={`${xColumn} vs ${yColumn}`}
              data={scatterData}
              fill="#3b82f6"
            />
          </ScatterChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center py-12 text-gray-600">
          {xColumn && yColumn ? (
            <p>Select two different columns to view scatter plot</p>
          ) : (
            <p>Select columns to view scatter plot</p>
          )}
        </div>
      )}

      {/* Data Stats */}
      {data && (
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Data Points: </span>
              <span className="font-medium">{scatterData.length.toLocaleString()}</span>
            </div>
            {scatterData.length > 0 && (
              <div>
                <span className="text-gray-600">Points Plotted: </span>
                <span className="font-medium">{scatterData.length.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

