import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { createProject } from '../services';
import toast from 'react-hot-toast';
import { Sparkles, Lightbulb, TrendingUp, Brain, Zap } from 'lucide-react';

export default function NewProject() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [parsedIntent, setParsedIntent] = useState(null);
  const prompt = watch('prompt');

  // Example prompts for suggestions
  const examplePrompts = [
    {
      text: "Predict house prices using XGBoost regression model",
      category: "Regression",
      icon: TrendingUp
    },
    {
      text: "Create a fraud detection model to classify transactions as fraudulent or legitimate",
      category: "Classification",
      icon: Brain
    },
    {
      text: "Build a spam email classifier using random forest",
      category: "Classification",
      icon: Zap
    },
    {
      text: "Predict customer churn using gradient boosting",
      category: "Classification",
      icon: TrendingUp
    }
  ];

  useEffect(() => {
    // Show suggestions when prompt is empty or very short
    setShowSuggestions(!prompt || prompt.length < 10);
    
    // Simple parsing for immediate feedback (actual parsing happens on backend)
    if (prompt && prompt.length > 10) {
      const promptLower = prompt.toLowerCase();
      let taskType = 'classification';
      let modelType = 'random_forest';
      
      // Detect task type
      if (promptLower.includes('price') || promptLower.includes('predict value') || 
          promptLower.includes('regression') || promptLower.includes('forecast')) {
        taskType = 'regression';
      }
      
      // Detect model type
      if (promptLower.includes('xgboost') || promptLower.includes('xgb')) {
        modelType = 'xgboost';
      } else if (promptLower.includes('random forest') || promptLower.includes('rf')) {
        modelType = 'random_forest';
      } else if (promptLower.includes('logistic')) {
        modelType = 'logistic_regression';
      } else if (promptLower.includes('gradient')) {
        modelType = 'gradient_boosting';
      }
      
      setParsedIntent({ taskType, modelType });
    } else {
      setParsedIntent(null);
    }
  }, [prompt]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await createProject(data);
      toast.success('Project created successfully!');
      
      // Navigate to project detail page
      const projectId = response.data.id || response.data._id;
      if (projectId) {
        navigate(`/projects/${projectId}`);
      } else {
        console.error('Project ID not found in response:', response.data);
        navigate('/projects');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (exampleText) => {
    // Set the example text in the form
    const promptInput = document.querySelector('textarea[name="prompt"]');
    if (promptInput) {
      promptInput.value = exampleText;
      promptInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setShowSuggestions(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Create New Project</h1>
        <p className="text-gray-600">
          Describe your machine learning task in natural language. Our AI will suggest the best approach.
        </p>
      </div>
      
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Project Name *
          </label>
          <input
            type="text"
            {...register('name', { required: 'Project name is required' })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="e.g., Fraud Detection Model"
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            {...register('description')}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="Optional description of your project"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            ML Task Prompt *
          </label>
          <textarea
            {...register('prompt', { 
              required: 'Prompt is required',
              minLength: { value: 10, message: 'Prompt must be at least 10 characters' }
            })}
            rows={6}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="e.g., Create a fraud detection model using random forest to classify transactions as fraudulent or legitimate"
          />
          {errors.prompt && (
            <p className="text-red-500 text-sm mt-1">{errors.prompt.message}</p>
          )}

          {/* AI Intent Preview */}
          {parsedIntent && prompt && prompt.length > 10 && (
            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">AI Detected Intent:</span>
              </div>
              <div className="flex gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Task Type: </span>
                  <span className="font-semibold capitalize">{parsedIntent.taskType}</span>
                </div>
                <div>
                  <span className="text-gray-600">Suggested Model: </span>
                  <span className="font-semibold capitalize">{parsedIntent.modelType.replace('_', ' ')}</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                💡 Full AI recommendation will be available after project creation when you select a dataset.
              </p>
            </div>
          )}

          {/* Example Prompts */}
          {showSuggestions && (
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Try these example prompts:</span>
              </div>
              <div className="grid md:grid-cols-2 gap-2">
                {examplePrompts.map((example, idx) => {
                  const Icon = example.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleExampleClick(example.text)}
                      className="text-left p-3 bg-white border border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-colors group"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="w-4 h-4 text-gray-400 group-hover:text-primary" />
                        <span className="text-xs font-medium text-gray-500">{example.category}</span>
                      </div>
                      <p className="text-sm text-gray-700 group-hover:text-primary">{example.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Prompt Tips */}
          <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
            <p className="text-sm text-purple-900 font-medium mb-1">💡 Pro Tips:</p>
            <ul className="text-xs text-purple-700 space-y-1 list-disc list-inside">
              <li>Mention the task clearly (classification, regression, prediction)</li>
              <li>Specify the model if you have a preference (XGBoost, Random Forest, etc.)</li>
              <li>Describe what you want to predict or classify</li>
              <li>AI will suggest the best model after you upload a dataset</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>Creating...</>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Create Project
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* AI Features Info */}
      <div className="mt-8 grid md:grid-cols-3 gap-4">
        <div className="card text-center">
          <Sparkles className="w-8 h-8 text-primary mx-auto mb-2" />
          <h4 className="font-semibold mb-1">AI-Powered</h4>
          <p className="text-sm text-gray-600">Automatic intent parsing and model recommendations</p>
        </div>
        <div className="card text-center">
          <Brain className="w-8 h-8 text-primary mx-auto mb-2" />
          <h4 className="font-semibold mb-1">Smart Suggestions</h4>
          <p className="text-sm text-gray-600">Get AI recommendations for the best model for your task</p>
        </div>
        <div className="card text-center">
          <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
          <h4 className="font-semibold mb-1">Easy Training</h4>
          <p className="text-sm text-gray-600">Train models with a single click after uploading data</p>
        </div>
      </div>
    </div>
  );
}
