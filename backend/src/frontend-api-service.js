// frontend/src/services/api.js
// ==================================================
// Tầng dịch vụ API - Kết nối Frontend ↔ Backend
// Import file này thay vì gọi fetch trực tiếp
// ==================================================

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Lấy JWT token từ localStorage
 */
const getToken = () => localStorage.getItem('jwt_token');

/**
 * Hàm fetch cơ sở có gắn Authorization header tự động
 */
const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);
  const data = await response.json();

  // Tự động redirect nếu hết hạn token
  if (response.status === 401) {
    localStorage.clear();
    window.location.href = '/login';
    throw new Error(data.message);
  }

  if (!response.ok) {
    throw new Error(data.message || 'Lỗi không xác định');
  }

  return data;
};

// ==============================
// AUTH APIs
// ==============================
export const authApi = {
  /** Đăng ký - Bước 1: Gửi thông tin & nhận OTP */
  register: (formData) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(formData) }),

  /** Đăng ký - Bước 2: Xác thực OTP */
  verifyOtp: (email, otp) =>
    apiFetch('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),

  /** Đăng nhập - nhận JWT token */
  login: async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    // Lưu token và role vào localStorage (giữ tương thích với code hiện tại)
    if (data.token) {
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_role', data.user.role);
      localStorage.setItem('user_info', JSON.stringify(data.user));
    }
    return data;
  },

  /** Quên mật khẩu */
  forgotPassword: (email) =>
    apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  /** Đặt lại mật khẩu */
  resetPassword: (email, otp, newPassword) =>
    apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) }),
};

// ==============================
// USER APIs
// ==============================
export const userApi = {
  /** Xem hồ sơ */
  getProfile: () => apiFetch('/user/profile'),

  /** Cập nhật hồ sơ nông hộ */
  updateProfile: (data) =>
    apiFetch('/user/profile', { method: 'PUT', body: JSON.stringify(data) }),

  /** Đổi mật khẩu */
  changePassword: (currentPassword, newPassword) =>
    apiFetch('/user/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

// ==============================
// DIAGNOSE APIs
// ==============================
export const diagnoseApi = {
  /**
   * Upload ảnh lá cây lên server
   * Trả về { imageUrl } để dùng khi save
   */
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const token = getToken();
    const response = await fetch(`${BASE_URL}/diagnose/upload`, {
      method: 'POST',
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    return data;
  },

  /**
   * Lưu kết quả AI vào CSDL
   * Gọi sau khi đã có kết quả từ Groq API
   */
  saveResult: (imageUrl, aiResult) =>
    apiFetch('/diagnose/save', {
      method: 'POST',
      body: JSON.stringify({
        imageUrl,
        plant_type:     aiResult.plant_type,
        disease_name:   aiResult.disease_name,
        scientific_name: aiResult.scientific_name,
        confidence:     aiResult.confidence,
        severity_label: aiResult.severity_label,
        symptoms:       aiResult.symptoms,
        treatment:      aiResult.treatment,
        raw_response:   aiResult,
      }),
    }),

  /**
   * Lấy lịch sử chẩn đoán (có phân trang và lọc ngày)
   */
  getHistory: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/diagnose/history?${qs}`);
  },

  /** Chi tiết một ca */
  getById: (id) => apiFetch(`/diagnose/${id}`),
};

// ==============================
// ADMIN APIs
// ==============================
export const adminApi = {
  /** Dashboard thống kê tổng quan */
  getStats: () => apiFetch('/admin/stats'),

  /** Danh sách tất cả users */
  getUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/admin/users?${qs}`);
  },

  /** Danh sách chờ duyệt */
  getPendingUsers: () => apiFetch('/admin/users/pending'),

  /** Phê duyệt tài khoản */
  approveUser: (id) =>
    apiFetch(`/admin/users/${id}/approve`, { method: 'PUT' }),

  /** Khóa / mở khóa tài khoản */
  toggleBlock: (id) =>
    apiFetch(`/admin/users/${id}/block`, { method: 'PUT' }),

  /** Danh mục bệnh cây */
  getDiseases: () => apiFetch('/admin/diseases'),
  createDisease: (data) =>
    apiFetch('/admin/diseases', { method: 'POST', body: JSON.stringify(data) }),
  deleteDisease: (id) =>
    apiFetch(`/admin/diseases/${id}`, { method: 'DELETE' }),

  /** System Prompt */
  getPrompt: () => apiFetch('/admin/prompt'),
  updatePrompt: (content, title) =>
    apiFetch('/admin/prompt', { method: 'PUT', body: JSON.stringify({ content, title }) }),

  /** Audit Logs */
  getLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/admin/logs?${qs}`);
  },
};
