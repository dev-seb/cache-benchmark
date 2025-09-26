import Redis from 'ioredis';

import logger from '../../logger';
import { generateRandomValues } from '../../seed/seed';
import { Value } from '../../types';
import { getRandomItems } from '../../utils';

async function getRedis(): Promise<Redis> {
  if (!process.env.REDIS_URL) {
    throw new Error('REDIS_URL is not set');
  }

  logger.debug(`connect to redis server`);
  const redis = new Redis(process.env.REDIS_URL, {
    lazyConnect: true,
  });
  await redis.connect();

  return redis;
}

async function getRandomKeys(redis: Redis, count: number) {
  const keys = new Set<string>();
  while (keys.size < count) {
    const key = await redis.randomkey();
    if (key) keys.add(key);
  }
  return Array.from(keys);
}

function getCacheKey(value: Value): string {
  return `provider:${value.timestamp}:${value.latitude}:${value.longitude}`;
}

export async function seedRedis(count: number, batchSize: number = 1000): Promise<{ keys: string[]; averageTime: number }> {
  logger.info(`seed redis with ${count} items`);

  const redis = await getRedis();

  logger.debug(`clean existing data`);
  await redis.flushall();

  const keys: string[] = [];

  let created = 0;
  let totalTime = 0;

  do {
    logger.debug(`get ${batchSize} random values`);
    const values = generateRandomValues(batchSize);

    logger.debug(`insert ${values.length} items`);
    const start = performance.now();
    const pipeline = redis.pipeline();
    values.forEach(value => {
      const key = getCacheKey(value);
      keys.push(key);
      pipeline.set(key, JSON.stringify(value));
    });
    await pipeline.exec();
    totalTime += performance.now() - start;

    created += batchSize;
  } while (created < count);

  const loops = count / batchSize;
  const averageTime = totalTime / loops;

  return { keys, averageTime };
}

export async function benchmarkRedis(keys: string[], selectSize: number, loops: number): Promise<number> {
  logger.info(`benchmark redis with ${selectSize} items to retrieve`);

  const redis = await getRedis();

  let totalTime = 0;
  for (let i = 0; i < loops; i++) {
    // get random keys to avoid caching
    const randomKeys = getRandomItems<string>(keys, selectSize);
    // Retrieve data
    const start = performance.now();
    const results = await redis.mget(randomKeys);
    const parsed = results.map(item => (item ? JSON.parse(item) : null)) as Value[];
    //logger.debug(`found ${parsed.length} items`);
    totalTime += performance.now() - start;
  }

  const averageTime = totalTime / loops;

  return averageTime;
}
