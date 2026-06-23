import React, { useState, useEffect, useRef } from 'react';
import { Upload, Search, History, LogOut, Leaf, AlertTriangle, RefreshCw,
         Download, Share2, KeyRound, Save, Bell, Camera, X, Zap, Sparkles } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('jwt_token');
const getUserInfo = () => { try { return JSON.parse(localStorage.getItem('user_info') || '{}'); } catch { return {}; } };

// ==========================================
// ĐÃ SỬA: CHUẨN HÓA HÀM FETCH KHÔNG BỊ ĐÈ TOKEN
// ==========================================
const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();
  
  // Khởi tạo headers mặc định luôn nhận JSON sạch
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  // Đính kèm Token riêng biệt để tránh bị đè bởi các options truyền vào
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: headers,
  });

  const data = await res.json();

  if (res.status === 401) { 
    localStorage.clear(); 
    window.location.href = '/login'; 
    throw new Error(data.message || 'Phiên làm việc hết hạn.'); 
  }
  if (!res.ok) throw new Error(data.message || 'Lỗi không xác định');
  return data;
};

const TABS = [
  { key: 'diagnose', label: 'Chẩn đoán AI', color: '#34d399' },
  { key: 'history',  label: 'Lịch sử',         color: '#38bdf8' },
  { key: 'profile',  label: 'Hồ sơ',          color: '#a78bfa' },
  { key: 'security', label: 'Bảo mật',        color: '#fb923c' },
];

