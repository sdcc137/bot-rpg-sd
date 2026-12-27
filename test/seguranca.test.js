import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  grupoPermitido, papelDe, podeAdministrar, podeModerar,
  permitidoRateLimit, sanitizarLog, diagnosticoTexto, backupEstado,
} from '../src/seguranca.js';

let passou = 0;
const t = (nome, fn) => { fn(); passou++; console.log('ok -', nome); };

t('allowlist vazia permite, lista restringe grupo, privado sempre', () => {
  assert.equal(grupoPermitido('123@g.us', []), true);
  assert.equal(grupoPermitido('123@g.us', ['999@g.us']), false);
  assert.equal(grupoPermitido('123@g.us', ['123@g.us']), true);
  assert.equal(grupoPermitido('5585999999999@s.whatsapp.net', ['999@g.us']), true);
});

t('papéis dono/admin/moderador/jogador', () => {
  const cfg = { dono: '5585111', administradores: ['5585222'], moderadores: ['5585333'] };
  assert.equal(papelDe('5585111', cfg), 'dono');
  assert.equal(papelDe('+55 85 222', cfg), 'admin');
  assert.equal(papelDe('5585333', cfg), 'moderador');
  assert.equal(papelDe('5585444', cfg), 'jogador');
  assert.equal(podeAdministrar('5585222', cfg), true);
  assert.equal(podeAdministrar('5585333', cfg), false);
  assert.equal(podeModerar('5585333', cfg), true);
});

t('rate limit por usuário na janela', () => {
  const reg = new Map();
  assert.equal(permitidoRateLimit(reg, 'a', 1000, 2, 60000), true);
  assert.equal(permitidoRateLimit(reg, 'a', 2000, 2, 60000), true);
  assert.equal(permitidoRateLimit(reg, 'a', 3000, 2, 60000), false);
  assert.equal(permitidoRateLimit(reg, 'b', 3000, 2, 60000), true);
  assert.equal(permitidoRateLimit(reg, 'a', 100000, 2, 60000), true);
});

t('log sanitizado sem número completo nem código', () => {
  const s = sanitizarLog('erro 5585999999999 codigo: ABCD1234 token=xyz');
  assert.ok(!s.includes('5585999999999'));
  assert.ok(!s.includes('ABCD1234'));
  assert.ok(!s.includes('xyz'));
});

t('diagnóstico sem segredos', () => {
  const s = diagnosticoTexto({ jogadores: { a: {} }, config: { dono: '5585999999999', gruposPermitidos: ['1@g.us'] } });
  assert.ok(s.includes('Jogadores registrados: 1'));
  assert.ok(!s.includes('5585999999999'));
});

t('backup copia estado e nunca auth', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rpg-'));
  fs.writeFileSync(path.join(dir, 'jogadores.json'), '{}');
  fs.mkdirSync(path.join(dir, 'auth'));
  fs.writeFileSync(path.join(dir, 'auth', 'creds.json'), 'segredo');
  const r = backupEstado(dir, new Date('2026-12-25T00:00:00Z'));
  assert.deepEqual(r.copiados, ['jogadores.json']);
  assert.ok(!fs.existsSync(path.join(r.destino, 'auth')));
});

console.log(`\n${passou} testes de segurança passaram`);
