import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConstellationPattern, sanitizeConstellationWord } from './constellation';

test('sanitizeConstellationWord cleans symbols and clamps length', () => {
  assert.equal(sanitizeConstellationWord('  maya! @#$ '), 'MAYA');
  assert.equal(sanitizeConstellationWord(''), '2027');
  assert.equal(sanitizeConstellationWord('ABCDEFGHIJK').length, 8);
});

test('buildConstellationPattern generates connected normalized star nodes', () => {
  const pattern = buildConstellationPattern('2027');
  assert.ok(pattern.nodes.length >= 16);
  assert.ok(pattern.edges.length >= 14);
  for (const node of pattern.nodes) {
    assert.ok(node.x >= 0 && node.x <= 1);
    assert.ok(node.y >= 0 && node.y <= 1);
  }
  for (const edge of pattern.edges) {
    assert.ok(edge.from >= 0 && edge.from < pattern.nodes.length);
    assert.ok(edge.to >= 0 && edge.to < pattern.nodes.length);
  }
});
