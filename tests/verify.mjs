import assert from 'node:assert/strict';
import fs from 'node:fs';

const seedSql = fs.readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8');

const matches = Array.from(seedSql.matchAll(/\('([0-9]{12})',\s*'([^']+)'/g));
assert.equal(matches.length, 29, 'Seed SQL harus tepat 29 mahasiswa');

const nims = matches.map((m) => m[1]);
assert.equal(new Set(nims).size, 29, 'Seluruh 29 NIM di seed.sql harus unik');

console.log('ALL CHECKS PASSED: 29 students seed verified successfully.');
