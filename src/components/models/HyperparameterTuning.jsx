import { useState } from 'react';
import { Settings, Zap, TrendingUp, Clock, CheckCircle2 } from 'lucide-react';
import { tuneModelHyperparameters } from '../../services';
import toast from 'react-hot-toast';

export default function HyperparameterTuning({ modelId, onTuned }) {
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState('grid_search');
  const [nTrials, setNTrials] = useState(50);
  const [cv, setCv] = useState(5);
  const [results, setResults] = useState(null);

  const handleTune = async () => {
    setLoading(true);
    try {
      const response = await tuneModelHyperparameters(modelId, {
        method,
        cv,
        n_trials: method === 'optuna' ? nTrials : null,
        timeout: null
      });
      
      setResults(response.data);
      toast.success('Hyperparameter tuning completed!');
      if (onTuned) {
        onTuned(response.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Tuning failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="w-5 h-5 text-primary" />
        <h3 className="text-xl font-bold">Hyperparameter Tuning</h3>
      </div>

      {!results ? (
        <div className="space-y-4">
          <p className="text-gray-600">
            Optimize your model's hyperparameters to improve performance. Choose Grid Search for exhaustive search or Optuna for Bayesian optimization.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tuning Method
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="method"
                  value="grid_search"
                  checked={method === 'grid_search'}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-4 h-4"
                />
                <span>Grid Search</span>
                <span className="text-xs text-gray-500">(Exhaustive, slower)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="method"
                  value="optuna"
                  checked={method === 'optuna'}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-4 h-4"
                />
                <span>Optuna</span>
                <span className="text-xs text-gray-500">(Bayesian, faster)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cross-Validation Folds
            </label>
            <input
              type="number"
              min="3"
              max="10"
              value={cv}
              onChange={(e) => setCv(parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          {method === 'optuna' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Trials
              </label>
              <input
                type="number"
                min="10"
                max="200"
                value={nTrials}
                onChange={(e) => setNTrials(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">More trials = better results but slower</p>
            </div>
          )}

          <button
            onClick={handleTune}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                Tuning in progress...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Start Tuning
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <h4 className="font-bold text-green-900">Tuning Complete!</h4>
            </div>
            <p className="text-sm text-green-800">
              Model optimized successfully. A new tuned model has been created.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-1">Original Score</p>
              <p className="text-2xl font-bold text-gray-700">
                {(results.original_score * 100).toFixed(2)}%
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-1">Tuned Score</p>
              <p className="text-2xl font-bold text-primary">
                {(results.tuned_score * 100).toFixed(2)}%
              </p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-600 mb-1">Improvement</p>
              <p className="text-2xl font-bold text-green-600 flex items-center justify-center gap-1">
                <TrendingUp className="w-5 h-5" />
                +{(results.improvement * 100).toFixed(2)}%
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Best Parameters</h4>
            <div className="bg-gray-50 rounded-lg p-4">
              <pre className="text-sm overflow-x-auto">
                {JSON.stringify(results.best_params, null, 2)}
              </pre>
            </div>
          </div>

          <div className="text-sm text-gray-600">
            <p>Method: <span className="font-medium">{results.method}</span></p>
            <p>Iterations: <span className="font-medium">{results.n_iterations}</span></p>
          </div>

          <button
            onClick={() => {
              setResults(null);
              if (onTuned) onTuned(null);
            }}
            className="btn-secondary w-full"
          >
            Tune Again
          </button>
        </div>
      )}
    </div>
  );
}

