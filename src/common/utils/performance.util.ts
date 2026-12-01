import { Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';

export class PerformanceUtil {
  static async measure<T>(
    logger: Logger,
    name: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const start = performance.now();

    try {
      return await operation();
    } finally {
      logger.log(
        `${name}: ${(performance.now() - start).toFixed(2)} ms`,
      );
    }
  }
}