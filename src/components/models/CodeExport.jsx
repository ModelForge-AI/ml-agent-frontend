import { useState } from 'react';
import { Code, Download, Copy, Check } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import toast from 'react-hot-toast';
import { getModelCode } from '../../services';

export default function CodeExport({ model, codeType = 'training' }) {
  // Use code from model if available, otherwise fetch from API
  const modelCode = codeType === 'training' ? model.training_code : model.prediction_code;
  const [code, setCode] = useState(modelCode || null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadCode = async () => {
    if (code) return; // Already loaded
    
    // If code is already in model, use it
    const existingCode = codeType === 'training' ? model.training_code : model.prediction_code;
    if (existingCode) {
      setCode(existingCode);
      return;
    }
    
    // Otherwise, fetch from API
    setLoading(true);
    try {
      const modelId = model.id || model._id;
      if (!modelId) {
        toast.error('Model ID not found');
        return;
      }
      const response = await getModelCode(modelId, codeType);
      setCode(response.data.code);
    } catch (error) {
      toast.error('Failed to load code');
      console.error('Error loading code:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Code copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!code) return;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${model.model_type}_${codeType}.py`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('Code downloaded!');
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold capitalize">
          {codeType === 'training' ? 'Training Code' : 'Prediction Code'}
        </h3>
        <div className="flex gap-2">
          {code && (
            <>
              <button
                onClick={handleCopy}
                className="btn-secondary text-sm flex items-center gap-2"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button
                onClick={handleDownload}
                className="btn-secondary text-sm flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </>
          )}
          <button
            onClick={loadCode}
            disabled={loading}
            className="btn-primary text-sm flex items-center gap-2"
          >
            <Code className="w-4 h-4" />
            {loading ? 'Loading...' : code ? 'Reload' : 'View Code'}
          </button>
        </div>
      </div>

      {code ? (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <SyntaxHighlighter
            language="python"
            style={vscDarkPlus}
            customStyle={{ margin: 0, borderRadius: '0.5rem' }}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <Code className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">
            Click "View Code" to see the generated {codeType} code
          </p>
          <button onClick={loadCode} className="btn-primary">
            Load Code
          </button>
        </div>
      )}
    </div>
  );
}

