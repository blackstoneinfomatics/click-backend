export default () => ({
  otp: {
    provider: process.env.OTP_PROVIDER || 'console',

    length: Number(process.env.OTP_LENGTH ?? 6),

    expirySeconds: Number(process.env.OTP_EXPIRY_SECONDS ?? 300),

    resendCooldownSeconds: Number(
      process.env.OTP_RESEND_COOLDOWN_SECONDS ?? 60,
    ),

    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
    
     verificationTokenExpirySeconds: Number(
    process.env.OTP_VERIFICATION_TOKEN_EXPIRY_SECONDS ?? 300,
  ),
    hashSecret: process.env.OTP_HASH_SECRET,
  },
});
