import { Collection, MongoClient } from 'mongodb';

import logger from '../../logger';
import { Point, Value } from '../../types';
import { generateRandomValues } from '../../seed/seed';
import { getRandomItems } from '../../utils';

export async function getCollection(): Promise<Collection<Value>> {
  if (!process.env.MONGO_URL) {
    throw new Error('MONGODB_URL is not set');
  }

  logger.debug(`connect to mongo server`);
  const client = new MongoClient(process.env.MONGO_URL!);
  await client.connect();

  const db = client.db('test');
  const collection = db.collection<Value>('values');

  await collection.createIndex({
    timestamp: 1,
    latitude: 1,
    longitude: 1,
  });

  return collection;
}

export async function getRandomPoints(size: number): Promise<Point[]> {
  const collection = await getCollection();
  const randomValues = await collection.aggregate([{ $sample: { size } }]).toArray();
  const randomPoints = randomValues.map(value => ({
    timestamp: value.timestamp,
    latitude: value.latitude,
    longitude: value.longitude,
  }));
  return randomPoints;
}

export async function seedMongo(count: number, batchSize: number = 1000): Promise<{ points: Point[]; averageTime: number }> {
  logger.info(`seed mongo with ${count} items`);

  const collection = await getCollection();

  logger.debug(`clean existing data`);
  await collection.drop();

  const points: Point[] = [];

  let created = 0;
  let totalTime = 0;

  do {
    logger.debug(`get ${batchSize} random values`);
    const values = generateRandomValues(batchSize);

    logger.debug(`insert ${values.length} items`);
    const start = performance.now();
    await collection.insertMany(values);
    totalTime += performance.now() - start;

    for (const value of values) {
      points.push({
        timestamp: value.timestamp,
        latitude: value.latitude,
        longitude: value.longitude,
      });
    }

    created += batchSize;
  } while (created < count);

  const loops = count / batchSize;
  const averageTime = totalTime / loops;

  return { points, averageTime };
}

export async function benchmarkMongo(points: Point[], selectSize: number, loops: number = 1000): Promise<number> {
  logger.info(`benchmark mongo with ${selectSize} items to retrieve`);

  const collection = await getCollection();

  let totalTime = 0;
  for (let i = 0; i < loops; i++) {
    // Get random set of data to avoid caching
    const randomPoints = getRandomItems<Point>(points, selectSize);
    // Retrieve data
    const start = performance.now();
    const results = await collection
      .find({
        $or: randomPoints,
      })
      .toArray();
    //logger.debug(`found ${results.length} items`);
    const end = performance.now();
    totalTime += end - start;
  }

  const averageTime = totalTime / loops;

  return averageTime;
}
