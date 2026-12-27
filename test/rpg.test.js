import assert from 'node:assert';
import { novoPersonagem, daily, transferir, usarPoder, lutarMonstro, lutarChefe, duelo, comprar, vender, usarItem, trocarItem, ranking, ganharXp, depositar, sacar, aprenderHabilidade, usarHabilidade, criarGuilda, entrarGuilda, regiaoDoNivel, resgatarMissoes, extratoTexto, perfilTexto, comer, coletar, criarFerramenta, amaldicoar, purificar, atkEfetivo, patenteDe, atualizarPatente, tutorialTexto, conquistasTexto, proximoPasso, iniciarEncontro, encontroTexto, convidarDuelo, responderDuelo, verificarConquistas } from '../src/rpg.js';

let n = 0; const ok = (nome, fn) => { fn(); n += 1; console.log(`✅ ${nome}`); };

ok('registro cria personagem', () => {
  const p = novoPersonagem('SD', 'guerreiro');
  assert.equal(p.coins, 200); assert.equal(p.nivel, 1);
  assert.equal(novoPersonagem('X', 'invalida'), null);
});
ok('daily paga uma vez por dia', () => {
  const p = novoPersonagem('A', 'mago');
  assert.equal(daily(p, 100000000).ok, true);
  assert.equal(daily(p, 100000001).ok, false);
});
ok('transferir coins', () => {
  const a = novoPersonagem('A', 'mago'); const b = novoPersonagem('B', 'clerigo');
  assert.equal(transferir(a, b, 50).ok, true);
  assert.equal(a.coins, 150); assert.equal(b.coins, 250);
  assert.equal(transferir(a, b, 9999).ok, false);
});
ok('poder com cooldown', () => {
  const p = novoPersonagem('A', 'assassino');
  assert.equal(usarPoder(p, null, 10000000000).ok, true);
  assert.equal(usarPoder(p, null, 10000001000).ok, false);
});
ok('luta contra monstro gera log', () => {
  const p = novoPersonagem('A', 'guerreiro');
  const r = lutarMonstro(p);
  assert.ok(r.log.length > 1); assert.equal(p.stats.lutas, 1);
});
ok('duelo tem vencedor', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  const r = duelo(a, b);
  assert.ok(r.vencedor === a || r.vencedor === b);
});
ok('loja, usar item e troca', () => {
  const a = novoPersonagem('A', 'arqueiro'); const b = novoPersonagem('B', 'mago');
  assert.equal(comprar(a, 'pocao').ok, true);
  a.hp = 50; assert.equal(usarItem(a, 'pocao').ok, true); assert.ok(a.hp > 50);
  comprar(a, 'pocao'); assert.equal(trocarItem(a, b, 'pocao').ok, true);
});
ok('xp sobe de nível', () => {
  const p = novoPersonagem('A', 'mago');
  ganharXp(p, 250); assert.ok(p.nivel >= 2);
});
ok('ranking ordena', () => {
  const j = { 1: novoPersonagem('Fraco', 'mago'), 2: novoPersonagem('Forte', 'guerreiro') };
  j[2].nivel = 5;
  assert.ok(ranking(j)[0].includes('Forte'));
});

