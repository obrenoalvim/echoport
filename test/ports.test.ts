import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { isPortOpen, parsePorts, portsHandler } from '../server/ports.ts';
import { parseOpenPorts } from '../src/lib/scan.ts';

test('parsePorts remove repetidas e rejeita entrada inválida', () => {
  assert.deepEqual(parsePorts('3000,3000,5173'), [3000, 5173]);
  assert.equal(parsePorts('abc'), null);
  assert.equal(parsePorts('0'), null);
  assert.equal(parsePorts('70000'), null);
  assert.equal(parsePorts(''), null);
  assert.equal(parsePorts(null), null);
  assert.equal(parsePorts(Array.from({ length: 400 }, (_, i) => i + 1).join(','))?.length, 400);
  assert.equal(parsePorts(Array.from({ length: 401 }, (_, i) => i + 1).join(',')), null);
});

test('parseOpenPorts lê só o formato { open: number[] }', () => {
  assert.deepEqual(parseOpenPorts({ open: [3000] }), [3000]);
  assert.equal(parseOpenPorts({ open: ['x'] }), null);
  assert.equal(parseOpenPorts(null), null);
  assert.equal(parseOpenPorts('<html>'), null);
});

test('isPortOpen é true com servidor que aceita e não responde', async () => {
  const server = net.createServer(() => {});
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as net.AddressInfo;
  try {
    assert.equal(await isPortOpen(port), true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('isPortOpen é false depois que o servidor fecha', async () => {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as net.AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  assert.equal(await isPortOpen(port), false);
});

test('portsHandler responde 400 para lista inválida', async () => {
  const server = http.createServer((req, res) => {
    void portsHandler(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as net.AddressInfo;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/?list=abc`);
    assert.equal(res.status, 400);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
