# Cache Benchmark

Simple benchmark to compare performances between different cache providers:

- Redis
- Mongo
- Postgres

The sample data contains timestamp and location (latitude/longitude) in order to compare native tools for handling this specific data types as part of this benchmark later if needed (geospatial and time-series).

The benchmark first seed the cache with random values by batch of 1000 items with an incremental number of total items. Then it loops to select 1000 items at once to compute the average retrieval time.

To avoid caching biases, random data are requested for each retrieval attempt without requesting before the cache provider in order to get this set of random data.

- For Redis, persistency is disabled, and the JSON serialisation time is included in the insert and select times.
- For Mongo and Postgre, an index is created on timestamp, latitude and longitude columns to have the best performances.

## Results on a Macbook Pro with Apple M4 Max chip:

![result](./doc/benchmark.jpg)

## Getting started

Install dependencies:

```
npm install
```

## Run benchmark

### Start cache providers:

```
docker-compose up -d
```

### Start benchmark:

```
npm run start
```

Wait until the benchmark is over, this can take several minutes.

### View results:

Once the benchmark is over, it is possible to visualise results in the browser.

```
npm run serve
```

Then visit: http://localhost:8080

### Stop cache providers:

```
docker-compose down
```