ok('raças aplicam bônus', () => {
  const orc = novoPersonagem('O', 'guerreiro', 'orc');
  const base = novoPersonagem('B', 'guerreiro', 'humano');
  assert.ok(orc.atk > base.atk);
  assert.ok(novoPersonagem('D', 'guerreiro', 'draconiano').hpMax > base.hpMax);
  assert.ok(novoPersonagem('A', 'guerreiro', 'anao').def >= base.def);
  assert.equal(novoPersonagem('X', 'mago', 'invalida').raca, 'humano');
});
ok('regiões por nível', () => {
  assert.equal(regiaoDoNivel(1).nome, 'Floresta Verde');
  assert.equal(regiaoDoNivel(7).nome, 'Caverna Sombria');
  assert.equal(regiaoDoNivel(35).nome, 'Reino Proibido');
});
ok('daily sequência 100→110 teto 160', () => {
  const p = novoPersonagem('A', 'mago'); const DIA = 86400000; const t0 = 100 * DIA;
  assert.equal(daily(p, t0).valor, 100);
  assert.equal(daily(p, t0 + DIA).valor, 110);
  for (let i = 2; i < 10; i++) daily(p, t0 + i * DIA);
  assert.equal(daily(p, t0 + 10 * DIA).valor, 160);
  const q = novoPersonagem('B', 'mago'); daily(q, t0);
  assert.equal(daily(q, t0 + 5 * DIA).valor, 100); // quebrou sequência
});
ok('banco depositar/sacar e extrato', () => {
  const p = novoPersonagem('A', 'mago');
  assert.equal(depositar(p, 80).ok, true); assert.equal(p.banco, 80); assert.equal(p.coins, 120);
  assert.equal(sacar(p, 30).ok, true); assert.equal(p.banco, 50);
  assert.equal(sacar(p, 999).ok, false);
  assert.ok(extratoTexto(p).includes('depósito'));
});
ok('habilidades aprender/usar com mana e nível', () => {
  const p = novoPersonagem('A', 'mago');
  assert.equal(aprenderHabilidade(p, 'meteoro').ok, false); // nível baixo
  assert.equal(aprenderHabilidade(p, 'chamas').ok, true);
  const r = usarHabilidade(p, 'chamas'); assert.equal(r.ok, true); assert.equal(p.mana, 40);
  assert.equal(usarHabilidade(p, 'raio').ok, false);
});
ok('guildas criar/entrar', () => {
  const g = {}; const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  assert.equal(criarGuilda(g, 'Dragoes', a, '111').ok, true);
  assert.equal(entrarGuilda(g, 'dragoes', b, '222').ok, true);
  assert.equal(b.guilda, 'Dragoes'); assert.equal(g.dragoes.membros.length, 2);
  assert.equal(criarGuilda(g, 'Outra', a, '111').ok, false);
});
ok('duelo aposta taxa 10% e limites', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  a.coins = 1000; b.coins = 1000;
  const r = duelo(a, b, 100); assert.equal(r.ok, true); assert.equal(r.taxa, 10);
  assert.equal(a.coins + b.coins, 1990); // 10 destruídos
  assert.equal(duelo(a, b, 10).ok, false); // aposta mínima
  b.nivel = 20; assert.equal(duelo(a, b, 100).ok, false); // diferença >5
});
ok('troca vendida taxa 10% e loja recompra 30%', () => {
  const a = novoPersonagem('A', 'arqueiro'); const b = novoPersonagem('B', 'mago');
  comprar(a, 'pocao'); const antes = a.coins;
  const r = trocarItem(a, b, 'pocao', 100);
  assert.equal(r.taxa, 10); assert.equal(a.coins, antes + 90);
  comprar(a, 'pocao'); const v = vender(a, 'pocao');
  assert.equal(v.valor, 15); // 30% de 50
});
ok('chefe semanal recompensa', () => {
  const p = novoPersonagem('A', 'guerreiro'); p.atk = 500; p.hp = p.hpMax = 500;
  const r = lutarChefe(p, 10000000000);
  assert.equal(r.ok, true); assert.equal(r.venceu, true);
  assert.ok(r.recompensa >= 100 && r.recompensa <= 300);
  assert.equal(lutarChefe(p, 10000001000).ok, false);
});
ok('missões 3/dia 50 coins resetam', () => {
  const p = novoPersonagem('A', 'guerreiro'); const DIA = 86400000;
  lutarMonstro(p, 50 * DIA);
  assert.equal(resgatarMissoes(p, 50 * DIA), 50);
  assert.equal(resgatarMissoes(p, 50 * DIA), 0); // já resgatada hoje
  lutarMonstro(p, 51 * DIA);
  assert.equal(resgatarMissoes(p, 51 * DIA), 50); // novo dia
});
ok('perfil cartão decorado', () => {
  const p = novoPersonagem('SD', 'guerreiro', 'orc');
  const t = perfilTexto(p);
  assert.ok(t.includes('orc') && t.includes('Banco') && t.includes('█'));
});

