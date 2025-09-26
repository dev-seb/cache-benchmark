import fs from 'fs';
import path from 'path';

import logger from '../logger';
import { benchmarkMongo, seedMongo } from '../providers/mongo/mongo';
import { benchmarkRedis, seedRedis } from '../providers/redis/redis';
import { BenchmarkResult } from '../types';
import { benchmarkPostgres, seedPostgres } from '../providers/postgres/postgres';

const MAX_COUNT = 5000000;
const INSERT_SIZE = 1000;
const SELECT_SIZE = 1000;
const SELECT_LOOP = 100;

//const MAX_COUNT = 300000;
//const INSERT_SIZE = 1;
//const SELECT_SIZE = 1;
//const SELECT_LOOP = 1;

export async function benchmark() {
  const resultsInsert: BenchmarkResult[] = [];
  const resultsSelect: BenchmarkResult[] = [];

  for (let count = 500000; count < MAX_COUNT; count += 500000) {
    let start: number;

    // Insert time Redis
    const { keys: keysRedis, averageTime: insertTimeRedis } = await seedRedis(count, INSERT_SIZE);
    const averageSelectTimeRedis = await benchmarkRedis(keysRedis, SELECT_SIZE, SELECT_LOOP);

    // Insert time Mongo
    const { points: pointsMongo, averageTime: insertTimeMongo } = await seedMongo(count, INSERT_SIZE);
    const averageSelectTimeMongo = await benchmarkMongo(pointsMongo, SELECT_SIZE, SELECT_LOOP);

    // Insert time Postgres
    const { points: pointsPostgres, averageTime: insertTimePostgres } = await seedPostgres(count, INSERT_SIZE);
    const averageSelectTimePostgres = await benchmarkPostgres(pointsPostgres, SELECT_SIZE, SELECT_LOOP);

    resultsInsert.push({
      items: count,
      redis: insertTimeRedis,
      mongo: insertTimeMongo,
      postgres: insertTimePostgres,
    });

    resultsSelect.push({
      items: count,
      redis: averageSelectTimeRedis,
      mongo: averageSelectTimeMongo,
      postgres: averageSelectTimePostgres,
    });

    if (global.gc) {
      logger.info('trigger garbage collection');
      global.gc(); // trigger GC synchronously
    }
  }

  logger.info('write benchmark-insert.json file');
  fs.writeFileSync(path.join(process.cwd(), '/public/benchmark-insert.json'), JSON.stringify(resultsInsert, null, 2));

  logger.info('write benchmark-select.json file');
  fs.writeFileSync(path.join(process.cwd(), '/public/benchmark-select.json'), JSON.stringify(resultsSelect, null, 2));
}
