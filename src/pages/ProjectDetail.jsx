import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Play, Download, Code, BarChart3, Brain, CheckCircle, XCircle, Clock, Sparkles, TrendingUp } from 'lucide-react';
import { getProject, listProjectModels, trainModel, compareModels, getModelRecommendation } from '../services';
import { listDatasets } from '../services';
import toast from 'react-hot-toast';
import { ModelComparison, CodeExport } from '../components/models';
import { DataQualityReport } from '../components/datasets';
import TrainingProgress from '../components/training/TrainingProgress';
import TrainingPlan from '../components/training/TrainingPlan';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [models, setModels] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);
  const [showTrainModal, setShowTrainModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showComparisonView, setShowComparisonView] = useState(false); // Toggle for showing comparison
  const [selectedDataset, setSelectedDataset] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedModelsForCompare, setSelectedModelsForCompare] = useState([]);
  const [recommendation, setRecommendation] = useState(null);
  const [targetColumn, setTargetColumn] = useState('');
  const [trainingParams, setTrainingParams] = useState(null); // WebSocket training params
  const [showTrainingProgress, setShowTrainingProgress] = useState(false);
  const [showTrainingPlan, setShowTrainingPlan] = useState(false); // Show plan before training
  const [autoTrainChecked, setAutoTrainChecked] = useState(false); // Track if auto-train has been checked

  useEffect(() => {
    loadProject();
    loadModels();
    loadDatasets();
  }, [id]);

  // Check for auto-train URL parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autoTrain = params.get('autoTrain');
    
    if (autoTrain === 'true' && !autoTrainChecked && project) {
      setAutoTrainChecked(true);
      console.log('🔵 [DEBUG] Auto-train detected from URL parameters');
      
      const datasetId = params.get('dataset_id');
      const targetCol = params.get('target_column');
      const modelType = params.get('model_type');
      
      console.log('🔵 [DEBUG] Auto-train params:', { datasetId, targetCol, modelType });
      
      if (datasetId && targetCol && modelType) {
        // Set the parameters
        setSelectedDataset(datasetId);
        setSelectedModel(modelType);
        setTargetColumn(targetCol);
        
        // Automatically start training
        setTimeout(() => {
          console.log('🟢 [DEBUG] Starting auto-train...');
          // For auto-train, skip plan and go straight to training
          setTraining(true);
          setShowTrainingProgress(true);
          setShowTrainingPlan(false);
          setTrainingParams({
            dataset_id: datasetId,
            model_type: modelType,
            target_column: targetCol,
            test_size: 0.2,
            random_state: 42
          });
          
          // Clean up URL parameters
          navigate(`/projects/${id}`, { replace: true });
        }, 1000); // Small delay to ensure state is set
      } else {
        console.warn('⚠️ [DEBUG] Auto-train params missing:', { datasetId, targetCol, modelType });
        toast.error('Missing auto-train parameters. Please configure training manually.');
      }
    }
  }, [project, id, navigate, autoTrainChecked]);

  useEffect(() => {
    if (project && selectedDataset) {
      loadRecommendation();
    }
  }, [project, selectedDataset]);

  const loadProject = async () => {
    try {
      if (!id) {
        toast.error('Project ID is missing');
        return;
      }
      const response = await getProject(id);
      setProject(response.data);
      if (response.data.dataset_id) {
        setSelectedDataset(response.data.dataset_id);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to load project';
      toast.error(errorMessage);
      console.error('Error loading project:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadModels = async () => {
    try {
      const response = await listProjectModels(id);
      setModels(response.data.models || []);
    } catch (error) {
      console.error('Failed to load models:', error);
    }
  };

  const loadDatasets = async () => {
    try {
      const response = await listDatasets();
      setDatasets(response.data || []);
    } catch (error) {
      console.error('Failed to load datasets:', error);
    }
  };

  const loadRecommendation = async () => {
    if (!selectedDataset) return;
    
    setLoadingRecommendation(true);
    try {
      const response = await getModelRecommendation(id, selectedDataset);
      setRecommendation(response.data);
      // Set project model_type as default, then AI recommendation, then first available
      if (project?.model_type) {
        setSelectedModel(project.model_type);
      } else if (response.data.recommended_model) {
        setSelectedModel(response.data.recommended_model);
      } else if (availableModels.length > 0) {
        setSelectedModel(availableModels[0].value);
      }
    } catch (error) {
      console.error('Failed to load recommendation:', error);
      // Don't show error toast, just silently fail
    } finally {
      setLoadingRecommendation(false);
    }
  };

  const handleTrain = async () => {
    if (!selectedDataset) {
      toast.error('Please select a dataset');
      return;
    }
    if (!selectedModel) {
      toast.error('Please select a model to train');
      return;
    }
    if (!targetColumn) {
      toast.error('Please enter target column name');
      return;
    }

    // Show training plan first
    setShowTrainModal(false);
    setShowTrainingPlan(true);
    
    // Set training params (will be used when user confirms in TrainingPlan)
    setTrainingParams({
      dataset_id: selectedDataset,
      model_type: selectedModel,
      target_column: targetColumn,
      test_size: 0.2,
      random_state: 42
    });
  };

  const handleStartTraining = () => {
    // User confirmed from plan view, start training
    setShowTrainingPlan(false);
    setShowTrainingProgress(true);
    setTraining(true);
  };

  const handleCancelTraining = () => {
    setShowTrainingPlan(false);
    setTrainingParams(null);
  };

  const handleTrainingComplete = async (modelId) => {
    toast.success('Model trained successfully!');
    setShowTrainingProgress(false);
    setTraining(false);
    setTrainingParams(null);
    await loadModels();
    await loadProject();
  };

  const handleTrainingError = (error) => {
    toast.error(error || 'Training failed');
    setShowTrainingProgress(false);
    setTraining(false);
    setTrainingParams(null);
  };

  const handleCompare = async () => {
    if (!selectedDataset) {
      toast.error('Please select a dataset');
      return;
    }
    if (selectedModelsForCompare.length < 2) {
      toast.error('Please select at least 2 models to compare');
      return;
    }
    if (!targetColumn) {
      toast.error('Please enter target column name');
      return;
    }

    setComparing(true);
    try {
      const response = await compareModels({
        project_id: id,
        dataset_id: selectedDataset,
        model_types: selectedModelsForCompare,
        target_column: targetColumn,
        test_size: 0.2,
        random_state: 42
      });

      toast.success('Models compared successfully!');
      setShowCompareModal(false);
      setShowComparisonView(true); // Show comparison view after comparing
      await loadModels();
      await loadProject();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Comparison failed');
    } finally {
      setComparing(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getAvailableModels = () => {
    if (!project) return [];
    const taskType = project.task_type;
    
    if (taskType === 'classification') {
      return [
        { value: 'random_forest', label: 'Random Forest' },
        { value: 'logistic_regression', label: 'Logistic Regression' },
        { value: 'xgboost', label: 'XGBoost' },
        { value: 'gradient_boosting', label: 'Gradient Boosting' },
        { value: 'decision_tree', label: 'Decision Tree' }
      ];
    } else {
      return [
        { value: 'random_forest', label: 'Random Forest' },
        { value: 'xgboost', label: 'XGBoost' },
        { value: 'linear_regression', label: 'Linear Regression' },
        { value: 'gradient_boosting', label: 'Gradient Boosting' },
        { value: 'decision_tree', label: 'Decision Tree' }
      ];
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="card text-center">
          <h2 className="text-2xl font-bold mb-4">Project not found</h2>
          <Link to="/projects" className="btn-primary">Back to Projects</Link>
        </div>
      </div>
    );
  }

  const availableModels = getAvailableModels();
  const selectedDatasetObj = datasets.find(d => d.id === selectedDataset || d._id === selectedDataset);

  // Filter models to only show those matching the project's model_type
  const filteredModels = project?.model_type 
    ? models.filter(model => model.model_type === project.model_type)
    : models;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/projects" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{project.name}</h1>
          <p className="text-gray-600 mt-1">{project.description || project.prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusIcon(project.status)}
          <span className="capitalize text-sm text-gray-600">{project.status}</span>
        </div>
      </div>

      {/* Project Info */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Task Type</h3>
          </div>
          <p className="text-gray-600 capitalize">{project.task_type}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Suggested Model</h3>
          </div>
          <p className="text-gray-600 capitalize">{project.model_type?.replace('_', ' ') || 'N/A'}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Models Trained</h3>
          </div>
          <p className="text-gray-600">
            {project?.model_type ? `${filteredModels.length} (${project.model_type.replace('_', ' ')})` : models.length}
          </p>
        </div>
      </div>

      {/* Training Plan (Before Training) */}
      {showTrainingPlan && trainingParams && (
        <div className="mb-8">
          <TrainingPlan
            trainingParams={trainingParams}
            onStart={handleStartTraining}
            onCancel={handleCancelTraining}
          />
        </div>
      )}

      {/* Training Progress (WebSocket) */}
      {showTrainingProgress && trainingParams && (
        <div className="mb-8">
          <TrainingProgress
            projectId={id}
            trainingParams={trainingParams}
            onComplete={handleTrainingComplete}
            onError={handleTrainingError}
          />
        </div>
      )}

      {/* AI Recommendation Card */}
      {recommendation && selectedDataset && (
        <div className="card mb-8 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Sparkles className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-lg font-semibold">AI Model Recommendation</h3>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  recommendation.confidence === 'high' ? 'bg-green-100 text-green-700' :
                  recommendation.confidence === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {recommendation.confidence} confidence
                </span>
              </div>
              <p className="text-gray-700 mb-3">{recommendation.reason}</p>
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-sm text-gray-600">Recommended: </span>
                  <span className="font-semibold capitalize">{recommendation.recommended_model.replace('_', ' ')}</span>
                </div>
                {recommendation.alternative_models && recommendation.alternative_models.length > 0 && (
                  <div>
                    <span className="text-sm text-gray-600">Alternatives: </span>
                    <span className="text-sm capitalize">
                      {recommendation.alternative_models.map(m => m.replace('_', ' ')).join(', ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {filteredModels.length === 0 && models.length === 0 && (
        <div className="card mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold mb-2">No models trained yet</h3>
              <p className="text-gray-600">Select a dataset and train your first model</p>
            </div>
            <button
              onClick={() => {
                // Pre-select project model_type when opening modal
                if (project?.model_type) {
                  setSelectedModel(project.model_type);
                }
                setShowTrainModal(true);
              }}
              className="btn-primary flex items-center gap-2"
            >
              <Play className="w-5 h-5" />
              Train Model
            </button>
          </div>
        </div>
      )}

      {/* Models List */}
      {(filteredModels.length > 0 || models.length > 0) && (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Trained Models</h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  // Pre-select project model_type when opening modal
                  if (project?.model_type) {
                    setSelectedModel(project.model_type);
                  }
                  setShowTrainModal(true);
                }}
                className="btn-secondary flex items-center gap-2"
              >
                <Play className="w-5 h-5" />
                Train Model
              </button>
              {filteredModels.length >= 2 && (
                <>
                  <button
                    onClick={() => setShowComparisonView(!showComparisonView)}
                    className={`flex items-center gap-2 ${showComparisonView ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <TrendingUp className="w-5 h-5" />
                    {showComparisonView ? 'Hide Comparison' : 'View Comparison'}
                  </button>
                  <button
                    onClick={() => {
                      // Reset selected models when opening compare modal
                      setSelectedModelsForCompare([]);
                      // Pre-select project model if it exists
                      if (project?.model_type) {
                        setSelectedModelsForCompare([project.model_type]);
                      }
                      setShowCompareModal(true);
                    }}
                    className="btn-primary flex items-center gap-2"
                  >
                    <TrendingUp className="w-5 h-5" />
                    Compare Models
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Model Comparison - Only show when user explicitly views it */}
          {showComparisonView && filteredModels.length >= 2 && (
            <ModelComparison models={filteredModels} taskType={project.task_type} />
          )}

          {/* Show message if no models match project type */}
          {project.model_type && filteredModels.length === 0 && models.length > 0 && (
            <div className="card mb-8 bg-yellow-50 border border-yellow-200">
              <p className="text-yellow-800">
                No trained models found for <span className="font-semibold capitalize">{project.model_type.replace('_', ' ')}</span>. 
                Train the suggested model type to see it here.
              </p>
            </div>
          )}

          {/* Individual Models - Filtered by project model_type */}
          <div className="space-y-6 mt-8">
            {filteredModels.map((model) => {
              const modelId = model.id || model._id;
              return (
                <div key={modelId} className="card">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold">{model.model_name}</h3>
                      <p className="text-sm text-gray-600 capitalize">{model.model_type?.replace('_', ' ')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(model.status)}
                      <span className="text-sm text-gray-600 capitalize">{model.status}</span>
                    </div>
                  </div>

                  {/* Metrics - Show appropriate metrics based on task type */}
                  <div className="grid md:grid-cols-4 gap-4 mb-4">
                    {project.task_type === 'classification' ? (
                      <>
                        <div>
                          <p className="text-sm text-gray-600">Accuracy</p>
                          <p className="text-2xl font-bold">{model.metrics?.accuracy?.toFixed(4) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Precision</p>
                          <p className="text-2xl font-bold">{model.metrics?.precision?.toFixed(4) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Recall</p>
                          <p className="text-2xl font-bold">{model.metrics?.recall?.toFixed(4) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">F1 Score</p>
                          <p className="text-2xl font-bold">{model.metrics?.f1_score?.toFixed(4) || 'N/A'}</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-sm text-gray-600">R² Score</p>
                          <p className="text-2xl font-bold">{model.metrics?.r2_score?.toFixed(4) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">MAE</p>
                          <p className="text-2xl font-bold">{model.metrics?.mean_absolute_error?.toFixed(2) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">RMSE</p>
                          <p className="text-2xl font-bold">{model.metrics?.root_mean_squared_error?.toFixed(2) || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">MSE</p>
                          <p className="text-2xl font-bold">{model.metrics?.mean_squared_error?.toFixed(2) || 'N/A'}</p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Link
                      to={`/models/${modelId}`}
                      className="btn-primary flex items-center gap-2"
                    >
                      <BarChart3 className="w-4 h-4" />
                      View Details
                    </Link>
                    <CodeExport model={model} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Train Single Model Modal */}
      {showTrainModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold mb-4">Train Model</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Dataset *
                </label>
                <select
                  value={selectedDataset}
                  onChange={(e) => {
                    setSelectedDataset(e.target.value);
                    setTargetColumn('');
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Choose a dataset...</option>
                  {datasets.map((dataset) => {
                    const datasetId = dataset.id || dataset._id;
                    return (
                      <option key={datasetId} value={datasetId}>
                        {dataset.name} ({dataset.rows} rows, {dataset.columns} columns)
                      </option>
                    );
                  })}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Or <Link to="/datasets" className="text-primary">upload a new dataset</Link>
                </p>
              </div>

              {selectedDataset && selectedDatasetObj && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Target Column *
                    </label>
                    <input
                      type="text"
                      value={targetColumn}
                      onChange={(e) => setTargetColumn(e.target.value)}
                      placeholder={selectedDatasetObj.target_column || "e.g., price, target, label"}
                      list="target-columns"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                    <datalist id="target-columns">
                      {selectedDatasetObj.column_names?.map((col) => (
                        <option key={col} value={col} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Model *
                    </label>
                    {loadingRecommendation ? (
                      <div className="text-sm text-gray-500">Loading AI recommendation...</div>
                    ) : (
                      <div className="space-y-2">
                        {availableModels
                          .filter(modelOption => {
                            // If project has a model_type, only show that model type
                            // Otherwise show all available models for the task type
                            return !project?.model_type || modelOption.value === project.model_type;
                          })
                          .map((modelOption) => {
                            const isRecommended = recommendation?.recommended_model === modelOption.value;
                            const isAlternative = recommendation?.alternative_models?.includes(modelOption.value);
                            const isProjectModel = project?.model_type === modelOption.value;
                            return (
                              <label
                                key={modelOption.value}
                                className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${
                                  selectedModel === modelOption.value ? 'border-primary bg-primary/5' : 'border-gray-200'
                                } ${isRecommended || isProjectModel ? 'bg-blue-50 border-blue-300' : ''}`}
                              >
                                <input
                                  type="radio"
                                  name="model"
                                  value={modelOption.value}
                                  checked={selectedModel === modelOption.value}
                                  onChange={(e) => setSelectedModel(e.target.value)}
                                  className="rounded"
                                />
                                <span className="flex-1 capitalize">{modelOption.label}</span>
                                {isProjectModel && (
                                  <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full">
                                    Project Model
                                  </span>
                                )}
                                {isRecommended && !isProjectModel && (
                                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" />
                                    Recommended
                                  </span>
                                )}
                                {isAlternative && !isRecommended && !isProjectModel && (
                                  <span className="text-xs text-gray-500">Alternative</span>
                                )}
                              </label>
                            );
                          })}
                      </div>
                    )}
                    {project?.model_type && (
                      <p className="text-xs text-purple-600 mt-2 font-medium">
                        ⭐ This project is configured for <span className="capitalize">{project.model_type.replace('_', ' ')}</span>
                      </p>
                    )}
                    {recommendation && (
                      <p className="text-xs text-gray-500 mt-1">
                        💡 {recommendation.reason}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-4 mt-6">
              <button
                onClick={handleTrain}
                disabled={training || !selectedDataset || !selectedModel || !targetColumn}
                className="btn-primary flex-1"
              >
                {training ? 'Training...' : 'Train Model'}
              </button>
              <button
                onClick={() => {
                  setShowTrainModal(false);
                  setSelectedModel(recommendation?.recommended_model || '');
                }}
                className="btn-secondary"
                disabled={training}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compare Models Modal */}
      {showCompareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold mb-4">Compare Models</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Dataset *
                </label>
                <select
                  value={selectedDataset}
                  onChange={(e) => {
                    setSelectedDataset(e.target.value);
                    setTargetColumn('');
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Choose a dataset...</option>
                  {datasets.map((dataset) => {
                    const datasetId = dataset.id || dataset._id;
                    return (
                      <option key={datasetId} value={datasetId}>
                        {dataset.name} ({dataset.rows} rows, {dataset.columns} columns)
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedDataset && selectedDatasetObj && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Target Column *
                    </label>
                    <input
                      type="text"
                      value={targetColumn}
                      onChange={(e) => setTargetColumn(e.target.value)}
                      placeholder={selectedDatasetObj.target_column || "e.g., price, target, label"}
                      list="compare-target-columns"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                    <datalist id="compare-target-columns">
                      {selectedDatasetObj.column_names?.map((col) => (
                        <option key={col} value={col} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Models to Compare (at least 2) *
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Select multiple models to train and compare their performance
                    </p>
                    <div className="space-y-2">
                      {availableModels.map((modelOption) => {
                        const isProjectModel = project?.model_type === modelOption.value;
                        return (
                          <label
                            key={modelOption.value}
                            className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${
                              isProjectModel ? 'bg-purple-50 border-purple-300' : 'border-gray-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedModelsForCompare.includes(modelOption.value)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedModelsForCompare([...selectedModelsForCompare, modelOption.value]);
                                } else {
                                  setSelectedModelsForCompare(selectedModelsForCompare.filter(m => m !== modelOption.value));
                                }
                              }}
                              className="rounded"
                            />
                            <span className="flex-1 capitalize">{modelOption.label}</span>
                            {isProjectModel && (
                              <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full">
                                Project Model
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-4 mt-6">
              <button
                onClick={handleCompare}
                disabled={comparing || !selectedDataset || selectedModelsForCompare.length < 2 || !targetColumn}
                className="btn-primary flex-1"
              >
                {comparing ? 'Comparing...' : 'Compare Models'}
              </button>
              <button
                onClick={() => setShowCompareModal(false)}
                className="btn-secondary"
                disabled={comparing}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
