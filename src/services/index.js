import api from './api';

// Health endpoints
export const healthCheck = () => api.get('/health');
export const databaseHealth = () => api.get('/health/db');

// Projects
export const createProject = (data) => api.post('/projects/', data);
export const listProjects = (params = {}) => api.get('/projects/', { params });
export const getProject = (id) => api.get(`/projects/${id}`);
export const updateProject = (id, data) => api.patch(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);

// Datasets
export const uploadDataset = (formData) => api.post('/datasets/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const createSyntheticDataset = (config, name) => 
  api.post(`/datasets/synthetic?name=${name}`, config);
export const listDatasets = () => api.get('/datasets/');
export const getDataset = (id) => api.get(`/datasets/${id}`);
export const previewDataset = (id, rows = 10) => 
  api.get(`/datasets/${id}/preview`, { params: { rows } });
export const downloadDataset = (id) => api.get(`/datasets/${id}/download`, {
  responseType: 'blob'
});

// Models
export const trainModel = (data) => api.post('/models/train', data); // Single model training
export const compareModels = (data) => api.post('/models/compare', data); // Multiple models comparison
export const getModel = (id) => api.get(`/models/${id}`);
export const downloadModel = (id) => api.get(`/models/${id}/download`, {
  responseType: 'blob'
});
export const getModelCode = (id, codeType = 'training') => 
  api.get(`/models/${id}/code`, { params: { code_type: codeType } });
export const listProjectModels = (projectId) => 
  api.get(`/models/project/${projectId}/models`);

// Model Prediction
export const predictModel = (modelId, features) => 
  api.post(`/models/${modelId}/predict`, { features });
export const predictModelBatch = (modelId, rows) => 
  api.post(`/models/${modelId}/predict/batch`, { rows });

// Model Performance
export const getModelROCCurve = (modelId) => 
  api.get(`/models/${modelId}/performance/roc`);
export const getModelPRCurve = (modelId) => 
  api.get(`/models/${modelId}/performance/pr`);
export const getModelResiduals = (modelId) => 
  api.get(`/models/${modelId}/performance/residuals`);

// Model AI Services
export const getModelSuggestions = (modelId) => 
  api.get(`/models/${modelId}/suggestions`);
export const getModelExplainability = (modelId) => 
  api.get(`/models/${modelId}/explainability`);
export const getModelSummary = (modelId) => 
  api.get(`/models/${modelId}/summary`);
export const getModelReadme = (modelId) => 
  api.get(`/models/${modelId}/readme`);

// Dataset Visualization
export const getDatasetDistributions = (datasetId, column = null) => {
  const params = column ? { column } : {};
  return api.get(`/datasets/${datasetId}/visualization/distributions`, { params });
};
export const getDatasetCorrelation = (datasetId) => 
  api.get(`/datasets/${datasetId}/visualization/correlation`);
export const getDatasetScatter = (datasetId, xColumn, yColumn) => 
  api.get(`/datasets/${datasetId}/visualization/scatter`, {
    params: { x_column: xColumn, y_column: yColumn }
  });

// Project Model Recommendations
export const getModelRecommendation = (projectId, datasetId = null) => {
  const params = datasetId ? { dataset_id: datasetId } : {};
  return api.get(`/projects/${projectId}/recommend-model`, { params });
};

// Sample Datasets
export const listSampleDatasets = () => api.get('/datasets/samples/');
export const createSampleDataset = (sampleId) => api.post(`/datasets/samples/${sampleId}/create`);

// Hyperparameter Tuning
export const tuneModelHyperparameters = (modelId, config) => 
  api.post(`/models/${modelId}/tune`, config);

