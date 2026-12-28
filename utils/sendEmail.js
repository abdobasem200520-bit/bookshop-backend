const nodemailer = require("nodemailer");
const https = require("https");

const isJsonTransport = () =>
  process.env.NODE_ENV === "test" || process.env.EMAIL_TRANSPORT === "json";

const isEmailJsTransport = () => process.env.EMAIL_TRANSPORT === "emailjs";

const createTransport = () => {
  if (isJsonTransport()) {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
};

// A reset link buried in a plain-text body is hard to tap on a phone, so give
// it an Arabic call to action and a line of its own. Everything else passes
// through untouched.
const formatMessage = (body) => {
  const link = body.match(/https?:\/\/\S+/);
  if (!link) return body;
  return [
    "اضغط على الرابط ده لإعادة تعيين كلمة المرور:",
    "",
    link[0],
    "",
    "الرابط صالح لمدة 10 دقائق. لو مش انت اللي طلبت ده، اتجاهل الرسالة.",
  ].join("\n");
};

// EmailJS delivers over HTTPS (port 443), which is the only way to send mail
// from a Render free web service, where outbound SMTP ports are blocked.
const sendWithEmailJs = ({ to, subject, html, text }) =>
  new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      service_id: process.env.EMAILJS_SERVICE_ID,
      template_id: process.env.EMAILJS_TEMPLATE_ID,
      user_id: process.env.EMAILJS_PUBLIC_KEY,
      accessToken: process.env.EMAILJS_PRIVATE_KEY,
      template_params: {
        to_email: to,
        subject,
        message: formatMessage(text || html || ""),
      },
    });

    const request = https.request(
      {
        hostname: "api.emailjs.com",
        path: "/api/v1.0/email/send",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (response) => {
        let body = "";
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          if (response.statusCode >= 200 && response.statusCode < 300) {
            console.log(`[email:emailjs] to=${to} subject=${subject}`);
            resolve({ messageId: `emailjs-${Date.now()}`, response: body });
            return;
          }
          reject(
            new Error(`EmailJS send failed (${response.statusCode}): ${body}`)
          );
        });
      }
    );

    request.on("error", reject);
    request.write(payload);
    request.end();
  });

const sendEmail = async ({ to, subject, html, text }) => {
  if (isEmailJsTransport()) {
    return sendWithEmailJs({ to, subject, html, text });
  }

  const transporter = createTransport();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    html,
    text,
  });

  if (isJsonTransport()) {
    console.log(`[email:json] to=${to} subject=${subject}\n${text || ""}`);
  }
  return info;
};

module.exports = sendEmail;
