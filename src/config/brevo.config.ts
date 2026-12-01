export default () => ({
  brevo: {
    apiKey: process.env.BREVO_API_KEY,
    senderEmail: process.env.BREVO_SENDER_EMAIL,
    senderName: process.env.BREVO_SENDER_NAME,
    adminWebUrl: process.env.ADMIN_WEB_URL,
    passwordResetTokenTtl: Number(process.env.PASSWORD_RESET_TOKEN_TTL),
  },
});