export default function Dashboard() {
  const [subTab, setSubTab] = useState('diagnose');
  const [phase, setPhase]   = useState('upload');
  const [previewUrl, setPreviewUrl]   = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult]   = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [profileData, setProfileData] = useState({});
  const [profileMsg, setProfileMsg]   = useState('');
  const [pwData, setPwData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg]   = useState({ text: '', ok: true });
  const [analyzing, setAnalyzing] = useState(false);
  const fileInputRef   = useRef(null);
  const cameraInputRef = useRef(null);
  const userInfo = getUserInfo();

  useEffect(() => {
    if (subTab === 'history') loadHistory();
    if (subTab === 'profile') loadProfile();
  }, [subTab, filterDate]);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const params = filterDate ? `?date=${filterDate}` : '';
      const data = await apiFetch(`/diagnose/history${params}`);
      setHistoryList(data.data || []);
    } catch (e) { console.error(e); }
    finally { setHistoryLoading(false); }
  };

  const loadProfile = async () => {
    try { 
      const data = await apiFetch('/user/profile'); 
      setProfileData(data.data || {}); 
    } catch (e) { 
      console.error(e); 
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    setSelectedFile(file); setPreviewUrl(URL.createObjectURL(file));
    setPhase('upload'); setResult(null); setErrorMsg('');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true); setPhase('loading'); setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      const res = await fetch(`${API_URL}/diagnose`, {
        method: 'POST',
        headers: { ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Lỗi phân tích');
      setResult(data.data); setPhase('result');
    } catch (err) { setErrorMsg(err.message || 'Không thể phân tích ảnh.'); setPhase('upload'); }
    finally { setAnalyzing(false); }
  };

  const resetUpload = () => { setPhase('upload'); setSelectedFile(null); setPreviewUrl(null); setResult(null); setErrorMsg(''); };

  // ==========================================
  // ĐÃ SỬA: ĐỒNG BỘ LOCALSTORAGE SAU KHI LƯU
  // ==========================================
  const handleSaveProfile = async () => {
    try {
      setErrorMsg('');
      const res = await apiFetch('/user/profile', { 
        method: 'PUT', 
        body: JSON.stringify({ 
          name: profileData.name, 
          phone: profileData.phone, 
          farm_name: profileData.farm_name, 
          farm_location: profileData.farm_location 
        }) 
      });

      setProfileMsg('✅ Cập nhật hồ sơ thành công!');
      
      // Ghi đè cục data mới trả về vào LocalStorage để đồng bộ Navbar
      localStorage.setItem('user_info', JSON.stringify(res.data));
      setProfileData(res.data);

      setTimeout(() => setProfileMsg(''), 3000);
    } catch (e) { 
      setProfileMsg('❌ ' + e.message); 
    }
  };

  const handleChangePassword = async () => {
    if (pwData.newPassword !== pwData.confirmPassword) { setPwMsg({ text: '❌ Mật khẩu mới không khớp.', ok: false }); return; }
    if (pwData.newPassword.length < 6) { setPwMsg({ text: '❌ Mật khẩu mới phải có ít nhất 6 ký tự.', ok: false }); return; }
    try {
      await apiFetch('/user/change-password', { method: 'PUT', body: JSON.stringify({ currentPassword: pwData.currentPassword, newPassword: pwData.newPassword }) });
      setPwMsg({ text: '✅ Đổi mật khẩu thành công!', ok: true });
      setPwData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPwMsg({ text: '', ok: true }), 3000);
    } catch (e) { setPwMsg({ text: '❌ ' + e.message, ok: false }); }
  };

  const severityInfo = (s) => {
    if (s === 'Nghiêm trọng') return { color: '#f87171', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.25)' };
    if (s === 'Trung bình')   return { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)' };
    return { color: '#34d399', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.25)' };
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0d1b2a 0%, #0f2318 40%, #1a0f2e 100%)', color: 'white', fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; }
        .dash-input {
          width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(129,140,248,0.15);
          border-radius: 12px; padding: 12px 14px; font-size: 13px; color: white;
          outline: none; transition: border-color 0.2s; font-family: Inter, sans-serif;
        }
        .dash-input::placeholder { color: rgba(196,229,213,0.2); }
        .dash-input:focus { border-color: rgba(99,102,241,0.5); }
        .dash-input:disabled { opacity: 0.4; }
      `}</style>

      {/* Blobs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '10%', right: '-5%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)' }}/>
        <div style={{ position: 'absolute', bottom: '10%', left: '-5%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.06) 0%, transparent 70%)' }}/>
      </div>

      {/* NAV */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, backdropFilter: 'blur(20px)', background: 'rgba(13,27,42,0.85)', borderBottom: '1px solid rgba(129,140,248,0.1)', padding: '0 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '60px' }}>
        <div onClick={() => { setSubTab('diagnose'); resetUpload(); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
          <div style={{ background: 'linear-gradient(135deg, #34d399, #6366f1)', padding: '7px', borderRadius: '10px', display: 'flex' }}>
            <Leaf size={18} color="#0d1b2a" />
          </div>
          <span style={{ fontWeight: 900, fontSize: '17px', background: 'linear-gradient(90deg, #34d399, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Smart Agri</span>
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          {TABS.map(({ key, label, color }) => (
            <button key={key} onClick={() => setSubTab(key)}
              style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer', background: subTab === key ? `${color}18` : 'transparent', color: subTab === key ? color : 'rgba(196,229,213,0.45)', transition: 'all 0.2s', fontFamily: 'Inter, sans-serif', borderBottom: subTab === key ? `2px solid ${color}` : '2px solid transparent' }}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Sửa lại hiển thị lấy trực tiếp từ state profileData mới nhất */}
          <span style={{ fontSize: '12px', color: 'rgba(196,229,213,0.35)' }}>{profileData.name || userInfo.name || userInfo.email}</span>
          <button onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <LogOut size={15} />
          </button>
        </div>
      </nav>

      {/* Alert banner */}
      <div style={{ background: 'linear-gradient(90deg, rgba(251,191,36,0.08), rgba(251,146,60,0.08))', borderBottom: '1px solid rgba(251,191,36,0.15)', color: '#fbbf24', fontSize: '12px', padding: '10px 24px', display: 'flex', alignItems: 'center', gap: '8px', zIndex: 10 }}>
        <Bell size={13} style={{ flexShrink: 0 }} />
        <span>⚠️ Cảnh báo khu vực: Đang xuất hiện dịch rầy nâu trên lúa mùa tại các vùng lân cận!</span>
      </div>

      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '28px 20px', flex: 1, width: '100%', position: 'relative', zIndex: 1 }}>
        {errorMsg && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '16px', padding: '14px 18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px', color: '#f87171', fontSize: '13px' }}>
            <AlertTriangle size={18} />{errorMsg}
          </div>
        )}

        {/* ── DIAGNOSE TAB ── */}
        {subTab === 'diagnose' && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: '100px', padding: '5px 14px', marginBottom: '16px' }}>
                <Sparkles size={12} color="#34d399" />
                <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 700 }}>AI Vision · Groq Powered</span>
              </div>
              <h1 style={{ fontSize: '30px', fontWeight: 900, letterSpacing: '-1px', marginBottom: '8px', background: 'linear-gradient(90deg, #34d399, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Chẩn đoán bệnh lá cây
              </h1>
              <p style={{ color: 'rgba(196,229,213,0.4)', fontSize: '13px' }}>Tải ảnh hoặc chụp trực tiếp để nhận diện bệnh lá cây</p>
            </div>

            <input ref={fileInputRef}   type="file" accept="image/*"          style={{ display: 'none' }} onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleFileSelect} />

            {phase === 'upload' && !previewUrl && (
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '2px dashed rgba(129,140,248,0.2)', borderRadius: '24px', padding: '60px 24px', textAlign: 'center' }}>
                <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, rgba(52,211,153,0.12), rgba(99,102,241,0.12))', border: '1px solid rgba(129,140,248,0.2)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <Upload color="#a5b4fc" size={28} />
                </div>
                <h3 style={{ fontWeight: 800, fontSize: '17px', marginBottom: '20px' }}>Chọn hoặc chụp ảnh lá cây</h3>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  <button onClick={() => fileInputRef.current.click()} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)', color: '#34d399', padding: '11px 22px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    <Upload size={15} /> Chọn từ máy
                  </button>
                  <button onClick={() => cameraInputRef.current.click()} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.25)', color: '#a78bfa', padding: '11px 22px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    <Camera size={15} /> Chụp ảnh
                  </button>
                </div>
                <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.2)', marginTop: '16px' }}>JPG, PNG, WebP — tối đa 5MB</p>
              </div>
            )}

            {phase === 'upload' && previewUrl && (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '24px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ position: 'relative' }}>
                  <img src={previewUrl} alt="Preview" style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', borderRadius: '16px' }} />
                  <button onClick={resetUpload} style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(0,0,0,0.6)', border: 'none', color: 'white', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={14} />
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => fileInputRef.current.click()} style={{ flex: '0 0 auto', padding: '12px 20px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(129,140,248,0.15)', color: '#a5b4fc', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    Đổi ảnh
                  </button>
                  <button onClick={handleAnalyze} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg, #34d399, #6366f1)', color: '#0d1b2a', border: 'none', borderRadius: '12px', fontWeight: 900, fontSize: '14px', cursor: 'pointer', boxShadow: '0 6px 20px rgba(52,211,153,0.2)', fontFamily: 'Inter, sans-serif' }}>
                    <Zap size={16} /> Bắt đầu chẩn đoán
                  </button>
                </div>
              </div>
            )}

            {phase === 'loading' && (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '24px', padding: '60px 24px', textAlign: 'center' }}>
                <div style={{ position: 'relative', width: '56px', height: '56px', margin: '0 auto 20px' }}>
                  <div style={{ width: '56px', height: '56px', border: '3px solid rgba(52,211,153,0.15)', borderTop: '3px solid #34d399', borderRadius: '50%', animation: 'spin 1s linear infinite' }}/>
                  <div style={{ position: 'absolute', inset: '8px', border: '2px solid rgba(99,102,241,0.15)', borderBottom: '2px solid #6366f1', borderRadius: '50%', animation: 'spin 1.5s linear infinite reverse' }}/>
                </div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <h3 style={{ fontWeight: 800, fontSize: '16px', color: '#a5b4fc', marginBottom: '6px' }}>AI đang phân tích ảnh...</h3>
                <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.3)' }}>Đang gọi Groq Vision API</p>
              </div>
            )}

            {phase === 'result' && result && (() => {
              const sev = severityInfo(result.severity_label);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '24px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '20px', borderBottom: '1px solid rgba(129,140,248,0.08)' }}>
                      <div>
                        <span style={{ fontSize: '11px', fontWeight: 700, background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', color: '#34d399', padding: '4px 12px', borderRadius: '100px', display: 'inline-block', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                          {result.plant_type}
                        </span>
                        <h2 style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '-0.5px', margin: '0 0 4px' }}>🌿 {result.disease_name}</h2>
                        {result.scientific_name && <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.35)', fontStyle: 'italic', margin: 0 }}>Tên khoa học: {result.scientific_name}</p>}
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '16px' }}>
                        <span style={{ fontSize: '11px', color: 'rgba(196,229,213,0.4)', display: 'block', marginBottom: '4px' }}>Độ chính xác</span>
                        <span style={{ fontSize: '28px', fontWeight: 900, background: 'linear-gradient(90deg, #34d399, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{result.confidence}%</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '12px' }}>
                      <span style={{ fontSize: '13px', color: 'rgba(196,229,213,0.55)' }}>Mức độ nghiêm trọng</span>
                      <span style={{ fontWeight: 700, fontSize: '12px', padding: '5px 14px', borderRadius: '100px', background: sev.bg, border: `1px solid ${sev.border}`, color: sev.color }}>
                        {result.severity_label}
                      </span>
                    </div>

                    {result.symptoms?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#a5b4fc', marginBottom: '10px' }}>🏷 Triệu chứng</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {result.symptoms.map((s, i) => (
                            <span key={i} style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.15)', color: '#c4b5fd', fontSize: '12px', padding: '6px 14px', borderRadius: '100px' }}>
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {result.treatment?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#34d399', marginBottom: '12px' }}>💊 Hướng dẫn điều trị</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {result.treatment.map((step, i) => {
                            const stepColors = ['#34d399','#a78bfa','#38bdf8','#fb923c','#f472b6'];
                            const c = stepColors[i % stepColors.length];
                            return (
                              <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                <div style={{ width: '24px', height: '24px', borderRadius: '8px', background: `${c}18`, border: `1px solid ${c}35`, color: c, fontSize: '11px', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  {i + 1}
                                </div>
                                <p style={{ fontSize: '13px', color: 'rgba(196,229,213,0.75)', lineHeight: 1.6, margin: 0 }}>{step}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px', paddingTop: '8px', borderTop: '1px solid rgba(129,140,248,0.06)' }}>
                      {[
                        { icon: Download, label: 'Xuất PDF', onClick: () => alert('Tính năng đang phát triển.'), color: '#a5b4fc' },
                        { icon: Share2, label: 'Chia sẻ', onClick: () => { navigator.clipboard.writeText(window.location.href); alert('Đã sao chép!'); }, color: '#34d399' },
                      ].map(({ icon: Icon, label, onClick, color }) => (
                        <button key={label} onClick={onClick} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: `${color}0a`, border: `1px solid ${color}20`, color, padding: '10px', borderRadius: '10px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif', transition: 'background 0.2s' }}>
                          <button style={{ background: 'none', border: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '6px', font: 'inherit', cursor: 'pointer' }}><Icon size={14} /> {label}</button>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button onClick={resetUpload} style={{ width: '100%', padding: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '14px', color: '#a5b4fc', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontFamily: 'Inter, sans-serif', transition: 'background 0.2s' }}>
                    <RefreshCw size={15} /> Chẩn đoán lá cây khác
                  </button>
                </div>
              );
            })()}
          </>
        )}

        {/* ── HISTORY TAB ── */}
        {subTab === 'history' && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(56,189,248,0.12)', borderRadius: '20px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontWeight: 800, fontSize: '14px', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Lịch sử chẩn đoán</h3>
              <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)}
                style={{ background: 'rgba(56,189,248,0.06)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '10px', padding: '7px 12px', fontSize: '12px', color: '#7dd3fc', outline: 'none', fontFamily: 'Inter, sans-serif' }} />
            </div>

            {historyLoading ? (
              <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(196,229,213,0.3)', fontSize: '13px' }}>Đang tải...</div>
            ) : historyList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(196,229,213,0.25)', fontSize: '13px' }}>Chưa có lịch sử chẩn đoán.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {historyList.map(item => {
                  const sev = severityInfo(item.severity_label);
                  return (
                    <div key={item.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(56,189,248,0.08)', borderRadius: '14px', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {item.image_url && <img src={`http://localhost:5000${item.image_url}`} alt="" style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', border: '1px solid rgba(56,189,248,0.15)' }} />}
                        <div>
                          <h4 style={{ fontWeight: 700, fontSize: '13px', margin: '0 0 3px' }}>{item.plant_type} — {item.disease_name}</h4>
                          <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.35)', margin: 0 }}>
                            {new Date(item.created_at).toLocaleDateString('vi-VN')} · Độ chính xác: {item.confidence}%
                          </p>
                        </div>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 700, padding: '4px 12px', borderRadius: '100px', background: sev.bg, border: `1px solid ${sev.border}`, color: sev.color, flexShrink: 0 }}>
                        {item.severity_label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {subTab === 'profile' && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(167,139,250,0.12)', borderRadius: '20px', padding: '28px' }}>
            <h3 style={{ fontWeight: 800, fontSize: '14px', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '24px' }}>Thông tin nông hộ</h3>

            {profileMsg && (
              <div style={{ background: profileMsg.startsWith('✅') ? 'rgba(52,211,153,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${profileMsg.startsWith('✅') ? 'rgba(52,211,153,0.2)' : 'rgba(239,68,68,0.2)'}`, color: profileMsg.startsWith('✅') ? '#34d399' : '#f87171', fontSize: '12px', padding: '10px 14px', borderRadius: '10px', marginBottom: '20px' }}>
                {profileMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              {[
                { label: 'Họ và tên', key: 'name', color: '#34d399' },
                { label: 'Email', key: 'email', disabled: true, color: '#6b7280' },
                { label: 'Số điện thoại', key: 'phone', color: '#38bdf8' },
                { label: 'Tên nông hộ / trang trại', key: 'farm_name', color: '#fb923c' },
              ].map(({ label, key, disabled, color }) => (
                <div key={key}>
                  <label style={{ fontSize: '11px', color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '7px' }}>{label}</label>
                  <input type="text" disabled={disabled} value={profileData[key] || ''} onChange={(e) => setProfileData({ ...profileData, [key]: e.target.value })} className="dash-input" />
                </div>
              ))}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '11px', color: '#f472b6', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '7px' }}>Địa chỉ vùng canh tác</label>
                <input type="text" value={profileData.farm_location || ''} onChange={(e) => setProfileData({ ...profileData, farm_location: e.target.value })} className="dash-input" />
              </div>
            </div>

            <button onClick={handleSaveProfile} style={{ marginTop: '20px', display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #a78bfa, #6366f1)', color: '#0d1b2a', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: 900, fontSize: '13px', cursor: 'pointer', boxShadow: '0 6px 20px rgba(99,102,241,0.25)', fontFamily: 'Inter, sans-serif' }}>
              <Save size={15} /> Lưu thay đổi
            </button>
          </div>
        )}

        {/* ── SECURITY TAB ── */}
        {subTab === 'security' && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(251,146,60,0.12)', borderRadius: '20px', padding: '28px', maxWidth: '420px', margin: '0 auto' }}>
            <h3 style={{ fontWeight: 800, fontSize: '14px', color: '#fb923c', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <KeyRound size={16} /> Đổi mật khẩu
            </h3>

            {pwMsg.text && (
              <div style={{ background: pwMsg.ok ? 'rgba(52,211,153,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${pwMsg.ok ? 'rgba(52,211,153,0.2)' : 'rgba(239,68,68,0.2)'}`, color: pwMsg.ok ? '#34d399' : '#f87171', fontSize: '12px', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px' }}>
                {pwMsg.text}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                { placeholder: 'Mật khẩu hiện tại', key: 'currentPassword', color: '#fb923c' },
                { placeholder: 'Mật khẩu mới (ít nhất 6 ký tự)', key: 'newPassword', color: '#f472b6' },
                { placeholder: 'Nhập lại mật khẩu mới', key: 'confirmPassword', color: '#fbbf24' },
              ].map(({ placeholder, key, color }) => (
                <div key={key}>
                  <div style={{ position: 'relative' }}>
                    <input type="password" placeholder={placeholder} value={pwData[key]} onChange={(e) => setPwData({ ...pwData, [key]: e.target.value })} className="dash-input" style={{ borderColor: `${color}20` }} />
                  </div>
                </div>
              ))}

              <button onClick={handleChangePassword} style={{ padding: '14px', background: 'linear-gradient(135deg, #fb923c, #f472b6)', color: '#0d1b2a', border: 'none', borderRadius: '12px', fontWeight: 900, fontSize: '14px', cursor: 'pointer', boxShadow: '0 6px 20px rgba(251,146,60,0.2)', fontFamily: 'Inter, sans-serif', marginTop: '4px' }}>
                Xác nhận đổi mật khẩu
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}