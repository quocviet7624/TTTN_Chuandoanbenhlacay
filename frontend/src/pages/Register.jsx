import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, User, Mail, Lock, Phone, CheckCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formData.email.includes('@')) { setError('Email không hợp lệ!'); return; }
    if (formData.password.length < 6)  { setError('Mật khẩu phải từ 6 ký tự!'); return; }

    setLoading(true);
    setError('');
    try {
      const res  = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message); return; }
      setDone(true);
    } catch {
      setError('Không kết nối được server. Kiểm tra backend đang chạy chưa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a1a0f] text-white flex flex-col justify-center items-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0f2314] border border-green-900/40 p-8 rounded-3xl space-y-6 shadow-xl">

        {/* Header */}
        <div className="flex flex-col items-center gap-2">
          <div className="bg-green-500 p-2 rounded-xl text-[#0a1a0f]"><Leaf size={24} /></div>
          <h2 className="text-2xl font-black text-green-400 uppercase tracking-tight">Đăng ký tài khoản</h2>
          <p className="text-xs text-green-200/40 text-center">Tham gia mạng lưới nông nghiệp thông minh</p>
        </div>

        {/* Lỗi */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl text-center">
            ⚠️ {error}
          </div>
        )}

        {/* Thành công */}
        {done ? (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <div className="bg-green-500/10 w-16 h-16 rounded-full flex items-center justify-center">
                <CheckCircle className="text-green-400" size={36} />
              </div>
            </div>
            <h3 className="text-lg font-black text-green-400">Đăng ký thành công!</h3>
            <p className="text-sm text-green-200/60 leading-relaxed">
              Tài khoản của bạn đang chờ quản trị viên phê duyệt.<br />
              Bạn sẽ có thể đăng nhập sau khi được duyệt.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] font-black rounded-xl text-sm hover:brightness-110 transition-all"
            >
              Về trang đăng nhập
            </button>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {[
              { label: 'Họ và tên',        name: 'name',     type: 'text',     icon: User,  placeholder: 'Nguyễn Văn A' },
              { label: 'Email liên hệ',     name: 'email',    type: 'email',    icon: Mail,  placeholder: 'caytrong@gmail.com' },
              { label: 'Số điện thoại',     name: 'phone',    type: 'text',     icon: Phone, placeholder: '0912345678' },
              { label: 'Mật khẩu bảo mật', name: 'password', type: 'password', icon: Lock,  placeholder: '••••••••' },
            ].map(({ label, name, type, icon: Icon, placeholder }) => (
              <div key={name}>
                <label className="text-[11px] text-green-400 font-bold uppercase tracking-wider block mb-1">{label}</label>
                <div className="relative">
                  <Icon className="absolute left-4 top-3.5 text-green-700" size={16} />
                  <input
                    type={type} name={name} required
                    value={formData[name]} onChange={handleInputChange}
                    placeholder={placeholder}
                    className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>
            ))}

            <button
              type="submit" disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] font-black rounded-xl text-sm hover:brightness-110 transition-all disabled:opacity-60"
            >
              {loading ? 'Đang xử lý...' : 'Đăng ký tài khoản →'}
            </button>
          </form>
        )}

        {!done && (
          <p className="text-xs text-center text-green-200/30">
            Đã có tài khoản?{' '}
            <span onClick={() => navigate('/login')} className="text-green-400 cursor-pointer hover:underline font-bold">
              Đăng nhập
            </span>
          </p>
        )}
      </div>
    </div>
  );
}