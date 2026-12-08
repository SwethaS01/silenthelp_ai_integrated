const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ── OTP email ──────────────────────────────────────────────
const sendOTPEmail = async (to, otp) => {
  await transporter.sendMail({
    from: `"SilentHelp" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Your SilentHelp OTP Code",
    html: `
      <div style="font-family:Arial,sans-serif;padding:20px;background:#0f172a;color:white">
        <h2>SilentHelp Login OTP</h2>
        <p>Your OTP is:</p>
        <h1 style="letter-spacing:4px;color:#38bdf8">${otp}</h1>
        <p>This OTP is valid for 5 minutes.</p>
      </div>
    `
  });
};

// ── Contact form email → sent to owner ────────────────────
const sendContactEmail = async ({ name, email, phone, subject, message }) => {
  await transporter.sendMail({
    from: `"SilentHelp Contact" <${process.env.EMAIL_USER}>`,
    to:   process.env.OWNER_EMAIL || process.env.EMAIL_USER,   // owner's inbox
    replyTo: email,                                             // reply goes to sender
    subject: `📬 New Contact Message: ${subject || "No Subject"}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#2EFFA0,#9B8FFF);padding:24px 30px">
          <h2 style="margin:0;color:#0f172a;font-size:1.4rem">📬 New Contact Message</h2>
          <p style="margin:4px 0 0;color:#1e293b;font-size:0.9rem">Received via SilentHelp Contact Form</p>
        </div>
        <div style="padding:30px">
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <td style="padding:10px 0;color:#94a3b8;font-size:0.85rem;width:100px">Name</td>
              <td style="padding:10px 0;font-weight:600;color:#f1f5f9">${name}</td>
            </tr>
            <tr style="border-top:1px solid #1e293b">
              <td style="padding:10px 0;color:#94a3b8;font-size:0.85rem">Email</td>
              <td style="padding:10px 0"><a href="mailto:${email}" style="color:#2EFFA0">${email}</a></td>
            </tr>
            <tr style="border-top:1px solid #1e293b">
              <td style="padding:10px 0;color:#94a3b8;font-size:0.85rem">Phone</td>
              <td style="padding:10px 0;color:#f1f5f9">${phone || "Not provided"}</td>
            </tr>
            <tr style="border-top:1px solid #1e293b">
              <td style="padding:10px 0;color:#94a3b8;font-size:0.85rem">Subject</td>
              <td style="padding:10px 0;color:#f1f5f9">${subject || "General Inquiry"}</td>
            </tr>
          </table>
          <div style="margin-top:24px;padding:20px;background:#1e293b;border-radius:10px;border-left:4px solid #2EFFA0">
            <p style="margin:0 0 8px;color:#94a3b8;font-size:0.8rem;text-transform:uppercase;letter-spacing:1px">Message</p>
            <p style="margin:0;color:#f1f5f9;line-height:1.7;white-space:pre-wrap">${message}</p>
          </div>
          <p style="margin-top:20px;font-size:0.78rem;color:#475569">
            💡 Hit <b>Reply</b> to respond directly to ${name} at ${email}
          </p>
        </div>
        <div style="padding:16px 30px;background:#1e293b;text-align:center">
          <p style="margin:0;font-size:0.75rem;color:#475569">SilentHelp — Contact Form Notification</p>
        </div>
      </div>
    `
  });
};

module.exports = { sendOTPEmail, sendContactEmail };
