const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/**
 * Lightweight Fetch API wrapper that attaches Authorization header when token is provided
 * and returns { status, data } or throws an Error with status code on failure.
 */
async function request(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return {
    status: response.status,
    cacheStatus: response.headers.get('X-Cache'),
    data,
  };
}

export const api = {
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: payload }),
  getDoctors: () => request('/doctors'),
  toggleDoctorAvailability: (doctorId, token) =>
    request(`/doctors/${doctorId}`, { method: 'PATCH', body: {}, token }),
  bookAppointment: (payload, token) =>
    request('/appointments', { method: 'POST', body: payload, token }),
  getMyAppointments: (token) => request('/appointments/my', { token }),
  cancelAppointment: (appointmentId, token) =>
    request(`/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      token,
    }),
};
