// frontend/src/pages/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Shield, BarChart3, ShieldAlert, Cpu, RefreshCw, Trash2, Plus, Check, X, UserCog } from 'lucide-react';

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
    localStorage.clear();
    window.location.href = '/login';
    throw new Error(data.message);
  }
  if (!res.ok) throw new Error(data.message || 'Lỗi không xác định');
  return data;
};

const TABS = [
  { key: 'dashboard', label: 'Dashboard Thống kê' },
  { key: 'users',     label: 'Quản lý người dùng' },
  { key: 'prompt',    label: 'Cấu hình Prompt AI' },
  { key: 'logs',      label: 'Nhật ký Log' },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  const [diseases, setDiseases] = useState([]);
  const [diseaseForm, setDiseaseForm] = useState({ name_vi: '', scientific_name: '', plant_type: '', description: '', symptoms: '', treatments: '', severity_default: 'Nhẹ' });
  const [showDiseaseForm, setShowDiseaseForm] = useState(false);

  const [prompt, setPrompt] = useState({ title: '', content: '' });
  const [promptMsg, setPromptMsg] = useState('');

  const [logs, setLogs] = useState([]);
  const [logType, setLogType] = useState('');
  const [logsLoading, setLogsLoading] = useState(false);

  const [flash, setFlash] = useState('');
  const showFlash = (msg) => { setFlash(msg); setTimeout(() => setFlash(''), 3000); };

  useEffect(() => {
    if (tab === 'dashboard') loadStats();
    if (tab === 'users')     loadUsers();
    if (tab === 'diseases')  loadDiseases();
    if (tab === 'prompt')    loadPrompt();
    if (tab === 'logs')      loadLogs();
  }, [tab, userSearch, userStatus, logType]);

  const loadStats    = async () => { setStatsLoading(true); try { setStats((await apiFetch('/admin/stats')).data); } catch(e){} finally { setStatsLoading(false); } };
  const loadDiseases = async () => { try { setDiseases((await apiFetch('/admin/diseases')).data || []); } catch(e){} };
  const loadPrompt   = async () => { try { const d = (await apiFetch('/admin/prompt')).data; if (d) setPrompt({ title: d.title||'', content: d.content||'' }); } catch(e){} };
  const loadLogs     = async () => { setLogsLoading(true); try { const qs = logType ? `?type=${logType}&limit=100` : '?limit=100'; setLogs((await apiFetch(`/admin/logs${qs}`)).data||[]); } catch(e){} finally { setLogsLoading(false); } };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const qs = new URLSearchParams({ limit: 50, ...(userSearch && { search: userSearch }), ...(userStatus && { status: userStatus }) }).toString();
      setUsers((await apiFetch(`/admin/users?${qs}`)).data || []);
    } catch(e) {} finally { setUsersLoading(false); }
  };

  const toggleBlock = async (id, currentStatus) => {
    const action = currentStatus === 'blocked' ? 'mở khóa' : 'khóa';
    if (!confirm(`Bạn có chắc muốn ${action} tài khoản này?`)) return;
    try { const res = await apiFetch(`/admin/users/${id}/block`, { method: 'PUT' }); showFlash('✅ ' + res.message); loadUsers(); }
    catch(e) { showFlash('❌ ' + e.message); }
  };

  const toggleRole = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!confirm(`Đổi quyền tài khoản này thành "${newRole}"?`)) return;
    try { const res = await apiFetch(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role: newRole }) }); showFlash('✅ ' + res.message); loadUsers(); }
    catch(e) { showFlash('❌ ' + e.message); }
  };

  const createDisease = async () => {
    if (!diseaseForm.name_vi || !diseaseForm.plant_type) { showFlash('❌ Vui lòng điền tên bệnh và loại cây.'); return; }
    try { await apiFetch('/admin/diseases', { method: 'POST', body: JSON.stringify(diseaseForm) }); showFlash('✅ Đã thêm bệnh mới.'); setShowDiseaseForm(false); setDiseaseForm({ name_vi:'', scientific_name:'', plant_type:'', description:'', symptoms:'', treatments:'', severity_default:'Nhẹ' }); loadDiseases(); }
    catch(e) { showFlash('❌ ' + e.message); }
  };

  const deleteDisease = async (id, name) => {
    if (!confirm(`Xóa bệnh "${name}"?`)) return;
    try { await apiFetch(`/admin/diseases/${id}`, { method: 'DELETE' }); showFlash('✅ Đã xóa bệnh.'); loadDiseases(); }
    catch(e) { showFlash('❌ ' + e.message); }
  };

  const savePrompt = async () => {
    if (!prompt.content.trim()) { setPromptMsg('❌ Nội dung prompt không được để trống.'); return; }
    try { await apiFetch('/admin/prompt', { method: 'PUT', body: JSON.stringify(prompt) }); setPromptMsg('✅ Đã lưu Prompt mới!'); setTimeout(() => setPromptMsg(''), 3000); }
    catch(e) { setPromptMsg('❌ ' + e.message); }
  };

  const statusBadge = (status) => {
    const map   = { active: 'bg-green-500/20 text-green-400', blocked: 'bg-red-500/20 text-red-400', pending_approval: 'bg-yellow-500/20 text-yellow-400' };
    const label = { active: 'Hoạt động', blocked: 'Bị khóa', pending_approval: 'Chờ duyệt' };
    return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${map[status] || 'bg-gray-500/20 text-gray-400'}`}>{label[status] || status}</span>;
  };

  const roleBadge = (role) => (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${role === 'admin' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
      {role === 'admin' ? 'Admin' : 'User'}
    </span>
  );

  const NavBtn = ({ k }) => (
    <button onClick={() => setTab(k)}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${tab === k ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>
      {TABS.find(t => t.key === k)?.label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#070f0a] text-gray-100 flex font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0c1a10] border-r border-green-950 p-6 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b border-green-900/30 pb-4">
            <div className="bg-red-500/20 p-2 rounded-xl text-red-400"><Shield size={22} /></div>
            <div>
              <h2 className="font-black text-sm tracking-wider text-red-400">ADMIN CONTROL</h2>
              <p className="text-[10px] text-gray-400">Hệ thống quản trị viên</p>
            </div>
          </div>
          <nav className="space-y-1">
            {TABS.map(({ key }) => <NavBtn key={key} k={key} />)}
          </nav>
        </div>
        <button onClick={() => { localStorage.clear(); navigate('/login'); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-all">
          <LogOut size={18} /> Đăng xuất
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        {flash && (
          <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl text-sm font-bold shadow-lg ${flash.startsWith('✅') ? 'bg-green-600 text-black' : 'bg-red-600 text-white'}`}>
            {flash}
          </div>
        )}

        <header className="flex justify-between items-center border-b border-green-950 pb-4">
          <div>
            <h1 className="text-xl font-black tracking-tight text-white uppercase">{TABS.find(t => t.key === tab)?.label}</h1>
            <p className="text-xs text-gray-400 mt-1">Tổng Quản trị viên</p>
          </div>
          <button onClick={() => { if(tab==='dashboard') loadStats(); else if(tab==='users') loadUsers(); else if(tab==='logs') loadLogs(); }}
            className="border border-green-900/40 text-green-400 text-xs px-3 py-2 rounded-xl flex items-center gap-1 hover:bg-green-900/20">
            <RefreshCw size={14} /> Làm mới
          </button>
        </header>

        {/* ── DASHBOARD ── */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            {statsLoading ? <div className="text-center py-12 text-green-400/50">Đang tải thống kê...</div> : stats ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { title: 'Tổng lượt chẩn đoán', value: stats.totalDiagnoses?.toLocaleString(), color: 'text-green-400' },
                    { title: 'Người dùng',           value: stats.totalUsers?.toLocaleString(),     color: 'text-blue-400' },
                    { title: 'Loại bệnh',            value: stats.totalDiseases?.toLocaleString(),  color: 'text-yellow-400' },
                    { title: 'Độ chính xác TB',      value: `${stats.avgAccuracy}%`,                color: 'text-emerald-400' },
                  ].map((item, i) => (
                    <div key={i} className="bg-[#0c1a10] border border-green-950 p-5 rounded-2xl">
                      <span className="text-xs text-gray-400 block mb-1">{item.title}</span>
                      <span className={`text-xl font-black ${item.color}`}>{item.value ?? '—'}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6">
                  <h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider flex items-center gap-2 mb-4">
                    <BarChart3 size={16} className="text-green-400" /> Ca bệnh gần đây
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-400">
                      <thead className="bg-black/20 text-gray-300 text-xs uppercase font-bold border-b border-green-950">
                        <tr><th className="p-3">Người dùng</th><th className="p-3">Loại cây</th><th className="p-3">Bệnh phát hiện</th><th className="p-3">Độ tin cậy</th><th className="p-3 text-right">Mức độ</th></tr>
                      </thead>
                      <tbody className="divide-y divide-green-950/40">
                        {(stats.recentDiagnoses || []).map((d) => (
                          <tr key={d.id} className="hover:bg-white/[0.02]">
                            <td className="p-3 text-gray-200 text-xs">{d.email}</td>
                            <td className="p-3">{d.plant_type}</td>
                            <td className="p-3 text-green-400 font-semibold">{d.disease_name}</td>
                            <td className="p-3">{d.confidence}%</td>
                            <td className="p-3 text-right">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${d.severity_label==='Nghiêm trọng'?'bg-red-500/20 text-red-400':d.severity_label==='Trung bình'?'bg-yellow-500/20 text-yellow-400':'bg-green-500/20 text-green-400'}`}>
                                {d.severity_label}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : <div className="text-center py-12 text-gray-500">Không tải được thống kê.</div>}
          </div>
        )}

        {/* ── USERS ── */}
        {tab === 'users' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <div className="flex gap-3">
              <input type="text" placeholder="Tìm theo tên hoặc email..." value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="flex-1 bg-[#0a1a0f] border border-green-900/40 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-green-500" />
              <select value={userStatus} onChange={(e) => setUserStatus(e.target.value)}
                className="bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-2 text-sm focus:outline-none">
                <option value="">Tất cả</option>
                <option value="active">Hoạt động</option>
                <option value="blocked">Bị khóa</option>
              </select>
            </div>

            {usersLoading ? <div className="text-center py-8 text-green-400/50">Đang tải...</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="bg-black/20 text-gray-300 text-xs uppercase font-bold border-b border-green-950">
                    <tr>
                      <th className="p-3">Họ tên</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Quyền</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Ngày đăng ký</th>
                      <th className="p-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-950/40">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 font-bold text-gray-200">{u.name}</td>
                        <td className="p-3 text-xs">{u.email}</td>
                        <td className="p-3">{roleBadge(u.role)}</td>
                        <td className="p-3">{statusBadge(u.status)}</td>
                        <td className="p-3 text-xs">{new Date(u.created_at).toLocaleDateString('vi-VN')}</td>
                        <td className="p-3 text-right space-x-2">
                          {/* Đổi quyền */}
                          <button onClick={() => toggleRole(u.id, u.role)}
                            title={u.role === 'admin' ? 'Hạ xuống User' : 'Nâng lên Admin'}
                            className="text-xs px-2 py-0.5 rounded border text-purple-400 border-purple-400/30 hover:bg-purple-400/10">
                            <UserCog size={13} className="inline mr-1" />
                            {u.role === 'admin' ? '→ User' : '→ Admin'}
                          </button>
                          {/* Khóa / Mở khóa */}
                          <button onClick={() => toggleBlock(u.id, u.status)}
                            className={`text-xs px-2 py-0.5 rounded border ${u.status === 'blocked' ? 'text-blue-400 border-blue-400/30 hover:bg-blue-400/10' : 'text-red-400 border-red-400/30 hover:bg-red-400/10'}`}>
                            {u.status === 'blocked' ? 'Mở khóa' : 'Khóa'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={6} className="p-6 text-center text-gray-500">Không có người dùng nào.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── DISEASES ── */}
        {tab === 'diseases' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setShowDiseaseForm(!showDiseaseForm)}
                className="flex items-center gap-2 bg-green-600 text-black text-xs font-bold px-4 py-2 rounded-xl hover:brightness-110">
                <Plus size={14} /> Thêm bệnh mới
              </button>
            </div>
            {showDiseaseForm && (
              <div className="bg-[#0c1a10] border border-green-900/50 rounded-2xl p-6 space-y-3">
                <h4 className="font-bold text-sm text-green-400 mb-2">Thêm loại bệnh mới</h4>
                <div className="grid grid-cols-2 gap-3">
                  {[{ label:'Tên bệnh (tiếng Việt)*',key:'name_vi'},{label:'Tên khoa học',key:'scientific_name'},{label:'Loại cây*',key:'plant_type'},{label:'Mức độ mặc định',key:'severity_default'}].map(({label,key})=>(
                    <div key={key}>
                      <label className="text-[10px] text-gray-400 block mb-1">{label}</label>
                      <input type="text" value={diseaseForm[key]} onChange={(e)=>setDiseaseForm({...diseaseForm,[key]:e.target.value})}
                        className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-2 text-xs focus:outline-none" />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Mô tả</label>
                  <textarea value={diseaseForm.description} rows={2} onChange={(e)=>setDiseaseForm({...diseaseForm,description:e.target.value})}
                    className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-2 text-xs focus:outline-none" />
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={createDisease} className="bg-green-600 text-black px-4 py-2 rounded-xl text-xs font-bold hover:brightness-110">Lưu</button>
                  <button onClick={()=>setShowDiseaseForm(false)} className="bg-white/5 text-gray-400 px-4 py-2 rounded-xl text-xs hover:bg-white/10">Hủy</button>
                </div>
              </div>
            )}
            <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6">
              <table className="w-full text-left text-sm text-gray-400">
                <thead className="bg-black/20 text-gray-300 text-xs uppercase font-bold border-b border-green-950">
                  <tr><th className="p-3">Tên bệnh</th><th className="p-3">Loại cây</th><th className="p-3">Tên khoa học</th><th className="p-3 text-right">Xóa</th></tr>
                </thead>
                <tbody className="divide-y divide-green-950/40">
                  {diseases.map((d)=>(
                    <tr key={d.id} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-bold text-gray-200">{d.name_vi}</td>
                      <td className="p-3">{d.plant_type}</td>
                      <td className="p-3 italic text-xs text-gray-500">{d.scientific_name||'—'}</td>
                      <td className="p-3 text-right">
                        <button onClick={()=>deleteDisease(d.id,d.name_vi)} className="text-red-400 hover:text-red-300 p-1 rounded hover:bg-red-400/10"><Trash2 size={14}/></button>
                      </td>
                    </tr>
                  ))}
                  {diseases.length===0&&<tr><td colSpan={4} className="p-6 text-center text-gray-500">Chưa có bệnh nào.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── PROMPT ── */}
        {tab === 'prompt' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider flex items-center gap-1">
              <Cpu size={16}/> Cấu hình Prompt AI
            </h3>
            {promptMsg && <div className={`text-xs p-3 rounded-xl ${promptMsg.startsWith('✅')?'bg-green-500/10 text-green-400':'bg-red-500/10 text-red-400'}`}>{promptMsg}</div>}
            <div>
              <label className="text-xs text-gray-400 block mb-1">Tiêu đề</label>
              <input type="text" value={prompt.title} onChange={(e)=>setPrompt({...prompt,title:e.target.value})}
                placeholder="VD: Prompt v2" className="w-full bg-[#0a1a0f] border border-green-900/60 rounded-xl p-3 text-sm focus:outline-none focus:border-green-500"/>
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Nội dung System Prompt</label>
              <textarea value={prompt.content} onChange={(e)=>setPrompt({...prompt,content:e.target.value})} rows={12}
                className="w-full bg-[#0a1a0f] border border-green-900/60 rounded-xl p-3 text-xs focus:outline-none focus:border-green-500 font-mono text-green-300 resize-none"/>
            </div>
            <button onClick={savePrompt} className="bg-green-600 text-black px-5 py-2.5 rounded-xl font-bold text-sm hover:brightness-110 transition-all">Lưu Prompt mới</button>
          </div>
        )}

        {/* ── LOGS ── */}
        {tab === 'logs' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-red-400 uppercase tracking-wider flex items-center gap-1">
                <ShieldAlert size={16}/> Nhật ký vận hành
              </h3>
              <select value={logType} onChange={(e)=>setLogType(e.target.value)}
                className="bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-1.5 text-xs focus:outline-none">
                <option value="">Tất cả</option>
                <option value="INFO">INFO</option>
                <option value="WARN">WARN</option>
                <option value="ERROR">ERROR</option>
              </select>
            </div>
            {logsLoading ? <div className="text-center py-8 text-green-400/50">Đang tải...</div> : (
              <div className="space-y-2 font-mono text-xs max-h-[600px] overflow-y-auto">
                {logs.map((log)=>(
                  <div key={log.id} className="p-3 bg-black/30 rounded-xl border border-green-950/40 flex gap-3 items-start">
                    <span className={`font-bold text-[10px] px-2 py-0.5 rounded shrink-0 ${log.type==='ERROR'?'bg-red-500/20 text-red-400':log.type==='WARN'?'bg-yellow-500/20 text-yellow-400':'bg-blue-500/20 text-blue-400'}`}>{log.type}</span>
                    <span className="text-gray-500 shrink-0">{new Date(log.created_at).toLocaleString('vi-VN')}</span>
                    <span className="text-gray-300 flex-1">{log.description}</span>
                    {log.user_email&&<span className="text-gray-600 shrink-0">{log.user_email}</span>}
                  </div>
                ))}
                {logs.length===0&&<div className="text-center py-8 text-gray-500">Không có log nào.</div>}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}