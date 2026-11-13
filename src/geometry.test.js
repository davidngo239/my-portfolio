import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headGeometry, leafGeometry, taperedCurve } from './geometry.js';
test('sculpted meshes have finite vertices and valid indices', () => {
  for (const g of [headGeometry(), leafGeometry(), taperedCurve([[0,0,0],[0.2,1,0],[0.4,2,0.2]], [0.1,0.07,0.001])]) {
    assert.ok([...g.attributes.position.array].every(Number.isFinite));
    assert.ok([...g.attributes.normal.array].every(Number.isFinite));
    assert.ok([...g.index.array].every(i => i < g.attributes.position.count));
    g.computeBoundingSphere(); assert.ok(g.boundingSphere.radius > 0);
    g.dispose();
  }
});
test('face surface points outward at the front', () => {
  const g = headGeometry();
  const index = 36 * 97;
  assert.ok(g.attributes.normal.getZ(index) > 0.5);
  assert.ok(g.attributes.position.getZ(index) > 0.4);
  g.dispose();
});
