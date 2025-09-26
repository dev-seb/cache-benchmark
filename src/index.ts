import 'dotenv/config';

import { benchmark } from './benchmark/benchmark';

async function main() {
  await benchmark();
  process.exit(0);
}

main();
