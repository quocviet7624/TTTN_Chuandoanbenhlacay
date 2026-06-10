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

  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); setError(''); };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formData.email.includes('@')) { setError('Email không hợp lệ!'); return; }
    if (formData.password.length < 6)  { setError('Mật khẩu phải từ 6 ký tự!'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message); return; }
      setDone(true);
    } catch { setError('Không kết nối được server. Kiểm tra backend đang chạy chưa.'); }
    finally { setLoading(false); }
  };

  const fields = [
    { label: 'Họ và tên',        name: 'name',     type: 'text',     icon: User,  placeholder: 'Nguyễn Văn A',      color: '#34d399' },
    { label: 'Email liên hệ',    name: 'email',    type: 'email',    icon: Mail,  placeholder: 'caytrong@gmail.com', color: '#a78bfa' },
    { label: 'Số điện thoại',    name: 'phone',    type: 'text',     icon: Phone, placeholder: '0912345678',         color: '#38bdf8' },
    { label: 'Mật khẩu bảo mật',name: 'password', type: 'password', icon: Lock,  placeholder: '••••••••',            color: '#fb923c' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'Inter, sans-serif', background: 'linear-gradient(135deg, #0d1b2a 0%, #0f2318 40%, #1a0f2e 100%)' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; }
        .reg-input {
          width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(129,140,248,0.15);
          border-radius: 14px; padding: 13px 14px 13px 44px; font-size: 14px; color: white;
          outline: none; transition: border-color 0.2s, background 0.2s; font-family: Inter, sans-serif;
        }
        .reg-input::placeholder { color: rgba(196,229,213,0.2); }
        .reg-input:focus { border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.04); }
      `}</style>

      {/* Blobs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', right: '-5%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,0.07) 0%, transparent 70%)' }}/>
        <div style={{ position: 'absolute', bottom: '-15%', left: '-5%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.07) 0%, transparent 70%)' }}/>
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '440px' }}>
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(24px)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '28px', padding: '40px 36px', boxShadow: '0 40px 80px rgba(0,0,0,0.4)' }}>

          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ display: 'inline-flex', padding: '12px', background: 'linear-gradient(135deg, #34d399, #a78bfa)', borderRadius: '16px', marginBottom: '16px' }}>
              <Leaf size={26} color="#0d1b2a" />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '-0.5px', background: 'linear-gradient(90deg, #34d399, #a5b4fc, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: '0 0 6px' }}>
              Đăng ký tài khoản
            </h2>
            <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.35)', margin: 0 }}>Tham gia mạng lưới nông nghiệp thông minh</p>
          </div>

          {/* Error */}
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5', fontSize: '12px', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', textAlign: 'center' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Success */}
          {done ? (
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, rgba(52,211,153,0.15), rgba(99,102,241,0.15))', border: '2px solid rgba(52,211,153,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle size={36} color="#34d399" />
              </div>
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#34d399', margin: '0 0 8px' }}>Đăng ký thành công!</h3>
                <p style={{ fontSize: '13px', color: 'rgba(196,229,213,0.5)', lineHeight: 1.6, margin: 0 }}>
                  Tài khoản đang chờ quản trị viên phê duyệt.<br/>Bạn sẽ đăng nhập được sau khi được duyệt.
                </p>
              </div>
              <button onClick={() => navigate('/login')} style={{ width: '100%', padding: '14px', border: 'none', borderRadius: '14px', cursor: 'pointer', fontSize: '14px', fontWeight: 900, color: '#0d1b2a', background: 'linear-gradient(135deg, #34d399, #6366f1)', boxShadow: '0 8px 24px rgba(52,211,153,0.2)', fontFamily: 'Inter, sans-serif' }}>
                Về trang đăng nhập
              </button>
            </div>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {fields.map(({ label, name, type, icon: Icon, placeholder, color }) => (
                <div key={name}>
                  <label style={{ fontSize: '11px', color: color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: '7px' }}>{label}</label>
                  <div style={{ position: 'relative' }}>
                    <Icon style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color }} size={16} />
                    <input type={type} name={name} required value={formData[name]} onChange={handleInputChange} placeholder={placeholder} className="reg-input" />
                  </div>
                </div>
              ))}

              <button type="submit" disabled={loading} style={{ marginTop: '6px', padding: '14px', border: 'none', borderRadius: '14px', cursor: 'pointer', fontSize: '14px', fontWeight: 900, color: '#0d1b2a', background: 'linear-gradient(135deg, #34d399, #6366f1)', boxShadow: '0 8px 24px rgba(52,211,153,0.2)', opacity: loading ? 0.5 : 1, fontFamily: 'Inter, sans-serif', transition: 'opacity 0.2s' }}>
                {loading ? 'Đang xử lý...' : 'Đăng ký tài khoản →'}
              </button>
            </form>
          )}

          {!done && (
            <p style={{ fontSize: '12px', textAlign: 'center', color: 'rgba(196,229,213,0.3)', marginTop: '24px', marginBottom: 0 }}>
              Đã có tài khoản?{' '}
              <span onClick={() => navigate('/login')} style={{ color: '#a5b4fc', cursor: 'pointer', fontWeight: 700 }}>Đăng nhập</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}