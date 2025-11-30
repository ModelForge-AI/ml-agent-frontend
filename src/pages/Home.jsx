import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Database, Brain, TrendingUp, Upload } from 'lucide-react';
import AIConversation from '../components/ai/AIConversation';
import { uploadDataset } from '../services';
import toast from 'react-hot-toast';

export default function Home() {
  const navigate = useNavigate();
  const [showFeatures, setShowFeatures] = useState(true);

  const handleDatasetUpload = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name.replace(/\.[^/.]+$/, '')); // Remove extension

      toast.loading('Uploading dataset...');
      const response = await uploadDataset(formData);
      toast.dismiss();
      toast.success('Dataset uploaded successfully!');

      // Optionally navigate to datasets page or show success
      return response.data;
    } catch (error) {
      toast.dismiss();
      toast.error(error.response?.data?.detail || 'Failed to upload dataset');
      throw error;
    }
  };

  const handleProjectCreated = async (projectId, project) => {
    // Project created, user can now upload dataset and train
    toast.success('Project created! You can now upload a dataset.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-8">
        {/* Hero Section */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
            ModelForge AI
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-4 sm:mb-6 max-w-2xl mx-auto px-4">
            Build, train, and deploy machine learning models with natural language prompts.
            No coding required.
          </p>
        </div>

        {/* Main AI Conversation Interface - Professional & Minimal */}
        <div className="mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col" style={{ maxHeight: '500px', height: '500px' }}>
            <AIConversation
              onProjectCreated={handleProjectCreated}
              onDatasetUpload={handleDatasetUpload}
            />
          </div>
        </div>

        {/* Quick Links */}
        <div className="flex flex-wrap gap-4 justify-center mb-8 animate-in-bottom">
          <Link
            to="/projects"
            className="btn-secondary text-base px-6 py-3 group"
          >
            <Brain className="w-5 h-5 group-hover:scale-110 transition-transform" />
            View Projects
          </Link>
          <Link
            to="/datasets"
            className="btn-secondary text-base px-6 py-3 group"
          >
            <Database className="w-5 h-5 group-hover:scale-110 transition-transform" />
            View Datasets
          </Link>
        </div>

        {/* Features Toggle */}
        <div className="text-center mb-6">
          <button
            onClick={() => setShowFeatures(!showFeatures)}
            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold transition-colors flex items-center gap-2 mx-auto"
          >
            {showFeatures ? 'Hide' : 'Show'} Platform Features
            <span className={`transform transition-transform duration-300 ${showFeatures ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </button>
        </div>

        {/* Features Grid */}
        {showFeatures && (
          <div className="animate-in-bottom">
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="card text-center group hover:border-indigo-300 dark:hover:border-indigo-600">
                <div className="p-3 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-2xl w-fit mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Natural Language</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Describe your ML task in plain English. Our AI agent handles the rest.
                </p>
              </div>
              <div className="card text-center group hover:border-indigo-300 dark:hover:border-indigo-600">
                <div className="p-3 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-2xl w-fit mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Database className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Auto Preprocessing</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Automatic data cleaning, feature engineering, and quality reports.
                </p>
              </div>
              <div className="card text-center group hover:border-indigo-300 dark:hover:border-indigo-600">
                <div className="p-3 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-2xl w-fit mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Brain className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Smart AI Assistant</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Interactive AI that asks questions to understand your needs perfectly.
                </p>
              </div>
            </div>

            {/* Platform Features */}
            <div className="card">
              <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Platform Features</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg group-hover:bg-indigo-200 dark:group-hover:bg-indigo-900/50 transition-colors">
                    <TrendingUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1 text-gray-900 dark:text-white">Model Explainability</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      SHAP values, feature importance, and confusion matrices for every model.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg group-hover:bg-indigo-200 dark:group-hover:bg-indigo-900/50 transition-colors">
                    <Database className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1 text-gray-900 dark:text-white">Data Quality Reports</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      Comprehensive analysis of missing values, outliers, and correlations.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg group-hover:bg-indigo-200 dark:group-hover:bg-indigo-900/50 transition-colors">
                    <Brain className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1 text-gray-900 dark:text-white">Code Export</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      Download complete Python code and Jupyter notebooks for your models.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg group-hover:bg-indigo-200 dark:group-hover:bg-indigo-900/50 transition-colors">
                    <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1 text-gray-900 dark:text-white">Real-Time Training</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      Watch your models train with live progress updates and AI explanations.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
