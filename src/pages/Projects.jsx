import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderOpen, Clock, CheckCircle, XCircle } from 'lucide-react';
import { listProjects } from '../services';
import toast from 'react-hot-toast';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const response = await listProjects();
      console.log('Projects response:', response.data);
      setProjects(response.data.projects || []);
    } catch (error) {
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to load projects';
      toast.error(errorMessage);
      console.error('Error loading projects:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        stack: error.stack
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner-primary mx-auto mb-4 w-8 h-8"></div>
          <p className="text-lg font-medium text-gray-600 dark:text-gray-400 animate-pulse">
            Loading projects...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title mb-2">Projects</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage and track your machine learning projects
            </p>
          </div>
          <Link 
            to="/projects/new" 
            className="btn-primary shrink-0 w-full sm:w-auto"
          >
            <Plus className="w-5 h-5" />
            New Project
          </Link>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <div className="card max-w-md w-full">
            <FolderOpen className="empty-state-icon mx-auto" />
            <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
              No projects yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Create your first ML project to get started with ModelForge AI
            </p>
            <Link to="/projects/new" className="btn-primary w-full sm:w-auto">
              <Plus className="w-5 h-5" />
              Create Your First Project
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project, index) => {
            const projectId = project.id || project._id;
            return (
              <Link
                key={projectId}
                to={`/projects/${projectId}`}
                className="card-hover group"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {project.name}
                  </h3>
                  <div className="shrink-0 ml-2">
                    {getStatusIcon(project.status)}
                  </div>
                </div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 min-h-[2.5rem]">
                  {project.description || project.prompt}
                </p>
                <div className="flex items-center gap-3 text-sm pt-4 border-t border-gray-100 dark:border-gray-700">
                  <span className={`badge badge-info capitalize`}>
                    {project.task_type}
                  </span>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-500 dark:text-gray-400 capitalize font-medium">
                    {project.model_type?.replace('_', ' ') || 'Auto'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

