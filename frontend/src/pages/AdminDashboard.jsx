import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Database, History, Settings, LogOut, Shield, BarChart3, ChevronRight, FileSpreadsheet, Check, X, ShieldAlert, Cpu } from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [currentTab, setCurrentTab] = useState('dashboard'); // dashboard | users | approve | diseases | prompt | logs

  // Quản lý trạng thái duyệt thành viên mẫu
  const [pendingUsers, setPendingUsers] = useState([
    { id: 1, name: "Phạm Văn Ruộng", email: "phamvanruong@gmail.com", date: "2026-05-26" }
  ]);
  const [systemLogs] = useState([
    { id: 1, type: "INFO", desc: "Cấp phát JWT thành công cho tài khoản nông hộ", time: "09:42" },
    { id: 2, type: "ERROR", desc: "API Groq Vision lỗi timeout quá hạn 5 giây", time: "08:11" }
  ]);
  const [systemPrompt, setSystemPrompt] = useState("Bạn là một chuyên gia nông nghiệp hàng đầu Việt Nam...");

  return (
    <div className="min-h-screen bg-[#070f0a] text-gray-100 flex font-sans">
      {/* SIDEBAR TỔNG QUẢN TRỊ */}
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
            <button onClick={() => setCurrentTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'dashboard' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Dashboard Thống kê</button>
            <button onClick={() => setCurrentTab('users')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'users' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Quản lý người dùng</button>
            <button onClick={() => setCurrentTab('approve')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'approve' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Duyệt tài khoản mới</button>
            <button onClick={() => setCurrentTab('diseases')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'diseases' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Danh mục bệnh cây</button>
            <button onClick={() => setCurrentTab('prompt')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'prompt' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Cấu hình Prompt AI</button>
            <button onClick={() => setCurrentTab('logs')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === 'logs' ? 'bg-green-600 text-[#0a1a0f]' : 'text-gray-400 hover:bg-white/5'}`}>Nhật ký Log lỗi</button>
          </nav>
        </div>

        <button onClick={() => { localStorage.clear(); navigate('/login'); }} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-all"><LogOut size={18} /> Đăng xuất quản trị</button>
      </aside>

      {/* KHU VỰC NỘI DUNG THAY ĐỔI THEO TAB CHỌN */}
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b border-green-950 pb-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white uppercase">
              {currentTab === 'dashboard' && "Hệ thống Báo cáo & Thống kê dữ liệu"}
              {currentTab === 'users' && "Phân quyền thành viên ứng dụng"}
              {currentTab === 'approve' && "Phê duyệt đăng ký nông hộ mới"}
              {currentTab === 'diseases' && "Kho nhãn dữ liệu chuẩn đoán"}
              {currentTab === 'prompt' && "Kỹ sư Prompt hệ thống học máy"}
              {currentTab === 'logs' && "Audit Trail & Logs vận hành"}
            </h1>
            <p className="text-xs text-gray-400 mt-1">Xin chào, Tổng Quản trị viên</p>
          </div>
          {currentTab === 'dashboard' && (
            <button onClick={() => alert("Đang xuất toàn bộ dữ liệu ra file Excel...")} className="bg-emerald-600 hover:brightness-110 text-black text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2"><FileSpreadsheet size={16} /> Xuất Báo Cáo Excel</button>
          )}
        </header>

        {/* TAB 1: THỐNG KÊ (GIỮ NGUYÊN GỐC + PANEL THÊM CHỈ SỐ) */}
        {currentTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { title: "Tổng số lượt phân tích AI", value: "1,248 ca", color: "text-green-400" },
                { title: "Người dùng đăng ký mới", value: "342 tài khoản", color: "text-blue-400" },
                { title: "Số loại bệnh trong danh mục", value: "42 chủng loại", color: "text-yellow-400" },
                { title: "Tỷ lệ AI đoán chính xác", value: "94.2%", color: "text-emerald-400" },
              ].map((item, idx) => (
                <div key={idx} className="bg-[#0c1a10] border border-green-950 p-5 rounded-2xl">
                  <span className="text-xs text-gray-400 block mb-1">{item.title}</span>
                  <span className={`text-xl font-black ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>

            <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider flex items-center gap-2"><BarChart3 size={16} className="text-green-400" /> Ca bệnh chẩn đoán gần đây</h3>
                <span className="text-xs text-green-400 cursor-pointer hover:underline flex items-center gap-1">Xem tất cả <ChevronRight size={14} /></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="bg-black/20 text-gray-300 text-xs uppercase font-bold border-b border-green-950">
                    <tr><th className="p-3">Người dùng</th><th className="p-3">Loại cây</th><th className="p-3">Bệnh phát hiện</th><th className="p-3 text-right">Mức độ</th></tr>
                  </thead>
                  <tbody className="divide-y divide-green-950/40">
                    <tr className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-3 text-gray-200">nguyenvana@gmail.com</td><td className="p-3">Lúa</td><td className="p-3 text-green-400 font-semibold">Đạo ôn lá</td>
                      <td className="p-3 text-right"><span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">Nghiêm trọng</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUẢN LÝ THÀNH VIÊN TÀI KHOẢN (GIỮ GỐC) */}
        {currentTab === 'users' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider">Danh sách tài khoản ứng dụng</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-400">
                <thead className="bg-black/20 text-gray-300 text-xs uppercase font-bold border-b border-green-950">
                  <tr><th className="p-3">Họ và tên</th><th className="p-3">Email</th><th className="p-3">Quyền hạn</th><th className="p-3 text-right">Hành động</th></tr>
                </thead>
                <tbody>
                  <tr className="border-b border-green-950/40">
                    <td className="p-3 font-bold text-gray-200">Nguyễn Văn Nông Dân</td><td className="p-3">nongdan@gmail.com</td><td className="p-3"><span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20">User</span></td>
                    <td className="p-3 text-right"><button onClick={() => alert("Đã khóa tài khoản thành công")} className="text-xs text-red-400 hover:underline">Khóa tài khoản</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DUYỆT ĐANG KÝ THÀNH VIÊN THEO SƠ ĐỒ USE CASE */}
        {currentTab === 'approve' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-yellow-400 uppercase tracking-wider">Hàng đợi kiểm duyệt đăng ký từ nông hộ</h3>
            {pendingUsers.length === 0 ? <p className="text-xs text-gray-500">Hiện tại không có yêu cầu nào mới.</p> : (
              <div className="space-y-2">
                {pendingUsers.map(user => (
                  <div key={user.id} className="bg-black/20 p-4 rounded-xl flex justify-between items-center border border-green-950/40">
                    <div><h4 className="font-bold text-sm text-white">{user.name}</h4><p className="text-xs text-gray-500">{user.email} • Gửi ngày: {user.date}</p></div>
                    <div className="flex gap-2">
                      <button onClick={() => { alert("Đã duyệt phê duyệt!"); setPendingUsers([]); }} className="bg-green-600 text-black p-2 rounded-lg"><Check size={16} /></button>
                      <button onClick={() => setPendingUsers([])} className="bg-red-500/20 text-red-400 p-2 rounded-lg"><X size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: DANH MỤC BỆNH CÂY & GÁN NHÃN DỮ LIỆU */}
        {currentTab === 'diseases' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider">Cơ sở dữ liệu gán nhãn cây trồng học</h3></div>
            <div className="border border-dashed border-green-900/40 p-6 text-center rounded-xl bg-black/10">
              <p className="text-xs text-gray-400 mb-2">Tải ảnh cây trồng thực địa bị nhiễm bệnh mới để gán nhãn mở rộng tập dữ liệu cho AI</p>
              <button onClick={() => alert("Chọn tệp ảnh mô phỏng để gán nhãn tác nhân")} className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-xs font-bold hover:bg-white/10">Upload hình ảnh gốc & Gán Nhãn</button>
            </div>
          </div>
        )}

        {/* TAB 5: ĐIỀU CHỈNH CẤU HÌNH PROMPT AI LINH HOẠT */}
        {currentTab === 'prompt' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider flex items-center gap-1"><Cpu size={16} /> Quản lý kỹ sư tham số Prompt Hệ thống</h3>
            <div className="space-y-2">
              <label className="text-xs text-gray-400 block">System Instruction (Chỉ thị ràng buộc cấu trúc JSON ép cho AI):</label>
              <textarea value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows="5" className="w-full bg-[#0a1a0f] border border-green-900/60 rounded-xl p-3 text-xs focus:outline-none focus:border-green-500 font-mono text-green-300"></textarea>
            </div>
            <button onClick={() => alert("Hệ thống đã lưu lại cấu hình cấu trúc Prompt mới thành công!")} className="bg-green-600 text-black px-4 py-2 rounded-xl font-bold text-xs">Lưu tham số</button>
          </div>
        )}

        {/* TAB 6: NHẬT KÝ VẬN HÀNH LOG LỖI (AUDIT TRAIL LOGS) */}
        {currentTab === 'logs' && (
          <div className="bg-[#0c1a10] border border-green-950 rounded-2xl p-6 space-y-3">
            <h3 className="font-bold text-sm text-red-400 uppercase tracking-wider flex items-center gap-1"><ShieldAlert size={16} /> Nhật ký theo dõi Log vận hành hệ thống</h3>
            <div className="space-y-2 font-mono text-xs">
              {systemLogs.map(log => (
                <div key={log.id} className="p-3 bg-black/30 rounded-xl border border-green-950/40 flex gap-4 items-center">
                  <span className={`font-bold text-[10px] px-2 py-0.5 rounded ${log.type === 'ERROR' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>{log.type}</span>
                  <span className="text-gray-500">{log.time}</span>
                  <span className="text-gray-300">{log.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}