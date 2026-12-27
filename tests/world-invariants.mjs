import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readWorld, worldIndex, worldDistrict} from '../js/world.js';

const load = file => readFileSync(new URL(`../data/${file}`, import.meta.url));
const world = await readWorld(load('world.gz'));
const offices = JSON.parse(load('consulates.json'));
const search = worldIndex(world);
const district = (place, directory = offices) => worldDistrict(place, directory, world);
function city(name, cc) {
  const place = search(name).find(p => p.name === name && p.cc === cc && !p.isArea);
  assert.ok(place, `${name} (${cc}) missing from search`);
  return place;
}

test('Valencia selections keep distinct labels and districts across countries', () => {
  const labels = new Set();
  for (const [cc, id] of [['ES', 'CBARC'], ['US', 'CLANG'], ['CO', 'ECOLO']]) {
    const place = city('Valencia', cc);
    labels.add(place.label);
    const result = district(place);
    assert.equal(result.label, place.label);
    assert.equal(result.verified?.id, id, cc);
  }
  assert.equal(labels.size, 3);
});

for (const [name, cc] of [['Pyongyang', 'KP'], ['Juba', 'SS']]) {
  test(`${name}: no local mission or reviewed coverage means no suggestion`, () => {
    const result = district(city(name, cc));
    assert.deepEqual(result.candidates, []);
    assert.equal(result.verified, null);
    assert.equal(result.nearest, null);
    assert.equal(result.km, null);
  });
}

test('a closer Spanish office cannot replace Barcelona for Valencia', () => {
  const place = city('Valencia', 'ES');
  const assigned = district(place);
  const fallback = district(place, offices.filter(o => o.id !== 'CBARC'));
  assert.equal(assigned.verified?.id, 'CBARC');
  assert.equal(fallback.verified, null);
  assert.equal(fallback.nearest?.countryCode, 'ES');
  assert.ok(fallback.km > 0 && fallback.km < assigned.km);
});

for (const [name, cc, id, host] of [['Suva', 'FJ', 'CSIDN', 'AU'], ['Tallinn', 'EE', 'EFINL', 'FI']]) {
  test(`${name}: reviewed cross-border coverage by ${id}`, () => {
    const result = district(city(name, cc));
    assert.deepEqual(result.candidates, []);
    assert.equal(result.verified?.id, id);
    assert.equal(result.verified.countryCode, host);
  });
}

test('unreviewed Maringá can suggest a local office without verifying it', () => {
  const result = district(city('Maringá', 'BR'));
  assert.equal(result.verified, null);
  assert.equal(result.nearest?.countryCode, 'BR');
  assert.ok(result.km > 0);
});

test('unknown search has no matches; a country without coordinates has no distance', () => {
  assert.deepEqual(search('zzqnonexistentplace'), []);
  const area = search('Estonia').find(p => p.isArea && p.cc === 'EE');
  assert.ok(area);
  const result = district(area);
  assert.equal(result.verified?.id, 'EFINL');
  assert.equal(result.km, null);
});
