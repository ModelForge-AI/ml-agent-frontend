import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getModelPRCurve } from '../../services';
import toast from 'react-hot-toast';

export default function PRCurve({ modelId }) {
  const [prData, setPrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState('');

  // Force console logs to appear
  window.ML_AGENT_DEBUG = window.ML_AGENT_DEBUG || {};
  window.ML_AGENT_DEBUG.pr = { modelId, loading, hasData: !!prData };

  useEffect(() => {
    const log = `[PR] Component mounted with modelId: ${modelId}`;
    console.log(log);
    setDebugInfo(prev => prev + log + '\n');
    
    if (modelId) {
      const log2 = '[PR] Calling loadPRCurve...';
      console.log(log2);
      setDebugInfo(prev => prev + log2 + '\n');
      loadPRCurve();
    } else {
      const warn = '[PR] No modelId provided';
      console.warn(warn);
      setDebugInfo(prev => prev + warn + '\n');
    }
  }, [modelId]);

  const loadPRCurve = async () => {
    const startTime = Date.now();
    console.log('[PR FRONTEND] Starting to load PR curve for model:', modelId);
    
    try {
      setLoading(true);
      // Increased timeout for first-time calculation
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 60000) // 60 seconds
      );
      
      console.log('[PR FRONTEND] Making API request...');
      const response = await Promise.race([
        getModelPRCurve(modelId),
        timeoutPromise
      ]);
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[PR FRONTEND] API response received in', elapsed, 'seconds');
      console.log('[PR FRONTEND] Response data keys:', response.data ? Object.keys(response.data) : 'null');
      
      if (response.data) {
        if (response.data.precision && response.data.recall) {
          console.log('[PR FRONTEND] Binary classification PR data:', {
            precisionPoints: response.data.precision?.length,
            recallPoints: response.data.recall?.length,
            auc: response.data.auc
          });
        } else if (response.data.curves) {
          console.log('[PR FRONTEND] Multiclass PR data:', {
            curvesCount: response.data.curves?.length
          });
        }
        setPrData(response.data);
      } else {
        console.error('[PR FRONTEND] PR curve data is empty');
        toast.error('PR curve data is empty');
      }
    } catch (error) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error('[PR FRONTEND] Error loading PR curve after', elapsed, 'seconds:', error);
      console.error('[PR FRONTEND] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });
      
      if (error.message === 'Request timeout') {
        toast.error('PR curve calculation is taking too long. Please try again later.');
      } else if (error.response?.status === 404) {
        toast.error('PR curve data not available for this model type');
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.detail || 'PR curve is only available for classification models';
        console.error('[PR FRONTEND] 400 error:', errorMsg);
        toast.error(errorMsg);
      } else if (error.response?.status === 500) {
        const errorMsg = error.response?.data?.detail || 'Failed to calculate PR curve';
        console.error('[PR FRONTEND] 500 error detail:', errorMsg);
        toast.error(errorMsg);
        console.error('[PR FRONTEND] Full error response:', error.response?.data);
      } else {
        toast.error('Failed to load Precision-Recall curve data. Please check console for details.');
      }
    } finally {
      setLoading(false);
      const totalElapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[PR FRONTEND] Loading completed in', totalElapsed, 'seconds');
    }
  };

  if (loading) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Precision-Recall Curve</h3>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading PR curve data...</div>
        </div>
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

  if (!prData) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Precision-Recall Curve</h3>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">PR curve data not available</div>
        </div>
      </div>
    );
  }

  // Handle binary classification
  if (prData.precision && prData.recall) {
    const chartData = prData.recall.map((recall, idx) => ({
      recall: recall,
      precision: prData.precision[idx]
    }));

    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Precision-Recall Curve</h3>
          <div className="text-sm text-gray-600">
            AUC: <span className="font-semibold text-primary">{prData.auc.toFixed(3)}</span>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Precision-Recall curve for binary classification (better for imbalanced datasets)
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="recall" 
              label={{ value: 'Recall', position: 'insideBottom', offset: -5 }}
              domain={[0, 1]}
            />
            <YAxis 
              dataKey="precision"
              label={{ value: 'Precision', angle: -90, position: 'insideLeft' }}
              domain={[0, 1]}
            />
            <Tooltip 
              formatter={(value, name) => [
                value.toFixed(3), 
                name === 'precision' ? 'Precision' : 'Recall'
              ]}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="precision" 
              stroke="#8b5cf6" 
              strokeWidth={2}
              name="PR Curve"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Handle multiclass
  if (prData.curves) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Precision-Recall Curves (Multiclass)</h3>
        <p className="text-sm text-gray-600 mb-4">
          One-vs-Rest Precision-Recall curves for each class
        </p>
        
        <div className="space-y-4">
          {prData.curves.map((curve, idx) => {
            const colors = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];
            const color = colors[idx % colors.length];
            const chartData = curve.recall.map((recall, i) => ({
              recall: recall,
              precision: curve.precision[i]
            }));

            return (
              <div key={curve.class}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-md font-medium">Class: {curve.class}</h4>
                  <span className="text-sm text-gray-600">AUC: {curve.auc.toFixed(3)}</span>
                </div>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="recall" domain={[0, 1]} />
                    <YAxis dataKey="precision" domain={[0, 1]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="precision" stroke={color} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Precision-Recall Curve</h3>
      <div className="text-gray-500">No PR curve data available</div>
    </div>
  );
}

