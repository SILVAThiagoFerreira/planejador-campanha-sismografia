import test from 'node:test';
import assert from 'node:assert/strict';
import {runStartupSteps, withTimeout} from '../src/startup.js';

test('startup steps run in order and announce each label before running it', async () => {
  const seen = [];
  const announced = [];
  await runStartupSteps([
    {label: 'Configuração', run: async () => { seen.push('config'); }},
    {label: 'Mapa', run: async () => { seen.push('mapa'); }},
    {label: 'Cenários', run: async () => { seen.push('cenarios'); }},
  ], label => announced.push(label));
  assert.deepEqual(seen, ['config', 'mapa', 'cenarios']);
  assert.deepEqual(announced, ['Configuração', 'Mapa', 'Cenários']);
});

test('a failing step stops the sequence and its name goes into the error', async () => {
  let reached = false;
  await assert.rejects(
    runStartupSteps([
      {label: 'Configuração', run: async () => { throw new Error('arquivo ausente'); }},
      {label: 'Mapa', run: async () => { reached = true; }},
    ]),
    /Configuração arquivo ausente/,
  );
  assert.equal(reached, false, 'as etapas seguintes não rodam depois de uma falha');
});

test('withTimeout returns the value in time, false when the deadline passes, and keeps real errors', async () => {
  assert.equal(await withTimeout(Promise.resolve('ok'), 50), 'ok');
  assert.equal(await withTimeout(new Promise(() => {}), 10), false);
  await assert.rejects(withTimeout(Promise.reject(new Error('falhou')), 50), /falhou/);
});
