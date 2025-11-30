import { useState, useEffect, useRef } from 'react';
import { Sparkles, CheckCircle, AlertCircle, Loader2, Code2 } from 'lucide-react';
import CodeSnippet from './CodeSnippet';

export default function TrainingProgress({ projectId, trainingParams, onComplete, onError }) {
  const [step, setStep] = useState('loading_data');
  const [progress, setProgress] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [status, setStatus] = useState('idle'); // idle, connecting, training, complete, error
  const [errorMessage, setErrorMessage] = useState('');
  const [stepData, setStepData] = useState({});
  const [codeSnippets, setCodeSnippets] = useState({}); // Store code snippets per step
  const [showPlan, setShowPlan] = useState(true); // Show plan before starting
  const [generatedCode, setGeneratedCode] = useState({ training_code: '', prediction_code: '' }); // Store final generated code
  const wsRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 3;
  const trainingStarted = useRef(false);
  const isMountedRef = useRef(true); // Track if component is mounted

  const stepLabels = {
    loading_data: 'Loading Data',
    preprocessing: 'Preprocessing',
    splitting_data: 'Splitting Data',
    training: 'Training Model',
    evaluating: 'Evaluating',
    calculating_shap: 'Calculating SHAP',
    generating_code: 'Generating Code',
    saving_model: 'Saving Model',
    complete: 'Complete'
  };

  // Start training when trainingParams is provided
  useEffect(() => {
    isMountedRef.current = true;
    
    if (trainingParams && !trainingStarted.current && isMountedRef.current) {
      trainingStarted.current = true;
      setStatus('connecting');
      setProgress(0);
      setStep('loading_data');
      setExplanation('');
      setErrorMessage('');
      setStepData({});
      connectWebSocket(trainingParams);
    }
    
    // Cleanup: close WebSocket connection on unmount, but only if connection is established
    return () => {
      isMountedRef.current = false;
      
      // Only close if WebSocket is actually open (not during initial connection)
      if (wsRef.current) {
        const currentState = wsRef.current.readyState;
        if (currentState === WebSocket.OPEN) {
          console.log('🔵 [DEBUG TrainingProgress] Component unmounting, closing WebSocket');
          wsRef.current.close(1000, 'Component unmounting');
        } else if (currentState === WebSocket.CONNECTING) {
          // If still connecting, mark for cleanup but don't force close immediately
          // Let the connection attempt complete, then close if component is unmounted
          console.log('🔵 [DEBUG TrainingProgress] WebSocket still connecting, will close after connection');
          const checkAndClose = () => {
            if (!isMountedRef.current && wsRef.current) {
              if (wsRef.current.readyState === WebSocket.OPEN) {
                wsRef.current.close(1000, 'Component unmounted during connection');
              } else if (wsRef.current.readyState === WebSocket.CONNECTING) {
                // Still connecting, try again
                setTimeout(checkAndClose, 100);
              }
            }
          };
          setTimeout(checkAndClose, 100);
        }
      }
    };
  }, [trainingParams]);

  const connectWebSocket = (trainingParams) => {
    // Don't create a new connection if one already exists and is open/connecting
    if (wsRef.current) {
      const currentState = wsRef.current.readyState;
      if (currentState === WebSocket.OPEN || currentState === WebSocket.CONNECTING) {
        console.log('🔵 [DEBUG TrainingProgress] WebSocket already exists, reusing connection');
        return;
      }
      // If closed or closing, close it properly first
      if (currentState === WebSocket.CLOSING || currentState === WebSocket.CLOSED) {
        console.log('🔵 [DEBUG TrainingProgress] Previous WebSocket was closed, creating new one');
        wsRef.current = null;
      }
    }
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    const host = apiBaseUrl.replace(/^https?:\/\//, '');
    const wsUrl = `${protocol}//${host}/api/v1/training/train/${projectId}`;

    console.log('🔵 [DEBUG TrainingProgress] Connecting to WebSocket:', wsUrl);
    console.log('🔵 [DEBUG TrainingProgress] Training params:', trainingParams);

    try {
      wsRef.current = new WebSocket(wsUrl);
    } catch (error) {
      console.error('❌ [DEBUG TrainingProgress] Failed to create WebSocket:', error);
      setStatus('error');
      setErrorMessage(`Failed to create WebSocket connection: ${error.message}`);
      if (onError) {
        onError(`Connection error: ${error.message}`);
      }
      return;
    }

    wsRef.current.onopen = () => {
      // Check if component is still mounted before proceeding
      if (!isMountedRef.current) {
        console.log('🔵 [DEBUG TrainingProgress] Component unmounted, closing WebSocket');
        wsRef.current.close(1000, 'Component unmounted');
        return;
      }
      
      console.log('✅ [DEBUG TrainingProgress] WebSocket connected successfully');
      setStatus('training');
      reconnectAttempts.current = 0;
      
      // Send training parameters
      try {
        wsRef.current.send(JSON.stringify(trainingParams));
        console.log('✅ [DEBUG TrainingProgress] Training parameters sent');
      } catch (error) {
        console.error('❌ [DEBUG TrainingProgress] Failed to send training params:', error);
        if (isMountedRef.current) {
          setStatus('error');
          setErrorMessage(`Failed to send training parameters: ${error.message}`);
          if (onError) {
            onError(`Failed to send training parameters: ${error.message}`);
          }
        }
      }
    };

    wsRef.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'progress':
            setStep(message.step);
            setProgress(message.progress);
            setExplanation(message.explanation || '');
            setStepData(message.data || {});
            
            // Store code snippets when provided
            if (message.data?.code_snippet) {
              setCodeSnippets(prev => ({
                ...prev,
                [message.step]: message.data.code_snippet
              }));
            }
            
            // Store generated code when available
            if (message.data?.training_code) {
              setGeneratedCode(prev => ({
                ...prev,
                training_code: message.data.training_code
              }));
            }
            if (message.data?.prediction_code) {
              setGeneratedCode(prev => ({
                ...prev,
                prediction_code: message.data.prediction_code
              }));
            }
            break;
          
          case 'complete':
            setStatus('complete');
            setProgress(100);
            setStep('complete');
            setShowPlan(false); // Hide plan view on completion
            
            // Store any final code from completion message
            if (message.data?.training_code) {
              setGeneratedCode(prev => ({
                ...prev,
                training_code: message.data.training_code
              }));
            }
            if (message.data?.prediction_code) {
              setGeneratedCode(prev => ({
                ...prev,
                prediction_code: message.data.prediction_code
              }));
            }
            
            if (onComplete) {
              onComplete(message.model_id);
            }
            // Close connection after completion
            setTimeout(() => {
              if (wsRef.current) {
                wsRef.current.close();
              }
            }, 2000);
            break;
          
          case 'error':
            setStatus('error');
            setErrorMessage(message.error || 'Training failed');
            if (onError) {
              onError(message.error);
            }
            break;
          
          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('❌ [DEBUG TrainingProgress] WebSocket error:', error);
      console.error('❌ [DEBUG TrainingProgress] WebSocket state:', wsRef.current?.readyState);
      console.error('❌ [DEBUG TrainingProgress] WebSocket URL:', wsRef.current?.url);
      setStatus('error');
      setErrorMessage(`Connection error. Please check if the backend server is running and accessible at ${wsUrl}. Error details: ${error.message || 'Unknown error'}`);
      if (onError) {
        onError(`Connection error: ${error.message || 'Failed to connect to training WebSocket'}`);
      }
    };

    wsRef.current.onclose = (event) => {
      console.log('🔵 [DEBUG TrainingProgress] WebSocket closed', {
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
        readyState: wsRef.current?.readyState
      });
      
      // Only attempt reconnection if:
      // 1. We were actually training (not just connecting)
      // 2. The close was unexpected (not a clean close)
      // 3. We haven't exceeded max reconnection attempts
      // 4. Training params are still available
      const currentStatus = status;
      if (currentStatus === 'training' && 
          !event.wasClean && 
          event.code !== 1000 && // Not a normal closure
          reconnectAttempts.current < maxReconnectAttempts &&
          trainingParams) {
        reconnectAttempts.current++;
        console.log(`🟡 [DEBUG TrainingProgress] Attempting to reconnect... (${reconnectAttempts.current}/${maxReconnectAttempts})`);
        setTimeout(() => {
          if (trainingParams && wsRef.current?.readyState === WebSocket.CLOSED) {
            // Reset the ref to allow new connection
            wsRef.current = null;
            trainingStarted.current = false;
            connectWebSocket(trainingParams);
          }
        }, 2000);
      } else if (currentStatus === 'connecting' && event.code === 1006) {
        // Abnormal closure during connection - likely backend issue
        console.error('❌ [DEBUG TrainingProgress] Connection failed during handshake');
        setStatus('error');
        setErrorMessage('Failed to establish WebSocket connection. Please check if the backend server is running.');
        if (onError) {
          onError('WebSocket connection failed during handshake');
        }
      }
    };
  };
  
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-6">
        <Sparkles className="w-6 h-6 text-primary" />
        <h3 className="text-xl font-bold">Training Progress</h3>
      </div>

      {/* Status Indicator */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          {status === 'connecting' && <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />}
          {status === 'training' && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
          {status === 'complete' && <CheckCircle className="w-5 h-5 text-green-500" />}
          {status === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
          <span className="font-semibold text-lg">
            {status === 'idle' && 'Ready to train...'}
            {status === 'connecting' && 'Connecting...'}
            {status === 'training' && (stepLabels[step] || 'Training...')}
            {status === 'complete' && 'Training Complete!'}
            {status === 'error' && 'Training Failed'}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
          <div
            className="bg-primary h-3 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="text-sm text-gray-600 text-right">{progress}%</div>
      </div>

      {/* AI Explanation */}
      {explanation && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-900 mb-1">AI Explanation</p>
              <p className="text-sm text-blue-800">{explanation}</p>
            </div>
          </div>
        </div>
      )}

      {/* Code Snippet for Current Step */}
      {codeSnippets[step] && status === 'training' && (
        <div className="mb-6">
          <CodeSnippet
            code={codeSnippets[step]}
            language="python"
            title={`Code: ${stepLabels[step] || step}`}
            collapsed={false}
          />
        </div>
      )}

      {/* Step Data */}
      {stepData.message && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-700">{stepData.message}</p>
          {stepData.train_size && stepData.test_size && (
            <p className="text-xs text-gray-500 mt-1">
              Train: {stepData.train_size} samples | Test: {stepData.test_size} samples
            </p>
          )}
          {stepData.training_time && (
            <p className="text-xs text-gray-500 mt-1">
              Training time: {stepData.training_time}s
            </p>
          )}
          {stepData.metrics && (
            <div className="mt-2 text-xs">
              {Object.entries(stepData.metrics).map(([key, value]) => (
                <span key={key} className="mr-3">
                  <span className="font-medium">{key.replace('_', ' ')}:</span> {typeof value === 'number' ? value.toFixed(4) : value}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {status === 'error' && errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">{errorMessage}</p>
        </div>
      )}

      {/* Generated Code Summary (After Completion) */}
      {status === 'complete' && (generatedCode.training_code || generatedCode.prediction_code) && (
        <div className="mb-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Code2 className="w-5 h-5 text-primary" />
            <h4 className="text-lg font-semibold">Generated Code</h4>
          </div>
          
          {generatedCode.training_code && (
            <CodeSnippet
              code={generatedCode.training_code}
              language="python"
              title="Complete Training Code"
              collapsed={false}
            />
          )}
          
          {generatedCode.prediction_code && (
            <CodeSnippet
              code={generatedCode.prediction_code}
              language="python"
              title="Prediction Code"
              collapsed={false}
            />
          )}
          
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800">
              💡 <strong>Tip:</strong> Copy this code to reproduce your model training or integrate it into your own projects!
            </p>
          </div>
        </div>
      )}

      {/* Steps Timeline */}
      <div className="mt-6 space-y-2">
        <p className="text-sm font-medium text-gray-700 mb-3">Training Steps:</p>
        {Object.entries(stepLabels).map(([key, label]) => {
          const isActive = step === key;
          const isCompleted = ['complete', 'saving_model', 'generating_code', 'calculating_shap', 
                               'evaluating', 'training', 'splitting_data', 'preprocessing', 'loading_data']
                              .indexOf(key) <= ['complete', 'saving_model', 'generating_code', 'calculating_shap',
                                                'evaluating', 'training', 'splitting_data', 'preprocessing', 'loading_data']
                                                .indexOf(step);
          
          return (
            <div
              key={key}
              className={`flex items-center gap-3 p-2 rounded ${
                isActive ? 'bg-primary/10 border border-primary' : ''
              } ${isCompleted && !isActive ? 'opacity-50' : ''}`}
            >
              {isCompleted ? (
                <CheckCircle className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-gray-400'}`} />
              ) : (
                <div className={`w-4 h-4 rounded-full border-2 ${
                  isActive ? 'border-primary bg-primary' : 'border-gray-300'
                }`} />
              )}
              <span className={`text-sm ${isActive ? 'font-medium text-primary' : 'text-gray-600'}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}


