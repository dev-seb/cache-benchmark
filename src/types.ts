export interface Value {
  timestamp: number;
  latitude: number;
  longitude: number;
  data: Data;
}

export interface Data {
  propertyInteger: number;
  propertyFloat: number;
  propertyString: string;
  propertyBoolean: boolean;
}

export interface Point {
  timestamp: number;
  latitude: number;
  longitude: number;
}

export interface BenchmarkResult {
  items: number;
  redis: number;
  mongo: number;
  postgres: number;
}
