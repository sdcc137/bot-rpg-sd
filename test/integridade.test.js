// Integridade (rodada 2/5): duplicação, saldo, LID, backup, reconexão.
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { novoPersonagem, comprar, trocarItem, transferir, garantirSaldo, normalizar } from '../src/rpg.js';
import { jaProcessada, papelDe, identidadesDaMensagem, backupEstado, restaurarBackup, esperaReconexao } from '../src/seguranca.js';

let n = 0;
const t = (nome, fn) => { fn(); n += 1; console.log('✅', nome); };

t('compra duplicada rápida (mesma mensagem) vale uma vez', () => {
  const p = novoPersonagem('A', 'guerreiro'); p.coins = 500;
  const registro = [];
  const executar = (idMsg) => { if (jaProcessada(registro, idMsg)) return 'duplicada'; return comprar(p, 'pocao'); };
  assert.equal(executar('MSG1').ok, true);
  assert.equal(executar('MSG1'), 'duplicada');
  assert.equal(p.coins, 450);
  assert.equal(p.inventario.pocao, 1);
});

t('troca duplicada rápida vale uma vez', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  a.inventario.pocao = 1; b.coins = 200;
  const registro = [];
  const executar = (idMsg) => { if (jaProcessada(registro, idMsg)) return 'duplicada'; return trocarItem(a, b, 'pocao', 100); };
  assert.equal(executar('MSG2').ok, true);
  assert.equal(executar('MSG2'), 'duplicada');
  assert.equal(b.inventario.pocao, 1);
  assert.equal(b.coins, 100);
});

t('saldo nunca negativo nem NaN', () => {
  const p = novoPersonagem('A', 'guerreiro');
  p.coins = -50; p.banco = Number.NaN;
  normalizar(p);
  assert.equal(p.coins, 0); assert.equal(p.banco, 0);
  p.coins = 10.9; garantirSaldo(p); assert.equal(p.coins, 10);
  const q = novoPersonagem('B', 'mago');
  assert.equal(transferir(p, q, 9999).ok, false);
  assert.ok(p.coins >= 0 && q.coins >= 0);
});

t('dono/admin por número ou LID', () => {
  const config = { dono: '5585999999999', donoLid: '123456789012345', administradores: [], administradoresLid: ['987654321098765'] };
  assert.equal(papelDe(['5585999999999'], config), 'dono');
  assert.equal(papelDe(['123456789012345@lid'], config), 'dono');
  assert.equal(papelDe(['987654321098765'], config), 'admin');
  assert.equal(papelDe(['111'], config), 'jogador');
  const ids = identidadesDaMensagem({ participant: '123456789012345@lid', participantAlt: '5585999999999@s.whatsapp.net', remoteJid: '1@g.us' });
  assert.ok(ids.includes('123456789012345') && ids.includes('5585999999999'));
  assert.equal(papelDe(ids, config), 'dono');
});

t('restaurar backup volta o estado e guarda o anterior', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rpg-'));
  fs.writeFileSync(path.join(dir, 'jogadores.json'), JSON.stringify({ a: { nome: 'Antes' } }));
  const b = backupEstado(dir, new Date('2026-12-25T00:00:00Z'));
  fs.writeFileSync(path.join(dir, 'jogadores.json'), JSON.stringify({ a: { nome: 'Depois' } }));
  const r = restaurarBackup(dir, path.basename(b.destino));
  assert.equal(r.ok, true);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'jogadores.json'), 'utf8')).a.nome, 'Antes');
  assert.equal(restaurarBackup(dir, '../fora').ok, false);
});

t('reconexão com espera crescente e teto', () => {
  assert.equal(esperaReconexao(0), 3000);
  assert.equal(esperaReconexao(1), 6000);
  assert.equal(esperaReconexao(2), 12000);
  assert.equal(esperaReconexao(99), 60000);
});

console.log(`\n${n}/${n} testes de integridade passaram 🟣`);
