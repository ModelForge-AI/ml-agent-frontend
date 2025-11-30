import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Brain } from 'lucide-react';
import toast from 'react-hot-toast';
import { getCurrentUser } from '../services/auth';

export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { oauthLogin } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');
    const provider = searchParams.get('provider');

    if (error) {
      toast.error(error === 'oauth_failed' ? 'OAuth authentication failed' : error);
      navigate('/login');
      return;
    }

    if (token) {
      // Store token
      localStorage.setItem('token', token);
      
      // Fetch user data and update auth context
      getCurrentUser()
        .then(userData => {
          // Update auth context with OAuth login
          oauthLogin({ access_token: token, user: userData });
          toast.success(`Successfully signed in with ${provider || 'OAuth'}!`);
          navigate('/');
        })
        .catch(err => {
          console.error('Failed to fetch user data:', err);
          toast.error('Failed to complete authentication');
          localStorage.removeItem('token');
          navigate('/login');
        });
    } else {
      toast.error('No token received from OAuth provider');
      navigate('/login');
    }
  }, [searchParams, navigate, oauthLogin]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Brain className="w-10 h-10 text-primary animate-pulse" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Completing sign in...</h2>
        <p className="text-gray-600">Please wait while we finish setting up your account.</p>
      </div>
    </div>
  );
}

