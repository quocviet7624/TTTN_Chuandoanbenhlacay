import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Camera, Pill, History, Bell, ArrowRight, Sparkles, Shield, Zap } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen text-white font-sans" style={{ background: 'linear-gradient(135deg, #0d1b2a 0%, #0f2318 40%, #1a0f2e 100%)' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
        * { font-family: 'Inter', sans-serif; box-sizing: border-box; }
        .glow-green { box-shadow: 0 0 40px rgba(52,211,153,0.15); }
        .glow-purple { box-shadow: 0 0 40px rgba(167,139,250,0.15); }
        .gradient-text {
          background: linear-gradient(90deg, #34d399, #818cf8, #f472b6);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .card-hover {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .card-hover:hover {
          transform: translateY(-4px);
        }
        .btn-primary {
          background: linear-gradient(135deg, #34d399, #6366f1);
          color: #0d1b2a;
          font-weight: 900;
          border: none;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .btn-primary:hover { opacity: 0.9; filter: brightness(1.1); }
        .btn-outline {
          background: transparent;
          border: 1px solid rgba(129,140,248,0.4);
          color: #a5b4fc;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-outline:hover { background: rgba(99,102,241,0.1); }
        .chip {
          background: linear-gradient(135deg, rgba(52,211,153,0.1), rgba(99,102,241,0.1));
          border: 1px solid rgba(129,140,248,0.2);
          color: #c4b5fd;
        }
        .noise-bg {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
        }
      `}</style>

      {/* Ambient blobs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.08) 0%, transparent 70%)' }}/>
        <div style={{ position: 'absolute', top: '30%', right: '-10%', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)' }}/>
        <div style={{ position: 'absolute', bottom: '-5%', left: '30%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(244,114,182,0.06) 0%, transparent 70%)' }}/>
      </div>

      {/* NAV */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, backdropFilter: 'blur(20px)', background: 'rgba(13,27,42,0.8)', borderBottom: '1px solid rgba(129,140,248,0.1)', padding: '16px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: 'linear-gradient(135deg, #34d399, #6366f1)', padding: '8px', borderRadius: '12px', display: 'flex' }}>
            <Leaf size={18} color="#0d1b2a" />
          </div>
          <span style={{ fontWeight: 900, fontSize: '18px', background: 'linear-gradient(90deg, #34d399, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Smart Agri AI</span>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-outline" onClick={() => navigate('/login')} style={{ padding: '8px 22px', borderRadius: '12px', fontSize: '13px', fontWeight: 700 }}>
            Đăng nhập
          </button>
          <button className="btn-primary" onClick={() => navigate('/register')} style={{ padding: '8px 22px', borderRadius: '12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            Đăng ký <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '100px 24px 80px', maxWidth: '720px', margin: '0 auto' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(129,140,248,0.25)', borderRadius: '100px', padding: '6px 16px', marginBottom: '28px' }}>
          <Sparkles size={13} color="#818cf8" />
          <span style={{ fontSize: '12px', color: '#a5b4fc', fontWeight: 700 }}>Powered by Groq Vision AI</span>
        </div>

        <h1 style={{ fontSize: 'clamp(38px, 6vw, 60px)', fontWeight: 900, lineHeight: 1.1, marginBottom: '24px', letterSpacing: '-1.5px' }}>
          Chẩn đoán bệnh lá cây<br />
          <span className="gradient-text">nhanh chóng & chính xác</span>
        </h1>
        <p style={{ color: 'rgba(196,229,213,0.5)', fontSize: '16px', lineHeight: 1.7, marginBottom: '40px', maxWidth: '480px', margin: '0 auto 40px' }}>
          Chỉ cần chụp ảnh lá cây — hệ thống AI sẽ tự động nhận diện bệnh và đưa ra hướng dẫn điều trị phù hợp trong vài giây.
        </p>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn-primary" onClick={() => navigate('/register')} style={{ padding: '14px 32px', borderRadius: '14px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 30px rgba(52,211,153,0.25)' }}>
            Bắt đầu miễn phí <ArrowRight size={16} />
          </button>
          <button className="btn-outline" onClick={() => navigate('/login')} style={{ padding: '14px 32px', borderRadius: '14px', fontSize: '14px', fontWeight: 700 }}>
            Đăng nhập
          </button>
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginTop: '60px', flexWrap: 'wrap' }}>
          {[
            { val: '95%', label: 'Độ chính xác' },
            { val: '<3s', label: 'Thời gian phân tích' },
            { val: '12+', label: 'Loại cây hỗ trợ' },
          ].map(({ val, label }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 900, background: 'linear-gradient(90deg, #34d399, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{val}</div>
              <div style={{ fontSize: '12px', color: 'rgba(196,229,213,0.4)', marginTop: '4px' }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 24px', borderTop: '1px solid rgba(129,140,248,0.08)', borderBottom: '1px solid rgba(129,140,248,0.08)' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <h2 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-0.5px' }}>Hệ thống có gì?</h2>
            <p style={{ color: 'rgba(196,229,213,0.4)', fontSize: '14px', marginTop: '8px' }}>Mọi thứ bạn cần để bảo vệ mùa vụ</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
            {[
              { icon: Camera, title: 'Nhận diện qua ảnh', desc: 'Chụp hoặc tải ảnh lá cây — hệ thống phân tích và trả kết quả trong vài giây.', color: '#34d399', bg: 'rgba(52,211,153,0.08)', border: 'rgba(52,211,153,0.15)' },
              { icon: Pill, title: 'Hướng dẫn điều trị', desc: 'Gợi ý thuốc và cách xử lý phù hợp cho từng loại bệnh được phát hiện.', color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.15)' },
              { icon: History, title: 'Lưu lịch sử', desc: 'Toàn bộ kết quả được lưu lại, dễ tra cứu và theo dõi theo ngày.', color: '#38bdf8', bg: 'rgba(56,189,248,0.08)', border: 'rgba(56,189,248,0.15)' },
              { icon: Bell, title: 'Cảnh báo dịch bệnh', desc: 'Thông báo khi khu vực lân cận có dấu hiệu bùng phát dịch bệnh.', color: '#fb923c', bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.15)' },
            ].map(({ icon: Icon, title, desc, color, bg, border }) => (
              <div key={title} className="card-hover" style={{ background: bg, border: `1px solid ${border}`, borderRadius: '20px', padding: '24px', backdropFilter: 'blur(10px)' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Icon size={22} color={color} />
                </div>
                <h3 style={{ fontWeight: 800, fontSize: '15px', marginBottom: '8px' }}>{title}</h3>
                <p style={{ color: 'rgba(196,229,213,0.45)', fontSize: '13px', lineHeight: 1.6 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CROPS */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: '720px', margin: '0 auto', padding: '80px 24px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>Các loại cây đang hỗ trợ</h2>
        <p style={{ color: 'rgba(196,229,213,0.4)', fontSize: '13px', marginBottom: '28px' }}>Danh sách đang được mở rộng liên tục</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center', marginBottom: '64px' }}>
          {['🌾 Lúa', '☕ Cà phê', '🥭 Xoài', '🌶 Hồ tiêu', '🍅 Cà chua', '🌽 Ngô', '🍈 Sầu riêng', '🐉 Thanh long', '🫑 Ớt', '🍠 Khoai lang', '🍉 Dưa hấu', '+ nhiều hơn'].map((crop, i) => {
            const colors = ['#34d399','#a78bfa','#38bdf8','#fb923c','#f472b6','#facc15'];
            const c = colors[i % colors.length];
            return (
              <span key={crop} style={{ background: `${c}10`, border: `1px solid ${c}25`, color: c, fontSize: '12px', padding: '7px 16px', borderRadius: '100px', fontWeight: 600 }}>
                {crop}
              </span>
            );
          })}
        </div>

        {/* CTA */}
        <div style={{ background: 'linear-gradient(135deg, rgba(52,211,153,0.06), rgba(99,102,241,0.1), rgba(244,114,182,0.06))', border: '1px solid rgba(129,140,248,0.15)', borderRadius: '28px', padding: '56px 40px', backdropFilter: 'blur(20px)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: '100px', padding: '5px 14px', marginBottom: '20px' }}>
            <Shield size={12} color="#34d399" />
            <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 700 }}>Miễn phí · Không cài đặt</span>
          </div>
          <h3 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '10px', letterSpacing: '-0.5px' }}>Sẵn sàng bảo vệ mùa vụ?</h3>
          <p style={{ color: 'rgba(196,229,213,0.4)', fontSize: '14px', marginBottom: '32px' }}>Chỉ cần ảnh lá cây — AI làm phần còn lại.</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn-primary" onClick={() => navigate('/register')} style={{ padding: '14px 32px', borderRadius: '14px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 30px rgba(52,211,153,0.2)' }}>
              Đăng ký ngay <ArrowRight size={16} />
            </button>
            <button className="btn-outline" onClick={() => navigate('/login')} style={{ padding: '14px 32px', borderRadius: '14px', fontSize: '14px', fontWeight: 700 }}>
              Đăng nhập
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ position: 'relative', zIndex: 1, borderTop: '1px solid rgba(129,140,248,0.08)', padding: '24px', textAlign: 'center', color: 'rgba(196,229,213,0.2)', fontSize: '12px' }}>
        © 2025 Smart Agri AI · Đà Nẵng, Việt Nam
      </footer>
    </div>
  );
}