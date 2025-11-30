import { useState, useRef } from 'react';
import { X, Upload, FileText, AlertCircle } from 'lucide-react';
import { uploadDataset } from '../../services';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function UploadDatasetModal({ isOpen, onClose }) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file type
      const validExtensions = ['.csv', '.xlsx', '.xls'];
      const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
      
      if (!validExtensions.includes(fileExtension)) {
        toast.error('Please select a CSV or Excel file (.csv, .xlsx, .xls)');
        return;
      }

      // Validate file size (100MB limit)
      const maxSize = 100 * 1024 * 1024; // 100MB
      if (selectedFile.size > maxSize) {
        toast.error('File size must be less than 100MB');
        return;
      }

      setFile(selectedFile);
      // Set default name if not already set
      if (!name) {
        setName(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(droppedFile);
      fileInputRef.current.files = dataTransfer.files;
      handleFileSelect({ target: { files: [droppedFile] } });
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }

    if (!name.trim()) {
      toast.error('Please enter a dataset name');
      return;
    }

    try {
      setUploading(true);
      const toastId = toast.loading('Uploading dataset...');

      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', name.trim());
      if (targetColumn.trim()) {
        formData.append('target_column', targetColumn.trim());
      }

      const response = await uploadDataset(formData);
      
      toast.dismiss(toastId);
      toast.success('Dataset uploaded successfully!');
      
      // Close modal and reset form
      handleClose();
      
      // Navigate to dataset detail page
      const datasetId = response.data.id || response.data._id;
      if (datasetId) {
        navigate(`/datasets/${datasetId}`);
      } else {
        // Refresh datasets list
        window.location.reload();
      }
    } catch (error) {
      setUploading(false);
      toast.error(error.response?.data?.detail || 'Failed to upload dataset. Please try again.');
      console.error('Upload error:', error);
    }
  };

  const handleClose = () => {
    if (!uploading) {
      setFile(null);
      setName('');
      setTargetColumn('');
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div 
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Dataset</h2>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* File Upload Area */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Dataset File *
            </label>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                file
                  ? 'border-green-500 bg-green-50 dark:bg-green-900/10'
                  : 'border-gray-300 dark:border-gray-600 hover:border-primary dark:hover:border-primary cursor-pointer'
              }`}
              onClick={() => !file && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
                disabled={uploading}
              />
              {file ? (
                <div className="space-y-2">
                  <FileText className="w-12 h-12 text-green-600 dark:text-green-400 mx-auto" />
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    disabled={uploading}
                    className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto" />
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      CSV, XLSX, XLS (max 100MB)
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dataset Name */}
          <div>
            <label htmlFor="dataset-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Dataset Name *
            </label>
            <input
              id="dataset-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter dataset name"
              disabled={uploading}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Target Column (Optional) */}
          <div>
            <label htmlFor="target-column" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Target Column <span className="text-gray-500 text-xs">(Optional)</span>
            </label>
            <input
              id="target-column"
              type="text"
              value={targetColumn}
              onChange={(e) => setTargetColumn(e.target.value)}
              placeholder="Enter target column name (for supervised learning)"
              disabled={uploading}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              The column you want to predict (can be set later)
            </p>
          </div>

          {/* Info Alert */}
          <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800 dark:text-blue-300">
              <p className="font-medium mb-1">Upload Tips:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Ensure your CSV has headers in the first row</li>
                <li>For Excel files, the first sheet will be used</li>
                <li>Large files may take a few moments to process</li>
                <li>You can specify the target column later if needed</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleClose}
            disabled={uploading}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={!file || !name.trim() || uploading}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <div className="spinner"></div>
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Upload Dataset
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

