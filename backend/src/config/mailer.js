  // src/config/mailer.js
  const nodemailer = require('nodemailer');

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  /**
   * Gửi mã OTP qua email
   */
  const sendOtpEmail = async (toEmail, otpCode, type = 'register') => {
    const subject = type === 'register'
      ? '🌿 Smart Agri AI - Mã xác thực đăng ký tài khoản'
      : '🔐 Smart Agri AI - Mã xác thực đổi mật khẩu';

    const action = type === 'register' ? 'đăng ký tài khoản' : 'đổi mật khẩu';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #0a1a0f; color: white; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #16a34a, #059669); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: white;">🌿 Smart Agri AI</h1>
          <p style="margin: 8px 0 0; opacity: 0.8; font-size: 13px;">Hệ thống nhận diện bệnh lá cây bằng AI</p>
        </div>
        <div style="padding: 32px 24px;">
          <p style="color: #86efac; margin-top: 0;">Xin chào,</p>
          <p style="color: #d1fae5;">Bạn vừa yêu cầu <strong>${action}</strong> trên hệ thống Smart Agri AI.</p>
          <p style="color: #d1fae5;">Mã OTP của bạn là:</p>
          <div style="background: #0f2314; border: 2px solid #16a34a; border-radius: 12px; padding: 20px; text-align: center; margin: 16px 0;">
            <span style="font-size: 40px; font-weight: 900; letter-spacing: 12px; color: #4ade80;">${otpCode}</span>
          </div>
          <p style="color: #6b7280; font-size: 12px;">⏰ Mã có hiệu lực trong <strong style="color: #fbbf24;">5 phút</strong>. Không chia sẻ mã này với bất kỳ ai.</p>
          <p style="color: #6b7280; font-size: 11px; margin-bottom: 0; border-top: 1px solid #1f2937; padding-top: 16px;">Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Smart Agri AI" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject,
      html,
    });
  };

  module.exports = { sendOtpEmail };
