import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Download, Code, BarChart3, Brain, FlaskConical, CheckCircle2, XCircle, Settings } from 'lucide-react';
import { getModel, downloadModel, getModelCode, predictModel, getProject, getModelSummary, getModelReadme, getModelExplainability } from '../services';
import toast from 'react-hot-toast';
import { SHAPChart, FeatureImportance, ConfusionMatrix, CodeExport, ModelSuggestions, ROCCurve, PRCurve, ResidualPlot } from '../components/models';
import HyperparameterTuning from '../components/models/HyperparameterTuning';

export default function ModelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [model, setModel] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [predictionFeatures, setPredictionFeatures] = useState({});
  const [predictionResult, setPredictionResult] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [modelSummary, setModelSummary] = useState(null);
  const [modelReadme, setModelReadme] = useState(null);
  const [explainabilityData, setExplainabilityData] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingReadme, setLoadingReadme] = useState(false);

  useEffect(() => {
    loadModel();
  }, [id]);

  const loadModel = async () => {
    try {
      const response = await getModel(id);
      // Ensure model has id field (use _id if id doesn't exist)
      const modelData = {
        ...response.data,
        id: response.data.id || response.data._id || id
      };
      console.log('[MODEL DETAIL] Model loaded:', { id: modelData.id, _id: response.data._id, urlId: id });
      setModel(modelData);
      
      // Load project to get task_type
      if (response.data.project_id) {
        try {
          const projectResponse = await getProject(response.data.project_id);
          setProject(projectResponse.data);
        } catch (error) {
          console.error('Failed to load project:', error);
        }
      }
    } catch (error) {
      toast.error('Failed to load model');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  
  // Get model ID - use model.id, model._id, or URL id as fallback
  const modelId = model?.id || model?._id || id;

  // Determine task type - check model metrics or project
  const taskType = project?.task_type || (model?.metrics?.r2_score !== undefined ? 'regression' : 'classification');
  const isRegression = taskType === 'regression';

  // Get feature names from preprocessing metadata
  const featureNames = model?.preprocessing_metadata?.feature_names || [];

  // Initialize prediction features with feature names
  useEffect(() => {
    if (model && featureNames.length > 0 && Object.keys(predictionFeatures).length === 0) {
      const initialFeatures = {};
      featureNames.forEach(feature => {
        initialFeatures[feature] = '';
      });
      setPredictionFeatures(initialFeatures);
    }
  }, [model, featureNames]);

  const handleDownloadModel = async () => {
    try {
      const response = await downloadModel(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${model.model_type}_model.pkl`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Model downloaded');
    } catch (error) {
      toast.error('Failed to download model');
    }
  };

  const handlePredict = async () => {
    // Validate all features are filled
    const missingFeatures = featureNames.filter(feature => !predictionFeatures[feature] || predictionFeatures[feature] === '');
    if (missingFeatures.length > 0) {
      toast.error(`Please fill all features. Missing: ${missingFeatures.join(', ')}`);
      return;
    }

    // Validate feature names exist
    if (featureNames.length === 0) {
      toast.error('No feature information available. Model may not have preprocessing metadata.');
      return;
    }

    setPredicting(true);
    setPredictionResult(null);
    
    try {
      // Convert string values to numbers where possible
      const processedFeatures = {};
      Object.keys(predictionFeatures).forEach(key => {
        const value = predictionFeatures[key];
        // Try to convert to number if it's a valid number
        if (value && !isNaN(value) && value.trim() !== '') {
          processedFeatures[key] = parseFloat(value);
        } else if (value && value.trim() !== '') {
          // Keep as string for categorical features
          processedFeatures[key] = value;
        } else {
          processedFeatures[key] = 0; // Default to 0 for empty values
        }
      });

      // Add timeout for slow responses
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Prediction timeout')), 30000)
      );

      const response = await Promise.race([
        predictModel(id, processedFeatures),
        timeoutPromise
      ]);
      
      setPredictionResult(response.data);
      toast.success('Prediction successful!');
    } catch (error) {
      console.error('Prediction error:', error);
      if (error.message === 'Prediction timeout') {
        toast.error('Prediction is taking too long. The model file may be large or unavailable.');
      } else if (error.response?.status === 404) {
        toast.error('Model file not found. The model may not have been saved correctly.');
      } else if (error.response?.status === 500) {
        toast.error(error.response?.data?.detail || 'Prediction failed due to a server error');
      } else {
        toast.error(error.response?.data?.detail || 'Prediction failed. Please check your input values.');
      }
    } finally {
      setPredicting(false);
    }
  };

  const handleFeatureChange = (feature, value) => {
    setPredictionFeatures(prev => ({
      ...prev,
      [feature]: value
    }));
    // Clear previous result when features change
    if (predictionResult) {
      setPredictionResult(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Loading model...</div>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="card text-center">
          <h2 className="text-2xl font-bold mb-4">Model not found</h2>
          <Link to="/projects" className="btn-primary">Back to Projects</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/projects/${model.project_id}`} className="text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{model.model_name}</h1>
          <p className="text-gray-600 mt-1 capitalize">{model.model_type?.replace('_', ' ')}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadModel}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Download Model
          </button>
          <CodeExport model={model} />
        </div>
      </div>

      {/* Metrics Overview - Task-aware */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        {isRegression ? (
          <>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">R² Score</p>
              <p className="text-3xl font-bold text-primary">
                {model.metrics?.r2_score ? (model.metrics.r2_score * 100).toFixed(2) + '%' : 'N/A'}
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">MAE</p>
              <p className="text-3xl font-bold text-primary">
                {model.metrics?.mean_absolute_error?.toFixed(2) || 'N/A'}
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">RMSE</p>
              <p className="text-3xl font-bold text-primary">
                {model.metrics?.root_mean_squared_error?.toFixed(2) || 'N/A'}
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">MSE</p>
              <p className="text-3xl font-bold text-primary">
                {model.metrics?.mean_squared_error?.toFixed(2) || 'N/A'}
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">Accuracy</p>
              <p className="text-3xl font-bold text-primary">
                {(model.metrics?.accuracy * 100)?.toFixed(2) || 'N/A'}%
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">Precision</p>
              <p className="text-3xl font-bold text-primary">
                {(model.metrics?.precision * 100)?.toFixed(2) || 'N/A'}%
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">Recall</p>
              <p className="text-3xl font-bold text-primary">
                {(model.metrics?.recall * 100)?.toFixed(2) || 'N/A'}%
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-2">F1 Score</p>
              <p className="text-3xl font-bold text-primary">
                {(model.metrics?.f1_score * 100)?.toFixed(2) || 'N/A'}%
              </p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-4">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'predict', label: 'Predict', icon: FlaskConical },
            { id: 'explainability', label: 'Explainability' },
            { id: 'performance', label: 'Performance', icon: BarChart3 },
            { id: 'tuning', label: 'Tune Hyperparameters', icon: Settings },
            { id: 'suggestions', label: 'AI Suggestions', icon: Brain },
            { id: 'code', label: 'Code' }
          ].map((tab) => {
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
                {Icon && <Icon className="w-4 h-4" />}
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
            {/* Model Summary */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Model Summary</h3>
                <button
                  onClick={async () => {
                    if (modelSummary) return;
                    setLoadingSummary(true);
                    try {
                      const response = await getModelSummary(id);
                      setModelSummary(response.data);
                    } catch (error) {
                      toast.error('Failed to load summary');
                    } finally {
                      setLoadingSummary(false);
                    }
                  }}
                  className="btn-secondary text-sm"
                  disabled={loadingSummary}
                >
                  {modelSummary ? 'Reload' : 'Generate'} Summary
                </button>
              </div>
              {loadingSummary ? (
                <div className="text-gray-500">Loading summary...</div>
              ) : modelSummary ? (
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{modelSummary.summary}</p>
                </div>
              ) : (
                <p className="text-gray-500">Click "Generate Summary" to create an AI-generated summary of this model.</p>
              )}
            </div>

            {/* README */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">README</h3>
                <div className="flex gap-2">
                  {modelReadme && (
                    <button
                      onClick={() => {
                        const blob = new Blob([modelReadme.readme], { type: 'text/markdown' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = modelReadme.filename || 'README.md';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="btn-secondary text-sm"
                    >
                      <Download className="w-4 h-4 inline mr-1" />
                      Download
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      if (modelReadme) return;
                      setLoadingReadme(true);
                      try {
                        const response = await getModelReadme(id);
                        setModelReadme(response.data);
                      } catch (error) {
                        toast.error('Failed to load README');
                      } finally {
                        setLoadingReadme(false);
                      }
                    }}
                    className="btn-secondary text-sm"
                    disabled={loadingReadme}
                  >
                    {modelReadme ? 'Reload' : 'Generate'} README
                  </button>
                </div>
              </div>
              {loadingReadme ? (
                <div className="text-gray-500">Generating README...</div>
              ) : modelReadme ? (
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                  <pre className="whitespace-pre-wrap font-mono text-sm">{modelReadme.readme}</pre>
                </div>
              ) : (
                <p className="text-gray-500">Click "Generate README" to create a comprehensive README file for this model.</p>
              )}
            </div>

            {/* Training Information Grid */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Training Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Task Type:</span>
                    <span className="font-medium capitalize">{taskType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Training Time:</span>
                    <span className="font-medium">{model.training_time}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Train Size:</span>
                    <span className="font-medium">{model.train_size?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Test Size:</span>
                    <span className="font-medium">{model.test_size?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Model Size:</span>
                    <span className="font-medium">
                      {model.model_size ? `${(model.model_size / 1024).toFixed(2)} KB` : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {model.feature_importance && (
                <FeatureImportance data={model.feature_importance} />
              )}
            </div>
          </div>
        )}

        {activeTab === 'predict' && (
          <div className="card">
            <div className="flex items-center gap-2 mb-6">
              <FlaskConical className="w-5 h-5 text-primary" />
              <h3 className="text-xl font-semibold">Make Predictions</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Enter feature values to test your trained model and see predictions.
            </p>

            {featureNames.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800">
                  No feature information available. Please ensure the model has preprocessing metadata.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Feature Input Form */}
                <div className="grid md:grid-cols-2 gap-4">
                  {featureNames.map((feature) => (
                    <div key={feature}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {feature.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} *
                      </label>
                      <input
                        type="text"
                        value={predictionFeatures[feature] || ''}
                        onChange={(e) => handleFeatureChange(feature, e.target.value)}
                        placeholder={`Enter ${feature}`}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                    </div>
                  ))}
                </div>

                {/* Predict Button */}
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={handlePredict}
                    disabled={predicting}
                    className="btn-primary flex items-center gap-2"
                  >
                    <FlaskConical className="w-5 h-5" />
                    {predicting ? 'Predicting...' : 'Get Prediction'}
                  </button>
                  <button
                    onClick={() => {
                      const cleared = {};
                      featureNames.forEach(f => cleared[f] = '');
                      setPredictionFeatures(cleared);
                      setPredictionResult(null);
                    }}
                    className="btn-secondary"
                    disabled={predicting}
                  >
                    Clear
                  </button>
                </div>

                {/* Prediction Results */}
                {predictionResult && (
                  <div className="mt-6 p-6 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-4">
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                      <h4 className="text-lg font-semibold text-gray-900">Prediction Result</h4>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Prediction:</p>
                        <p className="text-2xl font-bold text-primary">
                          {isRegression ? (
                            <span>{predictionResult.prediction?.toFixed(2) || predictionResult.prediction}</span>
                          ) : (
                            <span className="capitalize">{predictionResult.prediction}</span>
                          )}
                        </p>
                      </div>

                      {predictionResult.confidence !== null && predictionResult.confidence !== undefined && (
                        <div className="bg-white p-4 rounded-lg">
                          <p className="text-sm text-gray-600 mb-1">Confidence:</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-primary h-2 rounded-full transition-all"
                                style={{ width: `${(predictionResult.confidence * 100)}%` }}
                              />
                            </div>
                            <span className="text-sm font-semibold">
                              {(predictionResult.confidence * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      )}

                      {predictionResult.probabilities && (
                        <div className="bg-white p-4 rounded-lg">
                          <p className="text-sm text-gray-600 mb-2">Class Probabilities:</p>
                          <div className="space-y-2">
                            {Object.entries(predictionResult.probabilities)
                              .sort(([, a], [, b]) => b - a)
                              .map(([className, probability]) => (
                                <div key={className} className="flex items-center justify-between">
                                  <span className="text-sm capitalize">{className.replace('_', ' ')}</span>
                                  <div className="flex items-center gap-2">
                                    <div className="w-32 bg-gray-200 rounded-full h-2">
                                      <div
                                        className="bg-blue-500 h-2 rounded-full"
                                        style={{ width: `${(probability * 100)}%` }}
                                      />
                                    </div>
                                    <span className="text-sm font-medium w-12 text-right">
                                      {(probability * 100).toFixed(1)}%
                                    </span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'explainability' && (
          <div className="space-y-6">
            {/* AI Explanation */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary" />
                  AI Explanation
                </h3>
                <button
                  onClick={async () => {
                    try {
                      const response = await getModelExplainability(id);
                      setExplainabilityData(response.data);
                    } catch (error) {
                      toast.error('Failed to load explainability details');
                    }
                  }}
                  className="btn-secondary text-sm"
                >
                  {explainabilityData ? 'Refresh' : 'Load'} Details
                </button>
              </div>
              {explainabilityData?.ai_explanation ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-gray-700 whitespace-pre-wrap">{explainabilityData.ai_explanation}</p>
                </div>
              ) : (
                <p className="text-gray-500">Click "Load Details" to see detailed AI explanations of how this model works.</p>
              )}
            </div>

            {/* Model Details */}
            {explainabilityData && (
              <div className="grid md:grid-cols-2 gap-6">
                <div className="card">
                  <h3 className="text-lg font-semibold mb-4">Preprocessing Steps</h3>
                  {explainabilityData.preprocessing_steps && explainabilityData.preprocessing_steps.length > 0 ? (
                    <ul className="space-y-2">
                      {explainabilityData.preprocessing_steps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <span className="text-primary">•</span>
                          <span className="text-gray-700">{step}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500 text-sm">No preprocessing steps recorded</p>
                  )}
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-4">Training Summary</h3>
                  {explainabilityData.training_summary && (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Training Time:</span>
                        <span className="font-medium">{explainabilityData.training_summary.training_time}s</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Features:</span>
                        <span className="font-medium">{explainabilityData.training_summary.features_count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Train Size:</span>
                        <span className="font-medium">{explainabilityData.training_summary.train_size?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Test Size:</span>
                        <span className="font-medium">{explainabilityData.training_summary.test_size?.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Top Features */}
            {explainabilityData?.top_features && Object.keys(explainabilityData.top_features).length > 0 && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Most Important Features</h3>
                <div className="space-y-2">
                  {Object.entries(explainabilityData.top_features).map(([feature, importance], idx) => (
                    <div key={feature} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium text-gray-900">{feature}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${Math.abs(importance) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-semibold w-16 text-right">
                          {importance.toFixed(4)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Visualization Components */}
            {model.shap_values && (
              <SHAPChart shapData={model.shap_values} />
            )}
            {model.feature_importance && (
              <FeatureImportance data={model.feature_importance} />
            )}
            {model.confusion_matrix && (
              <ConfusionMatrix matrix={model.confusion_matrix} />
            )}
          </div>
        )}

        {activeTab === 'performance' && model && (
          <div className="space-y-6">
            {(() => {
              console.log('[MODEL DETAIL] Performance tab active, modelId:', modelId);
              console.log('[MODEL DETAIL] model.id:', model?.id, 'model._id:', model?._id, 'urlId:', id);
              console.log('[MODEL DETAIL] isRegression:', isRegression);
              console.log('[MODEL DETAIL] Model type:', model?.model_type, 'Task type:', taskType);
              console.log('[MODEL DETAIL] Project task_type:', project?.task_type);
              return null;
            })()}
            
            {/* Debug info for model type */}
            {process.env.NODE_ENV === 'development' && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
                <strong>Debug Info:</strong>
                <ul className="mt-1 space-y-1">
                  <li>Model Type: {model.model_type}</li>
                  <li>Task Type: {taskType} (from project: {project?.task_type})</li>
                  <li>Is Regression: {isRegression ? 'Yes' : 'No'}</li>
                  <li>ROC Available: {!isRegression ? 'Yes (Classification)' : 'No (Regression - use Residual Plot)'}</li>
                </ul>
              </div>
            )}
            {/* Metrics Overview */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">
                {isRegression ? 'Regression Metrics' : 'Classification Metrics'}
              </h3>
              {isRegression ? (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">R² Score</p>
                    <p className="text-2xl font-bold">{model.metrics?.r2_score?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Mean Absolute Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.mean_absolute_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Root Mean Squared Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.root_mean_squared_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Mean Squared Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.mean_squared_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                </div>
              ) : (
                <>
                  {model.classification_report ? (
                    <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
                      {JSON.stringify(model.classification_report, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-gray-600">No classification report available</p>
                  )}
                </>
              )}
            </div>

            {/* Performance Visualizations */}
            {!isRegression ? (
              <>
                {console.log('[MODEL DETAIL] Rendering ROCCurve and PRCurve components with modelId:', modelId)}
                <ROCCurve modelId={modelId} />
                <PRCurve modelId={modelId} />
                {model.confusion_matrix && (
                  <ConfusionMatrix matrix={model.confusion_matrix} />
                )}
              </>
            ) : (
              <ResidualPlot modelId={modelId} />
            )}
          </div>
        )}

        {activeTab === 'suggestions' && model && (
          <div className="space-y-6">
            {console.log('[MODEL DETAIL] Rendering ModelSuggestions component with modelId:', modelId)}
            <ModelSuggestions modelId={modelId} />
          </div>
        )}

        {activeTab === 'tuning' && model && (
          <div className="space-y-6">
            <HyperparameterTuning modelId={modelId} />
          </div>
        )}

        {activeTab === 'metrics' && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              {isRegression ? 'Regression Metrics' : 'Classification Report'}
            </h3>
            {isRegression ? (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">R² Score</p>
                    <p className="text-2xl font-bold">{model.metrics?.r2_score?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Mean Absolute Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.mean_absolute_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Root Mean Squared Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.root_mean_squared_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">Mean Squared Error</p>
                    <p className="text-2xl font-bold">{model.metrics?.mean_squared_error?.toFixed(4) || 'N/A'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {model.classification_report ? (
                  <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
                    {JSON.stringify(model.classification_report, null, 2)}
                  </pre>
                ) : (
                  <p className="text-gray-600">No classification report available</p>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-6">
            {model.training_code && (
              <CodeExport model={model} codeType="training" />
            )}
            {model.prediction_code && (
              <CodeExport model={model} codeType="prediction" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
