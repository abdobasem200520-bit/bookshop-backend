const emailTemplate = ({ title, message, code }) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
    <h2 style="color:#111">${title}</h2>
    <p style="color:#444;line-height:1.6">${message}</p>
    ${code ? `<p style="font-size:28px;letter-spacing:6px;font-weight:bold;color:#0a7">${code}</p>` : ""}
    <p style="color:#999;font-size:12px">This message was sent automatically, please do not reply.</p>
  </div>
`;

module.exports = emailTemplate;
