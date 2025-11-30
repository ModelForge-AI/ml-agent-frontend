import { useState, useEffect } from 'react';
import { Upload, Database, Download, Eye, Sparkles, TrendingUp, BarChart3 } from 'lucide-react';
import { listDatasets, downloadDataset, listSampleDatasets, createSampleDataset } from '../services';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import UploadDatasetModal from '../components/datasets/UploadDatasetModal';

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [sampleDatasets, setSampleDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingSample, setCreatingSample] = useState(null);
  const [showSamples, setShowSamples] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadDatasets();
    loadSampleDatasets();
  }, []);

  const loadDatasets = async () => {
    try {
      const response = await listDatasets();
      setDatasets(response.data || []);
    } catch (error) {
      toast.error('Failed to load datasets');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadSampleDatasets = async () => {
    try {
      const response = await listSampleDatasets();
      setSampleDatasets(response.data || []);
    } catch (error) {
      console.error('Failed to load sample datasets:', error);
      // Don't show error toast for sample datasets - it's optional
    }
  };

  const handleCreateSample = async (sampleId) => {
    try {
      setCreatingSample(sampleId);
      toast.loading('Creating dataset...', { id: 'creating-dataset' });
      
      const response = await createSampleDataset(sampleId);
      const datasetId = response.data.id || response.data._id || response.data.dataset_id;
      
      if (!datasetId) {
        throw new Error('Dataset ID not found in response');
      }
      
      toast.dismiss('creating-dataset');
      toast.success('Dataset created successfully!', { duration: 2000 });
      
      // Small delay to let user see success message, then navigate
      setTimeout(() => {
        navigate(`/datasets/${datasetId}`);
      }, 800);
    } catch (error) {
      console.error('Failed to create sample dataset:', error);
      toast.dismiss('creating-dataset');
      toast.error(error.response?.data?.detail || 'Failed to create dataset. Please try again.');
    } finally {
      setCreatingSample(null);
    }
  };

  const handleDownload = async (id, name) => {
    try {
      const response = await downloadDataset(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${name}.csv`);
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
        <div className="text-center">
          <div className="spinner-primary mx-auto mb-4 w-8 h-8"></div>
          <p className="text-lg font-medium text-gray-600 dark:text-gray-400 animate-pulse">
            Loading datasets...
          </p>
        </div>
      </div>
    );
  }

  const getTaskIcon = (taskType) => {
    return taskType === 'regression' ? TrendingUp : BarChart3;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title mb-2">Datasets</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Upload, manage, and explore your datasets
            </p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn-primary shrink-0 w-full sm:w-auto"
          >
            <Upload className="w-5 h-5" />
            Upload Dataset
          </button>
        </div>
      </div>

      {/* Sample Datasets Section */}
      {showSamples && sampleDatasets.length > 0 && (
        <div className="mb-12 animate-in-bottom">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sample Datasets</h2>
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">Try these pre-loaded datasets to get started</span>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sampleDatasets.map((sample, index) => {
              const TaskIcon = getTaskIcon(sample.task_type);
              return (
                <div 
                  key={sample.id} 
                  className="card border-2 border-indigo-200 dark:border-indigo-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all duration-300 group"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg group-hover:bg-indigo-200 dark:group-hover:bg-indigo-900/50 transition-colors">
                        <TaskIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <h3 className="font-bold text-base text-gray-900 dark:text-white">{sample.name}</h3>
                    </div>
                    <span className={`badge ${
                      sample.task_type === 'regression' 
                        ? 'badge-info' 
                        : 'badge-success'
                    } shrink-0`}>
                      {sample.task_type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2 min-h-[2.5rem]">
                    {sample.description}
                  </p>
                  <div className="space-y-2 text-xs text-gray-500 dark:text-gray-400 mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex justify-between">
                      <span>Rows:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">{sample.rows?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Target:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">{sample.target_column}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCreateSample(sample.id)}
                    disabled={creatingSample === sample.id}
                    className="w-full btn-primary text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {creatingSample === sample.id ? (
                      <>
                        <div className="spinner w-4 h-4"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        Use This Dataset
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Your Datasets Section */}
      <div className="animate-in-bottom">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
              <Database className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Datasets</h2>
          </div>
          {sampleDatasets.length > 0 && (
            <button
              onClick={() => setShowSamples(!showSamples)}
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
            >
              {showSamples ? 'Hide' : 'Show'} Sample Datasets
            </button>
          )}
        </div>

        {datasets.length === 0 ? (
          <div className="empty-state">
            <div className="card max-w-md w-full">
              <Database className="empty-state-icon mx-auto" />
              <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                No datasets yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Upload your first dataset to start building ML models
              </p>
              <button 
                onClick={() => setShowUploadModal(true)}
                className="btn-primary w-full sm:w-auto"
              >
                <Upload className="w-5 h-5" />
                Upload Your First Dataset
              </button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {datasets.map((dataset, index) => {
              const datasetId = dataset.id || dataset._id;
              return (
                <div 
                  key={datasetId} 
                  className="card-hover group" 
                  onClick={() => navigate(`/datasets/${datasetId}`)}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex-1">
                      {dataset.name}
                    </h3>
                    <span className="badge badge-info capitalize shrink-0 ml-2">
                      {dataset.source}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex justify-between">
                      <span>Rows:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">{dataset.rows?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Columns:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">{dataset.columns}</span>
                    </div>
                    {dataset.target_column && (
                      <div className="flex justify-between">
                        <span>Target:</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{dataset.target_column}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 pt-4 border-t border-gray-100 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => {
                        if (datasetId) {
                          navigate(`/datasets/${datasetId}`);
                        } else {
                          toast.error('Invalid dataset ID');
                        }
                      }}
                      className="flex-1 btn-secondary text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => {
                        if (datasetId) {
                          handleDownload(datasetId, dataset.name);
                        } else {
                          toast.error('Invalid dataset ID');
                        }
                      }}
                      className="flex-1 btn-secondary text-sm"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upload Dataset Modal */}
      <UploadDatasetModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)}
      />
    </div>
  );
}

