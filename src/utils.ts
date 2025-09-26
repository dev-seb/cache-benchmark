export function getRandomItems<T>(array: T[], size: number): T[] {
  return array.sort(() => 0.5 - Math.random()).slice(0, size);
}
