import { useState, useEffect } from 'react';
import { getDatasetDistributions } from '../../services';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { BarChart3, Loader2, Filter } from 'lucide-react';

export default function DistributionCharts({ datasetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedColumn, setSelectedColumn] = useState(null);

  useEffect(() => {
    if (datasetId) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, selectedColumn]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await getDatasetDistributions(datasetId, selectedColumn);
      setData(response.data);
    } catch (error) {
      console.error('Failed to load distribution data:', error);
      toast.error('Failed to load distribution data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Column Distributions</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!data || !data.columns || Object.keys(data.columns).length === 0) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Column Distributions</h3>
        </div>
        <p className="text-gray-600">No distribution data available.</p>
      </div>
    );
  }

  const columns = data.columns || {};
  const columnNames = Object.keys(columns);

  // Render histogram for numeric columns
  const renderHistogram = (columnName, columnData) => {
    if (!columnData.histogram || columnData.histogram.length === 0) {
      return null;
    }

    // Handle both formats: {bins: [...], counts: [...]} and [{bin_start, bin_end, count}]
    let histogramData = [];
    if (columnData.histogram && columnData.histogram.bins && columnData.histogram.counts) {
      // Format: {bins: [...], counts: [...]}
      const bins = columnData.histogram.bins;
      const counts = columnData.histogram.counts;
      histogramData = bins.slice(0, -1).map((binStart, idx) => ({
        bin: `${binStart.toFixed(2)}-${bins[idx + 1]?.toFixed(2) || ''}`,
        count: counts[idx] || 0,
        label: `[${binStart.toFixed(1)}, ${bins[idx + 1]?.toFixed(1) || ''})`
      }));
    } else if (Array.isArray(columnData.histogram)) {
      // Format: [{bin_start, bin_end, count}]
      histogramData = columnData.histogram.map((bin) => ({
        bin: `${bin.bin_start?.toFixed(2) || ''}-${bin.bin_end?.toFixed(2) || ''}`,
        count: bin.count,
        label: `[${bin.bin_start?.toFixed(1) || ''}, ${bin.bin_end?.toFixed(1) || ''})`
      }));
    }

    return (
      <div key={columnName} className="mb-8">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="mb-4">
            <h4 className="text-md font-semibold text-gray-900">{columnName}</h4>
                <div className="grid grid-cols-3 gap-4 mt-2 text-sm">
              <div>
                <span className="text-gray-600">Mean: </span>
                <span className="font-medium">
                  {(columnData.statistics?.mean ?? columnData.stats?.mean)?.toFixed(2) || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Std: </span>
                <span className="font-medium">
                  {(columnData.statistics?.std ?? columnData.stats?.std)?.toFixed(2) || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Min: </span>
                <span className="font-medium">
                  {(columnData.statistics?.min ?? columnData.stats?.min)?.toFixed(2) || 'N/A'}
                </span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={histogramData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="label" 
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
              />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // Render value counts for categorical columns
  const renderValueCounts = (columnName, columnData) => {
    // Handle both formats: dict {value: count} and array [{value, count}]
    let valueCountData = [];
    if (columnData.value_counts) {
      if (Array.isArray(columnData.value_counts)) {
        // Array format: [{value, count}]
        valueCountData = columnData.value_counts.slice(0, 20).map(item => ({
          value: String(item.value || item[0] || '').substring(0, 30),
          count: item.count || item[1] || 0
        }));
      } else if (typeof columnData.value_counts === 'object') {
        // Dict format: {value: count}
        valueCountData = Object.entries(columnData.value_counts)
          .slice(0, 20)
          .map(([value, count]) => ({
            value: String(value).substring(0, 30),
            count: count || 0
          }))
          .sort((a, b) => b.count - a.count);
      }
    }

    if (valueCountData.length === 0) {
      return null;
    }

    return (
      <div key={columnName} className="mb-8">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="mb-4">
            <h4 className="text-md font-semibold text-gray-900">{columnName}</h4>
            <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
              <div>
                <span className="text-gray-600">Unique Values: </span>
                <span className="font-medium">
                  {columnData.statistics?.unique_count ?? columnData.unique_values ?? valueCountData.length}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Top Value: </span>
                <span className="font-medium">
                  {valueCountData[0]?.value || 'N/A'} 
                  ({valueCountData[0]?.count || 0})
                </span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={valueCountData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="value" 
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
              />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // Render box plot statistics
  const renderBoxPlot = (columnName, columnData) => {
    if (!columnData.box_plot || columnData.type !== 'numeric') {
      return null;
    }

    const box = columnData.box_plot;
    return (
      <div key={`${columnName}-box`} className="mb-4 p-4 bg-blue-50 rounded-lg">
        <h5 className="text-sm font-semibold text-gray-900 mb-2">Box Plot Statistics: {columnName}</h5>
        <div className="grid grid-cols-5 gap-2 text-xs">
          <div>
            <span className="text-gray-600">Min:</span>
            <span className="font-medium ml-1">{box.min?.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Q1:</span>
            <span className="font-medium ml-1">{box.q1?.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Median:</span>
            <span className="font-medium ml-1">{box.median?.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Q3:</span>
            <span className="font-medium ml-1">{box.q3?.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Max:</span>
            <span className="font-medium ml-1">{box.max?.toFixed(2)}</span>
          </div>
        </div>
        {box.outliers && box.outliers.length > 0 && (
          <div className="mt-2 text-xs text-orange-600">
            {box.outliers.length} outlier(s) detected
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Column Distributions</h3>
        </div>
        {columnNames.length > 0 && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={selectedColumn || ''}
              onChange={(e) => setSelectedColumn(e.target.value || null)}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">All Columns</option>
              {columnNames.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="space-y-6">
        {columnNames.map((colName) => {
          const colData = columns[colName];
          return (
            <div key={colName}>
              {colData.type === 'numeric' ? (
                <>
                  {renderBoxPlot(colName, colData)}
                  {renderHistogram(colName, colData)}
                </>
              ) : (
                renderValueCounts(colName, colData)
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

