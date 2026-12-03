export const AuthRedisKeys = {
  // Access token JTI hash per session
  accessToken: (sessionId: string) => `auth:access:${sessionId}`,

  // Refresh token JTI hash per session
  refreshToken: (sessionId: string) => `auth:refresh:${sessionId}`,

  // Global logout timestamp per user
  revokedUser: (userId: string) => `auth:revoked:user:${userId}`,

  // All active session IDs for a user
  userSessions: (userId: string) => `auth:user:sessions:${userId}`,

  activeSession: (sessionId: string) => `auth:session:${sessionId}`,

  refreshBlacklist: (hashedJti: string) => `refresh:blacklist:${hashedJti}`,

  // Optional device index
  devices: (userId: string) => `auth:user:${userId}:devices`,

  // Password Reset
  passwordReset: (tokenHash: string) => `auth:password-reset:${tokenHash}`,

  passwordResetUser: (userId: string) => `auth:password-reset:user:${userId}`,

  passwordResetRateLimit: (userId: string) =>
    `auth:password-reset:rate:${userId}`,
};


export const OTP_REDIS_KEYS = {
  CODE: (channel: string, purpose: string, destination: string) =>
    `otp:${channel}:${purpose}:${destination}`,

  ATTEMPTS: (channel: string, purpose: string, destination: string) =>
    `otp:attempts:${channel}:${purpose}:${destination}`,

  COOLDOWN: (channel: string, purpose: string, destination: string) =>
    `otp:cooldown:${channel}:${purpose}:${destination}`,

  VERIFIED: (channel: string, purpose: string, destination: string) =>
    `otp:verified:${channel}:${purpose}:${destination}`,
} as const;