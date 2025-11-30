import { useState, useEffect } from 'react';
import { FlaskConical, Upload, Download, X, CheckCircle2, TrendingUp, FileSpreadsheet } from 'lucide-react';
import { predictModel } from '../../services';
import toast from 'react-hot-toast';

export default function ModelPredictor({ modelId, featureNames = [], isRegression = false, onPredictionComplete }) {
  const [features, setFeatures] = useState({});
  const [predictionResult, setPredictionResult] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [batchFile, setBatchFile] = useState(null);
  const [batchResults, setBatchResults] = useState(null);
  const [predictionHistory, setPredictionHistory] = useState([]);

  // Initialize features
  useEffect(() => {
    if (featureNames.length > 0 && Object.keys(features).length === 0) {
      const initial = {};
      featureNames.forEach(f => initial[f] = '');
      setFeatures(initial);
    }
  }, [featureNames]);

  const handleFeatureChange = (feature, value) => {
    setFeatures(prev => ({ ...prev, [feature]: value }));
    if (predictionResult) setPredictionResult(null);
  };

  const handleSinglePredict = async () => {
    const missing = featureNames.filter(f => !features[f] || features[f] === '');
    if (missing.length > 0) {
      toast.error(`Please fill all features. Missing: ${missing.join(', ')}`);
      return;
    }

    setPredicting(true);
    setPredictionResult(null);

    try {
      const processedFeatures = {};
      Object.keys(features).forEach(key => {
        const value = features[key];
        if (value && !isNaN(value) && value.trim() !== '') {
          processedFeatures[key] = parseFloat(value);
        } else {
          processedFeatures[key] = value;
        }
      });

      const response = await predictModel(modelId, processedFeatures);
      setPredictionResult(response.data);
      
      // Add to history
      const historyEntry = {
        id: Date.now(),
        features: { ...processedFeatures },
        result: response.data,
        timestamp: new Date().toISOString()
      };
      setPredictionHistory(prev => [historyEntry, ...prev].slice(0, 10)); // Keep last 10
      
      if (onPredictionComplete) onPredictionComplete(response.data);
      toast.success('Prediction successful!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Prediction failed');
    } finally {
      setPredicting(false);
    }
  };

  const handleBatchFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setBatchFile(file);
    
    // Preview CSV file
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const lines = text.split('\n').filter(l => l.trim());
        
        if (lines.length < 2) {
          toast.error('File must have at least a header and one data row');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim());
        const missingColumns = featureNames.filter(f => !headers.includes(f));
        
        if (missingColumns.length > 0) {
          toast.error(`Missing columns: ${missingColumns.join(', ')}`);
        } else {
          toast.success(`File loaded: ${lines.length - 1} rows`);
        }
      } catch (error) {
        toast.error('Error reading file');
      }
    };
    
    reader.readAsText(file);
  };

  const handleBatchPredict = async () => {
    if (!batchFile) {
      toast.error('Please upload a file first');
      return;
    }

    setPredicting(true);
    setBatchResults(null);

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const text = event.target.result;
          const lines = text.split('\n').filter(l => l.trim());
          const headers = lines[0].split(',').map(h => h.trim());
          
          const jsonData = lines.slice(1).map(line => {
            const values = line.split(',').map(v => v.trim());
            const obj = {};
            headers.forEach((h, i) => {
              obj[h] = values[i] || '';
            });
            return obj;
          }).filter(row => Object.values(row).some(v => v));

          // Process rows
          const rows = jsonData.map(row => {
            const processed = {};
            featureNames.forEach(f => {
              const value = row[f];
              if (value !== undefined && value !== null && value !== '') {
                processed[f] = isNaN(value) ? value : parseFloat(value);
              } else {
                processed[f] = 0; // Default value
              }
            });
            return processed;
          });

          // Call batch prediction endpoint
          const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/v1/models/${modelId}/predict/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows })
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Batch prediction failed');
          }

          const data = await response.json();
          setBatchResults(data);
          toast.success(`Successfully predicted ${data.total} rows`);
        } catch (error) {
          toast.error(error.message || 'Batch prediction failed');
        } finally {
          setPredicting(false);
        }
      };
      
      reader.readAsText(batchFile);
    } catch (error) {
      toast.error('Error processing file');
      setPredicting(false);
    }
  };

  const handleExportBatchResults = () => {
    if (!batchResults) return;

    // Create CSV export
    const headers = [...featureNames, 'prediction', 'confidence', ...(batchResults.predictions[0]?.probabilities ? Object.keys(batchResults.predictions[0].probabilities).map(k => `prob_${k}`) : [])];
    const rows = batchResults.predictions.map(pred => {
      const row = [...featureNames.map(f => pred.input[f] || ''), pred.prediction, pred.confidence || '', ...(pred.probabilities ? Object.values(pred.probabilities) : [])];
      return row.map(v => typeof v === 'string' && v.includes(',') ? `"${v}"` : v).join(',');
    });
    
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `predictions_${Date.now()}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    toast.success('Results exported as CSV');
  };

  const handleClear = () => {
    const cleared = {};
    featureNames.forEach(f => cleared[f] = '');
    setFeatures(cleared);
    setPredictionResult(null);
  };

  return (
    <div className="space-y-6">
      {/* Mode Toggle */}
      <div className="flex gap-4 border-b pb-4">
        <button
          onClick={() => setBatchMode(false)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            !batchMode
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Single Prediction
        </button>
        <button
          onClick={() => setBatchMode(true)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            batchMode
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Batch Prediction
        </button>
      </div>

      {!batchMode ? (
        /* Single Prediction */
        <div className="space-y-6">
          {/* Input Form */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FlaskConical className="w-5 h-5" />
              Input Features
            </h3>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featureNames.map(feature => (
                <div key={feature}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {feature}
                  </label>
                  <input
                    type="text"
                    value={features[feature] || ''}
                    onChange={(e) => handleFeatureChange(feature, e.target.value)}
                    placeholder={`Enter ${feature}`}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-4 mt-6">
              <button
                onClick={handleSinglePredict}
                disabled={predicting}
                className="btn-primary flex items-center gap-2"
              >
                <FlaskConical className="w-5 h-5" />
                {predicting ? 'Predicting...' : 'Get Prediction'}
              </button>
              <button
                onClick={handleClear}
                disabled={predicting}
                className="btn-secondary"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Prediction Result */}
          {predictionResult && (
            <div className="card bg-gradient-to-r from-green-50 to-blue-50 border border-green-200">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
                <h4 className="text-lg font-semibold">Prediction Result</h4>
              </div>
              
              <div className="bg-white p-6 rounded-lg mb-4">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <p className="text-sm text-gray-600">Prediction:</p>
                </div>
                <p className="text-3xl font-bold text-primary">
                  {isRegression ? (
                    predictionResult.prediction?.toFixed(2) || predictionResult.prediction
                  ) : (
                    <span className="capitalize">{predictionResult.prediction}</span>
                  )}
                </p>
              </div>

              {predictionResult.confidence !== null && predictionResult.confidence !== undefined && (
                <div className="bg-white p-4 rounded-lg mb-4">
                  <p className="text-sm text-gray-600 mb-2">Confidence:</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-primary h-3 rounded-full transition-all"
                        style={{ width: `${predictionResult.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {(predictionResult.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              )}

              {predictionResult.probabilities && (
                <div className="bg-white p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-3">Class Probabilities:</p>
                  <div className="space-y-2">
                    {Object.entries(predictionResult.probabilities)
                      .sort((a, b) => b[1] - a[1])
                      .map(([className, prob]) => (
                        <div key={className} className="flex items-center gap-3">
                          <span className="text-sm font-medium capitalize w-24">{className}:</span>
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-purple-500 h-2 rounded-full"
                              style={{ width: `${prob * 100}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600 w-16 text-right">
                            {(prob * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Prediction History */}
          {predictionHistory.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Recent Predictions</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {predictionHistory.map(entry => (
                  <div
                    key={entry.id}
                    className="p-3 bg-gray-50 rounded-lg flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        Prediction: {isRegression ? entry.result.prediction?.toFixed(2) : entry.result.prediction}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </p>
                    </div>
                    {entry.result.confidence && (
                      <span className="text-sm text-gray-600">
                        {(entry.result.confidence * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Batch Prediction */
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Batch Prediction
            </h3>
            
            <p className="text-sm text-gray-600 mb-4">
              Upload a CSV or Excel file with columns: {featureNames.join(', ')}
            </p>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".csv"
                onChange={handleBatchFileUpload}
                className="hidden"
                id="batch-file-input"
              />
              <label
                htmlFor="batch-file-input"
                className="cursor-pointer flex flex-col items-center gap-3"
              >
                <Upload className="w-12 h-12 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {batchFile ? batchFile.name : 'Click to upload CSV file'}
                </span>
              </label>
              
              {batchFile && (
                <button
                  onClick={() => setBatchFile(null)}
                  className="mt-3 text-sm text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4 inline mr-1" />
                  Remove file
                </button>
              )}
            </div>

            <button
              onClick={handleBatchPredict}
              disabled={!batchFile || predicting}
              className="btn-primary mt-4 flex items-center gap-2"
            >
              <FlaskConical className="w-5 h-5" />
              {predicting ? 'Processing...' : 'Predict Batch'}
            </button>
          </div>

          {/* Batch Results */}
          {batchResults && (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">
                  Results ({batchResults.total} predictions)
                </h3>
                <button
                  onClick={handleExportBatchResults}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Export Results
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {featureNames.slice(0, 3).map(f => (
                        <th key={f} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          {f}
                        </th>
                      ))}
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Prediction
                      </th>
                      {!isRegression && (
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Confidence
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {batchResults.predictions.slice(0, 10).map((pred, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        {featureNames.slice(0, 3).map(f => (
                          <td key={f} className="px-4 py-3 text-sm text-gray-900">
                            {pred.input[f]?.toFixed?.(2) || pred.input[f]}
                          </td>
                        ))}
                        <td className="px-4 py-3 text-sm font-medium text-primary">
                          {isRegression ? pred.prediction?.toFixed(2) : pred.prediction}
                        </td>
                        {!isRegression && pred.confidence && (
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {(pred.confidence * 100).toFixed(1)}%
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {batchResults.predictions.length > 10 && (
                <p className="text-sm text-gray-500 mt-4 text-center">
                  Showing first 10 of {batchResults.total} results. Export to see all.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

