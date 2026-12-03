export const VERIFY_OTP_SCRIPT = `
local otpKey = KEYS[1]
local attemptsKey = KEYS[2]
local grantKey = KEYS[3]

local submittedHash = ARGV[1]
local maxAttempts = tonumber(ARGV[2])
local expirySeconds = tonumber(ARGV[3])
local grantContextHash = ARGV[4]
local grantExpiry = tonumber(ARGV[5])

local storedHash = redis.call('GET', otpKey)

if not storedHash then
  return -1
end

local attempts = tonumber(redis.call('GET', attemptsKey) or '0')

if attempts >= maxAttempts then
  redis.call('DEL', otpKey)
  redis.call('DEL', attemptsKey)
  return -2
end

if storedHash ~= submittedHash then
  local newAttempts = redis.call('INCR', attemptsKey)

  if newAttempts == 1 then
    redis.call('EXPIRE', attemptsKey, expirySeconds)
  end

  if newAttempts >= maxAttempts then
    redis.call('DEL', otpKey)
    redis.call('DEL', attemptsKey)
    return -2
  end

  return 0
end

redis.call('DEL', otpKey)
redis.call('DEL', attemptsKey)

redis.call(
  'SET',
  grantKey,
  grantContextHash,
  'EX',
  grantExpiry
)

return 1
`;
