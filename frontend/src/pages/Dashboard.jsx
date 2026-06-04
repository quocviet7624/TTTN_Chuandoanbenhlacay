// frontend/src/pages/Dashboard.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Upload, Search, History, LogOut, Leaf, AlertTriangle, CheckCircle, RefreshCw,
         User, Download, Share2, KeyRound, Save, Bell, Camera, X, ChevronRight } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('jwt_token');
const getUserInfo = () => {
  try { return JSON.parse(localStorage.getItem('user_info') || '{}'); } catch { return {}; }
};

const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  });
  const data = await res.json();
  if (res.status === 401) { localStorage.clear(); window.location.href = '/login'; throw new Error(data.message); }
  if (!res.ok) throw new Error(data.message || 'Lỗi không xác định');
  return data;
};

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
  const fileInputRef = useRef(null);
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
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadProfile = async () => {
    try {
      const data = await apiFetch('/user/profile');
      setProfileData(data.data || {});
    } catch (e) { console.error(e); }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setPhase('upload');
    setResult(null);
    setErrorMsg('');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setPhase('loading');
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      const token = getToken();

      const res = await fetch(`${API_URL}/diagnose`, {
        method: 'POST',
        headers: { ...(token && { Authorization: `Bearer ${token}` }) },
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Lỗi phân tích');
      setResult(data.data);
      setPhase('result');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Không thể phân tích ảnh. Vui lòng thử lại.');
      setPhase('upload');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetUpload = () => {
    setPhase('upload');
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setErrorMsg('');
  };

  const handleSaveProfile = async () => {
    try {
      await apiFetch('/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileData.name,
          phone: profileData.phone,
          farm_name: profileData.farm_name,
          farm_location: profileData.farm_location,
        }),
      });
      setProfileMsg('✅ Cập nhật hồ sơ thành công!');
      // Cập nhật localStorage
      const updated = { ...userInfo, name: profileData.name };
      localStorage.setItem('user_info', JSON.stringify(updated));
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (e) {
      setProfileMsg('❌ ' + e.message);
    }
  };

  const handleChangePassword = async () => {
    if (pwData.newPassword !== pwData.confirmPassword) {
      setPwMsg({ text: '❌ Mật khẩu mới không khớp.', ok: false });
      return;
    }
    if (pwData.newPassword.length < 6) {
      setPwMsg({ text: '❌ Mật khẩu mới phải có ít nhất 6 ký tự.', ok: false });
      return;
    }
    try {
      await apiFetch('/user/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwData.currentPassword, newPassword: pwData.newPassword }),
      });
      setPwMsg({ text: '✅ Đổi mật khẩu thành công!', ok: true });
      setPwData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPwMsg({ text: '', ok: true }), 3000);
    } catch (e) {
      setPwMsg({ text: '❌ ' + e.message, ok: false });
    }
  };

  const severityColor = (s) => {
    if (s === 'Nghiêm trọng') return 'bg-red-500/20 text-red-400';
    if (s === 'Trung bình')   return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-green-500/20 text-green-400';
  };

  return (
    <div className="min-h-screen bg-[#0a1a0f] text-white font-sans flex flex-col">
      {/* Top Nav */}
      <nav className="border-b border-green-900/30 bg-[#0f2314] p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setSubTab('diagnose'); resetUpload(); }}>
          <div className="bg-green-500 p-1.5 rounded-lg"><Leaf size={20} className="text-[#0a1a0f]" /></div>
          <span className="font-bold text-xl tracking-tight text-green-400">Smart Agri</span>
        </div>

        <div className="flex gap-6 text-xs font-bold text-green-200/60 uppercase tracking-wider">
          {[
            { key: 'diagnose', label: 'Chẩn đoán AI' },
            { key: 'history',  label: 'Lịch sử' },
            { key: 'profile',  label: 'Hồ sơ' },
            { key: 'security', label: 'Bảo mật' },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setSubTab(key)}
              className={`hover:text-green-400 transition-all ${subTab === key ? 'text-green-400 border-b-2 border-green-400 pb-1' : ''}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-green-200/40">{userInfo.name || userInfo.email}</span>
          <button onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
            className="text-red-400 hover:bg-red-500/10 p-2 rounded-full transition-all">
            <LogOut size={18} />
          </button>
        </div>
      </nav>

      {/* Alert banner */}
      <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-xs px-6 py-2.5 flex items-center gap-2">
        <Bell size={14} className="animate-bounce" />
        <span>Cảnh báo hệ thống: Khu vực lân cận đang xuất hiện dịch rầy nâu trên lúa mùa!</span>
      </div>

      <main className="max-w-3xl mx-auto p-6 flex-1 w-full">
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-6 flex items-center gap-3 text-red-400 text-sm">
            <AlertTriangle size={20} /> <span>{errorMsg}</span>
          </div>
        )}

        {/* ── TAB: CHẨN ĐOÁN ── */}
        {subTab === 'diagnose' && (
          <>
            <header className="text-center my-6">
              <h1 className="text-3xl font-extrabold mb-2 bg-gradient-to-r from-green-400 to-emerald-200 bg-clip-text text-transparent">
                Bác Sĩ Cây Trồng AI
              </h1>
              <p className="text-green-200/50 text-sm">Tải ảnh hoặc chụp trực tiếp để nhận diện bệnh lá cây.</p>
            </header>

            {/* Hidden file inputs */}
            <input ref={fileInputRef}   type="file"   accept="image/*"          className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file"   accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            {phase === 'upload' && (
              <div className="space-y-4">
                {!previewUrl ? (
                  <div className="bg-[#0f2314] border-2 border-dashed border-green-800/40 rounded-3xl p-12 text-center">
                    <div className="bg-green-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Upload className="text-green-400" size={28} />
                    </div>
                    <h3 className="text-lg font-bold mb-4">Chọn hoặc chụp ảnh lá cây</h3>
                    <div className="flex gap-3 justify-center">
                      <button onClick={() => fileInputRef.current.click()}
                        className="flex items-center gap-2 bg-green-600/20 border border-green-600/40 text-green-400 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-green-600/30 transition-all">
                        <Upload size={16} /> Chọn từ máy
                      </button>
                      <button onClick={() => cameraInputRef.current.click()}
                        className="flex items-center gap-2 bg-emerald-600/20 border border-emerald-600/40 text-emerald-400 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-600/30 transition-all">
                        <Camera size={16} /> Chụp ảnh
                      </button>
                    </div>
                    <p className="text-xs text-green-200/30 mt-3">JPG, PNG, WebP — tối đa 5MB</p>
                  </div>
                ) : (
                  <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl overflow-hidden p-4 space-y-4">
                    <div className="relative">
                      <img src={previewUrl} alt="Preview" className="w-full max-h-72 object-cover rounded-2xl" />
                      <button onClick={resetUpload}
                        className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full hover:bg-black/80">
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => fileInputRef.current.click()}
                        className="w-1/3 py-3 border border-green-800 text-green-400 rounded-xl font-bold text-sm hover:bg-green-950/30 transition-all">
                        Đổi ảnh
                      </button>
                      <button onClick={handleAnalyze}
                        className="w-2/3 py-3 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] rounded-xl font-bold text-sm shadow-lg shadow-green-500/20 hover:brightness-110 transition-all flex items-center justify-center gap-2">
                        <Search size={18} /> Bắt đầu chẩn đoán
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {phase === 'loading' && (
              <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl p-12 text-center space-y-4">
                <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <h3 className="text-lg font-bold text-green-400">Trí tuệ nhân tạo đang phân tích...</h3>
                <p className="text-xs text-green-200/40">Đang gửi ảnh lên server và gọi Groq Vision API</p>
              </div>
            )}

            {phase === 'result' && result && (
              <div className="space-y-6">
                <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-start border-b border-green-900/30 pb-4">
                    <div>
                      <span className="text-xs font-bold text-green-400 bg-green-500/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {result.plant_type}
                      </span>
                      <h2 className="text-2xl font-black text-white mt-2">🌿 {result.disease_name}</h2>
                      {result.scientific_name && (
                        <p className="text-xs text-green-300/50 italic mt-0.5">Tên khoa học: {result.scientific_name}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-green-200/40 block">Độ chính xác</span>
                      <span className="text-2xl font-black text-emerald-400">{result.confidence}%</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-sm bg-white/5 p-3 rounded-xl">
                    <span className="text-green-200/60">Mức độ nghiêm trọng:</span>
                    <span className={`font-bold px-3 py-1 rounded-full text-xs ${severityColor(result.severity_label)}`}>
                      {result.severity_label}
                    </span>
                  </div>

                  {result.symptoms?.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-green-400">🏷 Triệu chứng</h4>
                      <div className="flex flex-wrap gap-2">
                        {result.symptoms.map((s, i) => (
                          <span key={i} className="bg-green-900/20 border border-green-800/30 text-green-200 text-xs px-3 py-1.5 rounded-xl">
                            • {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.treatment?.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-green-400">💊 Hướng dẫn điều trị</h4>
                      <div className="space-y-2.5">
                        {result.treatment.map((step, i) => (
                          <div key={i} className="flex gap-3 text-sm leading-relaxed items-start">
                            <div className="bg-gradient-to-br from-green-600 to-emerald-500 text-[#0a1a0f] text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </div>
                            <p className="text-green-100/80">{step}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-green-900/10">
                    <button onClick={() => alert('Tính năng xuất PDF đang phát triển.')}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-xs py-2 rounded-lg flex items-center justify-center gap-1">
                      <Download size={14} /> Xuất PDF
                    </button>
                    <button onClick={() => { navigator.clipboard.writeText(window.location.href); alert('Đã sao chép đường dẫn!'); }}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-xs py-2 rounded-lg flex items-center justify-center gap-1">
                      <Share2 size={14} /> Chia sẻ
                    </button>
                  </div>
                </div>

                <button onClick={resetUpload}
                  className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 transition-all rounded-xl font-bold text-sm flex items-center justify-center gap-2 text-green-400">
                  <RefreshCw size={16} /> Chẩn đoán lá cây khác
                </button>
              </div>
            )}
          </>
        )}

        {/* ── TAB: LỊCH SỬ ── */}
        {subTab === 'history' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider">Lịch sử chẩn đoán</h3>
              <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)}
                className="bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-1.5 text-xs text-green-300 focus:outline-none" />
            </div>

            {historyLoading ? (
              <div className="text-center py-8 text-green-400/50 text-sm">Đang tải...</div>
            ) : historyList.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm">Chưa có lịch sử chẩn đoán.</div>
            ) : (
              <div className="space-y-2">
                {historyList.map(item => (
                  <div key={item.id} className="bg-black/20 p-4 rounded-xl flex justify-between items-center border border-green-950/40">
                    <div className="flex items-center gap-3">
                      {item.image_url && (
                        <img src={`http://localhost:5000${item.image_url}`} alt=""
                          className="w-10 h-10 rounded-lg object-cover border border-green-900/30" />
                      )}
                      <div>
                        <h4 className="font-bold text-sm">{item.plant_type} — {item.disease_name}</h4>
                        <p className="text-[11px] text-gray-500">
                          {new Date(item.created_at).toLocaleDateString('vi-VN')} •{' '}
                          Độ chính xác: {item.confidence}%
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-md font-bold ${severityColor(item.severity_label)}`}>
                      {item.severity_label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: HỒ SƠ ── */}
        {subTab === 'profile' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-6">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider">Thông tin nông hộ</h3>

            {profileMsg && (
              <div className={`text-xs p-3 rounded-xl ${profileMsg.startsWith('✅') ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                {profileMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Họ và tên', key: 'name', type: 'text' },
                { label: 'Email', key: 'email', type: 'email', disabled: true },
                { label: 'Số điện thoại', key: 'phone', type: 'text' },
                { label: 'Tên nông hộ / trang trại', key: 'farm_name', type: 'text' },
                { label: 'Địa chỉ vùng canh tác', key: 'farm_location', type: 'text' },
              ].map(({ label, key, type, disabled }) => (
                <div key={key} className={key === 'farm_location' ? 'md:col-span-2' : ''}>
                  <label className="text-[11px] text-gray-400 block mb-1">{label}</label>
                  <input type={type} disabled={disabled} value={profileData[key] || ''}
                    onChange={(e) => setProfileData({ ...profileData, [key]: e.target.value })}
                    className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none focus:border-green-500 disabled:opacity-40" />
                </div>
              ))}
            </div>

            <button onClick={handleSaveProfile}
              className="bg-green-600 px-5 py-2.5 rounded-xl text-black font-bold text-sm flex items-center gap-2 hover:brightness-110 transition-all">
              <Save size={16} /> Lưu thay đổi
            </button>
          </div>
        )}

        {/* ── TAB: BẢO MẬT ── */}
        {subTab === 'security' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-4 max-w-md mx-auto">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider flex items-center gap-1">
              <KeyRound size={16} /> Đổi mật khẩu
            </h3>

            {pwMsg.text && (
              <div className={`text-xs p-3 rounded-xl ${pwMsg.ok ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                {pwMsg.text}
              </div>
            )}

            <div className="space-y-3">
              {[
                { placeholder: 'Mật khẩu hiện tại', key: 'currentPassword' },
                { placeholder: 'Mật khẩu mới (ít nhất 6 ký tự)', key: 'newPassword' },
                { placeholder: 'Nhập lại mật khẩu mới', key: 'confirmPassword' },
              ].map(({ placeholder, key }) => (
                <input key={key} type="password" placeholder={placeholder} value={pwData[key]}
                  onChange={(e) => setPwData({ ...pwData, [key]: e.target.value })}
                  className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none focus:border-green-500" />
              ))}

              <button onClick={handleChangePassword}
                className="w-full bg-green-600 text-black font-bold text-sm py-3 rounded-xl hover:brightness-110 transition-all">
                Xác nhận đổi mật khẩu
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}