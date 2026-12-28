/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coverRect, exportScale, fileName, fitIn, inside, stepModel, zoomed } from './place.ts';

test('a foto cobre o quadro inteiro, cortada pelo meio', () => {
  assert.deepEqual(coverRect(4000, 3000, 1080, 1920), { x: 1156.25, y: 0, width: 1687.5, height: 3000 });
  assert.deepEqual(coverRect(1080, 1920, 1080, 1920), { x: 0, y: 0, width: 1080, height: 1920 });
  const tall = coverRect(1000, 3000, 1080, 1920);
  assert.equal(tall.width, 1000);
  assert.ok(tall.y > 0);
});

test('o desenho cabe inteiro na área, no meio dela', () => {
  assert.deepEqual(fitIn(500, 1000, 300, 400), { scale: 0.4, x: 50, y: 0 });
  assert.deepEqual(fitIn(1000, 500, 300, 400), { scale: 0.3, x: 0, y: 125 });
});

test('os dedos não deixam o treino sumir nem passar do limite', () => {
  assert.equal(zoomed(1, 10), 2.5);
  assert.equal(zoomed(1, 0.01), 0.3);
  assert.equal(zoomed(1, 1.2), 1.2);
  // O meio do desenho nunca sai do quadro.
  assert.equal(inside(5000, 540, 1080), 540);
  assert.equal(inside(-5000, 540, 1080), -540);
  assert.equal(inside(30, 540, 1080), 30);
});

test('deslizar troca de modelo e para nas pontas', () => {
  assert.equal(stepModel('list', 1), 'clean');
  assert.equal(stepModel('clean', -1), 'list');
  assert.equal(stepModel('list', -1), 'list');
  assert.equal(stepModel('frame', 1), 'frame');
});

test('a imagem sai grande, mas nunca além do limite', () => {
  assert.equal(exportScale(500, 600), 3);
  assert.equal(exportScale(1000, 1500) * 1500, 2100);
});

test('nome do arquivo sem acento nem espaço', () => {
  assert.equal(fileName('run', 'numbers', 'png'), 'fitmeleon-corrida-numeros.png');
  assert.equal(fileName('home', 'list', 'jpg'), 'fitmeleon-casa-lista.jpg');
});
