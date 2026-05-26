import React, { useState } from 'react';
import { Upload, Search, History, LogOut, Leaf, AlertTriangle, CheckCircle, RefreshCw, User, ShieldAlert, Download, Share2, KeyRound, Save, Bell } from 'lucide-react';

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.2-11b-vision-preview";
const API_KEY = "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";

const PROMPT = `Bạn là một chuyên gia nông nghiệp hàng đầu với 20 năm kinh nghiệm chuyên về bệnh học thực vật. 
Hãy phân tích hình ảnh lá cây này thật kỹ và trả về một chuỗi JSON DUY NHẤT có cấu trúc chính xác như sau, không chứa thêm bất kỳ đoạn text giải thích hay ký tự markdown nào bên ngoài:
{
  "plant_type": "Tên loại cây (Ví dụ: lúa, cà phê, cà chua...)",
  "disease_name": "Tên bệnh bằng tiếng Việt (Nếu cây khỏe mạnh ghi 'Khỏe mạnh')",
  "scientific_name": "Tên khoa học của tác nhân gây bệnh",
  "confidence": 95,
  "severity_label": "Mức độ nhiễm bệnh (Chọn 1 trong: Không có / Nhẹ / Trung bình / Nghiêm trọng)",
  "symptoms": ["Triệu chứng quan sát được 1", "Triệu chứng quan sát được 2"],
  "treatment": ["Bước điều trị cụ thể 1 kèm tên thuốc hoặc phân bón gợi ý", "Bước điều trị cụ thể 2"]
}
Lưu ý quan trọng: Hãy đưa ra tên các loại thuốc bảo vệ thực vật hoặc phương pháp sinh học thực tế, phổ biến tại Việt Nam để người nông dân có thể áp dụng ngay.`;

