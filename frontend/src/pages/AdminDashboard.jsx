import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, Shield, BarChart3, ShieldAlert, Cpu, RefreshCw,
  Trash2, Plus, UserCog, Leaf, Upload, Search, X, CheckCircle,
  AlertTriangle, Microscope, Zap, ChevronRight, Eye, Edit3
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const getToken = () => localStorage.getItem('jwt_token');

const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      ...(!isFormData && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  });
  const data = await res.json();
  if (res.status === 401 || res.status === 403) {
    localStorage.clear(); window.location.href = '/login'; throw new Error(data.message);
  }
  if (!res.ok) throw new Error(data.message || 'Lỗi không xác định');
  return data;
};

const TABS = [
  { key: 'dashboard', label: 'Thống kê',       icon: BarChart3,   color: '#34d399' },
  { key: 'users',     label: 'Người dùng',      icon: UserCog,     color: '#38bdf8' },
  { key: 'diseases',  label: 'Quản lý bệnh lá', icon: Microscope,  color: '#a78bfa' },
  { key: 'prompt',    label: 'Prompt AI',        icon: Cpu,         color: '#fb923c' },
];

// ─── tiny shared components ───────────────────────────────────────────────────
const SBadge = ({ status }) => {
  const MAP = {
    active:           { bg: 'rgba(52,211,153,0.12)',  border: 'rgba(52,211,153,0.25)',  color: '#34d399',  label: 'Hoạt động' },
    blocked:          { bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.25)',   color: '#f87171',  label: 'Bị khóa' },
    pending_approval: { bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.25)',  color: '#fbbf24',  label: 'Chờ duyệt' },
  };
  const s = MAP[status] || { bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.25)', color: '#9ca3af', label: status };
  return <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '100px', background: s.bg, border: `1px solid ${s.border}`, color: s.color }}>{s.label}</span>;
};

const RBadge = ({ role }) => {
  const isAdmin = role === 'admin';
  return <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '100px', background: isAdmin ? 'rgba(239,68,68,0.12)' : 'rgba(56,189,248,0.12)', border: `1px solid ${isAdmin ? 'rgba(239,68,68,0.25)' : 'rgba(56,189,248,0.25)'}`, color: isAdmin ? '#f87171' : '#38bdf8' }}>{isAdmin ? 'Admin' : 'User'}</span>;
};

const SevBadge = ({ label }) => {
  const m = label === 'Nghiêm trọng' ? { bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.25)', color: '#f87171' }
          : label === 'Trung bình'   ? { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)', color: '#fbbf24' }
          : { bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.25)', color: '#34d399' };
  return <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '100px', background: m.bg, border: `1px solid ${m.border}`, color: m.color }}>{label}</span>;
};

