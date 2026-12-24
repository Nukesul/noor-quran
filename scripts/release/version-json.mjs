/**
 * Writes version.json, which the app reads to learn of a new version:
 *   node scripts/release/version-json.mjs <build> <sha> <apk> <url> <version>
 * What is new comes from release-notes.json: rewrite it before a push to main.
 */
import { readFileSync, statSync } from 'node:fs';

const [build, sha, apk, url, version] = process.argv.slice(2);
if (!version || !(Number(build) > 0)) {
  throw new Error('usage: version-json.mjs <build> <sha> <apk> <url> <version>');
}
const notes = JSON.parse(readFileSync(new URL('../../release-notes.json', import.meta.url)));
console.log(
  JSON.stringify({ build: Number(build), sha, version, url, size: statSync(apk).size, notes }),
);
