import axios from 'axios';

const TOKEN_KEY = 'wanderly_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);

export const setStoredToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const payload = error.response?.data;
    const err = new Error(payload?.message || error.message || 'Something went wrong');
    err.status = error.response?.status;
    err.errors = payload?.errors || [];
    return Promise.reject(err);
  }
);

// Auth & User Profile
export const registerUser = (payload) => api.post('/auth/register', payload);
export const loginUser = (payload) => api.post('/auth/login', payload);
export const logoutUser = () => api.post('/auth/logout');
export const fetchCurrentUser = () => api.get('/auth/me');
export const changePassword = (payload) => api.patch('/auth/change-password', payload);
export const fetchProfile = () => api.get('/users/me');
export const updateProfile = (payload) => api.patch('/users/me', payload);
export const listSavedTravellers = () => api.get('/users/me/travellers');
export const addSavedTraveller = (payload) => api.post('/users/me/travellers', payload);
export const updateSavedTraveller = (id, payload) => api.put(`/users/me/travellers/${id}`, payload);
export const deleteSavedTraveller = (id) => api.delete(`/users/me/travellers/${id}`);

// Destinations & Saved Places
export const getPublicStats = () => api.get('/stats');
export const listDestinations = (params) => api.get('/destinations', { params });
export const getFeaturedDestinations = () => api.get('/destinations/featured');
export const getDestinationDetail = (idOrSlug) => api.get(`/destinations/${idOrSlug}`);
export const getDestinationReviews = (id, params) => api.get(`/destinations/${id}/reviews`, { params });
export const createDestination = (payload) => api.post('/destinations', payload);
export const updateDestination = (id, payload) => api.put(`/destinations/${id}`, payload);
export const deleteDestination = (id) => api.delete(`/destinations/${id}`);
export const listSavedDestinations = () => api.get('/saved');
export const saveDestination = (destinationId) => api.post(`/saved/${destinationId}`);
export const unsaveDestination = (destinationId) => api.delete(`/saved/${destinationId}`);

// Packages & Availability
export const listPackages = (params) => api.get('/packages', { params });
export const listMyPackages = (params) => api.get('/packages/mine', { params });
export const getPackageDetail = (id) => api.get(`/packages/${id}`);
export const getPackageAvailability = (id, month) => api.get(`/packages/${id}/availability`, { params: { month } });
export const getPackageReviews = (id, params) => api.get(`/packages/${id}/reviews`, { params });
export const createPackage = (payload) => api.post('/packages', payload);
export const updatePackage = (id, payload) => api.put(`/packages/${id}`, payload);
export const updatePackageStatus = (id, status) => api.patch(`/packages/${id}/status`, { status });
export const deletePackage = (id) => api.delete(`/packages/${id}`);

// Trips & Itineraries
export const listTrips = (params) => api.get('/trips', { params });
export const createTrip = (payload) => api.post('/trips', payload);
export const getTripDetail = (id) => api.get(`/trips/${id}`);
export const updateTrip = (id, payload) => api.put(`/trips/${id}`, payload);
export const deleteTrip = (id) => api.delete(`/trips/${id}`);
export const getItinerary = (tripId) => api.get(`/trips/${tripId}/itinerary`);
export const addItineraryItem = (tripId, payload) => api.post(`/trips/${tripId}/itinerary`, payload);
export const updateItineraryItem = (tripId, itemId, payload) => api.put(`/trips/${tripId}/itinerary/${itemId}`, payload);
export const deleteItineraryItem = (tripId, itemId) => api.delete(`/trips/${tripId}/itinerary/${itemId}`);

// Bookings & Reviews
export const quoteBooking = (payload) => api.post('/bookings/quote', payload);
export const createBooking = (payload) => api.post('/bookings', payload);
export const listMyBookings = (params) => api.get('/bookings/mine', { params });
export const listProviderBookings = (params) => api.get('/bookings/provider', { params });
export const getBookingDetail = (id) => api.get(`/bookings/${id}`);
export const cancelBooking = (id, reason) => api.patch(`/bookings/${id}/cancel`, { reason });
export const confirmBooking = (id, reason) => api.patch(`/bookings/${id}/confirm`, { reason });
export const rejectBooking = (id, reason) => api.patch(`/bookings/${id}/reject`, { reason });
export const completeBooking = (id, reason) => api.patch(`/bookings/${id}/complete`, { reason });
export const listMyReviews = () => api.get('/reviews/mine');
export const createReview = (payload) => api.post('/reviews', payload);
export const updateReview = (id, payload) => api.put(`/reviews/${id}`, payload);
export const deleteReview = (id) => api.delete(`/reviews/${id}`);

// Notifications, Provider & Admin
export const listNotifications = (params) => api.get('/notifications', { params });
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.patch('/notifications/read-all');
export const getProviderStats = () => api.get('/provider/stats');
export const getAdminStats = () => api.get('/admin/stats');
export const listAdminUsers = (params) => api.get('/admin/users', { params });
export const updateUserStatus = (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive });
export const verifyProvider = (id, verificationStatus) => api.patch(`/admin/providers/${id}/verification`, { verificationStatus });
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);
export const listAdminBookings = (params) => api.get('/admin/bookings', { params });
export const overrideBookingStatus = (id, payload) => api.patch(`/admin/bookings/${id}/status`, payload);
export const listAdminPackages = (params) => api.get('/admin/packages', { params });
export const listAdminReviews = (params) => api.get('/admin/reviews', { params });
export const toggleHideReview = (id, isHidden) => api.patch(`/admin/reviews/${id}/hide`, { isHidden });

export default api;
