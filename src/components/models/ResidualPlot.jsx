import { useState, useEffect } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { getModelResiduals } from '../../services';
import toast from 'react-hot-toast';

export default function ResidualPlot({ modelId }) {
  const [residualData, setResidualData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (modelId) {
      loadResiduals();
    }
  }, [modelId]);

  const loadResiduals = async () => {
    try {
      setLoading(true);
      // Add timeout for slow responses
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 30000)
      );
      
      const response = await Promise.race([
        getModelResiduals(modelId),
        timeoutPromise
      ]);
      
      setResidualData(response.data);
    } catch (error) {
      console.error('Failed to load residuals:', error);
      if (error.message === 'Request timeout') {
        toast.error('Residual data is taking too long to load. This feature may not be available for this model.');
      } else if (error.response?.status === 404) {
        toast.error('Residual data not available for this model type');
      } else {
        toast.error('Failed to load residual plot data');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Residual Plot</h3>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading residual data...</div>
        </div>
      </div>
    );
  }

  if (!residualData || !residualData.residuals || !residualData.predictions) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Residual Plot</h3>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Residual data not available</div>
        </div>
      </div>
    );
  }

  // Prepare data for scatter plot: Residuals vs Predictions
  const scatterData = residualData.predictions.map((pred, idx) => ({
    x: pred,
    y: residualData.residuals[idx],
    actual: residualData.actual[idx]
  }));

  // Calculate statistics
  const meanResidual = residualData.residuals.reduce((a, b) => a + b, 0) / residualData.residuals.length;
  const stdResidual = Math.sqrt(
    residualData.residuals.reduce((sum, r) => sum + Math.pow(r - meanResidual, 2), 0) / 
    residualData.residuals.length
  );

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Residual Plot</h3>
        <div className="text-sm text-gray-600">
          Mean Residual: <span className="font-semibold">{meanResidual.toFixed(4)}</span>
          {' | '}
          Std: <span className="font-semibold">{stdResidual.toFixed(4)}</span>
        </div>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Residuals vs Predictions. Good models should show random scatter around zero.
      </p>
      
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart data={scatterData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="x" 
            type="number"
            label={{ value: 'Predicted Values', position: 'insideBottom', offset: -5 }}
          />
          <YAxis 
            dataKey="y"
            type="number"
            label={{ value: 'Residuals', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip 
            formatter={(value, name) => {
              if (name === 'x') return [value.toFixed(2), 'Predicted'];
              if (name === 'y') return [value.toFixed(2), 'Residual'];
              if (name === 'actual') return [value.toFixed(2), 'Actual'];
              return value;
            }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
                    <p className="font-semibold">Residual Analysis</p>
                    <p className="text-sm">Predicted: {data.x.toFixed(2)}</p>
                    <p className="text-sm">Actual: {data.actual.toFixed(2)}</p>
                    <p className="text-sm">Residual: {data.y.toFixed(2)}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          {/* Zero line */}
          <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
          <Scatter 
            dataKey="y" 
            fill="#6366f1" 
            opacity={0.6}
            name="Residuals"
          />
        </ScatterChart>
      </ResponsiveContainer>

      {/* Additional Analysis */}
      <div className="mt-6 grid md:grid-cols-2 gap-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold mb-2">Residual Distribution</h4>
          <div className="space-y-1 text-sm">
            <p>Min: {Math.min(...residualData.residuals).toFixed(4)}</p>
            <p>Max: {Math.max(...residualData.residuals).toFixed(4)}</p>
            <p>Mean: {meanResidual.toFixed(4)}</p>
            <p>Std Dev: {stdResidual.toFixed(4)}</p>
          </div>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold mb-2">Interpretation</h4>
          <ul className="text-sm space-y-1 text-gray-600">
            <li>• Random scatter = Good model</li>
            <li>• Patterns = Model issues</li>
            <li>• Mean near 0 = Unbiased</li>
            <li>• Constant variance = Homoscedasticity</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

