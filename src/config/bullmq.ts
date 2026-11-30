export default () => ({
  bullmq: (() => {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error('REDIS_URL is not configured');
    }

    const url = new URL(redisUrl);

    return {
      connection: {
        host: url.hostname,
        port: Number(url.port || 6379),
        username: url.username
          ? decodeURIComponent(url.username)
          : undefined,
        password: url.password
          ? decodeURIComponent(url.password)
          : undefined,
        ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
        maxRetriesPerRequest: null,
      },

      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential' as const,
          delay: 1000,
        },
        removeOnComplete: {
          age: 3600,
          count: 1000,
        },
        removeOnFail: {
          age: 86400,
        },
      },
    };
  })(),
});