import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { extractTitle, titleHandler } from '../server/title.ts';

test('extractTitle decodifica entidades uma vez e normaliza espaços', () => {
  assert.equal(extractTitle('<title>Loja &amp; Painel</title>'), 'Loja & Painel');
  assert.equal(extractTitle('<title>&amp;lt;</title>'), '&lt;');
  assert.equal(extractTitle('<title>&#65;&#x42;&#67; &#39;&quot;&lt;&gt;</title>'), 'ABC \'"<>');
  assert.equal(extractTitle('<title>&#xD800;&#99999999;</title>'), '&#xD800;&#99999999;');
  assert.equal(extractTitle('<title>\n  Meu\n  app </title>'), 'Meu app');
});

test('extractTitle limita a 80 caracteres e devolve null sem título', () => {
  assert.equal(extractTitle(`<title>${'a'.repeat(100)}</title>`), 'a'.repeat(80));
  assert.equal(extractTitle('<title></title>'), null);
  assert.equal(extractTitle('<title>   </title>'), null);
  assert.equal(extractTitle('<h1>x</h1>'), null);
});

test('titleHandler devolve o título da página local', async () => {
  const page = http.createServer((_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<html><head><title>Minha &amp; App</title></head></html>');
  });
  await new Promise<void>((resolve) => page.listen(0, '127.0.0.1', resolve));
  const { port: pagePort } = page.address() as net.AddressInfo;
  const handler = http.createServer((req, res) => {
    void titleHandler(req, res);
  });
  await new Promise<void>((resolve) => handler.listen(0, '127.0.0.1', resolve));
  const { port } = handler.address() as net.AddressInfo;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/?port=${pagePort}`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), { title: 'Minha & App' });
  } finally {
    page.close();
    page.closeAllConnections();
    handler.close();
    handler.closeAllConnections();
  }
});

test('titleHandler devolve title null quando a resposta não é HTML', async () => {
  const page = http.createServer((_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end('{"title":"nao"}');
  });
  await new Promise<void>((resolve) => page.listen(0, '127.0.0.1', resolve));
  const { port: pagePort } = page.address() as net.AddressInfo;
  const handler = http.createServer((req, res) => {
    void titleHandler(req, res);
  });
  await new Promise<void>((resolve) => handler.listen(0, '127.0.0.1', resolve));
  const { port } = handler.address() as net.AddressInfo;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/?port=${pagePort}`);
    assert.deepEqual(await res.json(), { title: null });
  } finally {
    page.close();
    page.closeAllConnections();
    handler.close();
    handler.closeAllConnections();
  }
});

test('titleHandler responde 400 para lista inválida ou com mais de uma porta', async () => {
  const handler = http.createServer((req, res) => {
    void titleHandler(req, res);
  });
  await new Promise<void>((resolve) => handler.listen(0, '127.0.0.1', resolve));
  const { port } = handler.address() as net.AddressInfo;
  try {
    assert.equal((await fetch(`http://127.0.0.1:${port}/?port=abc`)).status, 400);
    assert.equal((await fetch(`http://127.0.0.1:${port}/?port=1,2`)).status, 400);
    assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 400);
  } finally {
    handler.close();
    handler.closeAllConnections();
  }
});