ok('energia cai, comer restaura, sem energia não luta', () => {
  const p = novoPersonagem('A', 'guerreiro');
  p.energia = 5;
  assert.equal(lutarMonstro(p).semEnergia, true);
  comprar(p, 'pao');
  const r = comer(p, 'pao'); assert.equal(r.ok, true); assert.equal(p.energia, 35);
  assert.equal(comer(p, 'carne').ok, false);
});
ok('patente sobe e inatividade derruba', () => {
  assert.equal(patenteDe(0).nome, 'Bronze');
  assert.equal(patenteDe(350).nome, 'Ouro');
  const p = novoPersonagem('A', 'guerreiro');
  p.pontosPatente = 120; p.ultimoJogo = 0;
  atualizarPatente(p, 20 * 86400000);
  assert.ok(p.pontosPatente < 120);
});
ok('crafting coletar e criar ferramenta', () => {
  const p = novoPersonagem('A', 'guerreiro');
  const c = coletar(p, 10000000000); assert.equal(c.ok, true);
  assert.equal(coletar(p, 10000001000).ok, false); // cooldown
  p.materiais = { madeira: 3, ferro: 1 };
  const atkAntes = p.atk;
  assert.equal(criarFerramenta(p, 'machado').ok, true);
  assert.equal(p.atk, atkAntes + 5);
  assert.equal(criarFerramenta(p, 'machado').ok, false);
});
ok('maldição custa, reduz atk, purificar remove', () => {
  const a = novoPersonagem('A', 'mago'); const b = novoPersonagem('B', 'guerreiro');
  assert.equal(amaldicoar(a, b, 10000000000).ok, true);
  assert.ok(atkEfetivo(b, 10000001000) < b.atk);
  assert.equal(amaldicoar(a, b, 10000002000).ok, false); // cooldown/já amaldiçoado
  assert.equal(purificar(b, 10000003000).ok, true);
  assert.equal(atkEfetivo(b, 10000004000), b.atk);
});
ok('tipos de energia anime dão bônus', () => {
  assert.equal(novoPersonagem('A', 'mago', 'humano', 'chakra').manaMax, 70);
  assert.ok(novoPersonagem('B', 'guerreiro', 'humano', 'nen').def >= novoPersonagem('C', 'guerreiro').def);
  assert.equal(novoPersonagem('D', 'mago', 'humano', 'invalido').tipoEnergia, 'magia');
});


// ---- Rodada 3/5: jogabilidade ----
const rngFixo = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