// ─── Disease Compare Modal ────────────────────────────────────────────────────
function DiseaseCompareModal({ disease, onClose }) {
  const fileRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [phase, setPhase] = useState('upload'); // upload | loading | result
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f || !f.type.startsWith('image/')) return;
    setSelectedFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResult(null); setError(''); setPhase('upload');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setPhase('loading'); setError('');
    try {
      const fd = new FormData();
      fd.append('image', selectedFile);
      fd.append('compare_disease_id', disease.id);
      const token = getToken();
      const res = await fetch(`${API_URL}/diagnose/compare`, {
        method: 'POST',
        headers: { ...(token && { Authorization: `Bearer ${token}` }) },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Lỗi so sánh');
      setResult(data.data);
      setPhase('result');
    } catch (err) {
      // fallback: nếu chưa có endpoint compare, dùng endpoint diagnose thường
      try {
        const fd2 = new FormData();
        fd2.append('image', selectedFile);
        const token = getToken();
        const res2 = await fetch(`${API_URL}/diagnose`, {
          method: 'POST',
          headers: { ...(token && { Authorization: `Bearer ${token}` }) },
          body: fd2,
        });
        const d2 = await res2.json();
        if (!res2.ok) throw new Error(d2.message);
        // Attach compare info
        setResult({ ...d2.data, _compare: true, _target: disease });
        setPhase('result');
      } catch (err2) {
        setError(err2.message || 'Không thể phân tích ảnh.');
        setPhase('upload');
      }
    }
  };

  const matchScore = result && result._compare
    ? result.disease_name?.toLowerCase().includes(result._target?.name_vi?.toLowerCase()?.split(' ')[0]) ? Math.min(100, result.confidence + 5) : Math.max(10, result.confidence - 20)
    : result?.confidence;

  const isMatch = result?._compare
    ? result.disease_name?.toLowerCase().includes(result._target?.name_vi?.toLowerCase()?.split(' ')[0])
    : null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '640px', background: 'linear-gradient(160deg, #0d1b2a, #0f2318)', border: '1px solid rgba(167,139,250,0.2)', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,0.5)' }}>
        {/* Modal Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(167,139,250,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(167,139,250,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Microscope size={18} color="#a78bfa" />
            </div>
            <div>
              <h3 style={{ fontWeight: 800, fontSize: '15px', margin: 0, color: '#e9d5ff' }}>So sánh ảnh lá với bệnh</h3>
              <p style={{ fontSize: '11px', color: '#a78bfa', margin: '2px 0 0', fontStyle: 'italic' }}>{disease.name_vi} · {disease.plant_type}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#9ca3af', borderRadius: '8px', padding: '6px', cursor: 'pointer', display: 'flex' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Reference disease card */}
          <div style={{ background: 'rgba(167,139,250,0.06)', border: '1px solid rgba(167,139,250,0.15)', borderRadius: '14px', padding: '14px 18px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(167,139,250,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Leaf size={20} color="#a78bfa" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: '14px' }}>{disease.name_vi}</span>
                <SevBadge label={disease.severity_default || 'Nhẹ'} />
              </div>
              {disease.scientific_name && <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.4)', fontStyle: 'italic', margin: '0 0 4px' }}>{disease.scientific_name}</p>}
              {disease.description && <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.5)', margin: 0, lineHeight: 1.5 }}>{disease.description}</p>}
            </div>
          </div>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '12px 16px', color: '#f87171', fontSize: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <AlertTriangle size={15} /> {error}
            </div>
          )}

          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />

          {/* Upload zone */}
          {phase === 'upload' && !previewUrl && (
            <div onClick={() => fileRef.current.click()} style={{ border: '2px dashed rgba(167,139,250,0.2)', borderRadius: '16px', padding: '40px 24px', textAlign: 'center', cursor: 'pointer', background: 'rgba(167,139,250,0.03)', transition: 'background 0.2s' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                <Upload size={22} color="#a78bfa" />
              </div>
              <p style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>Tải ảnh lá cây lên để so sánh</p>
              <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.3)', margin: 0 }}>Nhấn để chọn ảnh · JPG, PNG, WebP</p>
            </div>
          )}

          {/* Preview + Analyze */}
          {phase === 'upload' && previewUrl && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ position: 'relative' }}>
                <img src={previewUrl} alt="Preview" style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: '14px', border: '1px solid rgba(167,139,250,0.15)' }} />
                <button onClick={() => { setPreviewUrl(null); setSelectedFile(null); }} style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.65)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={13} />
                </button>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => fileRef.current.click()} style={{ padding: '11px 18px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(129,140,248,0.15)', color: '#a5b4fc', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                  Đổi ảnh
                </button>
                <button onClick={handleAnalyze} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg, #a78bfa, #6366f1)', color: '#0d1b2a', border: 'none', borderRadius: '12px', fontWeight: 900, fontSize: '14px', cursor: 'pointer', boxShadow: '0 6px 20px rgba(99,102,241,0.25)', fontFamily: 'Inter, sans-serif' }}>
                  <Zap size={16} /> Phân tích & So sánh
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {phase === 'loading' && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ position: 'relative', width: '52px', height: '52px', margin: '0 auto 16px' }}>
                <div style={{ width: '52px', height: '52px', border: '3px solid rgba(167,139,250,0.15)', borderTop: '3px solid #a78bfa', borderRadius: '50%', animation: 'spin 1s linear infinite' }}/>
                <div style={{ position: 'absolute', inset: '8px', border: '2px solid rgba(99,102,241,0.15)', borderBottom: '2px solid #6366f1', borderRadius: '50%', animation: 'spin 1.5s linear infinite reverse' }}/>
              </div>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              <p style={{ fontWeight: 700, color: '#c4b5fd', fontSize: '14px' }}>AI đang so sánh ảnh lá...</p>
              <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.3)', marginTop: '4px' }}>Đang đối chiếu với cơ sở dữ liệu bệnh lá</p>
            </div>
          )}

          {/* Result */}
          {phase === 'result' && result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Match verdict */}
              {result._compare && (
                <div style={{ background: isMatch ? 'rgba(52,211,153,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${isMatch ? 'rgba(52,211,153,0.25)' : 'rgba(239,68,68,0.25)'}`, borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isMatch
                    ? <CheckCircle size={22} color="#34d399" />
                    : <AlertTriangle size={22} color="#f87171" />}
                  <div>
                    <p style={{ fontWeight: 800, fontSize: '14px', margin: '0 0 2px', color: isMatch ? '#34d399' : '#f87171' }}>
                      {isMatch ? `Khớp với: ${disease.name_vi}` : `Không khớp với: ${disease.name_vi}`}
                    </p>
                    <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.5)', margin: 0 }}>
                      {isMatch ? 'Ảnh lá có dấu hiệu phù hợp với bệnh đang so sánh.' : 'Ảnh lá không cho thấy dấu hiệu của bệnh này.'}
                    </p>
                  </div>
                </div>
              )}

              {/* AI result card */}
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '14px', padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <div>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#34d399', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', padding: '3px 10px', borderRadius: '100px', display: 'inline-block', marginBottom: '6px', textTransform: 'uppercase' }}>
                      {result.plant_type}
                    </span>
                    <h4 style={{ fontWeight: 900, fontSize: '18px', margin: '0 0 3px', letterSpacing: '-0.3px' }}>🌿 {result.disease_name}</h4>
                    {result.scientific_name && <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.35)', fontStyle: 'italic', margin: 0 }}>{result.scientific_name}</p>}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(196,229,213,0.4)', display: 'block' }}>Độ chính xác</span>
                    <span style={{ fontSize: '26px', fontWeight: 900, background: 'linear-gradient(90deg, #34d399, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                      {result.confidence}%
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: '10px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(196,229,213,0.5)' }}>Mức độ nghiêm trọng</span>
                  <SevBadge label={result.severity_label} />
                </div>

                {result.symptoms?.length > 0 && (
                  <div style={{ marginBottom: '12px' }}>
                    <p style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#a5b4fc', marginBottom: '8px' }}>Triệu chứng phát hiện</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {result.symptoms.map((s, i) => (
                        <span key={i} style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.15)', color: '#c4b5fd', fontSize: '11px', padding: '4px 12px', borderRadius: '100px' }}>{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {result.treatment?.length > 0 && (
                  <div>
                    <p style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#34d399', marginBottom: '8px' }}>Hướng dẫn điều trị</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      {result.treatment.slice(0, 3).map((step, i) => {
                        const c = ['#34d399', '#a78bfa', '#38bdf8'][i];
                        return (
                          <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                            <div style={{ width: '20px', height: '20px', borderRadius: '6px', background: `${c}18`, color: c, fontSize: '10px', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
                            <p style={{ fontSize: '12px', color: 'rgba(196,229,213,0.7)', lineHeight: 1.55, margin: 0 }}>{step}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <button onClick={() => { setPhase('upload'); setPreviewUrl(null); setSelectedFile(null); setResult(null); }} style={{ padding: '11px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.12)', borderRadius: '12px', color: '#a5b4fc', fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontFamily: 'Inter, sans-serif' }}>
                <RefreshCw size={13} /> So sánh ảnh khác
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');

  const [stats, setStats]           = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [users, setUsers]           = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  const [diseases, setDiseases]     = useState([]);
  const [diseaseForm, setDiseaseForm] = useState({ name_vi: '', scientific_name: '', plant_type: '', description: '', symptoms: '', treatments: '', severity_default: 'Nhẹ' });
  const [showDiseaseForm, setShowDiseaseForm] = useState(false);
  const [compareDisease, setCompareDisease]   = useState(null);
  const [diseaseSearch, setDiseaseSearch]     = useState('');

  const [prompt, setPrompt]         = useState({ title: '', content: '' });
  const [promptMsg, setPromptMsg]   = useState('');

  const [flash, setFlash] = useState({ text: '', ok: true });
  const showFlash = (msg, ok = true) => { setFlash({ text: msg, ok }); setTimeout(() => setFlash({ text: '', ok: true }), 3000); };

  useEffect(() => {
    if (tab === 'dashboard') loadStats();
    if (tab === 'users')     loadUsers();
    if (tab === 'diseases')  loadDiseases();
    if (tab === 'prompt')    loadPrompt();
  }, [tab, userSearch, userStatus]);

  const loadStats    = async () => { setStatsLoading(true); try { setStats((await apiFetch('/admin/stats')).data); } catch (e) {} finally { setStatsLoading(false); } };
  const loadDiseases = async () => { try { setDiseases((await apiFetch('/admin/diseases')).data || []); } catch (e) {} };
  const loadPrompt   = async () => { try { const d = (await apiFetch('/admin/prompt')).data; if (d) setPrompt({ title: d.title || '', content: d.content || '' }); } catch (e) {} };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const qs = new URLSearchParams({ limit: 50, ...(userSearch && { search: userSearch }), ...(userStatus && { status: userStatus }) }).toString();
      setUsers((await apiFetch(`/admin/users?${qs}`)).data || []);
    } catch (e) {} finally { setUsersLoading(false); }
  };

  const toggleBlock = async (id, currentStatus) => {
    const action = currentStatus === 'blocked' ? 'mở khóa' : 'khóa';
    if (!confirm(`Bạn có chắc muốn ${action} tài khoản này?`)) return;
    try { const res = await apiFetch(`/admin/users/${id}/block`, { method: 'PUT' }); showFlash('✅ ' + res.message); loadUsers(); }
    catch (e) { showFlash('❌ ' + e.message, false); }
  };

  const toggleRole = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!confirm(`Đổi quyền tài khoản này thành "${newRole}"?`)) return;
    try { const res = await apiFetch(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role: newRole }) }); showFlash('✅ ' + res.message); loadUsers(); }
    catch (e) { showFlash('❌ ' + e.message, false); }
  };

  const createDisease = async () => {
    if (!diseaseForm.name_vi || !diseaseForm.plant_type) { showFlash('❌ Vui lòng điền tên bệnh và loại cây.', false); return; }
    try { await apiFetch('/admin/diseases', { method: 'POST', body: JSON.stringify(diseaseForm) }); showFlash('✅ Đã thêm bệnh mới.'); setShowDiseaseForm(false); setDiseaseForm({ name_vi: '', scientific_name: '', plant_type: '', description: '', symptoms: '', treatments: '', severity_default: 'Nhẹ' }); loadDiseases(); }
    catch (e) { showFlash('❌ ' + e.message, false); }
  };

  const deleteDisease = async (id, name) => {
    if (!confirm(`Xóa bệnh "${name}"?`)) return;
    try { await apiFetch(`/admin/diseases/${id}`, { method: 'DELETE' }); showFlash('✅ Đã xóa.'); loadDiseases(); }
    catch (e) { showFlash('❌ ' + e.message, false); }
  };

  const savePrompt = async () => {
    if (!prompt.content.trim()) { setPromptMsg('❌ Nội dung prompt không được để trống.'); return; }
    try { await apiFetch('/admin/prompt', { method: 'PUT', body: JSON.stringify(prompt) }); setPromptMsg('✅ Đã lưu Prompt mới!'); setTimeout(() => setPromptMsg(''), 3000); }
    catch (e) { setPromptMsg('❌ ' + e.message); }
  };

  const filteredDiseases = diseases.filter(d =>
    d.name_vi?.toLowerCase().includes(diseaseSearch.toLowerCase()) ||
    d.plant_type?.toLowerCase().includes(diseaseSearch.toLowerCase())
  );

  const activeTab = TABS.find(t => t.key === tab);

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0d1b2a 0%, #0a1610 40%, #1a0f2e 100%)', color: 'white', fontFamily: 'Inter, sans-serif', display: 'flex' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; }
        .a-input {
          width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(129,140,248,0.15);
          border-radius: 10px; padding: 10px 14px; font-size: 13px; color: white;
          outline: none; font-family: Inter, sans-serif; transition: border-color 0.2s;
        }
        .a-input::placeholder { color: rgba(196,229,213,0.2); }
        .a-input:focus { border-color: rgba(99,102,241,0.5); }
        .a-textarea {
          width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(129,140,248,0.15);
          border-radius: 10px; padding: 10px 14px; font-size: 12px; color: #a5f3a5;
          outline: none; font-family: 'Fira Code', monospace; resize: none; transition: border-color 0.2s; line-height: 1.6;
        }
        .a-textarea:focus { border-color: rgba(99,102,241,0.5); }
        .row-hover:hover { background: rgba(255,255,255,0.025) !important; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(129,140,248,0.2); border-radius: 4px; }
      `}</style>

      {/* ── Sidebar ── */}
      <aside style={{ width: '220px', background: 'rgba(13,27,42,0.9)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(129,140,248,0.08)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px 16px', flexShrink: 0 }}>
        <div>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '20px', marginBottom: '20px', borderBottom: '1px solid rgba(129,140,248,0.08)' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={18} color="#f87171" />
            </div>
            <div>
              <p style={{ fontWeight: 900, fontSize: '12px', color: '#f87171', margin: 0, letterSpacing: '0.05em' }}>ADMIN</p>
              <p style={{ fontSize: '10px', color: 'rgba(196,229,213,0.3)', margin: 0 }}>Control Panel</p>
            </div>
          </div>

          {/* Nav */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {TABS.map(({ key, label, icon: Icon, color }) => {
              const active = tab === key;
              return (
                <button key={key} onClick={() => setTab(key)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: 'none', cursor: 'pointer', background: active ? `${color}14` : 'transparent', color: active ? color : 'rgba(196,229,213,0.4)', fontWeight: 700, fontSize: '12px', fontFamily: 'Inter, sans-serif', transition: 'all 0.15s', borderLeft: active ? `2px solid ${color}` : '2px solid transparent', textAlign: 'left' }}>
                  <Icon size={15} />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.15)', cursor: 'pointer', background: 'rgba(239,68,68,0.06)', color: '#f87171', fontWeight: 700, fontSize: '12px', fontFamily: 'Inter, sans-serif' }}>
          <LogOut size={15} /> Đăng xuất
        </button>
      </aside>

      {/* ── Main ── */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* Flash toast */}
        {flash.text && (
          <div style={{ position: 'fixed', top: '20px', right: '24px', zIndex: 200, padding: '12px 20px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, boxShadow: '0 10px 40px rgba(0,0,0,0.4)', background: flash.ok ? 'linear-gradient(135deg, #34d399, #059669)' : 'linear-gradient(135deg, #f87171, #dc2626)', color: flash.ok ? '#0a1a0f' : 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {flash.ok ? <CheckCircle size={15} /> : <AlertTriangle size={15} />} {flash.text}
          </div>
        )}

        {/* Page header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '20px', borderBottom: '1px solid rgba(129,140,248,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {activeTab && (
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${activeTab.color}14`, border: `1px solid ${activeTab.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <activeTab.icon size={18} color={activeTab.color} />
              </div>
            )}
            <div>
              <h1 style={{ fontWeight: 900, fontSize: '20px', margin: 0, letterSpacing: '-0.3px' }}>{activeTab?.label}</h1>
              <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.35)', margin: '2px 0 0' }}>Smart Agri · Quản trị hệ thống</p>
            </div>
          </div>
          <button onClick={() => { if (tab === 'dashboard') loadStats(); else if (tab === 'users') loadUsers(); else if (tab === 'diseases') loadDiseases(); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(129,140,248,0.15)', color: '#a5b4fc', borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>
            <RefreshCw size={13} /> Làm mới
          </button>
        </div>

        {/* ── DASHBOARD ── */}
        {tab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {statsLoading ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(52,211,153,0.4)' }}>Đang tải thống kê...</div>
            ) : stats ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
                  {[
                    { title: 'Tổng lượt chẩn đoán', value: stats.totalDiagnoses?.toLocaleString(), color: '#34d399', bg: 'rgba(52,211,153,0.08)', border: 'rgba(52,211,153,0.15)' },
                    { title: 'Người dùng',           value: stats.totalUsers?.toLocaleString(),     color: '#38bdf8', bg: 'rgba(56,189,248,0.08)', border: 'rgba(56,189,248,0.15)' },
                    { title: 'Loại bệnh',            value: stats.totalDiseases?.toLocaleString(),  color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.15)' },
                    { title: 'Độ chính xác TB',      value: `${stats.avgAccuracy}%`,                color: '#fb923c', bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.15)' },
                  ].map((item) => (
                    <div key={item.title} style={{ background: item.bg, border: `1px solid ${item.border}`, borderRadius: '16px', padding: '20px' }}>
                      <span style={{ fontSize: '11px', color: 'rgba(196,229,213,0.4)', display: 'block', marginBottom: '8px' }}>{item.title}</span>
                      <span style={{ fontSize: '26px', fontWeight: 900, color: item.color }}>{item.value ?? '—'}</span>
                    </div>
                  ))}
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(129,140,248,0.1)', borderRadius: '18px', padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                    <BarChart3 size={15} color="#34d399" />
                    <h3 style={{ fontWeight: 800, fontSize: '13px', color: 'rgba(196,229,213,0.7)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Ca bệnh gần đây</h3>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(129,140,248,0.1)' }}>
                          {['Người dùng', 'Loại cây', 'Bệnh phát hiện', 'Độ tin cậy', 'Mức độ'].map((h, i) => (
                            <th key={h} style={{ padding: '8px 12px', fontSize: '10px', fontWeight: 700, color: 'rgba(196,229,213,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 4 ? 'right' : 'left' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(stats.recentDiagnoses || []).map((d) => (
                          <tr key={d.id} className="row-hover" style={{ borderBottom: '1px solid rgba(129,140,248,0.05)' }}>
                            <td style={{ padding: '10px 12px', fontSize: '12px', color: 'rgba(196,229,213,0.6)' }}>{d.email}</td>
                            <td style={{ padding: '10px 12px', color: 'rgba(196,229,213,0.7)' }}>{d.plant_type}</td>
                            <td style={{ padding: '10px 12px', color: '#34d399', fontWeight: 600 }}>{d.disease_name}</td>
                            <td style={{ padding: '10px 12px', color: 'rgba(196,229,213,0.6)' }}>{d.confidence}%</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}><SevBadge label={d.severity_label} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(196,229,213,0.3)' }}>Không tải được thống kê.</div>
            )}
          </div>
        )}

        {/* ── USERS ── */}
        {tab === 'users' && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(56,189,248,0.1)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(56,189,248,0.5)' }} size={14} />
                <input type="text" placeholder="Tìm theo tên hoặc email..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="a-input" style={{ paddingLeft: '36px' }} />
              </div>
              <select value={userStatus} onChange={(e) => setUserStatus(e.target.value)} className="a-input" style={{ width: 'auto' }}>
                <option value="">Tất cả</option>
                <option value="active">Hoạt động</option>
                <option value="blocked">Bị khóa</option>
              </select>
            </div>

            {usersLoading ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(196,229,213,0.3)' }}>Đang tải...</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(56,189,248,0.1)' }}>
                      {['Họ tên', 'Email', 'Quyền', 'Trạng thái', 'Ngày đăng ký', ''].map((h, i) => (
                        <th key={i} style={{ padding: '8px 12px', fontSize: '10px', fontWeight: 700, color: 'rgba(196,229,213,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 5 ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="row-hover" style={{ borderBottom: '1px solid rgba(56,189,248,0.05)' }}>
                        <td style={{ padding: '11px 12px', fontWeight: 700 }}>{u.name}</td>
                        <td style={{ padding: '11px 12px', fontSize: '12px', color: 'rgba(196,229,213,0.5)' }}>{u.email}</td>
                        <td style={{ padding: '11px 12px' }}><RBadge role={u.role} /></td>
                        <td style={{ padding: '11px 12px' }}><SBadge status={u.status} /></td>
                        <td style={{ padding: '11px 12px', fontSize: '11px', color: 'rgba(196,229,213,0.4)' }}>{new Date(u.created_at).toLocaleDateString('vi-VN')}</td>
                        <td style={{ padding: '11px 12px', textAlign: 'right', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <button onClick={() => toggleRole(u.id, u.role)} style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '7px', border: '1px solid rgba(167,139,250,0.25)', color: '#a78bfa', background: 'rgba(167,139,250,0.08)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'Inter, sans-serif' }}>
                            <UserCog size={11} /> {u.role === 'admin' ? '→ User' : '→ Admin'}
                          </button>
                          <button onClick={() => toggleBlock(u.id, u.status)} style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '7px', border: u.status === 'blocked' ? '1px solid rgba(56,189,248,0.25)' : '1px solid rgba(239,68,68,0.25)', color: u.status === 'blocked' ? '#38bdf8' : '#f87171', background: u.status === 'blocked' ? 'rgba(56,189,248,0.08)' : 'rgba(239,68,68,0.08)', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                            {u.status === 'blocked' ? 'Mở khóa' : 'Khóa'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'rgba(196,229,213,0.25)', fontSize: '13px' }}>Không có người dùng nào.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── DISEASES ── */}
        {tab === 'diseases' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(167,139,250,0.5)' }} size={14} />
                <input type="text" placeholder="Tìm theo tên bệnh hoặc loại cây..." value={diseaseSearch} onChange={(e) => setDiseaseSearch(e.target.value)} className="a-input" style={{ paddingLeft: '36px' }} />
              </div>
              <button onClick={() => setShowDiseaseForm(!showDiseaseForm)} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #a78bfa, #6366f1)', color: '#0d1b2a', border: 'none', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: 900, cursor: 'pointer', fontFamily: 'Inter, sans-serif', whiteSpace: 'nowrap', boxShadow: '0 4px 16px rgba(99,102,241,0.25)' }}>
                <Plus size={15} /> Thêm bệnh mới
              </button>
            </div>

            {/* Add Disease Form */}
            {showDiseaseForm && (
              <div style={{ background: 'rgba(167,139,250,0.05)', border: '1px solid rgba(167,139,250,0.2)', borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h4 style={{ fontWeight: 800, fontSize: '14px', color: '#c4b5fd', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Plus size={15} /> Thêm loại bệnh mới vào cơ sở dữ liệu
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  {[
                    { label: 'Tên bệnh (tiếng Việt) *', key: 'name_vi', color: '#a78bfa' },
                    { label: 'Tên khoa học',             key: 'scientific_name', color: '#a78bfa' },
                    { label: 'Loại cây *',               key: 'plant_type', color: '#a78bfa' },
                  ].map(({ label, key, color }) => (
                    <div key={key}>
                      <label style={{ fontSize: '10px', color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>{label}</label>
                      <input type="text" value={diseaseForm[key]} onChange={(e) => setDiseaseForm({ ...diseaseForm, [key]: e.target.value })} className="a-input" />
                    </div>
                  ))}
                  <div>
                    <label style={{ fontSize: '10px', color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>Mức độ mặc định</label>
                    <select value={diseaseForm.severity_default} onChange={(e) => setDiseaseForm({ ...diseaseForm, severity_default: e.target.value })} className="a-input">
                      <option>Nhẹ</option><option>Trung bình</option><option>Nghiêm trọng</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '10px', color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>Mô tả bệnh</label>
                  <textarea value={diseaseForm.description} rows={3} onChange={(e) => setDiseaseForm({ ...diseaseForm, description: e.target.value })} className="a-input" style={{ resize: 'vertical', color: 'white' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '10px', color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>Triệu chứng (phân cách bằng dấu ,)</label>
                    <input type="text" value={diseaseForm.symptoms} onChange={(e) => setDiseaseForm({ ...diseaseForm, symptoms: e.target.value })} className="a-input" placeholder="VD: Đốm nâu, lá vàng, thối gốc" />
                  </div>
                  <div>
                    <label style={{ fontSize: '10px', color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>Hướng dẫn điều trị (phân cách bằng dấu ,)</label>
                    <input type="text" value={diseaseForm.treatments} onChange={(e) => setDiseaseForm({ ...diseaseForm, treatments: e.target.value })} className="a-input" placeholder="VD: Phun thuốc Bordeaux, tưới nước đúng cách" />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={createDisease} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #a78bfa, #6366f1)', color: '#0d1b2a', border: 'none', padding: '10px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 900, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    <CheckCircle size={14} /> Lưu bệnh
                  </button>
                  <button onClick={() => setShowDiseaseForm(false)} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(129,140,248,0.15)', color: '#9ca3af', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    Hủy
                  </button>
                </div>
              </div>
            )}

            {/* Disease list */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(167,139,250,0.1)', borderRadius: '18px', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(167,139,250,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Microscope size={14} color="#a78bfa" />
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#c4b5fd', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Cơ sở dữ liệu bệnh lá</span>
                </div>
                <span style={{ fontSize: '11px', color: 'rgba(196,229,213,0.35)' }}>{filteredDiseases.length} loại bệnh</span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: 'rgba(167,139,250,0.04)', borderBottom: '1px solid rgba(167,139,250,0.08)' }}>
                      {['Tên bệnh', 'Loại cây', 'Tên khoa học', 'Mức độ', 'Thao tác'].map((h, i) => (
                        <th key={h} style={{ padding: '10px 14px', fontSize: '10px', fontWeight: 700, color: 'rgba(196,229,213,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 4 ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDiseases.map((d) => (
                      <tr key={d.id} className="row-hover" style={{ borderBottom: '1px solid rgba(167,139,250,0.05)' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 700, fontSize: '13px' }}>{d.name_vi}</div>
                          {d.description && <div style={{ fontSize: '11px', color: 'rgba(196,229,213,0.35)', marginTop: '2px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.description}</div>}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ fontSize: '11px', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.15)', color: '#34d399', padding: '3px 10px', borderRadius: '100px', fontWeight: 600 }}>{d.plant_type}</span>
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '11px', color: 'rgba(196,229,213,0.35)', fontStyle: 'italic' }}>{d.scientific_name || '—'}</td>
                        <td style={{ padding: '12px 14px' }}><SevBadge label={d.severity_default || 'Nhẹ'} /></td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                            {/* Compare button */}
                            <button onClick={() => setCompareDisease(d)} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', padding: '5px 12px', borderRadius: '8px', border: '1px solid rgba(167,139,250,0.25)', color: '#a78bfa', background: 'rgba(167,139,250,0.08)', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 700 }}>
                              <Microscope size={12} /> So sánh ảnh
                            </button>
                            <button onClick={() => deleteDisease(d.id, d.name_vi)} style={{ width: '30px', height: '30px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', background: 'rgba(239,68,68,0.06)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredDiseases.length === 0 && (
                      <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: 'rgba(196,229,213,0.25)', fontSize: '13px' }}>
                        {diseaseSearch ? `Không tìm thấy bệnh "${diseaseSearch}".` : 'Chưa có bệnh nào trong cơ sở dữ liệu.'}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── PROMPT ── */}
        {tab === 'prompt' && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(251,146,60,0.12)', borderRadius: '18px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <Cpu size={16} color="#fb923c" />
              <h3 style={{ fontWeight: 800, fontSize: '13px', color: '#fdba74', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Cấu hình System Prompt AI</h3>
            </div>

            {promptMsg && (
              <div style={{ background: promptMsg.startsWith('✅') ? 'rgba(52,211,153,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${promptMsg.startsWith('✅') ? 'rgba(52,211,153,0.2)' : 'rgba(239,68,68,0.2)'}`, color: promptMsg.startsWith('✅') ? '#34d399' : '#f87171', fontSize: '12px', padding: '10px 14px', borderRadius: '10px' }}>
                {promptMsg}
              </div>
            )}

            <div>
              <label style={{ fontSize: '10px', color: '#fb923c', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '8px' }}>Tiêu đề phiên bản</label>
              <input type="text" value={prompt.title} onChange={(e) => setPrompt({ ...prompt, title: e.target.value })} placeholder="VD: Prompt v3.0 — Cập nhật rầy nâu" className="a-input" />
            </div>

            <div>
              <label style={{ fontSize: '10px', color: '#fb923c', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '8px' }}>Nội dung System Prompt</label>
              <textarea value={prompt.content} onChange={(e) => setPrompt({ ...prompt, content: e.target.value })} rows={14} className="a-textarea" placeholder="You are an expert plant disease detection AI..." />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button onClick={savePrompt} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #fb923c, #f59e0b)', color: '#0d1b2a', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: 900, fontSize: '13px', cursor: 'pointer', boxShadow: '0 6px 20px rgba(251,146,60,0.2)', fontFamily: 'Inter, sans-serif' }}>
                <CheckCircle size={15} /> Lưu Prompt mới
              </button>
              <p style={{ fontSize: '11px', color: 'rgba(196,229,213,0.3)', margin: 0 }}>Prompt sẽ được áp dụng ngay cho các lần chẩn đoán tiếp theo.</p>
            </div>
          </div>
        )}
      </main>

      {/* Disease Compare Modal */}
      {compareDisease && <DiseaseCompareModal disease={compareDisease} onClose={() => setCompareDisease(null)} />}
    </div>
  );
}