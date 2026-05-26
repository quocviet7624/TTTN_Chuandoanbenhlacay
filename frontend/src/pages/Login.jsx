import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Mail, Lock } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('jwt_token');
    const role = localStorage.getItem('user_role');
    if (token && role) {
      if (role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Đăng nhập thất bại');
        return;
      }

      // Lưu token và thông tin user
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_role', data.user.role);
      localStorage.setItem('user_info', JSON.stringify(data.user));

      if (data.user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');

    } catch (err) {
      setError('Không kết nối được server. Kiểm tra backend đang chạy chưa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a1a0f] text-white flex flex-col justify-center items-center p-6 font-sans">
      <div className="w-full max-w-sm bg-[#0f2314] border border-green-900/40 p-8 rounded-3xl space-y-6 shadow-xl">
        <div className="flex flex-col items-center gap-2">
          <div className="bg-green-500 p-2 rounded-xl text-[#0a1a0f]"><Leaf size={24} /></div>
          <h2 className="text-2xl font-black text-green-400 tracking-tight uppercase">Smart Agri AI</h2>
          <p className="text-xs text-green-200/40 text-center">Hệ thống nhận diện bệnh lá cây qua ảnh</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl text-center leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-[11px] text-green-400 font-bold uppercase tracking-wider block mb-1">Địa chỉ Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 text-green-700" size={16} />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com hoặc user@gmail.com"
                className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-green-500" />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-green-400 font-bold uppercase tracking-wider block mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 text-green-700" size={16} />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="123456"
                className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-green-500" />
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] font-black rounded-xl text-sm hover:brightness-110 transition-all shadow-lg shadow-green-500/10 disabled:opacity-60">
            {loading ? 'Đang đăng nhập...' : 'Đăng Nhập Hệ Thống'}
          </button>
        </form>

        <p className="text-xs text-center text-green-200/30">
          Chưa có tài khoản nông hộ?{' '}
          <span onClick={() => navigate('/register')} className="text-green-400 cursor-pointer hover:underline font-bold">Đăng ký ngay</span>
        </p>
      </div>
    </div>
  );
}