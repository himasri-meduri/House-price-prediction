// Import Axios to send HTTP requests from the frontend to the backend.
import axios from 'axios';

// Create an Axios instance with the backend API base URL.
const api = axios.create({
   baseURL: import.meta.env.VITE_API_URL,
});

// Add an interceptor that runs before every API request.
api.interceptors.request.use((config) => {

  // Get the authentication token stored in the browser's local storage.
  const token = localStorage.getItem('nv_token');

  // If a token exists, attach it to the request headers.
  // The backend uses this token to identify and authenticate the user.
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Return the updated request configuration.
  return config;
});

// Export the Axios instance so other files can use it for API requests.
export default api;