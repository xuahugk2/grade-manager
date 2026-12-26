import { expect, test } from 'vitest';
import table from '../docs/VERSIONS.md?raw';
import lock from '../package-lock.json';
import { version } from '../package.json';

test('package.json, the lock file and the version table agree', () => {
  expect(lock.version).toBe(version);
  expect(lock.packages[''].version).toBe(version);
  expect(table.match(/^\| (\d+\.\d+\.\d+) /m)?.[1]).toBe(version);
});
