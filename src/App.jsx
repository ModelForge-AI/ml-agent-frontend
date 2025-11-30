import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import OAuthCallback from './pages/OAuthCallback';
import Projects from './pages/Projects';
import NewProject from './pages/NewProject';
import ProjectDetail from './pages/ProjectDetail';
import Datasets from './pages/Datasets';
import DatasetDetail from './pages/DatasetDetail';
import ModelDetail from './pages/ModelDetail';

function AppContent() {
  useKeyboardShortcuts();
  
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth/callback" element={<OAuthCallback />} />
      
      {/* Protected routes */}
      <Route path="/" element={<Layout />}>
        <Route index element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
        <Route path="projects/new" element={<ProtectedRoute><NewProject /></ProtectedRoute>} />
        <Route path="projects/:id" element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
        <Route path="datasets" element={<ProtectedRoute><Datasets /></ProtectedRoute>} />
        <Route path="datasets/:id" element={<ProtectedRoute><DatasetDetail /></ProtectedRoute>} />
        <Route path="models/:id" element={<ProtectedRoute><ModelDetail /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