export default function Dashboard() {
  const [subTab, setSubTab] = useState('diagnose'); // diagnose | history | profile | security
  const [phase, setPhase] = useState("upload"); // upload | loading | result
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Mock dữ liệu bổ sung bám sát sơ đồ Use Case
  const [historyList] = useState([
    { id: 1, date: "2026-05-25", plant: "Lúa", disease: "Đạo ôn lá", severity: "Nghiêm trọng" },
    { id: 2, date: "2026-05-20", plant: "Cà chua", disease: "Khỏe mạnh", severity: "Không có" }
  ]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setPhase("upload");
    setResult(null);
    setErrorMsg("");
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setPhase("loading");
    setErrorMsg("");

    try {
      const base64Image = await convertToBase64(selectedFile);
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          max_tokens: 1000,
          temperature: 0.2,
          messages: [
            {
              role: "user",
              content: [
                { type: "image_url", image_url: { url: `data:${selectedFile.type};base64,${base64Image}` } },
                { type: "text", text: PROMPT },
              ],
            },
          ],
        }),
      });

      if (!response.ok) throw new Error(`Lỗi kết nối API (Status: ${response.status})`);

      const data = await response.json();
      const aiResponseText = data.choices?.[0]?.message?.content || "";
      const cleanJsonString = aiResponseText.replace(/```json|```/g, "").trim();
      setResult(JSON.parse(cleanJsonString));
      setPhase("result");
    } catch (err) {
      console.error(err);
      setErrorMsg("Không thể phân tích ảnh. Vui lòng kiểm tra lại chất lượng ảnh hoặc kết nối mạng.");
      setPhase("upload");
    }
  };

  const resetUpload = () => {
    setPhase("upload");
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setErrorMsg("");
  };

  return (
    <div className="min-h-screen bg-[#0a1a0f] text-white font-sans flex flex-col">
      {/* Navigation Top Bar */}
      <nav className="border-b border-green-900/30 bg-[#0f2314] p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setSubTab('diagnose'); resetUpload(); }}>
          <div className="bg-green-500 p-1.5 rounded-lg"><Leaf size={20} className="text-[#0a1a0f]" /></div>
          <span className="font-bold text-xl tracking-tight text-green-400">Smart Agri</span>
        </div>

        {/* Thanh Menu chức năng mở rộng cho User */}
        <div className="flex gap-6 text-xs font-bold text-green-200/60 uppercase tracking-wider">
          <button onClick={() => setSubTab('diagnose')} className={`hover:text-green-400 transition-all ${subTab === 'diagnose' && 'text-green-400 border-b-2 border-green-400 pb-1'}`}>Chẩn đoán AI</button>
          <button onClick={() => setSubTab('history')} className={`hover:text-green-400 transition-all ${subTab === 'history' && 'text-green-400 border-b-2 border-green-400 pb-1'}`}>Lịch sử quét</button>
          <button onClick={() => setSubTab('profile')} className={`hover:text-green-400 transition-all ${subTab === 'profile' && 'text-green-400 border-b-2 border-green-400 pb-1'}`}>Hồ sơ nông hộ</button>
          <button onClick={() => setSubTab('security')} className={`hover:text-green-400 transition-all ${subTab === 'security' && 'text-green-400 border-b-2 border-green-400 pb-1'}`}>Bảo mật</button>
        </div>

        <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="text-red-400 hover:bg-red-500/10 p-2 rounded-full transition-all"><LogOut size={20} /></button>
      </nav>

      {/* Thông báo đẩy từ hệ thống dịch rầy nâu */}
      <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-xs px-6 py-2.5 flex items-center gap-2">
        <Bell size={14} className="animate-bounce" /> <span>Cảnh báo hệ thống: Khu vực lân cận của bạn đang xuất hiện dịch rầy nâu trên lúa mùa!</span>
      </div>

      <main className="max-w-3xl mx-auto p-6 flex-1 w-full">
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-6 flex items-center gap-3 text-red-400 text-sm">
            <AlertTriangle size={20} /> <span>{errorMsg}</span>
          </div>
        )}

        {/* SUBTAB 1: CHẨN ĐOÁN AI (GIỮ NGUYÊN GỐC) */}
        {subTab === 'diagnose' && (
          <>
            <header className="text-center my-6">
              <h1 className="text-3xl font-extrabold mb-2 bg-gradient-to-r from-green-400 to-emerald-200 bg-clip-text text-transparent">Bác Sĩ Cây Trồng AI</h1>
              <p className="text-green-200/50 text-sm">Tải ảnh hoặc mở camera chụp cấu trúc bệnh lá để nhận diện.</p>
            </header>

            {phase === "upload" && (
              <div className="space-y-6">
                {!previewUrl ? (
                  <div className="bg-[#0f2314] border-2 border-dashed border-green-800/40 rounded-3xl p-12 text-center hover:border-green-500/50 transition-all cursor-pointer group">
                    <input type="file" className="hidden" id="leaf-upload" accept="image/*" onChange={handleFileChange} />
                    <label htmlFor="leaf-upload" className="cursor-pointer">
                      <div className="bg-green-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                        <Upload className="text-green-400" size={28} />
                      </div>
                      <h3 className="text-lg font-bold mb-1">Chọn hoặc chụp ảnh lá cây</h3>
                      <p className="text-xs text-green-200/40">Chấp nhận JPG, PNG, WebP</p>
                    </label>
                  </div>
                ) : (
                  <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl overflow-hidden p-4 space-y-4">
                    <img src={previewUrl} alt="Preview" className="w-full max-h-72 object-cover rounded-2xl" />
                    <div className="flex gap-3">
                      <button onClick={resetUpload} className="w-1/3 py-3 border border-green-800 text-green-400 rounded-xl font-bold text-sm hover:bg-green-950/30 transition-all">Chọn ảnh khác</button>
                      <button onClick={handleAnalyze} className="w-2/3 py-3 bg-gradient-to-r from-green-600 to-emerald-500 text-[#0a1a0f] rounded-xl font-bold text-sm shadow-lg shadow-green-500/20 hover:brightness-110 transition-all flex items-center justify-center gap-2">
                        <Search size={18} /> Bắt đầu chẩn đoán
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {phase === "loading" && (
              <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl p-12 text-center space-y-4 animate-pulse">
                <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <h3 className="text-lg font-bold text-green-400">Trí tuệ nhân tạo đang phân tích cấu trúc lá...</h3>
              </div>
            )}

            {phase === "result" && result && (
              <div className="space-y-6">
                <div className="bg-[#0f2314] border border-green-900/40 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-start border-b border-green-900/30 pb-4">
                    <div>
                      <span className="text-xs font-bold text-green-400 bg-green-500/10 px-2.5 py-1 rounded-full uppercase tracking-wider">{result.plant_type}</span>
                      <h2 className="text-2xl font-black text-white mt-2">🌿 {result.disease_name}</h2>
                      {result.scientific_name && <p className="text-xs text-green-300/50 italic mt-0.5">Tên khoa học: {result.scientific_name}</p>}
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-green-200/40 block">Độ chính xác</span>
                      <span className="text-xl font-black text-emerald-400">{result.confidence}%</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-sm bg-white/5 p-3 rounded-xl">
                    <span className="text-green-200/60">Mức độ nghiêm trọng:</span>
                    <span className={`font-bold px-3 py-1 rounded-full text-xs ${result.severity_label === 'Nghiêm trọng' ? 'bg-red-500/20 text-red-400' : result.severity_label === 'Trung bình' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>{result.severity_label}</span>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-green-400">🏷 Triệu chứng lâm sàng</h4>
                    <div className="flex flex-wrap gap-2">
                      {result.symptoms.map((symptom, idx) => <span key={idx} className="bg-green-900/20 border border-green-800/30 text-green-200 text-xs px-3 py-1.5 rounded-xl">• {symptom}</span>)}
                    </div>
                  </div>
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-green-400">💊 Hướng dẫn điều trị chi tiết</h4>
                    <div className="space-y-2.5">
                      {result.treatment.map((step, idx) => (
                        <div key={idx} className="flex gap-3 text-sm leading-relaxed items-start">
                          <div className="bg-gradient-to-br from-green-600 to-emerald-500 text-[#0a1a0f] text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</div>
                          <p className="text-green-100/80">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Hai nút chức năng bổ sung: Lưu/Xuất và chia sẻ */}
                  <div className="flex gap-2 pt-2 border-t border-green-900/10">
                    <button onClick={() => alert("Hệ thống kết xuất File báo cáo PDF thành công!")} className="flex-1 bg-white/5 hover:bg-white/10 text-xs py-2 rounded-lg flex items-center justify-center gap-1"><Download size={14} /> Xuất PDF</button>
                    <button onClick={() => alert("Đã sao chép đường dẫn chia sẻ nông hộ!")} className="flex-1 bg-white/5 hover:bg-white/10 text-xs py-2 rounded-lg flex items-center justify-center gap-1"><Share2 size={14} /> Chia sẻ kết quả</button>
                  </div>
                </div>
                <button onClick={resetUpload} className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 transition-all rounded-xl font-bold text-sm flex items-center justify-center gap-2 text-green-400">
                  <RefreshCw size={16} /> Tiếp tục kiểm tra lá cây khác
                </button>
              </div>
            )}
          </>
        )}

        {/* SUBTAB 2: LỊCH SỬ KHU VỰC KHÁM */}
        {subTab === 'history' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider">Lịch sử bệnh dịch nông hộ</h3>
              <input type="date" className="bg-[#0a1a0f] border border-green-900/40 rounded-xl px-3 py-1.5 text-xs focus:outline-none" />
            </div>
            <div className="space-y-2">
              {historyList.map(item => (
                <div key={item.id} className="bg-black/20 p-4 rounded-xl flex justify-between items-center border border-green-950/40">
                  <div>
                    <h4 className="font-bold text-sm">{item.plant} - {item.disease}</h4>
                    <p className="text-[11px] text-gray-500">{item.date}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-md font-bold ${item.severity === 'Nghiêm trọng' ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>{item.severity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 3: CẬP NHẬT HỒ SƠ NÔNG HỘ */}
        {subTab === 'profile' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-6">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider">Thông tin nông hộ & Vùng canh tác</h3>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-green-500/10 rounded-full border border-green-500/30 flex items-center justify-center text-green-400 font-bold">AGRI</div>
              <button onClick={() => alert("Chọn file ảnh đại diện mới")} className="bg-white/5 px-3 py-1.5 rounded-lg text-xs hover:bg-white/10">Thay ảnh hồ sơ</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] text-gray-400 block mb-1">Tên chủ nông hộ</label>
                <input type="text" defaultValue="Nguyễn Văn Đại Điền" className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-[11px] text-gray-400 block mb-1">Tọa độ/Địa chỉ vườn mẫu</label>
                <input type="text" defaultValue="Khu thực nghiệm An Giang" className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none" />
              </div>
            </div>
            <button onClick={() => alert("Đã cập nhật dữ liệu hồ sơ")} className="bg-green-600 px-4 py-2 rounded-xl text-black font-bold text-xs flex items-center gap-1"><Save size={14} /> Lưu thay đổi</button>
          </div>
        )}

        {/* SUBTAB 4: ĐỔI MẬT KHẨU CẦN OTP */}
        {subTab === 'security' && (
          <div className="bg-[#0f2314] rounded-2xl p-6 border border-green-950 space-y-4 max-w-md mx-auto">
            <h3 className="font-bold text-sm text-green-400 uppercase tracking-wider flex items-center gap-1"><KeyRound size={16} /> Thay đổi mật khẩu tài khoản</h3>
            <div className="space-y-3">
              <input type="password" placeholder="Mật khẩu hiện hành" className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none" />
              <input type="password" placeholder="Mật khẩu mới an toàn" className="w-full bg-[#0a1a0f] border border-green-900/40 rounded-xl p-3 text-sm focus:outline-none" />
              <button onClick={() => alert("Hệ thống bảo mật đã gửi mã xác thực OTP 6 số về hòm thư Email đăng ký của bạn!")} className="w-full bg-green-600 text-black font-black text-xs py-3 rounded-xl transition-all">Nhận OTP xác nhận đổi mật khẩu</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}