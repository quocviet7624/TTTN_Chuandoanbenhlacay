import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, User, Mail, Lock, Phone, ShieldCheck } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState(''); // Hiện OTP từ backend (dev mode)

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleNextStep = async (e) => {
    e.preventDefault();
    if (!formData.email.includes('@')) { setError('Email không hợp lệ!'); return; }
    if (formData.password.length < 6) { setError('Mật khẩu phải từ 6 ký tự trở lên!'); return; }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();

      if (!response.ok) { setError(data.message); return; }

      // Nếu backend trả về OTP (dev mode) thì hiện lên để test
      if (data.dev_otp) setDevOtp(data.dev_otp);
      setStep(2);
    } catch (err) {
      setError('Không kết nối được server.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp }),
      });
      const data = await response.json();

      if (!response.ok) { setError(data.message); return; }

      alert('Đăng ký thành công! Chờ quản trị viên phê duyệt tài khoản.');
      navigate('/login');
    } catch (err) {
      setError('Không kết nối được server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a1a0f] text-white flex flex-col justify-center items-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0f2314] border border-green-900/40 p-8 rounded-3xl space-y-6 shadow-xl">
        <div className="flex flex-col items-center gap-2">
          <div className="bg-green-500 p-2 rounded-xl text-[#0a1a0f]"><Leaf size={24} /></div>
          <h2 className="text-2xl font-black text-green-400 uppercase tracking-tight">
            {step === 1 ? 'Đăng ký tài khoản' : 'Xác thực OTP Email'}
          </h2>
          <p className="text-xs text-green-200/40 text-center">
            {step === 1 ? 'Tham gia mạng lưới nông nghiệp thông minh bằng AI' : 'Mã kích hoạt 6 số đã được gửi vào email của bạn'}
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl text-center">⚠️ {error}</div>
        )}

        {/* Hiện OTP dev mode để test không cần email */}
        {devOtp && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs p-3 rounded-xl text-center">
            🔑 OTP (dev): <strong className="text-lg tracking-widest">{devOtp}</strong>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-4">
            {[
              { label: 'Họ và tên', name: 'name', type: 'text', icon: User, placeholder: 'Nguyễn Văn A' },
              { label: 'Email liên hệ', name: 'email', type: 'email', icon: Mail, placeholder: 'caytrong@gmail.com' },
              { label: 'Số điện thoại', name: 'phone', type: 'text', icon: Phone, placeholder: '0912345678' },
              { label: 'Mật khẩu bảo mật', name: 'password', type: 'password', icon: Lock, placeholder: '••••••••' },
            ].map(({ label, name, type, icon: Icon, placeholder }) => (
              <div key={name}>
                <label className="text-[11px] text-green-400 font-bold uppercase tracking-wider block mb-1">{label}</label>
                <div className="relative">
                  <Icon className="absolute left-4 top-3.5 text-green-700" size={16} />
                  <input type={type} name={name} required value={formData[name]} onChange={handleInputChange}
                    placeholder={placeholder}
                    className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-green-500" />
                </div>
              </div>
            ))}
            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] font-black rounded-xl text-sm hover:brightness-110 transition-all disabled:opacity-60">
              {loading ? 'Đang xử lý...' : 'Tiếp tục gửi mã OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="text-[11px] text-green-400 font-bold uppercase tracking-wider block mb-1 text-center">Nhập mã 6 số</label>
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-3.5 text-green-700" size={18} />
                <input type="text" maxLength="6" required value={otp} onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl pl-11 pr-4 py-3 text-center text-lg tracking-widest font-bold focus:outline-none focus:border-green-500" />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-green-500 text-[#0a1a0f] font-black rounded-xl text-sm hover:bg-green-400 transition-all disabled:opacity-60">
              {loading ? 'Đang xác thực...' : 'Xác nhận & Tạo tài khoản'}
            </button>
            <button type="button" onClick={() => setStep(1)} className="w-full text-xs text-center text-green-400/60 hover:underline">
              Quay lại chỉnh sửa thông tin
            </button>
          </form>
        )}

        <p className="text-xs text-center text-green-200/30">
          Đã có tài khoản?{' '}
          <span onClick={() => navigate('/login')} className="text-green-400 cursor-pointer hover:underline font-bold">Đăng nhập</span>
        </p>
      </div>
    </div>
  );
}