import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Download, BarChart3, TrendingUp, ScatterChart as ScatterIcon, Table, Database } from 'lucide-react';
import { getDataset, downloadDataset, previewDataset } from '../services';
import toast from 'react-hot-toast';
import CorrelationHeatmap from '../components/datasets/CorrelationHeatmap';
import DistributionCharts from '../components/datasets/DistributionCharts';
import ScatterPlot from '../components/datasets/ScatterPlot';
import DataQualityReport from '../components/datasets/DataQualityReport';

export default function DatasetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    // Validate that ID is a valid MongoDB ObjectId (24 hex characters)
    if (id && /^[0-9a-fA-F]{24}$/.test(id)) {
      loadDataset();
      loadPreview();
    } else if (id) {
      console.error('Invalid dataset ID:', id);
      toast.error('Invalid dataset ID');
      navigate('/datasets');
    }
  }, [id, navigate]);

  const loadDataset = async () => {
    try {
      setLoading(true);
      const response = await getDataset(id);
      setDataset(response.data);
    } catch (error) {
      console.error('Failed to load dataset:', error);
      toast.error('Failed to load dataset');
      navigate('/datasets');
    } finally {
      setLoading(false);
    }
  };

  const loadPreview = async () => {
    try {
      const response = await previewDataset(id, 10);
      setPreview(response.data);
    } catch (error) {
      console.error('Failed to load preview:', error);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await downloadDataset(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${dataset.name}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Dataset downloaded');
    } catch (error) {
      toast.error('Failed to download dataset');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Loading dataset...</div>
      </div>
    );
  }

  if (!dataset) {
    return null;
  }

  // Get numeric columns for scatter plot
  const numericColumns = dataset.column_names?.filter((col) => {
    const dtype = dataset.column_types?.[col] || '';
    return dtype.includes('int') || dtype.includes('float');
  }) || [];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Table },
    { id: 'quality', label: 'Data Quality', icon: Database },
    { id: 'distributions', label: 'Distributions', icon: BarChart3 },
    { id: 'correlation', label: 'Correlation', icon: TrendingUp },
    ...(numericColumns.length >= 2 ? [{ id: 'scatter', label: 'Scatter Plot', icon: ScatterIcon }] : [])
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/datasets" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{dataset.name}</h1>
          <p className="text-gray-600 mt-1">
            {dataset.rows?.toLocaleString()} rows × {dataset.columns} columns
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownload}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Download
          </button>
        </div>
      </div>

      {/* Dataset Overview Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-sm text-gray-600 mb-2">Total Rows</p>
          <p className="text-2xl font-bold text-primary">
            {dataset.rows?.toLocaleString() || 'N/A'}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-600 mb-2">Total Columns</p>
          <p className="text-2xl font-bold text-primary">{dataset.columns || 'N/A'}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-600 mb-2">Numeric Columns</p>
          <p className="text-2xl font-bold text-primary">{numericColumns.length}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-600 mb-2">Source</p>
          <p className="text-lg font-semibold capitalize">{dataset.source || 'Unknown'}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-4 px-2 border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Column Information */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Column Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {dataset.column_names?.map((col) => (
                  <div key={col} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{col}</span>
                      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                        {dataset.column_types?.[col] || 'unknown'}
                      </span>
                    </div>
                    {dataset.target_column === col && (
                      <span className="text-xs text-green-600 font-medium mt-1 block">
                        Target Column
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Data Preview */}
            {preview && preview.preview && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Data Preview (First 10 Rows)</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        {preview.columns?.map((col) => (
                          <th key={col} className="px-4 py-2 text-left font-medium text-gray-700">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.preview?.map((row, idx) => (
                        <tr key={idx} className="border-b border-gray-100">
                          {preview.columns?.map((col) => (
                            <td key={col} className="px-4 py-2 text-gray-600">
                              {String(row[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Showing {preview.preview.length} of {preview.total_rows?.toLocaleString()} rows
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'quality' && dataset && (
          <div>
            <DataQualityReport report={dataset.data_quality_report} />
          </div>
        )}

        {activeTab === 'distributions' && (
          <DistributionCharts datasetId={id} />
        )}

        {activeTab === 'correlation' && (
          <CorrelationHeatmap datasetId={id} />
        )}

        {activeTab === 'scatter' && numericColumns.length >= 2 && (
          <ScatterPlot datasetId={id} numericColumns={numericColumns} />
        )}
      </div>
    </div>
  );
}

