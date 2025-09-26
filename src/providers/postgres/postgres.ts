import { Client } from 'pg';

import logger from '../../logger';
import { Point, Value } from '../../types';
import { generateRandomValues } from '../../seed/seed';
import { getRandomItems } from '../../utils';

export async function getClient() {
  if (!process.env.POSTGRES_URL) {
    throw new Error('POSTGRES_URL is not set');
  }

  const client = new Client(process.env.POSTGRES_URL);
  await client.connect();

  return client;
}

export async function clearData() {
  const client = await getClient();

  // Drop table if it exists
  await client.query(`DROP TABLE IF EXISTS "values";`);

  // Create table
  await client.query(`
    CREATE TABLE "values" (
      id VARCHAR(36) NOT NULL PRIMARY KEY,
      timestamp TIMESTAMP NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      propertyInteger NUMERIC NOT NULL,
      propertyFloat DOUBLE PRECISION NOT NULL,
      propertyString VARCHAR(200) NOT NULL,
      propertyBoolean BOOLEAN NOT NULL
    );
  `);

  // Create index to speed up select
  await client.query(`
    CREATE INDEX idx_values
    ON values (timestamp, latitude, longitude);
  `);
}
export async function seedPostgres(count: number, batchSize: number = 1000): Promise<{ points: Point[]; averageTime: number }> {
  logger.info(`seed postgres with ${count} items`);

  logger.debug(`clean existing data`);
  await clearData();

  const client = await getClient();

  const points: Point[] = [];

  let created = 0;
  let totalTime = 0;

  do {
    logger.debug(`get ${batchSize} random values`);
    const values = generateRandomValues(batchSize);

    const rows: string[] = [];
    for (const value of values) {
      rows.push(
        `(gen_random_uuid(),` +
          `'${new Date(value.timestamp).toISOString()}',` +
          `'${value.latitude}',` +
          `'${value.longitude}',` +
          `'${value.data.propertyInteger}',` +
          `'${value.data.propertyFloat}',` +
          `'${value.data.propertyString}',` +
          `'${value.data.propertyBoolean}'` +
          `)`,
      );
    }

    logger.debug(`insert ${values.length} items`);
    const start = performance.now();
    const query = `
      INSERT INTO "values" 
      (
        id, 
        timestamp, 
        latitude, 
        longitude,
        propertyInteger,
        propertyFloat,
        propertyString,
        propertyBoolean
      )
      VALUES
      ${rows.join(',')}
    `;
    await client.query(query);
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

export async function benchmarkPostgres(points: Point[], selectSize: number, loops: number = 1000): Promise<number> {
  logger.info(`benchmark postgre with ${selectSize} items to retrieve`);

  const client = await getClient();

  let totalTime = 0;
  for (let i = 0; i < loops; i++) {
    // Get random set of data to avoid caching
    const randomPoints = getRandomItems<Point>(points, selectSize);

    // Build OR query condition
    const conditions = randomPoints
      .map(
        point => `(
        timestamp = '${new Date(point.timestamp).toISOString()}' 
        AND latitude = ${point.latitude} 
        AND longitude = ${point.longitude}
      )`,
      )
      .join(' OR ');
    const query = `SELECT * FROM "values" WHERE ${conditions};`;
    // Retrieve data
    const start = performance.now();
    const results = await client.query(query);
    //logger.debug(`found ${results.row.length} items`);
    totalTime += performance.now() - start;
  }

  const averageTime = totalTime / loops;

  return averageTime;
}
