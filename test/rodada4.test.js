// Rodada 4/5: arma inicial, tutorial pulável, métricas, guilda cooperativa,
// chefe por contribuição, amigos/rival, temporada semanal.
import assert from 'node:assert';
import {
  novoPersonagem, tutorialAcao, tutorialTexto, tocarUso, registrarMetrica, metricasTexto,
  criarGuilda, entrarGuilda, registrarProgressoGuilda, missaoGuildaTexto, resgatarMissaoGuilda,
  lutarChefe, adicionarAmigo, amigosTexto, rivalTexto, duelo, semanaChave,
  registrarSemana, rankingSemana, temporadaTexto, vender,
} from '../src/rpg.js';

let n = 0;
const ok = (nome, fn) => { fn(); n += 1; console.log(`ok - ${nome}`); };
const DIA = 86400000; const t0 = Date.UTC(2026, 11, 21, 12); // segunda

ok('arma fraca inicial no registro (+2 ATK, adaga na mochila)', () => {
  const p = novoPersonagem('A', 'guerreiro');
  assert.equal(p.inventario.adaga, 1);
  assert.equal(p.atk, 18); // 16 da classe + 2 da adaga
  const r = vender(p, 'adaga');
  assert.equal(r.ok, true); assert.equal(p.atk, 16);
});

ok('tutorial pulável e retomável', () => {
  const p = novoPersonagem('A', 'guerreiro');
  assert.ok(tutorialAcao(p, 'pular').texto.includes('pulado'));
  assert.ok(tutorialTexto(p).includes('retomar'));
  assert.ok(tutorialAcao(p, 'retomar').texto.includes('primeiros 5 minutos'));
  assert.equal(p.tutorial.pulado, false);
});

ok('métricas anônimas: contadores e retorno dia seguinte, sem texto', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  tocarUso(a, t0); tocarUso(a, t0 + DIA); tocarUso(b, t0);
  assert.equal(a.retornoDiaSeguinte, 1); assert.equal(a.diasAtivos, 2);
  const m = { comandos: 0, invalidos: 0, lutas: 0 };
  registrarMetrica(m, 'comando'); registrarMetrica(m, 'invalido'); registrarMetrica(m, 'luta');
  const t = metricasTexto({ 1: a, 2: b }, m);
  assert.ok(t.includes('Jogadores: 2')); assert.ok(t.includes('inválidos: 1'));
  assert.ok(t.includes('1/2')); assert.ok(!t.includes('A') || t.includes('anônimas'));
});

ok('missão cooperativa de guilda com progresso coletivo e resgate único', () => {
  const guildas = {};
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  criarGuilda(guildas, 'Lobos', a, '111'); entrarGuilda(guildas, 'Lobos', b, '222');
  for (let i = 0; i < 12; i++) registrarProgressoGuilda(guildas, a, '111', 1, t0);
  for (let i = 0; i < 8; i++) registrarProgressoGuilda(guildas, b, '222', 1, t0);
  assert.ok(missaoGuildaTexto(guildas, a, '111', t0).includes('20/20'));
  const antes = a.coins;
  assert.equal(resgatarMissaoGuilda(guildas, a, '111', t0).ok, true);
  assert.equal(a.coins, antes + 200);
  assert.equal(resgatarMissaoGuilda(guildas, a, '111', t0).ok, false); // uma vez só
});

ok('chefe registra contribuição e recompensa por dano', () => {
  const p = novoPersonagem('A', 'guerreiro'); p.atk = 500; p.hp = p.hpMax = 500;
  const r = lutarChefe(p, t0);
  assert.equal(r.venceu, true);
  assert.ok(r.danoCausado > 0); assert.ok(r.recompensa >= 100 && r.recompensa <= 300);
  assert.equal(p.ultimaContribuicaoChefe.dano, r.danoCausado);
  assert.equal(p.stats.danoChefe, r.danoCausado);
});

ok('amigos e rival com histórico de duelo por dupla', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  const jogadores = { 111: a, 222: b };
  assert.equal(adicionarAmigo(a, '222').ok, true);
  assert.equal(adicionarAmigo(a, '222').ok, false);
  a.atk = 500; a.hp = 500;
  duelo(a, b, 0, t0, { aId: '111', bId: '222' });
  assert.ok(amigosTexto(jogadores, a, '111').includes('1V × 0D'));
  assert.ok(rivalTexto(jogadores, a, '222').includes('1V × 0D'));
  assert.ok(rivalTexto(jogadores, b, '111').includes('0V × 1D'));
});

ok('temporada e ranking semanal zeram na semana seguinte', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  registrarSemana(a, t0, { xp: 100, vitorias: 2, lutas: 3 });
  registrarSemana(b, t0, { xp: 50, vitorias: 1, lutas: 1 });
  const r = rankingSemana({ 111: a, 222: b }, t0);
  assert.ok(r[0].includes('A')); assert.ok(r[0].includes('140 pts'));
  assert.ok(temporadaTexto({ 111: a }, t0).includes(semanaChave(t0)));
  assert.equal(rankingSemana({ 111: a }, t0 + 7 * DIA).length, 0); // semana nova
});

console.log(`\n${n}/${n} testes da rodada 4/5 passaram 🟣`);