ok('tutorial guiado e próximo passo', () => {
  assert.ok(tutorialTexto(null).includes('/registrar'));
  const p = novoPersonagem('A', 'guerreiro');
  const t = tutorialTexto(p);
  assert.ok(t.includes('primeiros 5 minutos') && t.includes('/daily') && t.includes('defender'));
  assert.ok(proximoPasso(p, 'registrar').includes('/daily'));
  assert.ok(proximoPasso(p, 'comprar').includes('/luta'));
});
ok('encontro avisa e luta defender apanha menos que atacar', () => {
  const mk = () => { const p = novoPersonagem('A', 'guerreiro'); p.hp = p.hpMax = 5000; return p; };
  const a = mk(); const d = mk();
  // mesmo monstro/golpe forte nos dois
  for (const p of [a, d]) {
    iniciarEncontro(p, 10000000000, rngFixo(7));
    p.encontro.golpeForte = true; p.encontro.monstro.hp = 100000; p.encontro.monstro.atk = 30;
  }
  assert.ok(encontroTexto(a).includes('GOLPE FORTE'));
  lutarMonstro(a, 10000000001, 'atacar', rngFixo(42));
  lutarMonstro(d, 10000000001, 'defender', rngFixo(42));
  assert.ok(d.hp > a.hp, `defender ${d.hp} deveria apanhar menos que atacar ${a.hp}`);
});
ok('habilidade custa energia+mana e bate mais', () => {
  const mk = () => { const p = novoPersonagem('A', 'mago'); p.hp = p.hpMax = 5000; return p; };
  const a = mk(); const h = mk();
  for (const p of [a, h]) {
    iniciarEncontro(p, 10000000000, rngFixo(7));
    p.encontro.golpeForte = false; p.encontro.monstro.hp = 45; p.encontro.monstro.atk = 1;
  }
  const ra = lutarMonstro(a, 10000000001, 'atacar', rngFixo(3));
  const rh = lutarMonstro(h, 10000000001, 'habilidade', rngFixo(3));
  assert.equal(h.energia, 85); assert.equal(h.mana, 40);
  assert.ok(rh.venceu || !ra.venceu || rh.log.join(' ').includes('Habilidade'));
  const semMana = mk(); semMana.mana = 0;
  iniciarEncontro(semMana, 10000000000, rngFixo(7));
  assert.ok(lutarMonstro(semMana, 10000000001, 'habilidade', rngFixo(3)).erro);
  assert.ok(semMana.encontro); // encontro não se perde no erro
});
ok('duelo convite aceita/recusa/expira', () => {
  const jogadores = { 111: novoPersonagem('A', 'guerreiro'), 222: novoPersonagem('B', 'mago') };
  jogadores[111].coins = jogadores[222].coins = 1000;
  const t0 = 10000000000;
  assert.equal(convidarDuelo(jogadores[111], jogadores[222], '111', '222', 100, t0).ok, true);
  assert.equal(convidarDuelo(jogadores[111], jogadores[222], '111', '222', 100, t0).ok, false); // já pendente
  const r = responderDuelo(jogadores, '222', true, t0 + 60000);
  assert.equal(r.ok, true); assert.ok(r.vencedor);
  assert.equal(responderDuelo(jogadores, '222', true, t0 + 61000).ok, false); // sem convite
  convidarDuelo(jogadores[111], jogadores[222], '111', '222', 0, t0 + 70000);
  assert.equal(responderDuelo(jogadores, '222', false, t0 + 80000).recusado, true);
  convidarDuelo(jogadores[111], jogadores[222], '111', '222', 0, t0 + 90000);
  assert.equal(responderDuelo(jogadores, '222', true, t0 + 90000 + 121000).expirado, true);
});
ok('anti-farm: recompensa só 1x por dupla/dia', () => {
  const a = novoPersonagem('A', 'guerreiro'); const b = novoPersonagem('B', 'mago');
  a.coins = b.coins = 1000; const t0 = 200 * 86400000;
  const r1 = duelo(a, b, 100, t0, { aId: '111', bId: '222' });
  assert.equal(r1.ok, true);
  assert.equal(duelo(a, b, 100, t0 + 1000, { aId: '111', bId: '222' }).ok, false); // valendo de novo: não
  const total = a.coins + b.coins;
  const r3 = duelo(a, b, 0, t0 + 2000, { aId: '111', bId: '222' });
  assert.equal(r3.premio, 0); assert.equal(a.coins + b.coins, total); // amistoso sem farm
  const r4 = duelo(a, b, 100, t0 + 86400000, { aId: '111', bId: '222' });
  assert.equal(r4.ok, true); // dia seguinte libera
});
ok('conquistas desbloqueiam e listam', () => {
  const p = novoPersonagem('A', 'guerreiro');
  lutarMonstro(p, 10000000000, 'atacar', rngFixo(5));
  assert.ok(p.conquistas.includes('primeira_luta'));
  comprar(p, 'pao');
  assert.ok(p.conquistas.includes('primeira_compra'));
  p.nivel = 5; verificarConquistas(p);
  assert.ok(p.conquistas.includes('nivel_5'));
  const t = conquistasTexto(p);
  assert.ok(t.includes('Primeira luta') && t.includes('Matador de chefe'));
  assert.equal(verificarConquistas(p).length, 0); // não duplica
});

console.log(`\n${n}/${n} testes passaram 🟣`);
