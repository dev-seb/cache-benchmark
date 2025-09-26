import { Value } from '../types';

// Timestamp in milliseconds
function randomTimestamp(start: Date, end: Date): Date {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const randomTime = startTime + Math.random() * (endTime - startTime);
  return new Date(randomTime);
}

function randomPastTimestamp() {
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  return randomTimestamp(oneYearAgo, new Date());
}

// Latitude in decimal degrees
function randomLatitude(): number {
  return Math.random() * 180 - 90; // -90 to +90
}

// Longitude in decimal degrees
function randomLongitude(): number {
  return Math.random() * 360 - 180; // -180 to +180
}

function randomInteger(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals = 2): number {
  const num = Math.random() * (max - min) + min;
  return parseFloat(num.toFixed(decimals));
}

function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function randomBoolean(): boolean {
  return Math.random() < 0.5;
}

export function generateRandomValues(count: number): Value[] {
  const values: Value[] = [];
  for (let i = 0; i < count; i++) {
    values.push({
      timestamp: randomPastTimestamp().getTime(),
      latitude: randomLatitude(),
      longitude: randomLongitude(),
      data: {
        propertyInteger: randomInteger(-10000, 10000),
        propertyFloat: randomFloat(-10000, 10000),
        propertyString: randomString(20),
        propertyBoolean: randomBoolean(),
      },
    });
  }
  return values;
}
