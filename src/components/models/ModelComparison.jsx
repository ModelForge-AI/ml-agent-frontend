import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function ModelComparison({ models, taskType = 'classification' }) {
  if (!models || models.length === 0) {
    return null;
  }

  // Determine if this is regression or classification based on available metrics
  const isRegression = taskType === 'regression' || models.some(m => m.metrics?.r2_score !== undefined);

  // Prepare data for comparison based on task type
  const comparisonData = models.map(model => {
    const baseData = {
      name: model.model_type?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown',
      'Training Time (s)': model.training_time || 0
    };

    if (isRegression) {
      return {
        ...baseData,
        'R² Score': (model.metrics?.r2_score || 0) * 100,
        'MAE': model.metrics?.mean_absolute_error || 0,
        'RMSE': model.metrics?.root_mean_squared_error || 0,
        'MSE': model.metrics?.mean_squared_error || 0
      };
    } else {
      return {
        ...baseData,
        Accuracy: (model.metrics?.accuracy || 0) * 100,
        Precision: (model.metrics?.precision || 0) * 100,
        Recall: (model.metrics?.recall || 0) * 100,
        'F1 Score': (model.metrics?.f1_score || 0) * 100
      };
    }
  });

  // Find best model based on task type
  const bestModel = models.reduce((best, current) => {
    if (isRegression) {
      const bestScore = best.metrics?.r2_score || -Infinity;
      const currentScore = current.metrics?.r2_score || -Infinity;
      return currentScore > bestScore ? current : best;
    } else {
      const bestF1 = best.metrics?.f1_score || 0;
      const currentF1 = current.metrics?.f1_score || 0;
      return currentF1 > bestF1 ? current : best;
    }
  }, models[0]);

  return (
    <div className="card mb-8">
      <h2 className="text-2xl font-bold mb-6">Model Comparison</h2>
      
      {/* Best Model Highlight */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-green-600 font-semibold">🏆 Best Model:</span>
          <span className="font-bold">{bestModel.model_name}</span>
        </div>
        <div className="grid grid-cols-4 gap-4 text-sm">
          {isRegression ? (
            <>
              <div>
                <span className="text-gray-600">R² Score: </span>
                <span className="font-semibold">{((bestModel.metrics?.r2_score || 0) * 100)?.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-gray-600">MAE: </span>
                <span className="font-semibold">{bestModel.metrics?.mean_absolute_error?.toFixed(2) || 'N/A'}</span>
              </div>
              <div>
                <span className="text-gray-600">Training Time: </span>
                <span className="font-semibold">{bestModel.training_time}s</span>
              </div>
              <div>
                <span className="text-gray-600">Model Size: </span>
                <span className="font-semibold">
                  {bestModel.model_size ? `${(bestModel.model_size / 1024).toFixed(2)} KB` : 'N/A'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="text-gray-600">Accuracy: </span>
                <span className="font-semibold">{(bestModel.metrics?.accuracy * 100)?.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-gray-600">F1 Score: </span>
                <span className="font-semibold">{(bestModel.metrics?.f1_score * 100)?.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-gray-600">Training Time: </span>
                <span className="font-semibold">{bestModel.training_time}s</span>
              </div>
              <div>
                <span className="text-gray-600">Model Size: </span>
                <span className="font-semibold">
                  {bestModel.model_size ? `${(bestModel.model_size / 1024).toFixed(2)} KB` : 'N/A'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-4">Metrics Comparison</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={comparisonData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip 
              formatter={(value, name) => {
                if (isRegression && (name === 'MAE' || name === 'RMSE' || name === 'MSE')) {
                  return value.toFixed(2);
                }
                return `${value.toFixed(2)}%`;
              }} 
            />
            <Legend />
            {isRegression ? (
              <>
                <Bar dataKey="R² Score" fill="#6366f1" />
                <Bar dataKey="MAE" fill="#8b5cf6" />
                <Bar dataKey="RMSE" fill="#ec4899" />
              </>
            ) : (
              <>
                <Bar dataKey="Accuracy" fill="#6366f1" />
                <Bar dataKey="Precision" fill="#8b5cf6" />
                <Bar dataKey="Recall" fill="#ec4899" />
                <Bar dataKey="F1 Score" fill="#f59e0b" />
              </>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 font-semibold">Model</th>
              {isRegression ? (
                <>
                  <th className="text-right py-3 px-4 font-semibold">R² Score</th>
                  <th className="text-right py-3 px-4 font-semibold">MAE</th>
                  <th className="text-right py-3 px-4 font-semibold">RMSE</th>
                  <th className="text-right py-3 px-4 font-semibold">MSE</th>
                </>
              ) : (
                <>
                  <th className="text-right py-3 px-4 font-semibold">Accuracy</th>
                  <th className="text-right py-3 px-4 font-semibold">Precision</th>
                  <th className="text-right py-3 px-4 font-semibold">Recall</th>
                  <th className="text-right py-3 px-4 font-semibold">F1 Score</th>
                </>
              )}
              <th className="text-right py-3 px-4 font-semibold">Time (s)</th>
            </tr>
          </thead>
          <tbody>
            {models.map((model, idx) => {
              const modelId = model.id || model._id;
              const bestModelId = bestModel.id || bestModel._id;
              const isBest = modelId === bestModelId;
              return (
                <tr
                  key={modelId}
                  className={`border-b border-gray-100 ${isBest ? 'bg-green-50' : ''}`}
                >
                  <td className="py-3 px-4">
                    <span className="font-medium">{model.model_name}</span>
                    {isBest && <span className="ml-2 text-green-600">🏆</span>}
                  </td>
                  {isRegression ? (
                    <>
                      <td className="text-right py-3 px-4">
                        {((model.metrics?.r2_score || 0) * 100).toFixed(2)}%
                      </td>
                      <td className="text-right py-3 px-4">
                        {model.metrics?.mean_absolute_error?.toFixed(2) || 'N/A'}
                      </td>
                      <td className="text-right py-3 px-4">
                        {model.metrics?.root_mean_squared_error?.toFixed(2) || 'N/A'}
                      </td>
                      <td className="text-right py-3 px-4">
                        {model.metrics?.mean_squared_error?.toFixed(2) || 'N/A'}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="text-right py-3 px-4">
                        {((model.metrics?.accuracy || 0) * 100).toFixed(2)}%
                      </td>
                      <td className="text-right py-3 px-4">
                        {((model.metrics?.precision || 0) * 100).toFixed(2)}%
                      </td>
                      <td className="text-right py-3 px-4">
                        {((model.metrics?.recall || 0) * 100).toFixed(2)}%
                      </td>
                      <td className="text-right py-3 px-4">
                        {((model.metrics?.f1_score || 0) * 100).toFixed(2)}%
                      </td>
                    </>
                  )}
                  <td className="text-right py-3 px-4">
                    {model.training_time || 'N/A'}s
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
