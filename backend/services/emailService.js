const nodemailer = require('nodemailer');

let transporter;

function createTransporter() {
  if (process.env.NODE_ENV === 'test') {
    return null;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM) {
    if (process.env.NODE_ENV === 'production') {
      const error = new Error('Email delivery is not configured.');
      error.code = 'EMAIL_NOT_CONFIGURED';
      throw error;
    }
    return null;
  }

  const port = Number(SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    const error = new Error('SMTP_PORT must be a valid TCP port.');
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE.toLowerCase() === 'true'
        : port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }

  return transporter;
}

async function sendCodeEmail({ to, code, purpose }) {
  const mailTransport = createTransporter();
  if (!mailTransport) {
    return false;
  }

  const isPasswordReset = purpose === 'password-reset';
  const expiryMinutes = isPasswordReset ? 15 : 10;
  const subject = isPasswordReset ? 'Reset your TableTurn password' : 'Verify your TableTurn email';
  const instruction = isPasswordReset
    ? 'Use this code to reset your TableTurn password.'
    : 'Use this code to verify your TableTurn email address.';
  const text = `${instruction}\n\n${code}\n\nThis code expires in ${expiryMinutes} minutes. If you did not request it, you can ignore this email.`;
  const html = `<p>${instruction}</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>This code expires in ${expiryMinutes} minutes. If you did not request it, you can ignore this email.</p>`;

  try {
    await mailTransport.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    console.error(
      '[Email] SMTP delivery failed:',
      error && error.code ? error.code : 'UNKNOWN',
    );
    const deliveryError = new Error('Email delivery failed.');
    deliveryError.code = 'EMAIL_SEND_FAILED';
    throw deliveryError;
  }

  return true;
}

module.exports = { sendCodeEmail };
