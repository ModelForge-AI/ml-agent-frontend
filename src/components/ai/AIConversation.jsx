import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Upload, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function AIConversation({ onProjectCreated, onDatasetUpload }) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [currentQuestions, setCurrentQuestions] = useState([]);
  const [extractedInfo, setExtractedInfo] = useState({});
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 3;
  const hasReceivedWelcome = useRef(false);

  // Auto-connect WebSocket on mount with delay to ensure backend is ready
  useEffect(() => {
    let fallbackTimer;
    
    // Small delay to ensure backend is ready
    const connectTimer = setTimeout(() => {
      connectWebSocket();
      
      // If WebSocket connection fails after a short time, send welcome via HTTP
      fallbackTimer = setTimeout(() => {
        const isOpen = wsRef.current?.readyState === WebSocket.OPEN;
        if (!isConnected && !isOpen && messages.length === 0) {
          // Send initial welcome message via HTTP as fallback
          console.log('[WS] WebSocket unavailable after 3s, using HTTP fallback');
          sendMessageHTTP("Hello");
        }
      }, 3000);
    }, 500);
    
    return () => {
      clearTimeout(connectTimer);
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch (e) {
          // Ignore close errors
        }
      }
    };
  }, []);

  // Scroll to bottom when messages or loading state changes
  useEffect(() => {
    const scrollToBottom = () => {
      // Use requestAnimationFrame to ensure DOM is updated
      requestAnimationFrame(() => {
        if (messagesContainerRef.current) {
          const container = messagesContainerRef.current;
          // Scroll to the very bottom
          container.scrollTop = container.scrollHeight;
        } else if (messagesEndRef.current) {
          // Fallback to scrollIntoView
          messagesEndRef.current.scrollIntoView({ 
            behavior: 'smooth',
            block: 'end',
            inline: 'nearest'
          });
        }
      });
    };

    // Small delay to ensure DOM is fully rendered
    const timeoutId = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timeoutId);
  }, [messages, loading, currentQuestions]);

  const connectWebSocket = () => {
    // Don't try to reconnect if we've exceeded max attempts
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.log('[WS] Max reconnection attempts reached, using HTTP fallback');
      setIsConnected(false);
      return;
    }

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const host = apiBaseUrl.replace(/^https?:\/\//, '');
      const wsUrl = `${protocol}//${host}/api/v1/ai/conversation/ws/${sessionId}`;

      // Only log first attempt to reduce console noise
      if (reconnectAttempts.current === 0) {
        console.log('[WS] Attempting WebSocket connection...');
      }

      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('[WS] ✓ Connected successfully');
        setIsConnected(true);
        reconnectAttempts.current = 0;
        // Welcome message will be sent by backend automatically
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          console.log('🔵 [FRONTEND DEBUG] WebSocket message received:', {
            type: data.type,
            next_action: data.next_action,
            has_message: !!data.message
          });

          switch (data.type) {
            case 'response':
              handleAIResponse(data);
              break;
            
            case 'project_created':
              handleProjectCreated(data);
              break;
            
            case 'training_starting':
              console.log('🟢 [FRONTEND DEBUG] Training starting message received');
              handleAIResponse({ ...data, type: 'response' });
              break;
            
            case 'redirect_to_training':
              console.log('🟢 [FRONTEND DEBUG] Redirect to training message received');
              handleStartTraining(data, data);
              break;
            
            case 'error':
              console.error('❌ [FRONTEND DEBUG] Error message received:', data.error);
              toast.error(data.error || 'An error occurred');
              setLoading(false);
              break;
            
            case 'dataset_analyzed':
              handleAIResponse(data);
              break;
            
            default:
              console.warn('⚠️ [FRONTEND DEBUG] Unknown message type:', data.type);
              setLoading(false);
          }
        } catch (error) {
          console.error('❌ [FRONTEND DEBUG] Error parsing WebSocket message:', error);
          toast.error('Failed to parse AI response');
          setLoading(false);
        }
      };

      wsRef.current.onerror = (error) => {
        // Don't spam console with errors - WebSocket is optional
        if (reconnectAttempts.current === 0) {
          console.log('[WS] Connection failed, will use HTTP fallback (this is normal)');
        }
        setIsConnected(false);
        setLoading(false);
        
        // HTTP fallback works fine - system will automatically use HTTP API
        // WebSocket is optional for better UX but not required
      };

      wsRef.current.onclose = (event) => {
        setIsConnected(false);
        
        // Only attempt reconnection if it wasn't a normal close and we haven't exceeded max attempts
        if (!event.wasClean && reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(2000 * reconnectAttempts.current, 10000); // Exponential backoff, max 10s
          reconnectTimeoutRef.current = setTimeout(() => {
            if (reconnectAttempts.current < maxReconnectAttempts) {
              connectWebSocket();
            }
          }, delay);
        } else if (reconnectAttempts.current >= maxReconnectAttempts) {
          // Silently use HTTP fallback - no need to show error
          console.log('[WS] Using HTTP fallback mode');
        }
      };
    } catch (error) {
      // Silent fallback to HTTP - WebSocket is optional
      setIsConnected(false);
    }
  };

  const handleAIResponse = (data) => {
    // Clear loading timeout if set
    if (window._loadingTimeout) {
      clearTimeout(window._loadingTimeout);
      window._loadingTimeout = null;
    }
    
    console.log('🔵 [FRONTEND DEBUG] handleAIResponse called with:', {
      next_action: data.next_action,
      extracted_info: data.extracted_info,
      message: data.message?.substring(0, 50) + '...',
      questions_count: data.questions?.length || 0
    });
    
    const message = data.message || '';
    const questions = data.questions || [];
    const extracted = data.extracted_info || {};
    const datasetInsights = data.dataset_insights || {};

    // Check if this is a welcome message and skip if already received
    const isWelcomeMessage = message.includes("Hello!") || 
                            (message.includes("I'm your AI assistant") && message.includes("ModelForge"));
    if (isWelcomeMessage && hasReceivedWelcome.current) {
      console.log('Skipping duplicate welcome message');
      setLoading(false);
      return;
    }
    
    if (isWelcomeMessage) {
      hasReceivedWelcome.current = true;
    }

    // Add AI message
    if (message) {
      addMessage('assistant', message, 'response');
    }

    // Display dataset insights if available
    if (datasetInsights && Object.keys(datasetInsights).length > 0) {
      const insights = [];
      if (datasetInsights.total_rows) {
        insights.push(`📊 ${datasetInsights.total_rows.toLocaleString()} rows`);
      }
      if (datasetInsights.total_columns) {
        insights.push(`${datasetInsights.total_columns} columns`);
      }
      if (datasetInsights.potential_targets && datasetInsights.potential_targets.length > 0) {
        insights.push(`🎯 Potential targets: ${datasetInsights.potential_targets.join(', ')}`);
      }
      if (insights.length > 0) {
        // Insights are already in the message, no need to add separately
      }
    }

    // Update questions and extracted info
    setCurrentQuestions(questions);
    setExtractedInfo(extracted);

    // Handle next action
    console.log('🔵 [FRONTEND DEBUG] Checking next_action:', data.next_action);
    
    if (data.next_action === 'create_project' && extracted.task_type) {
      console.log('🟢 [FRONTEND DEBUG] Creating project...');
      // Automatically create project after a short delay
      setTimeout(() => {
        handleCreateProject(data);
      }, 2000);
    } else if (data.next_action === 'start_training') {
      console.log('🟢 [FRONTEND DEBUG] Starting training with extracted_info:', extracted);
      // Automatically start training after a short delay
      setTimeout(() => {
        handleStartTraining(data, extracted);
      }, 2000);
    } else {
      console.log('🔵 [FRONTEND DEBUG] No specific action, clearing loading state');
    }

    setLoading(false);
  };
  
  const handleStartTraining = async (data, extracted) => {
    console.log('🟢 [FRONTEND DEBUG] handleStartTraining called with:', { data, extracted });
    
    // Get all required info for training
    const projectId = extracted.project_id || data.project_id;
    const datasetId = extracted.dataset_id || data.dataset_id;
    const targetColumn = extracted.target_column || data.target_column;
    const modelType = extracted.model_type || data.model_type;
    
    console.log('🟢 [FRONTEND DEBUG] Training params:', {
      projectId,
      datasetId,
      targetColumn,
      modelType
    });
    
    if (!projectId || !datasetId || !targetColumn || !modelType) {
      console.error('❌ [FRONTEND DEBUG] Missing training parameters:', {
        projectId: !!projectId,
        datasetId: !!datasetId,
        targetColumn: !!targetColumn,
        modelType: !!modelType
      });
      toast.error(`Missing information for training. Missing: ${
        !projectId ? 'Project ID, ' : ''
      }${
        !datasetId ? 'Dataset ID, ' : ''
      }${
        !targetColumn ? 'Target Column, ' : ''
      }${
        !modelType ? 'Model Type' : ''
      }`);
      setLoading(false);
      return;
    }
    
    addMessage('assistant', '🚀 All set! Starting data preprocessing and model training. This will take a few moments...', 'system');
    toast.success('Starting training! Redirecting to project page...');
    
    // Navigate to project page with training parameters - the page will auto-start training
    console.log('🟢 [FRONTEND DEBUG] Navigating to project page...');
    setTimeout(() => {
      const url = `/projects/${projectId}?autoTrain=true&dataset_id=${datasetId}&target_column=${encodeURIComponent(targetColumn)}&model_type=${modelType}`;
      console.log('🟢 [FRONTEND DEBUG] Navigation URL:', url);
      navigate(url);
    }, 1500);
  };

  const handleProjectCreated = (data) => {
    addMessage('assistant', `✅ ${data.message}`, 'system');
    toast.success('Project created successfully!');
    
    if (onProjectCreated && data.project_id) {
      onProjectCreated(data.project_id, data.project);
    } else if (data.project_id) {
      // Navigate to project detail
      setTimeout(() => {
        navigate(`/projects/${data.project_id}`);
      }, 1500);
    }
  };

  const handleCreateProject = async (data = null) => {
    const info = data?.extracted_info || extractedInfo;
    
    if (!info.task_type) {
      toast.error('Please provide more information about your task');
      return;
    }

    setLoading(true);
    
    // Send create project request via WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const prompt = messages.find(m => m.role === 'user')?.content || input;
      
      try {
        wsRef.current.send(JSON.stringify({
          type: 'create_project',
          extracted_info: info,
          prompt: prompt
        }));
      } catch (error) {
        console.error('Failed to send via WebSocket:', error);
        // Fallback to HTTP
        createProjectHTTP(info, prompt);
      }
    } else {
      // Fallback to HTTP API
      const prompt = messages.find(m => m.role === 'user')?.content || input;
      createProjectHTTP(info, prompt);
    }
  };

  const createProjectHTTP = async (info, prompt) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/v1/ai/conversation/create-project`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extracted_info: info,
          prompt: prompt,
          session_id: sessionId
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      handleProjectCreated(result);
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error('Failed to create project. Please try again.');
      setLoading(false);
    }
  };

  const handleSend = () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    // Add user message
    addMessage('user', userMessage);

    // Send via WebSocket if connected
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          type: 'message',
          prompt: userMessage
        }));
      } catch (error) {
        console.error('Failed to send via WebSocket:', error);
        sendMessageHTTP(userMessage);
      }
    } else {
      // Fallback to HTTP API
      sendMessageHTTP(userMessage);
    }
  };

  const sendMessageHTTP = async (prompt) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/v1/ai/conversation/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt,
          conversation_history: messages.map(m => ({
            role: m.role,
            content: m.content
          })),
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      handleAIResponse(result);
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to communicate with AI. Please try again.');
      setLoading(false);
    }
  };

  const handleAnswer = async (questionId, answer, question) => {
    console.log('🔵 [FRONTEND DEBUG] handleAnswer called:', { questionId, answer, question });
    setLoading(true);
    
    // Clean up the answer (remove any extra formatting)
    const cleanAnswer = answer.trim();
    
    // Add user answer message
    addMessage('user', `${question}: ${cleanAnswer}`);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          type: 'answer',
          question_id: questionId,
          answer: cleanAnswer,  // Use cleaned answer
          extracted_info: extractedInfo  // Pass current extracted info
        }));
        
        // Set timeout to clear loading if no response received within 30 seconds
        const loadingTimeout = setTimeout(() => {
          console.warn('⚠️ [FRONTEND DEBUG] No response received after 30 seconds, clearing loading state');
          setLoading(false);
          toast.error('Request timed out. Please try again or refresh the page.');
        }, 30000);
        
        // Store timeout ref to clear it when response arrives
        window._loadingTimeout = loadingTimeout;
      } catch (error) {
        console.error('Failed to send answer via WebSocket:', error);
        answerQuestionHTTP(questionId, answer);
      }
    } else {
      answerQuestionHTTP(questionId, answer);
    }
  };

  const answerQuestionHTTP = async (questionId, answer) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/v1/ai/conversation/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: questionId,
          answer: answer,
          conversation_history: messages.map(m => ({
            role: m.role,
            content: m.content
          })),
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      handleAIResponse(result);
    } catch (error) {
      console.error('Failed to send answer:', error);
      toast.error('Failed to send answer. Please try again.');
      setLoading(false);
    }
  };

  const handleDatasetUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    addMessage('user', `📁 Uploading dataset: ${file.name}`);

    try {
      let datasetData;
      
      // Upload dataset
      if (onDatasetUpload) {
        datasetData = await onDatasetUpload(file);
      } else {
        // Fallback: upload directly
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', file.name.replace(/\.[^/.]+$/, ''));
        
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/v1/datasets/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }
        
        datasetData = await response.json();
      }
      
      // Home.jsx returns response.data, so datasetData is already the dataset object
      const dataset = datasetData;
      
      // Get dataset ID (required for AI analysis)
      const datasetId = dataset?.id || dataset?._id;
      if (!datasetId) {
        throw new Error('Dataset ID not found in response');
      }
      
      const datasetMetadata = {
        column_names: dataset?.column_names || [],
        column_types: dataset?.column_types || {},
        rows: dataset?.rows || 0,
        columns: dataset?.columns || 0,
        data_quality_report: dataset?.data_quality_report || {}
      };
      
      addMessage('assistant', `✅ Dataset uploaded successfully! Analyzing ${datasetMetadata.rows?.toLocaleString() || 'your'} rows and ${datasetMetadata.columns || 'multiple'} columns...`, 'system');
      
      // Send to AI via WebSocket or HTTP
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'analyze_dataset',
          dataset_id: datasetId,
          dataset_metadata: datasetMetadata,
          extracted_info: extractedInfo
        }));
      } else {
        // HTTP fallback - analyze via API (using dataset_id instead of file_path)
        analyzeDatasetHTTP(datasetId, datasetMetadata);
      }
      
      // Reset file input
      e.target.value = '';
      
    } catch (error) {
      console.error('Dataset upload failed:', error);
      toast.error(error.response?.data?.detail || error.message || 'Failed to upload dataset');
      addMessage('assistant', '❌ Failed to upload dataset. Please try again.', 'system');
      setLoading(false);
    }
  };
  
  const analyzeDatasetHTTP = async (datasetId, datasetMetadata) => {
    try {
      // For HTTP, we'll need to create an endpoint or use existing conversation endpoint
      // For now, let's send a message to the AI about the dataset
      const message = `I've uploaded a dataset with ${datasetMetadata.rows} rows and ${datasetMetadata.columns} columns. The columns are: ${datasetMetadata.column_names?.join(', ') || 'multiple columns'}. Please analyze it and ask me which column to predict.`;
      
      sendMessageHTTP(message);
    } catch (error) {
      console.error('Failed to analyze dataset:', error);
      setLoading(false);
    }
  };

  const addMessage = (role, content, type = 'message') => {
    setMessages(prev => [...prev, { role, content, type, id: Date.now().toString() }]);
  };

  return (
    <div className="flex flex-col h-full bg-white min-h-0">
      {/* Professional Minimal Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-gray-50/50">
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-400'}`} />
          <span className="text-xs font-medium text-gray-700">
            AI Assistant
          </span>
        </div>
        <button
          onClick={handleDatasetUpload}
          className="text-xs text-gray-600 hover:text-gray-900 flex items-center gap-1.5 transition-colors px-2 py-1 rounded hover:bg-gray-100"
          title="Upload Dataset"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Upload</span>
        </button>
      </div>

      {/* Messages - Professional Scrollable Area */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-white dark:bg-gray-800 min-h-0 thin-scrollbar" 
      >
        {messages.length === 0 && (
          <div className="text-center text-gray-400 py-8">
            <p className="text-xs">Start typing to begin...</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] ${
                msg.role === 'user'
                  ? 'bg-primary text-white rounded-lg rounded-tr-sm px-3 py-2'
                  : msg.type === 'system'
                  ? 'bg-blue-50 text-blue-900 rounded-lg rounded-tl-sm px-3 py-2 border border-blue-100'
                  : 'bg-gray-50 text-gray-800 rounded-lg rounded-tl-sm px-3 py-2 border border-gray-100'
              }`}
            >
              <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}

        {/* Current Questions - Minimal Design */}
        {currentQuestions.length > 0 && (
          <div className="space-y-3">
            {currentQuestions.map((q) => (
              <div key={q.id} className="bg-blue-50/30 rounded-lg p-3 border border-blue-100">
                <p className="text-xs font-medium text-gray-900 mb-2">{q.question}</p>
                <div className="space-y-1.5">
                  {q.options?.map((option, idx) => {
                    const optionText = typeof option === 'string' ? option : String(option);
                    
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(q.id, optionText, q.question)}
                        disabled={loading}
                        className="w-full text-left px-3 py-1.5 text-xs bg-white hover:bg-primary hover:text-white rounded-md border border-gray-200 hover:border-primary transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed break-words"
                      >
                        {optionText}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-50 rounded-lg rounded-tl-sm px-3 py-2 border border-gray-100">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            </div>
          </div>
        )}

        {/* Error Indicator - Only show if critical */}
        {!isConnected && reconnectAttempts.current >= maxReconnectAttempts && messages.length === 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600" />
            <p className="text-xs text-blue-800">Using standard connection. All features available.</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Professional Input Area */}
      <div className="flex-shrink-0 px-3 py-2.5 bg-gray-50 border-t border-gray-200">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Describe your ML task..."
              disabled={loading}
              rows={1}
              className="w-full px-3 py-2 bg-white rounded-lg border border-gray-200 focus:ring-1 focus:ring-primary focus:border-primary resize-none transition-all duration-150 text-xs placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ minHeight: '36px', maxHeight: '80px' }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="w-9 h-9 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-150 shadow-sm hover:shadow disabled:shadow-none flex-shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
