import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getModelROCCurve } from '../../services';
import toast from 'react-hot-toast';

export default function ROCCurve({ modelId }) {
  const [rocData, setRocData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState('');

  // Force console logs to appear
  window.ML_AGENT_DEBUG = window.ML_AGENT_DEBUG || {};
  window.ML_AGENT_DEBUG.roc = { modelId, loading, hasData: !!rocData };

  useEffect(() => {
    const log = `[ROC] Component mounted with modelId: ${modelId}`;
    console.log(log);
    setDebugInfo(prev => prev + log + '\n');
    
    if (modelId) {
      const log2 = '[ROC] Calling loadROCCurve...';
      console.log(log2);
      setDebugInfo(prev => prev + log2 + '\n');
      loadROCCurve();
    } else {
      const warn = '[ROC] No modelId provided';
      console.warn(warn);
      setDebugInfo(prev => prev + warn + '\n');
    }
  }, [modelId]);

  const loadROCCurve = async () => {
    const startTime = Date.now();
    console.log('[ROC FRONTEND] Starting to load ROC curve for model:', modelId);
    
    try {
      setLoading(true);
      // Increased timeout for first-time calculation
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 60000) // 60 seconds
      );
      
      console.log('[ROC FRONTEND] Making API request...');
      const response = await Promise.race([
        getModelROCCurve(modelId),
        timeoutPromise
      ]);
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[ROC FRONTEND] API response received in', elapsed, 'seconds');
      console.log('[ROC FRONTEND] Response data keys:', response.data ? Object.keys(response.data) : 'null');
      
      if (response.data) {
        if (response.data.fpr && response.data.tpr) {
          console.log('[ROC FRONTEND] Binary classification ROC data:', {
            fprPoints: response.data.fpr?.length,
            tprPoints: response.data.tpr?.length,
            auc: response.data.auc
          });
        } else if (response.data.curves) {
          console.log('[ROC FRONTEND] Multiclass ROC data:', {
            curvesCount: response.data.curves?.length,
            hasMicroAverage: !!response.data.micro_average
          });
        }
        setRocData(response.data);
      } else {
        console.error('[ROC FRONTEND] ROC curve data is empty');
        toast.error('ROC curve data is empty');
      }
    } catch (error) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error('[ROC FRONTEND] Error loading ROC curve after', elapsed, 'seconds:', error);
      console.error('[ROC FRONTEND] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });
      
      if (error.message === 'Request timeout') {
        toast.error('ROC curve calculation is taking too long. Please try again later.');
      } else if (error.response?.status === 404) {
        toast.error('ROC curve data not available for this model type');
      } else       if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.detail || 'ROC curve is only available for classification models';
        console.error('[ROC FRONTEND] 400 error:', errorMsg);
        console.error('[ROC FRONTEND] This usually means the model is a regression model, not classification');
        toast.error(errorMsg);
        // Set a message state so we can show helpful UI
        setRocData(null); // Ensure we show the "not available" message
      } else if (error.response?.status === 500) {
        const errorMsg = error.response?.data?.detail || 'Failed to calculate ROC curve';
        console.error('[ROC FRONTEND] 500 error detail:', errorMsg);
        toast.error(errorMsg);
        console.error('[ROC FRONTEND] Full error response:', error.response?.data);
      } else {
        toast.error('Failed to load ROC curve data. Please check console for details.');
      }
    } finally {
      setLoading(false);
      const totalElapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log('[ROC FRONTEND] Loading completed in', totalElapsed, 'seconds');
    }
  };

  if (loading) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">ROC Curve</h3>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading ROC curve data...</div>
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

  if (!rocData) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">ROC Curve</h3>
        <div className="flex flex-col items-center justify-center h-64 space-y-2">
          <div className="text-gray-600 font-medium">ROC curve data not available</div>
          <div className="text-sm text-gray-500 text-center max-w-md">
            ROC curves are only available for <strong>classification models</strong>. 
            If this is a regression model, please check the Residual Plot instead.
            <br />
            <br />
            Gradient Boosting Classifier supports ROC curves, but if this model was trained 
            for regression (GradientBoostingRegressor), ROC curves won't be available.
          </div>
        </div>
      </div>
    );
  }

  // Handle binary classification
  if (rocData.fpr && rocData.tpr) {
    const chartData = rocData.fpr.map((fpr, idx) => ({
      fpr: fpr,
      tpr: rocData.tpr[idx]
    }));

    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">ROC Curve</h3>
          <div className="text-sm text-gray-600">
            AUC: <span className="font-semibold text-primary">{rocData.auc.toFixed(3)}</span>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Receiver Operating Characteristic curve for binary classification
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="fpr" 
              label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5 }}
              domain={[0, 1]}
            />
            <YAxis 
              dataKey="tpr"
              label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft' }}
              domain={[0, 1]}
            />
            <Tooltip 
              formatter={(value, name) => [value.toFixed(3), name === 'tpr' ? 'True Positive Rate' : 'False Positive Rate']}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="tpr" 
              stroke="#6366f1" 
              strokeWidth={2}
              name="ROC Curve"
              dot={false}
            />
            {/* Diagonal line (random classifier) */}
            <Line 
              type="monotone" 
              dataKey="fpr" 
              stroke="#94a3b8" 
              strokeDasharray="5 5"
              strokeWidth={1}
              name="Random Classifier"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Handle multiclass
  if (rocData.curves) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">ROC Curves (Multiclass)</h3>
          {rocData.micro_average && (
            <div className="text-sm text-gray-600">
              Micro-Avg AUC: <span className="font-semibold text-primary">{rocData.micro_average.auc.toFixed(3)}</span>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 mb-4">
          One-vs-Rest ROC curves for each class
        </p>
        
        {/* Micro-average curve */}
        {rocData.micro_average && (
          <div className="mb-6">
            <h4 className="text-md font-medium mb-2">Micro-Average ROC</h4>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={rocData.micro_average.fpr.map((fpr, idx) => ({
                fpr: fpr,
                tpr: rocData.micro_average.tpr[idx]
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="fpr" domain={[0, 1]} />
                <YAxis dataKey="tpr" domain={[0, 1]} />
                <Tooltip />
                <Line type="monotone" dataKey="tpr" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Individual class curves */}
        <div className="space-y-4">
          {rocData.curves.map((curve, idx) => {
            const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
            const color = colors[idx % colors.length];
            const chartData = curve.fpr.map((fpr, i) => ({
              fpr: fpr,
              tpr: curve.tpr[i]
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
                    <XAxis dataKey="fpr" domain={[0, 1]} />
                    <YAxis dataKey="tpr" domain={[0, 1]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="tpr" stroke={color} strokeWidth={2} dot={false} />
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
      <h3 className="text-lg font-semibold mb-4">ROC Curve</h3>
      <div className="text-gray-500">No ROC data available</div>
    </div>
  );
}

