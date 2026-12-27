// ⚔️ SD RPG V2 — sistemas puros (sem WhatsApp aqui, fácil de testar)
// Estado em JSON local: jogadores.json / grupos.json / guildas.json
// V2: raças, regiões, banco, guildas, árvore de habilidades, extrato,
//     balanceamento (daily com sequência, taxa 10%, chefe semanal, missões 3/dia)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arqJogadores = path.join(raiz, 'jogadores.json');
const arqGrupos = path.join(raiz, 'grupos.json');
const arqGuildas = path.join(raiz, 'guildas.json');

export const CLASSES = {
  guerreiro: { emoji: '⚔️', hp: 140, atk: 16, def: 12, poder: { nome: 'Golpe Brutal', emoji: '💥', dano: 34, cooldownMin: 30 } },
  mago:      { emoji: '🧙', hp: 90,  atk: 22, def: 6,  poder: { nome: 'Bola de Fogo', emoji: '🔥', dano: 42, cooldownMin: 45 } },
  arqueiro:  { emoji: '🏹', hp: 105, atk: 19, def: 8,  poder: { nome: 'Chuva de Flechas', emoji: '🎯', dano: 36, cooldownMin: 30 } },
  assassino: { emoji: '🗡️', hp: 95,  atk: 24, def: 5,  poder: { nome: 'Ataque Furtivo', emoji: '🌑', dano: 46, cooldownMin: 60 } },
  clerigo:   { emoji: '✨', hp: 115, atk: 14, def: 10, poder: { nome: 'Luz Sagrada', emoji: '🌟', dano: 28, cura: 40, cooldownMin: 30 } },
};

// Raças com bônus (ChatGPT)
export const RACAS = {
  humano:     { emoji: '🧑', bonus: '+5% XP de missões' },
  elfo:       { emoji: '🧝', bonus: '+5% precisão (crítico)' },
  anao:       { emoji: '🧔', bonus: '+8% defesa' },
  orc:        { emoji: '👹', bonus: '+5% dano' },
  draconiano: { emoji: '🐲', bonus: '+5% vida' },
};

// Regiões por nível (ChatGPT) — monstros escalam com a região
export const REGIOES = [
  { nome: 'Floresta Verde', emoji: '🌲', nivelMin: 1, nivelMax: 5, mult: 1 },
  { nome: 'Caverna Sombria', emoji: '🕳️', nivelMin: 5, nivelMax: 10, mult: 1.8 },
  { nome: 'Montanhas', emoji: '⛰️', nivelMin: 10, nivelMax: 20, mult: 3 },
  { nome: 'Deserto Perdido', emoji: '🏜️', nivelMin: 20, nivelMax: 30, mult: 4.5 },
  { nome: 'Reino Proibido', emoji: '👑', nivelMin: 30, nivelMax: 999, mult: 7 },
];
export const regiaoDoNivel = (nivel) =>
  REGIOES.find((r) => nivel >= r.nivelMin && nivel < r.nivelMax) || REGIOES[REGIOES.length - 1];

// Árvore de habilidades por classe (ChatGPT): nível mínimo + custo de mana
export const HABILIDADES = {
  guerreiro: [
    { id: 'corte', nome: 'Corte Poderoso', emoji: '🗡️', nivel: 1, mana: 10, dano: 30 },
    { id: 'furia', nome: 'Fúria', emoji: '😤', nivel: 5, mana: 20, dano: 55 },
    { id: 'devastador', nome: 'Golpe Devastador', emoji: '💥', nivel: 10, mana: 35, dano: 95 },
  ],
  mago: [
    { id: 'chamas', nome: 'Chamas', emoji: '🔥', nivel: 1, mana: 10, dano: 34 },
    { id: 'raio', nome: 'Raio Elétrico', emoji: '⚡', nivel: 5, mana: 22, dano: 62 },
    { id: 'meteoro', nome: 'Meteoro', emoji: '☄️', nivel: 10, mana: 40, dano: 110 },
  ],
  arqueiro: [
    { id: 'tiro', nome: 'Tiro Certeiro', emoji: '🎯', nivel: 1, mana: 10, dano: 32 },
    { id: 'rajada', nome: 'Rajada de Flechas', emoji: '🏹', nivel: 5, mana: 20, dano: 58 },
    { id: 'chuva', nome: 'Chuva Mortal', emoji: '🌧️', nivel: 10, mana: 35, dano: 100 },
  ],
  assassino: [
    { id: 'lamina', nome: 'Lâmina Oculta', emoji: '🌑', nivel: 1, mana: 10, dano: 36 },
    { id: 'veneno', nome: 'Veneno', emoji: '☠️', nivel: 5, mana: 20, dano: 60 },
    { id: 'execucao', nome: 'Execução', emoji: '💀', nivel: 10, mana: 35, dano: 115 },
  ],
  clerigo: [
    { id: 'luz', nome: 'Luz', emoji: '🌟', nivel: 1, mana: 10, dano: 26, cura: 30 },
    { id: 'julgamento', nome: 'Julgamento', emoji: '⚖️', nivel: 5, mana: 20, dano: 50, cura: 20 },
    { id: 'milagre', nome: 'Milagre', emoji: '✨', nivel: 10, mana: 35, dano: 85, cura: 80 },
  ],
};

// Tipos de energia inspirados em anime (nomes genéricos, inspiração livre)
export const TIPOS_ENERGIA = {
  chakra:  { emoji: '🌀', bonus: '+20 mana máxima' },
  reiatsu: { emoji: '👻', bonus: '+10% dano de poder' },
  haki:    { emoji: '👁️', bonus: '+5% crítico' },
  nen:     { emoji: '🔵', bonus: '+8% defesa' },
  magia:   { emoji: '🔮', bonus: '+5% XP' },
};

// Patentes: sobem/descem com vitórias, derrotas e inatividade
export const PATENTES = [
  { nome: 'Bronze', emoji: '🥉', pontos: 0 },
  { nome: 'Prata', emoji: '🥈', pontos: 100 },
  { nome: 'Ouro', emoji: '🥇', pontos: 300 },
  { nome: 'Platina', emoji: '💠', pontos: 600 },
  { nome: 'Diamante', emoji: '💎', pontos: 1000 },
  { nome: 'Mestre', emoji: '👑', pontos: 1600 },
  { nome: 'Lenda', emoji: '🌟', pontos: 2500 },
];
export const patenteDe = (pontos) => [...PATENTES].reverse().find((x) => pontos >= x.pontos) || PATENTES[0];

// Crafting: receitas de ferramentas
export const FERRAMENTAS = [
  { id: 'machado', nome: 'Machado de Guerra', emoji: '🪓', receita: { madeira: 3, ferro: 1 }, desc: '+5 ATK' },
  { id: 'picareta', nome: 'Picareta Reforçada', emoji: '⛏️', receita: { madeira: 2, ferro: 2 }, desc: 'coleta em dobro' },
  { id: 'cajado', nome: 'Cajado Arcano', emoji: '🪄', receita: { madeira: 2, cristal: 1 }, desc: '+20 mana máxima' },
  { id: 'armadura', nome: 'Armadura de Ferro', emoji: '🛡️', receita: { ferro: 4, couro: 2 }, desc: '+6 DEF' },
];
export const MATERIAIS = { madeira: '🪵', ferro: '⛓️', cristal: '💎', couro: '🐾' };

export const LOJA = [
  { id: 'adaga',   nome: 'Adaga de Treino', emoji: '🗡️', preco: 150, desc: '+2 ATK (arma fraca inicial, já vem no registro)' },
  { id: 'pao',     nome: 'Pão do Reino',    emoji: '🍞', preco: 30,  desc: 'Restaura 30 de energia (/comer pao)' },
  { id: 'carne',   nome: 'Carne Assada',    emoji: '🍖', preco: 80,  desc: 'Restaura 70 de energia (/comer carne)' },
  { id: 'pocao',   nome: 'Poção de Vida',   emoji: '🧪', preco: 50,  desc: 'Cura 60 HP' },
  { id: 'espada',  nome: 'Espada de Aço',   emoji: '⚔️', preco: 1300, desc: '+8 ATK permanente' },
  { id: 'escudo',  nome: 'Escudo de Ferro', emoji: '🛡️', preco: 900, desc: '+6 DEF permanente' },
  { id: 'amuleto', nome: 'Amuleto SD',      emoji: '🟣', preco: 1700, desc: '+4 ATK e +4 DEF' },
  { id: 'chave',   nome: 'Chave Dourada',   emoji: '🗝️', preco: 150, desc: 'Abre baú em missão' },
];

export const MONSTROS = [
  { nome: 'Goblin', emoji: '👺', hp: 60, atk: 8, xp: 25, coins: 40 },
  { nome: 'Lobo Sombrio', emoji: '🐺', hp: 85, atk: 12, xp: 40, coins: 65 },
  { nome: 'Orc Brutal', emoji: '👹', hp: 130, atk: 16, xp: 65, coins: 110 },
  { nome: 'Dragão Jovem', emoji: '🐉', hp: 220, atk: 24, xp: 130, coins: 260 },
];

