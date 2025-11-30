import api from './api';

export const login = async (email, password) => {
  // OAuth2PasswordRequestForm expects form-urlencoded data
  const params = new URLSearchParams();
  params.append('username', email); // OAuth2PasswordRequestForm uses 'username' field
  params.append('password', password);
  
  const response = await api.post('/auth/login', params.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });
  
  return response.data;
};

export const register = async (email, username, password, fullName = null) => {
  const response = await api.post('/auth/register', {
    email,
    username,
    password,
    full_name: fullName,
  });
  
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const refreshToken = async () => {
  const response = await api.post('/auth/refresh');
  return response.data;
};

