import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', timeout: 15000 });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('gym_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('gym_token')) {
      localStorage.removeItem('gym_token');
      localStorage.removeItem('gym_user');
      if (location.pathname !== '/login') location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const errMsg = (e, fallback = 'Something went wrong. Please try again.') =>
  e?.response?.data?.message || e?.message || fallback;

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};
export const attendanceApi = {
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  status: () => api.get('/attendance/status'),
  current: () => api.get('/attendance/current'),
  my: () => api.get('/attendance/my'),
  list: (params) => api.get('/attendance', { params }),
  stats: (days) => api.get('/attendance/stats', { params: { days } }),
};
export const workoutApi = {
  categories: () => api.get('/workouts/categories'),
  weekly: (date) => api.get('/workouts/weekly', { params: date ? { date } : {} }),
  history: (userId) => api.get('/workouts/history', { params: userId ? { userId } : {} }),
  toggle: (data) => api.post('/workouts/toggle', data),
  log: (data) => api.post('/workouts/log', data),
  newWeek: () => api.post('/workouts/new-week'),
  adminProgress: () => api.get('/workouts/admin/progress'),
  myPlan: () => api.get('/workouts/my-plan'),
  saveMyPlan: (d) => api.put('/workouts/my-plan', d),
  createCategory: (d) => api.post('/workouts/categories', d),
  updateCategory: (id, d) => api.put(`/workouts/categories/${id}`, d),
  deleteCategory: (id) => api.delete(`/workouts/categories/${id}`),
  createExercise: (d) => api.post('/workouts/exercises', d),
  updateExercise: (id, d) => api.put(`/workouts/exercises/${id}`, d),
  deleteExercise: (id) => api.delete(`/workouts/exercises/${id}`),
};
export const userApi = {
  list: () => api.get('/users'),
  create: (d) => api.post('/users', d),
  update: (id, d) => api.put(`/users/${id}`, d),
  remove: (id) => api.delete(`/users/${id}`),
};
export const favoritesApi = {
  members: () => api.get('/users/members'),
  list: () => api.get('/users/me/favorites'),
  add: (favoriteId) => api.post('/users/me/favorites', { favoriteId }),
  remove: (id) => api.delete(`/users/me/favorites/${id}`),
};
export const pushApi = {
  publicKey: () => api.get('/push/vapid-public-key'),
  subscribe: (subscription, userAgent) => api.post('/push/subscribe', { subscription, userAgent }),
  unsubscribe: (endpoint) => api.post('/push/unsubscribe', { endpoint }),
  preferences: (notifyFavorites) => api.put('/push/preferences', { notifyFavorites }),
};
export const dashboardApi = { get: () => api.get('/dashboard') };
export const settingsApi = {
  get: () => api.get('/settings'),
  update: (d) => api.put('/settings', d),
};
export default api;