// Missões: 3 por dia, 50 coins cada (Claude)
export const MISSOES = [
  { id: 'm1', nome: 'Caçar 1 monstro', emoji: '🏹', meta: 'lutas', qtd: 1, recompensa: 50 },
  { id: 'm2', nome: 'Vencer 1 duelo', emoji: '⚔️', meta: 'duelos', qtd: 1, recompensa: 50 },
  { id: 'm3', nome: 'Usar poder 2 vezes', emoji: '🔥', meta: 'poderes', qtd: 2, recompensa: 50 },
];

const ler = (arq, padrao) => { try { return JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { return padrao; } };
const gravar = (arq, dados) => fs.writeFileSync(arq, JSON.stringify(dados, null, 2));

export function carregarJogadores() { return ler(arqJogadores, {}); }
export function salvarJogadores(j) { gravar(arqJogadores, j); }
export function carregarGrupos() { return ler(arqGrupos, {}); }
export function salvarGrupos(g) { gravar(arqGrupos, g); }
export function carregarGuildas() { return ler(arqGuildas, {}); }
export function salvarGuildas(g) { gravar(arqGuildas, g); }

export const xpParaNivel = (nivel) => nivel * 100;
export const aleatorio = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const hoje = (agora = Date.now()) => new Date(agora).toISOString().slice(0, 10);

// Extrato: últimas transações (ChatGPT)
export function registrarTransacao(p, tipo, valor, desc = '') {
  p.extrato = p.extrato || [];
  p.extrato.unshift({ quando: new Date().toISOString(), tipo, valor, desc });
  p.extrato = p.extrato.slice(0, 30);
}
export function extratoTexto(p, limite = 10) {
  const linhas = (p.extrato || []).slice(0, limite)
    .map((t) => `${t.valor >= 0 ? '🟢 +' : '🔴 '}${t.valor} 🪙 ${t.tipo}${t.desc ? ` — ${t.desc}` : ''}`);
  return linhas.length ? `🧾 *Extrato de ${p.nome}*\n\n${linhas.join('\n')}` : '🧾 Extrato vazio ainda.';
}

export function novoPersonagem(nome, classe, raca = 'humano', tipoEnergia = 'magia') {
  const c = CLASSES[classe];
  if (!c) return null;
  if (!RACAS[raca]) raca = 'humano';
  if (!TIPOS_ENERGIA[tipoEnergia]) tipoEnergia = 'magia';
  let { hp, atk, def } = c;
  if (raca === 'anao') def = Math.round(def * 1.08);
  if (raca === 'orc') atk = Math.round(atk * 1.05);
  if (raca === 'draconiano') hp = Math.round(hp * 1.05);
  if (tipoEnergia === 'nen') def = Math.round(def * 1.08);
  return {
    nome, classe, raca, tipoEnergia, nivel: 1, xp: 0, coins: 200, banco: 0,
    hp, hpMax: hp, atk: atk + 2, def, mana: tipoEnergia === 'chakra' ? 70 : 50, manaMax: tipoEnergia === 'chakra' ? 70 : 50,
    energia: 100, energiaMax: 100, ultimaEnergia: Date.now(),
    pontosPatente: 0, ultimoJogo: Date.now(),
    materiais: {}, ferramentas: [], ultimaColeta: 0,
    maldicao: null, ultimaMaldicao: 0,
    statsDia: { data: '', lutas: 0, duelos: 0, poderes: 0 },
    inventario: { adaga: 1 }, armaInicial: true, habilidades: [], guilda: null, extrato: [],
    ultimoDaily: 0, sequenciaDaily: 0, ultimoPoder: 0, ultimoChefe: 0,
    duelosHoje: { data: '', qtd: 0 },
    missoesDia: { data: '', feitas: [], base: {} },
    stats: { lutas: 0, duelos: 0, poderes: 0, vitorias: 0, chefes: 0, compras: 0 },
    conquistas: [], encontro: null, conviteDuelo: null,
    duelosDupla: { data: '', pares: {} },
    missoesFeitas: [], tutorial: { pulado: false },
    amigos: [], historicoDuelos: {},
    semana: { chave: '', xp: 0, vitorias: 0, lutas: 0 },
    ultimoUsoDia: '', retornoDiaSeguinte: 0, diasAtivos: 0,
    criadoEm: new Date().toISOString(),
  };
}

// Integridade da economia: saldo sempre inteiro finito e >= 0.
export function garantirSaldo(p) {
  for (const campo of ['coins', 'banco']) {
    const v = Math.floor(Number(p[campo]));
    p[campo] = Number.isFinite(v) && v > 0 ? v : 0;
  }
  return p;
}

// Compat V1: personagem antigo ganha campos novos sem perder nada
export function normalizar(p) {
  if (!p) return p;
  garantirSaldo(p);
  p.raca = p.raca || 'humano'; p.banco = p.banco || 0;
  p.mana = p.mana ?? 50; p.manaMax = p.manaMax || 50;
  p.habilidades = p.habilidades || []; p.guilda = p.guilda || null;
  p.extrato = p.extrato || []; p.sequenciaDaily = p.sequenciaDaily || 0;
  p.ultimoChefe = p.ultimoChefe || 0;
  p.duelosHoje = p.duelosHoje || { data: '', qtd: 0 };
  p.missoesDia = p.missoesDia || { data: '', feitas: [], base: {} };
  p.stats.chefes = p.stats.chefes || 0; p.stats.compras = p.stats.compras || 0;
  p.conquistas = p.conquistas || []; p.encontro = p.encontro || null;
  p.conviteDuelo = p.conviteDuelo || null;
  p.duelosDupla = p.duelosDupla || { data: '', pares: {} };
  p.tipoEnergia = p.tipoEnergia || 'magia';
  p.energia = p.energia ?? 100; p.energiaMax = p.energiaMax || 100;
  p.ultimaEnergia = p.ultimaEnergia || Date.now();
  p.pontosPatente = p.pontosPatente || 0; p.ultimoJogo = p.ultimoJogo ?? Date.now();
  p.materiais = p.materiais || {}; p.ferramentas = p.ferramentas || [];
  p.ultimaColeta = p.ultimaColeta || 0;
  p.maldicao = p.maldicao || null; p.ultimaMaldicao = p.ultimaMaldicao || 0;
  p.statsDia = p.statsDia || { data: '', lutas: 0, duelos: 0, poderes: 0 };
  p.tutorial = p.tutorial || { pulado: false };
  p.amigos = p.amigos || []; p.historicoDuelos = p.historicoDuelos || {};
  p.semana = p.semana || { chave: '', xp: 0, vitorias: 0, lutas: 0 };
  p.ultimoUsoDia = p.ultimoUsoDia || ''; p.retornoDiaSeguinte = p.retornoDiaSeguinte || 0;
  p.diasAtivos = p.diasAtivos || 0;
  p.stats.danoChefe = p.stats.danoChefe || 0;
  return p;
}

// Fome/energia: cai com o tempo (1 a cada 30 min) e com lutas; /comer restaura
export function atualizarEnergia(p, agora = Date.now()) {
  normalizar(p);
  const perda = Math.floor((agora - p.ultimaEnergia) / (30 * 60 * 1000));
  if (perda > 0) { p.energia = Math.max(0, p.energia - perda); p.ultimaEnergia = agora; }
  return p.energia;
}
export function gastarEnergia(p, qtd, agora = Date.now()) {
  atualizarEnergia(p, agora);
  if (p.energia < qtd) return false;
  p.energia -= qtd; p.ultimoJogo = agora;
  return true;
}
export function comer(p, itemId) {
  normalizar(p); atualizarEnergia(p);
  const comidas = { pao: 30, carne: 70 };
  if (!comidas[itemId]) return { ok: false, erro: 'comida inválida: pao ou carne (compra na /loja)' };
  if (!p.inventario[itemId]) return { ok: false, erro: `você não tem ${itemId}. Compra na /loja` };
  p.inventario[itemId] -= 1;
  const antes = p.energia;
  p.energia = Math.min(p.energiaMax, p.energia + comidas[itemId]);
  return { ok: true, restaurou: p.energia - antes, energia: p.energia };
}

// Patente: pontos sobem/descem; inatividade >7 dias perde 5/dia
export function atualizarPatente(p, agora = Date.now()) {
  normalizar(p);
  const diasParado = Math.floor((agora - p.ultimoJogo) / 86400000);
  if (diasParado > 7) {
    p.pontosPatente = Math.max(0, p.pontosPatente - 5 * (diasParado - 7));
    p.ultimoJogo = agora;
  }
  return patenteDe(p.pontosPatente);
}
export function patenteTexto(p, agora = Date.now()) {
  const atual = atualizarPatente(p, agora);
  const proxima = PATENTES.find((x) => x.pontos > p.pontosPatente);
  return `${atual.emoji} *Patente: ${atual.nome}* (${p.pontosPatente} pontos)\n` +
    (proxima ? `Próxima: ${proxima.emoji} ${proxima.nome} aos ${proxima.pontos} pontos` : '🌟 Patente máxima!') +
    '\nVitória +10 • Duelo +15/-8 • Derrota -5 • Chefe +30 • Inatividade perde pontos';
}
const mudarPatente = (p, delta) => { p.pontosPatente = Math.max(0, (p.pontosPatente || 0) + delta); };

// Crafting: coletar materiais e criar ferramentas
export function coletar(p, agora = Date.now()) {
  normalizar(p);
  if (agora - p.ultimaColeta < 30 * 60 * 1000) {
    return { ok: false, faltaMin: Math.ceil((30 * 60 * 1000 - (agora - p.ultimaColeta)) / 60000) };
  }
  if (!gastarEnergia(p, 5, agora)) return { ok: false, erro: 'sem energia! Come algo: /comer pao' };
  p.ultimaColeta = agora;
  const dobro = p.ferramentas.includes('picareta') ? 2 : 1;
  const achados = {};
  for (let i = 0; i < 2 * dobro; i++) {
    const mat = Object.keys(MATERIAIS)[aleatorio(0, 3)];
    achados[mat] = (achados[mat] || 0) + 1;
    p.materiais[mat] = (p.materiais[mat] || 0) + 1;
  }
  return { ok: true, achados };
}
export function criarFerramenta(p, id) {
  normalizar(p);
  const f = FERRAMENTAS.find((x) => x.id === (id || '').toLowerCase());
  if (!f) return { ok: false, erro: 'ferramenta não existe. Vê /ferramentas' };
  if (p.ferramentas.includes(f.id)) return { ok: false, erro: 'você já tem essa ferramenta' };
  for (const [mat, qtd] of Object.entries(f.receita)) {
    if ((p.materiais[mat] || 0) < qtd) return { ok: false, erro: `falta ${MATERIAIS[mat]} ${mat} (tem ${p.materiais[mat] || 0}/${qtd}). Usa /coletar` };
  }
  for (const [mat, qtd] of Object.entries(f.receita)) p.materiais[mat] -= qtd;
  p.ferramentas.push(f.id);
  if (f.id === 'machado') p.atk += 5;
  if (f.id === 'armadura') p.def += 6;
  if (f.id === 'cajado') { p.manaMax += 20; p.mana += 20; }
  return { ok: true, ferramenta: f };
}
export function ferramentasTexto(p) {
  normalizar(p);
  const mats = Object.entries(MATERIAIS).map(([m, e]) => `${e} ${m}: ${p.materiais[m] || 0}`).join(' • ');
  const lista = FERRAMENTAS.map((f) => {
    const receita = Object.entries(f.receita).map(([m, q]) => `${MATERIAIS[m]}×${q}`).join(' ');
    return `${p.ferramentas.includes(f.id) ? '✅' : f.emoji} *${f.nome}* (${f.id}) — ${f.desc}\n   Receita: ${receita}${p.ferramentas.includes(f.id) ? '' : `  •  /criar ${f.id}`}`;
  }).join('\n');
  return `🔨 *Ferramentas e materiais*\n${mats}\n\n${lista}\n\nColeta material: /coletar (30 min, 5 energia)`;
}

// Maldição: custa coins+mana, -20% ataque do alvo por 24h, cooldown 24h
export function amaldicoar(origem, alvo, agora = Date.now()) {
  normalizar(origem); normalizar(alvo);
  if (origem === alvo) return { ok: false, erro: 'não pode amaldiçoar a si mesmo' };
  if (agora - origem.ultimaMaldicao < 86400000) return { ok: false, erro: 'maldição em cooldown (24h)' };
  if (alvo.maldicao && alvo.maldicao.ate > agora) return { ok: false, erro: 'alvo já está amaldiçoado' };
  if (origem.coins < 100) return { ok: false, erro: 'custa 100 coins' };
  if (origem.mana < 20) return { ok: false, erro: 'custa 20 de mana' };
  origem.coins -= 100; origem.mana -= 20; origem.ultimaMaldicao = agora;
  alvo.maldicao = { tipo: 'fraqueza', ate: agora + 86400000, por: origem.nome };
  registrarTransacao(origem, 'maldição', -100, alvo.nome);
  return { ok: true };
}
export function purificar(p, agora = Date.now()) {
  normalizar(p);
  if (!p.maldicao || p.maldicao.ate <= agora) { p.maldicao = null; return { ok: false, erro: 'você não está amaldiçoado' }; }
  const custo = p.classe === 'clerigo' ? 0 : 80;
  if (p.coins < custo) return { ok: false, erro: `purificar custa ${custo} coins` };
  p.coins -= custo; p.maldicao = null;
  if (custo) registrarTransacao(p, 'purificação', -custo, '');
  return { ok: true, custo };
}
export const atkEfetivo = (p, agora = Date.now()) =>
  (p.maldicao && p.maldicao.ate > agora) ? Math.round(p.atk * 0.8) : p.atk;

function contarDia(p, campo, agora = Date.now()) {
  normalizar(p);
  if (p.statsDia.data !== hoje(agora)) p.statsDia = { data: hoje(agora), lutas: 0, duelos: 0, poderes: 0 };
  p.statsDia[campo] += 1;
}

export function ganharXp(p, qtd, fonte = '') {
  if (p.tipoEnergia === 'magia') qtd = Math.round(qtd * 1.05);
  if (fonte === 'missao' && p.raca === 'humano') qtd = Math.round(qtd * 1.05);
  p.xp += qtd;
  let subiu = 0;
  while (p.xp >= xpParaNivel(p.nivel)) {
    p.xp -= xpParaNivel(p.nivel);
    p.nivel += 1; subiu += 1;
    p.hpMax += 15; p.hp = p.hpMax; p.atk += 2; p.def += 1;
    p.manaMax += 5; p.mana = p.manaMax;
  }
  return subiu;
}


// ---- Rodada 3/5: tutorial, conquistas e próximo passo ----
export const CONQUISTAS = [
  { id: 'primeira_luta', emoji: '⚔️', nome: 'Primeira luta', desc: 'Lutar contra um monstro', teste: (p) => p.stats.lutas >= 1 },
  { id: 'primeira_vitoria', emoji: '🏆', nome: 'Primeira vitória', desc: 'Vencer uma batalha', teste: (p) => p.stats.vitorias >= 1 },
  { id: 'nivel_5', emoji: '⭐', nome: 'Nível 5', desc: 'Chegar ao nível 5', teste: (p) => p.nivel >= 5 },
  { id: 'primeira_compra', emoji: '🛒', nome: 'Primeira compra', desc: 'Comprar algo na loja', teste: (p) => (p.stats.compras || 0) >= 1 },
  { id: 'chefe', emoji: '👹', nome: 'Matador de chefe', desc: 'Derrotar o chefe semanal', teste: (p) => p.stats.chefes >= 1 },
  { id: 'guilda', emoji: '🏰', nome: 'Companheiro', desc: 'Entrar numa guilda', teste: (p) => !!p.guilda },
];
export function verificarConquistas(p) {
  normalizar(p);
  const novas = [];
  for (const c of CONQUISTAS) {
    if (!p.conquistas.includes(c.id) && c.teste(p)) { p.conquistas.push(c.id); novas.push(c); }
  }
  return novas;
}
export function conquistasTexto(p) {
  normalizar(p); verificarConquistas(p);
  const linhas = CONQUISTAS.map((c) =>
    `${p.conquistas.includes(c.id) ? '✅' : '🔒'} ${c.emoji} *${c.nome}* — ${c.desc}`);
  return `🏅 *Conquistas de ${p.nome}* (${p.conquistas.length}/${CONQUISTAS.length})\n\n${linhas.join('\n')}`;
}
const linhaConquistas = (novas) => novas.length
  ? novas.map((c) => `🏅 *Conquista desbloqueada:* ${c.emoji} ${c.nome}!`).join('\n') : '';

export function proximoPasso(p, contexto = '') {
  if (!p) return '👉 Próximo passo: */registrar SeuNome guerreiro*';
  normalizar(p);
  if (contexto === 'registrar') return '👉 Próximo passo: */daily* pra pegar coins, depois */luta* pra primeira batalha.';
  if (atualizarEnergia(p) < 10) return '👉 Próximo passo: energia baixa — */comer pao* ou */daily* (restaura energia).';
  if (contexto === 'comprar') return '👉 Próximo passo: testa o item novo em */luta* ou vê */perfil*.';
  if (contexto === 'luta' && p.coins >= 1300 && !p.inventario.espada) return '👉 Próximo passo: você já pode comprar a primeira arma — */comprar espada* (1300 🪙).';
  if (!p.stats.lutas) return '👉 Próximo passo: */luta* — escolhe atacar, defender ou habilidade.';
  if (!(p.stats.compras || 0)) return '👉 Próximo passo: junta coins e passa na */loja* (pão e poção ajudam no começo).';
  if (p.nivel < 5) return '👉 Próximo passo: */missoes* + */luta* pra chegar ao nível 5 e liberar habilidade nova.';
  if (!p.guilda) return '👉 Próximo passo: entra numa guilda — */guilda* ou */criar_guilda Nome*.';
  return '👉 Próximo passo: */chefe* da semana ou */ranking* pra ver sua posição.';
}

export function tutorialAcao(p, acao = '') {
  if (!p) return { ok: false, erro: 'registra primeiro: /registrar SeuNome guerreiro' };
  normalizar(p);
  const a = (acao || '').toLowerCase();
  if (a === 'pular') { p.tutorial.pulado = true; return { ok: true, texto: '⏭️ Tutorial pulado. Pra retomar quando quiser: */tutorial retomar*' }; }
  if (a === 'retomar' || a === 'continuar') { p.tutorial.pulado = false; return { ok: true, texto: tutorialTexto(p) }; }
  return { ok: true, texto: tutorialTexto(p) };
}
export function tutorialTexto(p) {
  if (p) normalizar(p);
  if (p?.tutorial?.pulado) return '⏭️ Tutorial pulado. Retomar: */tutorial retomar* • Jogar direto: */menu*';
  const passos = [
    ['Criar personagem (já ganha 🗡️ Adaga de Treino +2 ATK)', '/registrar SeuNome guerreiro', !!p],
    ['Pegar coins do dia', '/daily', !!p && p.ultimoDaily > 0],
    ['Primeira batalha (escolhe a ação)', '/luta atacar', !!p && p.stats.lutas >= 1],
    ['Comprar algo útil', '/loja → /comprar pao', !!p && (p.stats.compras || 0) >= 1],
    ['Missões do dia', '/missoes', !!p && p.missoesDia.feitas.length > 0],
    ['Ver conquistas', '/conquistas', !!p && p.conquistas.length > 0],
  ];
  const linhas = passos.map(([nome, cmd, feito], i) =>
    `${feito ? '✅' : `${i + 1}️⃣`} *${nome}* — ${cmd}`);
  return ['🎓 *Tutorial SD RPG — primeiros 5 minutos*', '', ...linhas, '',
    '⚔️ Na luta: *atacar* = dano normal • *defender* = bate menos, apanha bem menos • *habilidade* = bate forte, custa energia+mana.',
    '⚠️ Se o monstro avisar golpe forte, *defender* é a jogada esperta.',
    '⚔️ Duelo: */duelo numero valor* manda convite; o outro aceita com */aceitar* (2 min).',
    '⏭️ Sem paciência? */tutorial pular* (retoma depois com /tutorial retomar)', '', proximoPasso(p)].join('\n');
}

// Cartão de personagem decorado (ChatGPT), sem depender de imagem gerada
export function perfilTexto(p) {
  normalizar(p);
  const c = CLASSES[p.classe]; const r = RACAS[p.raca];
  const barraHp = '█'.repeat(Math.round((p.hp / p.hpMax) * 10)).padEnd(10, '░');
  const barraXp = '█'.repeat(Math.round((p.xp / xpParaNivel(p.nivel)) * 10)).padEnd(10, '░');
  const poderTotal = p.atk * 2 + p.def + p.nivel * 5;
  return [
    '╔══════════════════╗',
    `${c.emoji} *${p.nome}* — ${p.classe} ${r.emoji} ${p.raca}`,
    `⭐ Nível ${p.nivel}  •  💪 Poder ${poderTotal}${p.guilda ? `  •  🏰 ${p.guilda}` : ''}`,
    `❤️ HP ${p.hp}/${p.hpMax} [${barraHp}]`,
    `✨ XP ${p.xp}/${xpParaNivel(p.nivel)} [${barraXp}]`,
    `🔮 Mana ${p.mana}/${p.manaMax}  •  ⚔️ ATK ${p.atk}  •  🛡️ DEF ${p.def}`,
    `🍖 Energia ${atualizarEnergia(p)}/${p.energiaMax}  •  ${TIPOS_ENERGIA[p.tipoEnergia].emoji} ${p.tipoEnergia}`,
    `${patenteDe(p.pontosPatente).emoji} Patente ${patenteDe(p.pontosPatente).nome} (${p.pontosPatente} pts)${p.maldicao && p.maldicao.ate > Date.now() ? '  •  🌑 AMALDIÇOADO (-20% ATK)' : ''}`,
    `🪙 Coins: *${p.coins}*  •  🏦 Banco: *${p.banco}*`,
    `${c.poder.emoji} Poder: *${c.poder.nome}* (dano ${c.poder.dano})`,
    `📚 Habilidades: ${p.habilidades.length ? p.habilidades.join(', ') : 'nenhuma (/habilidades)'}`,
    `🏆 Vitórias: ${p.stats.vitorias}  •  Lutas: ${p.stats.lutas}  •  Duelos: ${p.stats.duelos}  •  Chefes: ${p.stats.chefes}`,
    '╚══════════════════╝',
  ].join('\n');
}

// Daily com sequência (Claude): 100 +10/dia seguido, máx 160
export function daily(p, agora = Date.now()) {
  normalizar(p);
  const DIA = 24 * 60 * 60 * 1000;
  if (agora - p.ultimoDaily < DIA) {
    const faltaH = Math.ceil((DIA - (agora - p.ultimoDaily)) / 3600000);
    return { ok: false, faltaH };
  }
  p.sequenciaDaily = (agora - p.ultimoDaily < 2 * DIA && p.ultimoDaily > 0) ? p.sequenciaDaily + 1 : 1;
  const valor = Math.min(160, 100 + 10 * (p.sequenciaDaily - 1));
  p.coins += valor; p.ultimoDaily = agora; p.mana = p.manaMax; p.energia = p.energiaMax; p.ultimaEnergia = agora;
  registrarTransacao(p, 'daily', valor, `sequência ${p.sequenciaDaily} dia(s)`);
  return { ok: true, valor, sequencia: p.sequenciaDaily };
}

export function transferir(origem, destino, valor) {
  normalizar(origem); normalizar(destino);
  valor = Math.floor(Number(valor));
  if (!valor || valor <= 0) return { ok: false, erro: 'valor inválido' };
  if (origem.coins < valor) return { ok: false, erro: 'coins insuficientes' };
  origem.coins -= valor; destino.coins += valor;
  registrarTransacao(origem, 'transferência enviada', -valor, destino.nome);
  registrarTransacao(destino, 'transferência recebida', valor, origem.nome);
  return { ok: true, valor };
}

// Banco (ChatGPT): coins guardadas ficam protegidas
export function depositar(p, valor) {
  normalizar(p); valor = Math.floor(Number(valor));
  if (!valor || valor <= 0) return { ok: false, erro: 'valor inválido' };
  if (p.coins < valor) return { ok: false, erro: 'coins insuficientes' };
  p.coins -= valor; p.banco += valor;
  registrarTransacao(p, 'depósito', -valor, 'banco');
  return { ok: true, valor };
}
export function sacar(p, valor) {
  normalizar(p); valor = Math.floor(Number(valor));
  if (!valor || valor <= 0) return { ok: false, erro: 'valor inválido' };
  if (p.banco < valor) return { ok: false, erro: 'saldo do banco insuficiente' };
  p.banco -= valor; p.coins += valor;
  registrarTransacao(p, 'saque', valor, 'banco');
  return { ok: true, valor };
}

export function usarPoder(p, alvo, agora = Date.now()) {
  normalizar(p);
  const poder = CLASSES[p.classe].poder;
  const cd = poder.cooldownMin * 60 * 1000;
  if (agora - p.ultimoPoder < cd) {
    return { ok: false, faltaMin: Math.ceil((cd - (agora - p.ultimoPoder)) / 60000) };
  }
  p.ultimoPoder = agora; p.stats.poderes += 1; contarDia(p, 'poderes', agora);
  const base = p.tipoEnergia === 'reiatsu' ? Math.round(poder.dano * 1.10) : poder.dano;
  const dano = Math.max(1, base + aleatorio(-5, 8) - (alvo?.def || 0));
  if (alvo) alvo.hp = Math.max(0, alvo.hp - dano);
  let cura = 0;
  if (poder.cura) { cura = Math.min(poder.cura, p.hpMax - p.hp); p.hp += cura; }
  return { ok: true, poder, dano, cura };
}

// Árvore de habilidades (ChatGPT)
export function habilidadesTexto(p) {
  normalizar(p);
  const lista = HABILIDADES[p.classe].map((h) => {
    const tem = p.habilidades.includes(h.id);
    const liberada = p.nivel >= h.nivel;
    return `${tem ? '✅' : liberada ? h.emoji : '🔒'} *${h.nome}* (${h.id}) — Nv ${h.nivel} • ${h.mana} mana • dano ${h.dano}${tem ? '' : liberada ? `  •  /aprender ${h.id}` : ''}`;
  });
  return `📚 *Habilidades de ${p.classe}* (mana ${p.mana}/${p.manaMax})\n\n${lista.join('\n')}\n\nUsa /habilidade nome pra ativar.`;
}
export function aprenderHabilidade(p, id) {
  normalizar(p);
  const h = HABILIDADES[p.classe].find((x) => x.id === (id || '').toLowerCase());
  if (!h) return { ok: false, erro: 'habilidade não existe pra sua classe. Vê /habilidades' };
  if (p.habilidades.includes(h.id)) return { ok: false, erro: 'você já sabe essa' };
  if (p.nivel < h.nivel) return { ok: false, erro: `precisa nível ${h.nivel} (você é ${p.nivel})` };
  p.habilidades.push(h.id);
  return { ok: true, habilidade: h };
}
export function usarHabilidade(p, id) {
  normalizar(p);
  const h = HABILIDADES[p.classe].find((x) => x.id === (id || '').toLowerCase());
  if (!h || !p.habilidades.includes(h?.id)) return { ok: false, erro: 'você não aprendeu essa. Vê /habilidades' };
  if (p.mana < h.mana) return { ok: false, erro: `mana insuficiente (${p.mana}/${h.mana}). Daily restaura.` };
  p.mana -= h.mana; p.stats.poderes += 1; contarDia(p, 'poderes');
  let cura = 0;
  if (h.cura) { cura = Math.min(h.cura, p.hpMax - p.hp); p.hp += cura; }
  return { ok: true, habilidade: h, dano: h.dano + aleatorio(-4, 8), cura };
}

// Guildas (ChatGPT)
export function criarGuilda(guildas, nome, p, id) {
  normalizar(p);
  nome = (nome || '').trim();
  if (!nome) return { ok: false, erro: 'usa: /criar_guilda NomeDaGuilda' };
  if (p.guilda) return { ok: false, erro: `você já está na guilda ${p.guilda}` };
  const chave = nome.toLowerCase();
  if (guildas[chave]) return { ok: false, erro: 'essa guilda já existe' };
  guildas[chave] = { nome, lider: id, membros: [id], criadaEm: new Date().toISOString() };
  p.guilda = nome;
  return { ok: true, guilda: guildas[chave], conquistas: verificarConquistas(p) };
}
export function entrarGuilda(guildas, nome, p, id) {
  normalizar(p);
  if (p.guilda) return { ok: false, erro: `você já está na guilda ${p.guilda}` };
  const g = guildas[(nome || '').trim().toLowerCase()];
  if (!g) return { ok: false, erro: 'guilda não encontrada. Cria com /criar_guilda nome' };
  g.membros.push(id); p.guilda = g.nome;
  return { ok: true, guilda: g, conquistas: verificarConquistas(p) };
}
export function guildaTexto(guildas, p) {
  normalizar(p);
  const todas = Object.values(guildas);
  if (!todas.length) return '🏰 Nenhuma guilda ainda. Cria a sua: /criar_guilda Nome';
  return '🏰 *Guildas do reino*\n\n' + todas
    .sort((a, b) => b.membros.length - a.membros.length)
    .map((g) => `🏰 *${g.nome}* — ${g.membros.length} membro(s)${p.guilda === g.nome ? ' ← você' : ''}`)
    .join('\n') + '\n\nEntrar: /entrar_guilda nome';
}

// Combate com decisão (rodada 3/5): atacar | defender | habilidade.
// /luta sem ação mostra o encontro (e avisa golpe forte) antes de decidir.
export function iniciarEncontro(p, agora = Date.now(), rng = Math.random) {
  normalizar(p);
  const rnd = (min, max) => min + Math.floor(rng() * (max - min + 1));
  if (p.encontro && p.encontro.expira > agora) return { ok: true, encontro: p.encontro, jaExistia: true };
  atualizarEnergia(p, agora);
  if (p.energia < 10) return { ok: false, semEnergia: true, log: ['🍖 *Sem energia pra lutar!* Come algo: /comer pao (compra na /loja)'] };
  const regiao = regiaoDoNivel(p.nivel);
  const base = MONSTROS[rnd(0, Math.min(MONSTROS.length - 1, p.nivel))];
  const monstro = { ...base,
    hp: Math.round(base.hp * regiao.mult), atk: Math.round(base.atk * regiao.mult),
    xp: Math.round(base.xp * regiao.mult), coins: Math.round(base.coins * regiao.mult) };
  p.encontro = { monstro, regiao: regiao.nome, regiaoEmoji: regiao.emoji,
    golpeForte: rng() < 0.3, expira: agora + 5 * 60 * 1000 };
  return { ok: true, encontro: p.encontro };
}
export function encontroTexto(p) {
  const e = p.encontro; if (!e) return '';
  return [`${e.regiaoEmoji} *${e.regiao}* — ${e.monstro.emoji} Um *${e.monstro.nome}* apareceu! HP ${e.monstro.hp} • ATK ${e.monstro.atk}`,
    e.golpeForte ? '⚠️ *Ele prepara um GOLPE FORTE!* Defender reduz muito esse dano.' : 'Ele parece tranquilo... por enquanto.',
    '', 'Escolhe sua ação (5 min):',
    '⚔️ */luta atacar* — dano normal (10 energia)',
    '🛡️ */luta defender* — bate metade, apanha bem menos (10 energia)',
    '🔥 */luta habilidade* — dano +60% (15 energia + 10 mana)'].join('\n');
}

export function lutarMonstro(p, agora = Date.now(), acao = 'atacar', rng = Math.random) {
  normalizar(p);
  if (typeof agora === 'string') { acao = agora; agora = Date.now(); }
  acao = ['atacar', 'defender', 'habilidade'].includes((acao || '').toLowerCase()) ? acao.toLowerCase() : 'atacar';
  const rnd = (min, max) => min + Math.floor(rng() * (max - min + 1));
  const enc = iniciarEncontro(p, agora, rng);
  if (!enc.ok) return { venceu: false, semEnergia: true, log: enc.log };
  const custoEnergia = acao === 'habilidade' ? 15 : 10;
  if (acao === 'habilidade' && p.mana < 10) {
    return { venceu: false, erro: 'mana insuficiente pra habilidade (10). Usa /luta atacar ou espera o /daily.',
      log: ['🔮 *Mana insuficiente pra habilidade!* Usa */luta atacar* ou */luta defender*.'] };
  }
  if (!gastarEnergia(p, custoEnergia, agora)) {
    return { venceu: false, semEnergia: true,
      log: [`🍖 *Sem energia pra ${acao}!* (custa ${custoEnergia}, você tem ${p.energia}) Come algo: /comer pao`] };
  }
  if (acao === 'habilidade') p.mana -= 10;
  const { monstro: m, golpeForte } = p.encontro;
  const regiaoNome = p.encontro.regiao; const regiaoEmoji = p.encontro.regiaoEmoji;
  p.encontro = null;
  const multDano = acao === 'defender' ? 0.5 : acao === 'habilidade' ? 1.6 : 1;
  const log = [`${regiaoEmoji} *${regiaoNome}* — ${m.emoji} *${m.nome}* (HP ${m.hp})`,
    acao === 'defender' ? '🛡️ Você entra em postura defensiva.' :
    acao === 'habilidade' ? `🔥 Habilidade ativada! (-${custoEnergia} energia, -10 mana)` : '⚔️ Você parte pro ataque!'];
  if (golpeForte) log.push('⚠️ O monstro prepara um *golpe forte*...');
  let turnos = 0, criticos = 0, danoRecebido = 0;
  while (m.hp > 0 && p.hp > 0 && turnos < 20) {
    turnos += 1;
    let danoP = Math.max(1, Math.round((atkEfetivo(p, agora) + rnd(-4, 6) - 2) * multDano));
    const chanceCrit = 10 + (p.raca === 'elfo' ? 5 : 0) + (p.tipoEnergia === 'haki' ? 5 : 0);
    if (rnd(1, 100) <= chanceCrit) { danoP = Math.round(danoP * 1.5); criticos += 1; }
    m.hp -= danoP;
    if (m.hp <= 0) break;
    let danoM = Math.max(1, m.atk + rnd(-3, 5) - p.def);
    if (golpeForte && turnos === 2) danoM = Math.round(danoM * 1.8);
    if (acao === 'defender') danoM = Math.max(1, Math.round(danoM * 0.4));
    p.hp -= danoM; danoRecebido += danoM;
  }
  p.stats.lutas += 1; contarDia(p, 'lutas', agora); if (m.hp > 0) registrarSemana(p, agora, { lutas: 1 });
  log.push(`⚔️ ${turnos} turno(s)${criticos ? ` • ${criticos} crítico(s) 🎯` : ''} • dano recebido ${danoRecebido} • seu HP ${Math.max(0, p.hp)}/${p.hpMax} • energia ${p.energia}`);
  if (m.hp <= 0) {
    p.coins += m.coins; p.stats.vitorias += 1; mudarPatente(p, 10); registrarSemana(p, agora, { xp: m.xp, vitorias: 1, lutas: 1 });
    const mat = Object.keys(MATERIAIS)[rnd(0, 3)];
    p.materiais[mat] = (p.materiais[mat] || 0) + 1;
    log.push(`🎒 Material coletado: ${MATERIAIS[mat]} ${mat} (usa /ferramentas)`);
    registrarTransacao(p, 'luta', m.coins, m.nome);
    const subiu = ganharXp(p, m.xp);
    log.push(`🏆 *Vitória!* +${m.coins} 🪙 (saldo ${p.coins})  +${m.xp} XP${subiu ? `  ⭐ Subiu pro nível ${p.nivel}!` : ''}`);
    const novas = verificarConquistas(p);
    if (novas.length) log.push(linhaConquistas(novas));
    log.push(proximoPasso(p, 'luta'));
    return { venceu: true, log, monstro: m, acao, conquistas: novas };
  }
  if (p.hp > 0) {
    // 20 turnos sem cair: monstro foge (não é derrota)
    log.push('🏃 O monstro fugiu depois de 20 turnos! Sem recompensa, mas você sobreviveu.');
    log.push('💡 Dica: *habilidade* bate mais forte pra finalizar antes da fuga.');
    const novasFuga = verificarConquistas(p);
    if (novasFuga.length) log.push(linhaConquistas(novasFuga));
    return { venceu: false, empate: true, log, monstro: m, acao, conquistas: novasFuga };
  }
  p.hp = Math.max(1, Math.floor(p.hpMax / 2)); mudarPatente(p, -5);
  log.push('💀 Você caiu... acordou na vila com metade do HP. (-5 pts de patente)');
  log.push(golpeForte && acao !== 'defender'
    ? '💡 Dica: quando ele avisar golpe forte, usa */luta defender*.'
    : '💡 Dica: poção na /loja e /daily restauram você.');
  const novas = verificarConquistas(p);
  if (novas.length) log.push(linhaConquistas(novas));
  return { venceu: false, log, monstro: m, acao, conquistas: novas };
}

// Chefe do grupo (Claude): 1x/semana, recompensa 100–300
export function lutarChefe(p, agora = Date.now()) {
  normalizar(p);
  const SEMANA = 7 * 24 * 60 * 60 * 1000;
  if (agora - p.ultimoChefe < SEMANA) {
    return { ok: false, faltaDias: Math.ceil((SEMANA - (agora - p.ultimoChefe)) / 86400000) };
  }
  if (!gastarEnergia(p, 20, agora)) return { ok: false, semEnergia: true };
  p.ultimoChefe = agora;
  const chefe = { nome: 'Rei Demônio', emoji: '👹', hp: 300 + p.nivel * 40, atk: 18 + p.nivel * 2 };
  let hpChefe = chefe.hp, turnos = 0, danoCausado = 0;
  while (hpChefe > 0 && p.hp > 0 && turnos < 25) {
    turnos += 1;
    const golpe = Math.max(1, p.atk + aleatorio(-4, 8));
    danoCausado += Math.min(golpe, hpChefe);
    hpChefe -= golpe;
    if (hpChefe <= 0) break;
    p.hp -= Math.max(1, chefe.atk + aleatorio(-3, 5) - p.def);
  }
  if (hpChefe <= 0) {
    const recompensa = Math.max(100, Math.min(300, Math.round(100 + 200 * (danoCausado / chefe.hp)))); // por contribuição
    p.coins += recompensa; p.stats.chefes += 1; p.stats.vitorias += 1; mudarPatente(p, 30);
    p.stats.danoChefe = (p.stats.danoChefe || 0) + danoCausado;
    p.ultimaContribuicaoChefe = { quando: new Date(agora).toISOString(), dano: danoCausado, recompensa };
    registrarSemana(p, agora, { xp: 120, vitorias: 1, lutas: 1 });
    registrarTransacao(p, 'chefe', recompensa, chefe.nome);
    const subiu = ganharXp(p, 120);
    const novasChefe = verificarConquistas(p);
    return { ok: true, venceu: true, recompensa, danoCausado, turnos, subiu, conquistas: novasChefe,
      log: [`👹 *CHEFE: ${chefe.nome}* derrotado em ${turnos} turnos!`, `🏆 +${recompensa} 🪙 (contribuição: ${danoCausado} de dano)  +120 XP${subiu ? `  ⭐ Nível ${p.nivel}!` : ''}`, ...(novasChefe.length ? [linhaConquistas(novasChefe)] : [])] };
  }
  p.hp = Math.max(1, Math.floor(p.hpMax / 2));
  p.stats.danoChefe = (p.stats.danoChefe || 0) + danoCausado;
  p.ultimaContribuicaoChefe = { quando: new Date(agora).toISOString(), dano: danoCausado, recompensa: 0 };
  return { ok: true, venceu: false, danoCausado, turnos,
    log: [`👹 O *${chefe.nome}* venceu dessa vez...`, '💀 Você acordou na vila com metade do HP. Tenta semana que vem!'] };
}

// Duelo com aposta (Claude): 50–500, diferença ≤5 níveis, máx 3 valendo/dia, taxa 10%
export function duelo(a, b, aposta = 0, agora = Date.now(), ids = {}) {
  normalizar(a); normalizar(b);
  aposta = Math.floor(Number(aposta) || 0);
  // Anti-farm: recompensa só no 1º duelo da dupla no dia.
  const chaveA = String(ids.aId || a.nome); const chaveB = String(ids.bId || b.nome);
  for (const [p, outro] of [[a, chaveB], [b, chaveA]]) {
    if (p.duelosDupla.data !== hoje(agora)) p.duelosDupla = { data: hoje(agora), pares: {} };
  }
  const jaDuelaramHoje = (a.duelosDupla.pares[chaveB] || 0) >= 1;
  if (aposta > 0 && jaDuelaramHoje) {
    return { ok: false, erro: 'vocês já duelaram valendo hoje (anti-farm). Duelo amistoso: /duelo numero sem valor' };
  }
  if (aposta > 0) {
    if (aposta < 50 || aposta > 500) return { ok: false, erro: 'aposta entre 50 e 500 coins' };
    if (Math.abs(a.nivel - b.nivel) > 5) return { ok: false, erro: 'diferença de nível maior que 5: duelo valendo proibido' };
    if (a.coins < aposta || b.coins < aposta) return { ok: false, erro: 'um dos dois não tem coins pra aposta' };
    for (const p of [a, b]) {
      if (p.duelosHoje.data !== hoje(agora)) p.duelosHoje = { data: hoje(agora), qtd: 0 };
      if (p.duelosHoje.qtd >= 3) return { ok: false, erro: `${p.nome} já fez 3 duelos valendo hoje` };
    }
  }
  const log = [`⚔️ *${a.nome}* (${a.classe}) vs *${b.nome}* (${b.classe})${aposta ? ` • aposta ${aposta} 🪙` : ''}`];
  let hpA = a.hp, hpB = b.hp, turnos = 0;
  while (hpA > 0 && hpB > 0 && turnos < 20) {
    turnos += 1;
    hpB -= Math.max(1, atkEfetivo(a, agora) + aleatorio(-4, 6) - b.def);
    if (hpB <= 0) break;
    hpA -= Math.max(1, atkEfetivo(b, agora) + aleatorio(-4, 6) - a.def);
  }
  const vencedor = hpA > hpB ? a : b;
  const perdedor = vencedor === a ? b : a;
  let premio, taxa = 0;
  if (aposta > 0) {
    taxa = Math.floor(aposta * 0.10); // destruída: anti-inflação
    premio = aposta - taxa;
    perdedor.coins -= aposta; vencedor.coins += premio;
    a.duelosHoje.qtd += 1; b.duelosHoje.qtd += 1;
    registrarTransacao(vencedor, 'duelo ganho', premio, perdedor.nome);
    registrarTransacao(perdedor, 'duelo perdido', -aposta, vencedor.nome);
  } else if (jaDuelaramHoje) {
    premio = 0; // amistoso repetido: sem recompensa (anti-farm)
  } else {
    premio = Math.min(100, perdedor.coins);
    perdedor.coins -= premio; vencedor.coins += premio;
  }
  a.duelosDupla.pares[chaveB] = (a.duelosDupla.pares[chaveB] || 0) + 1;
  b.duelosDupla.pares[chaveA] = (b.duelosDupla.pares[chaveA] || 0) + 1;
  vencedor.stats.vitorias += 1; a.stats.duelos += 1; b.stats.duelos += 1;
  registrarHistoricoDuelo(a, chaveB, vencedor === a, agora);
  registrarHistoricoDuelo(b, chaveA, vencedor === b, agora);
  registrarSemana(vencedor, agora, { xp: 30, vitorias: 1 });
  contarDia(a, 'duelos', agora); contarDia(b, 'duelos', agora);
  mudarPatente(vencedor, 15); mudarPatente(perdedor, -8);
  ganharXp(vencedor, 30);
  log.push(`⚔️ ${turnos} turno(s) • HP final: ${a.nome} ${Math.max(0, hpA)} × ${b.nome} ${Math.max(0, hpB)}`);
  log.push(premio > 0 ? `🏆 *${vencedor.nome}* venceu e levou ${premio} 🪙!${taxa ? ` (taxa ${taxa} 🪙 destruída)` : ''}` : `🏆 *${vencedor.nome}* venceu o amistoso! (sem recompensa: dupla já duelou hoje)`);
  return { ok: true, vencedor, premio, taxa, log };
}


// Duelo com aceite (rodada 3/5): convite expira em 2 min
export function convidarDuelo(a, b, aId, bId, aposta = 0, agora = Date.now()) {
  normalizar(a); normalizar(b);
  aposta = Math.floor(Number(aposta) || 0);
  if (String(aId) === String(bId)) return { ok: false, erro: 'não pode duelar consigo mesmo' };
  if (aposta > 0 && (aposta < 50 || aposta > 500)) return { ok: false, erro: 'aposta entre 50 e 500 coins' };
  if (aposta > 0 && Math.abs(a.nivel - b.nivel) > 5) return { ok: false, erro: 'diferença de nível maior que 5: duelo valendo proibido' };
  if (aposta > 0 && (a.coins < aposta || b.coins < aposta)) return { ok: false, erro: 'um dos dois não tem coins pra aposta' };
  if (b.conviteDuelo && b.conviteDuelo.expira > agora) return { ok: false, erro: `${b.nome} já tem um convite pendente` };
  b.conviteDuelo = { de: String(aId), deNome: a.nome, aposta, expira: agora + 2 * 60 * 1000 };
  return { ok: true, convite: b.conviteDuelo };
}
export function responderDuelo(jogadores, alvoId, aceitar, agora = Date.now()) {
  const b = jogadores[alvoId] ? normalizar(jogadores[alvoId]) : null;
  if (!b || !b.conviteDuelo) return { ok: false, erro: 'nenhum convite de duelo pra você. Alguém usa /duelo seuNumero valor' };
  const convite = b.conviteDuelo; b.conviteDuelo = null;
  if (convite.expira <= agora) return { ok: false, expirado: true, erro: 'convite expirado (2 min). Peça um novo /duelo' };
  const a = jogadores[convite.de] ? normalizar(jogadores[convite.de]) : null;
  if (!a) return { ok: false, erro: 'quem convidou não tem mais personagem' };
  if (!aceitar) return { ok: true, recusado: true, log: [`🚫 *${b.nome}* recusou o duelo de *${a.nome}*.`] };
  const r = duelo(a, b, convite.aposta, agora, { aId: convite.de, bId: String(alvoId) });
  if (r.ok) {
    const novas = [...verificarConquistas(a), ...verificarConquistas(b)];
    if (novas.length) r.log.push(linhaConquistas(novas));
  }
  return r;
}

export function comprar(p, itemId) {
  normalizar(p);
  const item = LOJA.find((i) => i.id === itemId);
  if (!item) return { ok: false, erro: 'item não existe' };
  if (p.coins < item.preco) return { ok: false, erro: 'coins insuficientes' };
  p.coins -= item.preco;
  p.inventario[itemId] = (p.inventario[itemId] || 0) + 1;
  if (itemId === 'adaga') p.atk += 2;
  if (itemId === 'espada') p.atk += 8;
  if (itemId === 'escudo') p.def += 6;
  if (itemId === 'amuleto') { p.atk += 4; p.def += 4; }
  p.stats.compras = (p.stats.compras || 0) + 1;
  registrarTransacao(p, 'compra', -item.preco, item.nome);
  return { ok: true, item, conquistas: verificarConquistas(p) };
}

// Loja recompra por 30% (Claude)
export function vender(p, itemId) {
  normalizar(p);
  const item = LOJA.find((i) => i.id === itemId);
  if (!item) return { ok: false, erro: 'item não existe' };
  if (!p.inventario[itemId]) return { ok: false, erro: 'você não tem esse item' };
  p.inventario[itemId] -= 1;
  if (itemId === 'adaga') p.atk -= 2;
  if (itemId === 'espada') p.atk -= 8;
  if (itemId === 'escudo') p.def -= 6;
  if (itemId === 'amuleto') { p.atk -= 4; p.def -= 4; }
  const valor = Math.floor(item.preco * 0.30);
  p.coins += valor;
  registrarTransacao(p, 'venda pra loja', valor, item.nome);
  return { ok: true, item, valor };
}

export function usarItem(p, itemId) {
  if (!p.inventario[itemId]) return { ok: false, erro: 'você não tem esse item' };
  if (itemId === 'pocao') {
    p.inventario[itemId] -= 1;
    const cura = Math.min(60, p.hpMax - p.hp); p.hp += cura;
    return { ok: true, texto: `🧪 Poção usada: +${cura} HP (agora ${p.hp}/${p.hpMax})` };
  }
  return { ok: false, erro: 'item de uso automático ao comprar' };
}

// Troca de item, opcionalmente vendida: taxa 10% destruída (Claude)
export function trocarItem(origem, destino, itemId, preco = 0) {
  normalizar(origem); normalizar(destino);
  if (!origem.inventario[itemId]) return { ok: false, erro: 'você não tem esse item' };
  preco = Math.floor(Number(preco) || 0);
  if (preco > 0 && destino.coins < preco) return { ok: false, erro: 'comprador sem coins' };
  origem.inventario[itemId] -= 1;
  destino.inventario[itemId] = (destino.inventario[itemId] || 0) + 1;
  const item = LOJA.find((i) => i.id === itemId);
  let taxa = 0;
  if (preco > 0) {
    taxa = Math.floor(preco * 0.10);
    destino.coins -= preco; origem.coins += preco - taxa;
    registrarTransacao(origem, 'troca vendida', preco - taxa, item?.nome || itemId);
    registrarTransacao(destino, 'troca comprada', -preco, item?.nome || itemId);
  }
  return { ok: true, item, preco, taxa };
}

export function ranking(jogadores, limite = 10) {
  return Object.values(jogadores)
    .sort((a, b) => b.nivel - a.nivel || b.coins - a.coins)
    .slice(0, limite)
    .map((p, i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${CLASSES[p.classe].emoji} *${p.nome}* — Nv ${p.nivel} • ${p.coins} 🪙`);
}

// Missões diárias: resetam todo dia, progresso conta só o dia (Claude)
function garantirMissoesDia(p, agora = Date.now()) {
  normalizar(p);
  if (p.missoesDia.data !== hoje(agora)) p.missoesDia = { data: hoje(agora), feitas: [], base: {} };
  if (p.statsDia.data !== hoje(agora)) p.statsDia = { data: hoje(agora), lutas: 0, duelos: 0, poderes: 0 };
}
export function missoesTexto(p, agora = Date.now()) {
  garantirMissoesDia(p, agora);
  return MISSOES.map((m) => {
    const feita = p.missoesDia.feitas.includes(m.id);
    const prog = Math.min(p.statsDia[m.meta] || 0, m.qtd);
    return `${feita ? '✅' : m.emoji} *${m.nome}* (${Math.max(0, prog)}/${m.qtd}) — recompensa ${m.recompensa} 🪙`;
  }).join('\n');
}
export function resgatarMissoes(p, agora = Date.now()) {
  garantirMissoesDia(p, agora);
  let total = 0;
  for (const m of MISSOES) {
    const prog = p.statsDia[m.meta] || 0;
    if (!p.missoesDia.feitas.includes(m.id) && prog >= m.qtd) {
      p.missoesDia.feitas.push(m.id); p.coins += m.recompensa; total += m.recompensa;
      registrarTransacao(p, 'missão diária', m.recompensa, m.nome);
      ganharXp(p, 20, 'missao');
    }
  }
  return total;
}


// ---- Rodada 4/5: métricas, guilda cooperativa, amigos/rival, temporada ----
export function semanaChave(agora = Date.now()) {
  const d = new Date(agora);
  const quinta = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dia = (quinta.getUTCDay() + 6) % 7;
  quinta.setUTCDate(quinta.getUTCDate() - dia + 3);
  const ano = quinta.getUTCFullYear();
  const semana = 1 + Math.round(((quinta - Date.UTC(ano, 0, 4)) / 86400000 - 3) / 7);
  return `${ano}-S${String(semana).padStart(2, '0')}`;
}
export function registrarSemana(p, agora = Date.now(), { xp = 0, vitorias = 0, lutas = 0 } = {}) {
  normalizar(p);
  const chave = semanaChave(agora);
  if (p.semana.chave !== chave) p.semana = { chave, xp: 0, vitorias: 0, lutas: 0 };
  p.semana.xp += xp; p.semana.vitorias += vitorias; p.semana.lutas += lutas;
  return p.semana;
}
export const pontosSemana = (p, agora = Date.now()) =>
  (p.semana?.chave === semanaChave(agora)) ? p.semana.xp + p.semana.vitorias * 20 : 0;
export function rankingSemana(jogadores, agora = Date.now(), limite = 10) {
  return Object.values(jogadores).map((p) => normalizar(p))
    .filter((p) => pontosSemana(p, agora) > 0)
    .sort((a, b) => pontosSemana(b, agora) - pontosSemana(a, agora))
    .slice(0, limite)
    .map((p, i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${CLASSES[p.classe].emoji} *${p.nome}* — ${pontosSemana(p, agora)} pts (${p.semana.vitorias} vitória(s), ${p.semana.xp} XP)`);
}
export function temporadaTexto(jogadores, agora = Date.now()) {
  const linhas = rankingSemana(jogadores, agora, 5);
  return `🗓️ *Temporada ${semanaChave(agora)}* (zera toda segunda)\nPontos = XP da semana + 20 por vitória.\n\n` +
    (linhas.length ? linhas.join('\n') : 'Ninguém pontuou ainda essa semana. */luta atacar* pra começar!') +
    '\n\nTop completo: /ranking semana';
}

// Uso/retorno: só datas, nenhum texto de conversa (métricas anônimas)
export function tocarUso(p, agora = Date.now()) {
  normalizar(p);
  const dia = hoje(agora);
  if (p.ultimoUsoDia !== dia) {
    if (p.ultimoUsoDia) {
      const diffDias = Math.round((Date.parse(dia) - Date.parse(p.ultimoUsoDia)) / 86400000);
      if (diffDias === 1) p.retornoDiaSeguinte += 1;
    }
    p.diasAtivos += 1;
    p.ultimoUsoDia = dia;
  }
  p.ultimoJogo = agora;
  return p;
}
const arqMetricas = path.join(raiz, 'metricas.json');
export function carregarMetricas() { return ler(arqMetricas, { comandos: 0, invalidos: 0, lutas: 0 }); }
export function salvarMetricas(m) { gravar(arqMetricas, m); }
export function registrarMetrica(m, tipo) {
  if (tipo === 'comando') m.comandos = (m.comandos || 0) + 1;
  if (tipo === 'invalido') m.invalidos = (m.invalidos || 0) + 1;
  if (tipo === 'luta') m.lutas = (m.lutas || 0) + 1;
  return m;
}
export function metricasTexto(jogadores, m = {}) {
  const lista = Object.values(jogadores).map((p) => normalizar(p));
  const lutas = lista.reduce((soma, p) => soma + (p.stats.lutas || 0), 0);
  const voltaram = lista.filter((p) => p.retornoDiaSeguinte > 0).length;
  const pct = lista.length ? Math.round((voltaram / lista.length) * 100) : 0;
  return ['📊 *Métricas SD RPG* (anônimas, só números — nenhum texto de conversa)',
    `👥 Jogadores: ${lista.length}`,
    `⚔️ Lutas: ${lutas} (registradas pelo bot: ${m.lutas || 0})`,
    `⌨️ Comandos: ${m.comandos || 0} • inválidos: ${m.invalidos || 0}`,
    `🔁 Voltaram no dia seguinte: ${voltaram}/${lista.length} (${pct}% aproximado, pelo último uso)`,
  ].join('\n');
}

// Amigos e rival (histórico de duelo por dupla, anti-farm já limita recompensa)
export function registrarHistoricoDuelo(p, outroId, venceu, agora = Date.now()) {
  normalizar(p);
  const h = p.historicoDuelos[outroId] || { vitorias: 0, derrotas: 0, ultimo: '' };
  if (venceu) h.vitorias += 1; else h.derrotas += 1;
  h.ultimo = hoje(agora);
  p.historicoDuelos[outroId] = h;
  return h;
}
export function adicionarAmigo(p, amigoId) {
  normalizar(p);
  amigoId = String(amigoId || '').replace(/\D/g, '');
  if (!amigoId) return { ok: false, erro: 'usa: /amigo 5585999999999' };
  if (p.amigos.includes(amigoId)) return { ok: false, erro: 'já está na sua lista de amigos' };
  p.amigos.push(amigoId);
  return { ok: true };
}
export function amigosTexto(jogadores, p, meuId = '') {
  normalizar(p);
  if (!p.amigos.length) return '🤝 Nenhum amigo ainda. Adiciona: /amigo 5585999999999';
  return '🤝 *Seus amigos*\n\n' + p.amigos.map((idAmigo) => {
    const a = jogadores[idAmigo];
    const h = p.historicoDuelos[idAmigo];
    return `• *${a ? a.nome : idAmigo}*${h ? ` — duelo: ${h.vitorias}V × ${h.derrotas}D` : ''}`;
  }).join('\n');
}
export function rivalTexto(jogadores, p, rivalId) {
  normalizar(p);
  rivalId = String(rivalId || '').replace(/\D/g, '');
  const rival = jogadores[rivalId];
  if (!rival) return '❌ Rival não encontrado (precisa ter personagem). Usa: /rival 5585999999999';
  const h = p.historicoDuelos[rivalId] || { vitorias: 0, derrotas: 0 };
  return `🥊 *Rivalidade: ${p.nome} × ${rival.nome}*\nPlacar: *${h.vitorias}V × ${h.derrotas}D*${h.ultimo ? ` • último duelo ${h.ultimo}` : ''}\nDesafiar: /duelo ${rivalId} 100`;
}

// Missão cooperativa de guilda: progresso coletivo da semana
export function garantirMissaoGuilda(g, agora = Date.now()) {
  const chave = semanaChave(agora);
  if (!g.missao || g.missao.semana !== chave) {
    g.missao = { semana: chave, meta: Math.max(10, (g.membros?.length || 1) * 10),
      progresso: 0, contribuicoes: {}, resgatadaPor: [] };
  }
  return g.missao;
}
export function registrarProgressoGuilda(guildas, p, id, qtd = 1, agora = Date.now()) {
  normalizar(p);
  if (!p.guilda) return null;
  const g = guildas[p.guilda.toLowerCase()];
  if (!g) return null;
  const missao = garantirMissaoGuilda(g, agora);
  missao.progresso += qtd;
  missao.contribuicoes[String(id)] = (missao.contribuicoes[String(id)] || 0) + qtd;
  return missao;
}
export function missaoGuildaTexto(guildas, p, id, agora = Date.now()) {
  normalizar(p);
  if (!p.guilda) return '🏰 Você não tem guilda. Entra ou cria: /guilda';
  const g = guildas[p.guilda.toLowerCase()];
  if (!g) return '🏰 Guilda não encontrada.';
  const missao = garantirMissaoGuilda(g, agora);
  const minha = missao.contribuicoes[String(id)] || 0;
  const completa = missao.progresso >= missao.meta;
  const jaResgatei = missao.resgatadaPor.includes(String(id));
  return [`🏰 *Missão da guilda ${g.nome}* (${missao.semana})`,
    `🎯 Coletivo: vencer ${missao.meta} lutas/chefes na semana`,
    `📈 Progresso: *${Math.min(missao.progresso, missao.meta)}/${missao.meta}* • sua contribuição: ${minha}`,
    completa ? (jaResgatei ? '✅ Recompensa já resgatada por você.' : '🎁 *Completa!* Resgata: /missaoguilda resgatar (+200 🪙)')
      : '⚔️ Cada vitória em /luta ou /chefe soma pro grupo todo.'].join('\n');
}
export function resgatarMissaoGuilda(guildas, p, id, agora = Date.now()) {
  normalizar(p);
  if (!p.guilda) return { ok: false, erro: 'você não tem guilda' };
  const g = guildas[p.guilda.toLowerCase()];
  if (!g) return { ok: false, erro: 'guilda não encontrada' };
  const missao = garantirMissaoGuilda(g, agora);
  if (missao.progresso < missao.meta) return { ok: false, erro: `missão incompleta: ${missao.progresso}/${missao.meta}` };
  if (missao.resgatadaPor.includes(String(id))) return { ok: false, erro: 'você já resgatou essa semana' };
  missao.resgatadaPor.push(String(id));
  p.coins += 200;
  registrarTransacao(p, 'missão de guilda', 200, g.nome);
  return { ok: true, recompensa: 200 };
}
