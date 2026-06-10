import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Mail, Lock, Sparkles } from 'lucide-react';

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
      if (!response.ok) { setError(data.message || 'Đăng nhập thất bại'); return; }
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_role', data.user.role);
      localStorage.setItem('user_info', JSON.stringify(data.user));
      if (data.user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    } catch {
      setError('Không kết nối được server. Kiểm tra backend đang chạy chưa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'Inter, sans-serif', background: 'linear-gradient(135deg, #0d1b2a 0%, #0f2318 40%, #1a0f2e 100%)' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; }
        .input-field {
          width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(129,140,248,0.2);
          border-radius: 14px; padding: 14px 14px 14px 44px; font-size: 14px; color: white;
          outline: none; transition: border-color 0.2s; font-family: Inter, sans-serif;
        }
        .input-field::placeholder { color: rgba(196,229,213,0.25); }
        .input-field:focus { border-color: rgba(99,102,241,0.6); background: rgba(99,102,241,0.05); }
        .btn-submit {
          width: 100%; padding: 15px; border: none; border-radius: 14px; cursor: pointer;
          font-size: 14px; font-weight: 900; color: #0d1b2a;
          background: linear-gradient(135deg, #34d399, #6366f1);
          box-shadow: 0 8px 30px rgba(99,102,241,0.3);
          transition: opacity 0.2s, transform 0.1s; font-family: Inter, sans-serif;
        }
        .btn-submit:hover:not(:disabled) { opacity: 0.92; transform: translateY(-1px); }
        .btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      {/* Ambient blobs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.07) 0%, transparent 70%)' }}/>
        <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.09) 0%, transparent 70%)' }}/>
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '400px' }}>
        {/* Card */}
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(24px)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '28px', padding: '40px 36px', boxShadow: '0 40px 80px rgba(0,0,0,0.4)' }}>

          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ display: 'inline-flex', padding: '12px', background: 'linear-gradient(135deg, #34d399, #6366f1)', borderRadius: '16px', marginBottom: '16px' }}>
              <Leaf size={26} color="#0d1b2a" />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '-0.5px', background: 'linear-gradient(90deg, #34d399, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: '0 0 6px' }}>
              Smart Agri AI
            </h2>
            <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.35)', margin: 0 }}>Hệ thống nhận diện bệnh lá cây qua ảnh</p>
          </div>

          {/* Error */}
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5', fontSize: '12px', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', textAlign: 'center', lineHeight: 1.5 }}>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '11px', color: '#a5b4fc', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: '8px' }}>Địa chỉ Email</label>
              <div style={{ position: 'relative' }}>
                <Mail style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#6366f1' }} size={16} />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@gmail.com" className="input-field" />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '11px', color: '#a5b4fc', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: '8px' }}>Mật khẩu</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#6366f1' }} size={16} />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-submit" style={{ marginTop: '4px' }}>
              {loading ? 'Đang đăng nhập...' : 'Đăng Nhập Hệ Thống'}
            </button>
          </form>

          <p style={{ fontSize: '12px', textAlign: 'center', color: 'rgba(196,229,213,0.3)', marginTop: '24px', marginBottom: 0 }}>
            Chưa có tài khoản?{' '}
            <span onClick={() => navigate('/register')} style={{ color: '#a5b4fc', cursor: 'pointer', fontWeight: 700 }}>Đăng ký ngay</span>
          </p>
        </div>

        {/* Tagline below card */}
        <p style={{ textAlign: 'center', fontSize: '11px', color: 'rgba(196,229,213,0.2)', marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          <Sparkles size={11} /> Bảo mật bởi JWT · Mã hóa đầu cuối
        </p>
      </div>
    </div>
  );
}