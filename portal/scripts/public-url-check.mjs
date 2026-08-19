import { strict as assert } from 'node:assert';
import { clientFacingUrl, rewriteLoopbackHost } from '../lib/publicUrl.js';

assert.equal(
  rewriteLoopbackHost('http://127.0.0.1:52020', 'http://10.2.130.9:3100'),
  'http://10.2.130.9:52020',
);
assert.equal(
  rewriteLoopbackHost('http://localhost:52020/', 'http://10.2.130.9:3100'),
  'http://10.2.130.9:52020',
);
assert.equal(
  rewriteLoopbackHost('http://10.2.130.9:52020', 'http://10.2.130.9:3100'),
  'http://10.2.130.9:52020',
);
assert.equal(
  rewriteLoopbackHost('http://127.0.0.1:52020', 'http://localhost:3100'),
  'http://127.0.0.1:52020',
);
assert.equal(
  clientFacingUrl('http://127.0.0.1:52020', 'http://10.2.130.9:3100', 'http://bsp.example:52020'),
  'http://bsp.example:52020',
);

console.log('PASS  publicUrl rewriteLoopbackHost / clientFacingUrl');
