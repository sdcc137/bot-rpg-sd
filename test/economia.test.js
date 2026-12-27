// Simulação de economia (rodada 3/5): 100 lutas por jogador, vários seeds.
// Energia/HP/mana restaurados entre lutas (simula dias passando), SEM daily
// nem missões — só o ganho puro de luta, pra medir a curva da loja.
import assert from 'node:assert';
import { novoPersonagem, lutarMonstro, LOJA } from '../src/rpg.js';

const rngFixo = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const precoEspada = LOJA.find((i) => i.id === 'espada').preco;

const primeiras = [];
const finais = [];
const mediasFinais = [];
for (let seed = 1; seed <= 20; seed++) {
  const p = novoPersonagem('Sim', 'guerreiro');
  let primeira = null;
  const ganhos = [];
  for (let luta = 1; luta <= 100; luta++) {
    p.energia = p.energiaMax; p.hp = p.hpMax; p.mana = p.manaMax;
    const antes = p.coins;
    lutarMonstro(p, 10000000000 + luta * 86400000, 'atacar', rngFixo(seed * 1000 + luta));
    ganhos.push(p.coins - antes);
    if (primeira === null && p.coins >= precoEspada) primeira = luta;
  }
  assert.ok(primeira !== null, `seed ${seed}: espada inalcançável em 100 lutas`);
  assert.ok(Number.isFinite(p.coins) && p.coins >= 0, `seed ${seed}: saldo inválido`);
  primeiras.push(primeira);
  finais.push(p.coins);
  mediasFinais.push(ganhos.slice(-20).reduce((a, b) => a + b, 0) / 20);
}
primeiras.sort((a, b) => a - b);
const medianaPrimeira = primeiras[Math.floor(primeiras.length / 2)];
const maiorFinal = Math.max(...finais);
const maiorMedia = Math.max(...mediasFinais);
console.log(`💰 Simulação: 20 jogadores × 100 lutas`);
console.log(`   Primeira arma (${precoEspada} 🪙): mediana na luta ${medianaPrimeira} (min ${primeiras[0]}, max ${primeiras[primeiras.length - 1]})`);
console.log(`   Coins após 100 lutas: máx ${maiorFinal} • ganho médio últimas 20 lutas: máx ${Math.round(maiorMedia)}/luta`);

// Primeira arma em ~15 lutas (faixa saudável 8–25, nem trivial nem grind)
assert.ok(medianaPrimeira >= 8 && medianaPrimeira <= 25,
  `primeira arma na luta ${medianaPrimeira}: fora da faixa ~15`);
// Coins não explodem: 100 lutas não podem gerar fortuna infinita
assert.ok(maiorFinal < 30000, `coins explodiram: ${maiorFinal} após 100 lutas`);
assert.ok(maiorMedia < 500, `ganho por luta explodiu: ${maiorMedia}/luta no fim`);

console.log('✅ economia simulada: curva saudável 🟣');
