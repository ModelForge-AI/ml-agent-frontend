import { useState, useEffect } from 'react';
import { Brain, AlertCircle, CheckCircle2, TrendingUp, Lightbulb, ArrowRight } from 'lucide-react';
import { getModelSuggestions } from '../../services';
import toast from 'react-hot-toast';

export default function ModelSuggestions({ modelId }) {
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState('');

  // Force console logs to appear
  window.ML_AGENT_DEBUG = window.ML_AGENT_DEBUG || {};
  window.ML_AGENT_DEBUG.suggestions = { modelId, loading, suggestions };

  useEffect(() => {
    const log = `[SUGGESTIONS] Component mounted with modelId: ${modelId}`;
    console.log(log);
    setDebugInfo(prev => prev + log + '\n');
    
    if (modelId) {
      const log2 = '[SUGGESTIONS] Calling loadSuggestions...';
      console.log(log2);
      setDebugInfo(prev => prev + log2 + '\n');
      loadSuggestions();
    } else {
      const warn = '[SUGGESTIONS] No modelId provided';
      console.warn(warn);
      setDebugInfo(prev => prev + warn + '\n');
    }
  }, [modelId]);

  const loadSuggestions = async () => {
    const startTime = Date.now();
    console.log('[SUGGESTIONS FRONTEND] Starting to load suggestions for model:', modelId);
    
    try {
      setLoading(true);
      
      // Add timeout for slow AI generation
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 60000) // 60 seconds for AI generation
      );
      
      console.log('[SUGGESTIONS FRONTEND] Making API request...');
      const response = await Promise.race([
        getModelSuggestions(modelId),
        timeoutPromise
      ]);
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[SUGGESTIONS FRONTEND] API response received in', elapsed, 'seconds');
      console.log('[SUGGESTIONS FRONTEND] Response data:', response.data);
      
      // Check if suggestions exist and have valid data
      if (response.data && (response.data.suggestions || response.data.summary)) {
        console.log('[SUGGESTIONS FRONTEND] Valid suggestions found:', {
          hasSuggestions: !!response.data.suggestions,
          suggestionsCount: response.data.suggestions?.length || 0,
          hasSummary: !!response.data.summary
        });
        setSuggestions(response.data);
      } else {
        console.warn('[SUGGESTIONS FRONTEND] No valid suggestions in response:', response.data);
        setSuggestions(null); // No suggestions available
      }
    } catch (error) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error('[SUGGESTIONS FRONTEND] Error loading suggestions after', elapsed, 'seconds:', error);
      console.error('[SUGGESTIONS FRONTEND] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });
      
      if (error.message === 'Request timeout') {
        toast.error('AI suggestions are taking too long to generate. Please try again later.');
        setSuggestions(null);
      } else if (error.response?.status === 404) {
        toast.error('Model not found');
        setSuggestions(null);
      } else if (error.response?.status === 500) {
        // Server error - might still be generating, show loading message
        const errorDetail = error.response?.data?.detail || 'Unknown error';
        console.error('[SUGGESTIONS FRONTEND] Server error detail:', errorDetail);
        toast.error('Generating AI suggestions... This may take a moment.');
        // Don't set suggestions to null, keep loading state
        setTimeout(() => {
          console.log('[SUGGESTIONS FRONTEND] Retrying after server error...');
          loadSuggestions();
        }, 3000);
      } else {
        toast.error('Failed to load AI suggestions');
        setSuggestions(null);
      }
    } finally {
      setLoading(false);
      const totalElapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[SUGGESTIONS FRONTEND] Loading completed in', totalElapsed, 'seconds');
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">AI Performance Analysis</h3>
        </div>
        <div className="text-gray-500">Loading suggestions...</div>
        {/* Debug info visible on page */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs font-mono">
            <strong>Debug Info:</strong>
            <pre className="mt-1 whitespace-pre-wrap">{debugInfo || 'No debug info yet'}</pre>
            <p>ModelId: {modelId}</p>
            <p>Check browser console for detailed logs</p>
          </div>
        )}
      </div>
    );
  }

  if (!suggestions || !suggestions.suggestions || suggestions.suggestions.length === 0) {
    return (
      <div className="card p-6 text-center">
        <Brain className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold mb-2">No AI Suggestions Available</h3>
        <p className="text-gray-600 mb-4">
          AI suggestions are generated during model training. If you just trained the model, they may still be processing.
        </p>
        <button
          onClick={loadSuggestions}
          className="btn-secondary text-sm"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'border-red-200 bg-red-50';
      case 'medium':
        return 'border-yellow-200 bg-yellow-50';
      case 'low':
        return 'border-blue-200 bg-blue-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'medium':
        return <TrendingUp className="w-5 h-5 text-yellow-600" />;
      case 'low':
        return <Lightbulb className="w-5 h-5 text-blue-600" />;
      default:
        return <CheckCircle2 className="w-5 h-5 text-gray-600" />;
    }
  };

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">AI Performance Analysis & Suggestions</h3>
      </div>

      {/* Summary */}
      {suggestions.summary && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-gray-700">{suggestions.summary}</p>
        </div>
      )}

      {/* Suggestions List */}
      <div className="space-y-4">
        {suggestions.suggestions.map((suggestion, idx) => (
          <div
            key={idx}
            className={`p-4 border-2 rounded-lg ${getPriorityColor(suggestion.priority)}`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                {getPriorityIcon(suggestion.priority)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-semibold text-gray-900">{suggestion.title}</h4>
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    suggestion.priority === 'high' ? 'bg-red-100 text-red-800' :
                    suggestion.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {suggestion.priority} priority
                  </span>
                </div>
                
                <p className="text-sm text-gray-700 mb-3">{suggestion.description}</p>
                
                {suggestion.action && (
                  <div className="mb-3">
                    <p className="text-sm font-medium text-gray-900 mb-1">💡 Recommended Action:</p>
                    <p className="text-sm text-gray-700">{suggestion.action}</p>
                  </div>
                )}
                
                {suggestion.specific_recommendations && suggestion.specific_recommendations.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-gray-900 mb-2">📋 Specific Steps:</p>
                    <ul className="space-y-1">
                      {suggestion.specific_recommendations.map((rec, recIdx) => (
                        <li key={recIdx} className="text-sm text-gray-700 flex items-start gap-2">
                          <ArrowRight className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recommended Next Steps */}
      {suggestions.recommended_next_steps && suggestions.recommended_next_steps.length > 0 && (
        <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            Recommended Next Steps
          </h4>
          <ol className="space-y-2 mt-3">
            {suggestions.recommended_next_steps.map((step, idx) => (
              <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                <span className="font-medium text-primary">{idx + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

