// 🟣 SD RPG V2 — bot de grupo de RPG para WhatsApp (Baileys)
// Inspirado nas ideias limpas de menu rich/buttons; código 100% próprio.
// Pareamento: defina NUMERO_BOT=5585... no ambiente para código, ou escaneie o QR.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import makeWASocket, {
  useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason,
  generateWAMessageFromContent, prepareWAMessageMedia,
} from 'baileys';
import {
  CLASSES, RACAS, LOJA, carregarJogadores, salvarJogadores, carregarGrupos, salvarGrupos,
  carregarGuildas, salvarGuildas, normalizar,
  novoPersonagem, perfilTexto, daily, transferir, usarPoder, lutarMonstro, lutarChefe, duelo,
  comprar, vender, usarItem, trocarItem, ranking, missoesTexto, resgatarMissoes,
  depositar, sacar, extratoTexto, habilidadesTexto, aprenderHabilidade, usarHabilidade,
  criarGuilda, entrarGuilda, guildaTexto, TIPOS_ENERGIA, comer, atualizarEnergia,
  patenteTexto, coletar, criarFerramenta, ferramentasTexto, MATERIAIS, amaldicoar, purificar,
  tutorialTexto, tutorialAcao, conquistasTexto, proximoPasso, iniciarEncontro, encontroTexto, convidarDuelo, responderDuelo,
  carregarMetricas, salvarMetricas, registrarMetrica, metricasTexto, tocarUso,
  adicionarAmigo, amigosTexto, rivalTexto, registrarProgressoGuilda, missaoGuildaTexto,
  resgatarMissaoGuilda, rankingSemana, temporadaTexto,
} from './rpg.js';
import { clima, cotacao, cep, foto } from './scrapers.js';
import {
  grupoPermitido, papelDe, podeAdministrar, permitidoRateLimit,
  sanitizarLog, diagnosticoTexto, backupEstado, restaurarBackup, listarBackups,
  identidadesDaMensagem, jaProcessada, esperaReconexao,
} from './seguranca.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const fotoMenu = path.join(raiz, 'assets', 'menu-rpg.png');
// config.json (copie de config.exemplo.json) define dono/admins/moderadores,
// grupos permitidos e rate limit. DONO no ambiente tem prioridade.
let config = { dono: '', administradores: [], moderadores: [], gruposPermitidos: [], rateLimit: { maxComandos: 20, janelaSegundos: 60 } };
try { config = { ...config, ...JSON.parse(fs.readFileSync(path.join(raiz, 'config.json'), 'utf8')) }; } catch { /* sem config.json: usa padrões */ }
if (process.env.DONO) config.dono = process.env.DONO;
const registroRate = new Map();

let jogadores = carregarJogadores();
let grupos = carregarGrupos();
let guildas = carregarGuildas();
let metricas = carregarMetricas(); // anônimas: só contadores, sem texto
// IDs de mensagens já processadas (anti-duplicação), persistidos em disco.
const arqProcessadas = path.join(raiz, 'processadas.json');
let processadas = [];
try { processadas = JSON.parse(fs.readFileSync(arqProcessadas, 'utf8')); } catch { /* primeira vez */ }
const salvarProcessadas = () => { try { fs.writeFileSync(arqProcessadas, JSON.stringify(processadas)); } catch { /* não trava o bot */ } };
grupos.__config = grupos.__config || { pausado: false, evento: '' };
const salvar = () => { salvarJogadores(jogadores); salvarGrupos(grupos); salvarGuildas(guildas); salvarMetricas(metricas); };
const numeroDe = (jid) => (jid || '').split('@')[0].split(':')[0];
// Dono/admin reconhecidos por número OU LID (o que a mensagem trouxer).
const ehDono = (ids) => papelDe(ids, config) === 'dono';
const ehAdmin = (ids) => podeAdministrar(ids, config);

// ---- menu com buttons/lista (interactiveMessage) ----
async function enviarMenu(sock, jid, { titulo, texto, botoes = [], comFoto = false }) {
  const nativeFlow = botoes.map((b) => {
    if (b.tipo === 'lista') return { name: 'single_select', buttonParamsJson: JSON.stringify({ title: b.texto, sections: [{ title: b.secao || 'Opções', rows: b.linhas }] }) };
    if (b.tipo === 'url') return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: b.texto, url: b.url, merchant_url: b.url }) };
    if (b.tipo === 'copiar') return { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: b.texto, copy_code: b.codigo }) };
    return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.texto, id: b.id }) };
  });
  let header = { title: titulo, hasMediaAttachment: false };
  if (comFoto && fs.existsSync(fotoMenu)) {
    const media = await prepareWAMessageMedia({ image: fs.readFileSync(fotoMenu) }, { upload: sock.waUploadToServer });
    header = { ...media, title: titulo, hasMediaAttachment: true };
  }
  const msg = generateWAMessageFromContent(jid, {
    viewOnceMessage: { message: { interactiveMessage: {
      header, body: { text: texto }, footer: { text: '🟣 SD RPG • /menu' },
      nativeFlowMessage: { buttons: nativeFlow, messageParamsJson: '' },
    } } },
  }, { userJid: sock.user?.id });
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
}

// Fallback em texto numerado: funciona onde buttons/lista não aparecem.
// Responder só o número executa o comando (ver mapa no messages.upsert).
export const MENU_NUMERADO = [
  ['1', '/perfil', '👤 Meu perfil'],
  ['2', '/luta', '⚔️ Lutar contra monstro'],
  ['3', '/daily', '🎁 Daily (coins do dia)'],
  ['4', '/loja', '🛒 Loja'],
  ['5', '/ranking', '🏆 Ranking'],
  ['6', '/missoes', '🎯 Missões'],
];
function menuTextoNumerado(nome) {
  return [`👋 Olá, *${nome}*! *SD RPG* 🟣`, '', 'Responde só o *número* ou o comando:', '',
    ...MENU_NUMERADO.map(([n, cmd, rotulo]) => `*${n}* — ${rotulo} (${cmd})`),
    '', 'Mais: /registrar /saldo /banco /duelo /chefe /guilda /regras'].join('\n');
}

function textoDoMenu(nome) {
  return [
    `👋 Olá, *${nome}*! Bem-vindo ao *SD RPG* 🟣`,
    '',
    '⚔️ *Aventura* — /tutorial /luta atacar|defender|habilidade /chefe /duelo /aceitar /poder /habilidades /missoes /coletar',
    '👤 *Personagem* — /registrar /perfil /conquistas /patente /comer /ferramentas /guilda',
    '🪙 *Economia* — /saldo /daily /loja /vender /banco /extrato /transferir /trocar',
    '🏆 *Grupo* — /ranking /ranking semana /temporada /missaoguilda /amigos /regras /canalrpg',
    '🛠️ *Ferramentas* — /clima /cotacao /cep /foto',
  ].join('\n');
}

async function tratar(sock, jid, remetente, texto, ids = [numeroDe(remetente)]) {
  const enviar = (t) => sock.sendMessage(jid, { text: t });
  const [cmdBruto, ...resto] = texto.trim().split(/\s+/);
  const cmd = cmdBruto.toLowerCase();
  const arg = resto.join(' ');
  const id = numeroDe(remetente);
  const eu = jogadores[id] ? normalizar(jogadores[id]) : null;
  registrarMetrica(metricas, 'comando');
  if (eu) tocarUso(eu);
  const precisaRegistro = () => enviar('📜 Você ainda não tem personagem!\nUsa: */registrar SeuNome guerreiro orc*\nClasses: ⚔️ guerreiro • 🧙 mago • 🏹 arqueiro • 🗡️ assassino • ✨ clerigo\nRaças: 🧑 humano • 🧝 elfo • 🧔 anao • 👹 orc • 🐲 draconiano');
  if (grupos.__config.pausado && !ehDono(ids) && cmd !== '/menu') {
    return enviar('⏸️ O RPG está pausado pelo dono. Volta já!');
  }

  switch (cmd) {
    case '/menutexto': case '/menu2':
      return enviar(menuTextoNumerado(eu?.nome || 'aventureiro'));

    case '/menu': case '/rpg': case '/start':
      try {
        return await enviarMenu(sock, jid, {
        titulo: '🟣 SD RPG', texto: textoDoMenu(eu?.nome || 'aventureiro'), comFoto: true,
        botoes: [
          { tipo: 'lista', texto: '🚀 Abrir aventura', secao: 'SD RPG', linhas: [
            { title: '👤 Meu perfil', description: 'status do personagem', id: '/perfil' },
            { title: '⚔️ Lutar contra monstro', description: 'ganhar XP e coins', id: '/luta' },
            { title: '🪙 Daily', description: 'coins do dia', id: '/daily' },
            { title: '🛒 Loja', description: 'itens e equipamentos', id: '/loja' },
            { title: '🏆 Ranking', description: 'top jogadores', id: '/ranking' },
            { title: '🎯 Missões', description: 'recompensas', id: '/missoes' },
          ] },
          { tipo: 'resposta', texto: '⚔️ Lutar', id: '/luta' },
          { tipo: 'resposta', texto: '👤 Perfil', id: '/perfil' },
        ],
        });
      } catch { return enviar(menuTextoNumerado(eu?.nome || 'aventureiro')); }

    case '/registrar': case '/registro': {
      if (eu) return enviar(`📜 Você já é *${eu.nome}* (${eu.classe}). Usa /perfil`);
      const partes = arg.split(/\s+/).filter(Boolean);
      const limpa = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      let raca = 'humano'; let tipoEnergia = 'magia';
      for (let i = 0; i < 2; i++) {
        const ultimo = limpa(partes[partes.length - 1]);
        if (RACAS[ultimo]) raca = limpa(partes.pop());
        else if (TIPOS_ENERGIA[ultimo]) tipoEnergia = limpa(partes.pop());
        else break;
      }
      const classe = limpa(partes.pop());
      const nome = partes.join(' ') || 'Aventureiro';
      const p = novoPersonagem(nome, classe, raca, tipoEnergia);
      if (!p) return enviar('❌ Classe inválida. Escolhe: guerreiro, mago, arqueiro, assassino ou clerigo\nRaças: humano, elfo, anao, orc, draconiano\nEnergia anime: chakra, reiatsu, haki, nen, magia\nEx: */registrar SD guerreiro orc haki*');
      jogadores[id] = p; salvar();
      return enviar(`🎉 *Personagem criado!* ${RACAS[p.raca].emoji} Bônus da raça: ${RACAS[p.raca].bonus} • ${TIPOS_ENERGIA[p.tipoEnergia].emoji} ${p.tipoEnergia}: ${TIPOS_ENERGIA[p.tipoEnergia].bonus}\n\n${perfilTexto(p)}\n\n🪙 Você ganhou 200 coins iniciais e a 🗡️ *Adaga de Treino* (+2 ATK) — primeira recompensa já no bolso!\n${proximoPasso(p, 'registrar')}\n🎓 Guia rápido: /tutorial`);
    }

    case '/perfil': case '/status': {
      if (!eu) return precisaRegistro();
      if (fs.existsSync(fotoMenu)) {
        await sock.sendMessage(jid, { image: fs.readFileSync(fotoMenu), caption: perfilTexto(eu) });
      } else await enviar(perfilTexto(eu));
      return;
    }

    case '/saldo': case '/coins':
      return eu ? enviar(`🪙 *${eu.nome}*: ${eu.coins} coins`) : precisaRegistro();

    case '/daily': {
      if (!eu) return precisaRegistro();
      const r = daily(eu); salvar();
      return enviar(r.ok ? `🎁 Daily resgatado: *+${r.valor} 🪙* (sequência ${r.sequencia} dia(s) 🔥)\nSaldo: ${eu.coins} 🪙 • energia e mana restauradas\n${proximoPasso(eu)}` : `⏳ Daily já resgatado. Volta em ~${r.faltaH}h\n${proximoPasso(eu)}`);
    }

    case '/transferir': case '/pagar': {
      if (!eu) return precisaRegistro();
      const [alvoNum, valor] = arg.split(/\s+/);
      const alvo = jogadores[(alvoNum || '').replace(/\D/g, '')];
      if (!alvo) return enviar('❌ Usa: /transferir 5585999999999 100 (alvo precisa ter personagem)');
      const r = transferir(eu, alvo, valor); salvar();
      return enviar(r.ok ? `💸 Transferiu *${r.valor} 🪙* para *${alvo.nome}*\nSeu saldo: ${eu.coins} 🪙` : `❌ ${r.erro}`);
    }

    case '/poder': {
      if (!eu) return precisaRegistro();
      const r = usarPoder(eu, null); salvar();
      return enviar(r.ok
        ? `${r.poder.emoji} *${r.poder.nome}* ativado! Dano base ${r.poder.dano}${r.cura ? ` • curou ${r.cura} HP` : ''}\n⏳ Cooldown: ${r.poder.cooldownMin} min`
        : `⏳ Poder em cooldown. Faltam ${r.faltaMin} min`);
    }

    case '/tutorial': case '/guia': {
      if (!eu && !arg.trim()) return enviar(tutorialTexto(null));
      if (!eu) return precisaRegistro();
      const r = tutorialAcao(eu, arg.trim()); salvar();
      return enviar(r.texto || `❌ ${r.erro}`);
    }
    case '/conquistas': case '/trofeus': {
      if (!eu) return precisaRegistro();
      const t = conquistasTexto(eu); salvar();
      return enviar(`${t}\n\n${proximoPasso(eu)}`);
    }
    case '/luta': case '/lutar': case '/monstro': {
      if (!eu) return precisaRegistro();
      const acao = arg.trim().toLowerCase();
      if (!['atacar', 'defender', 'habilidade'].includes(acao)) {
        const enc = iniciarEncontro(eu); salvar();
        if (!enc.ok) return enviar(enc.log.join('\n'));
        try {
          return await enviarMenu(sock, jid, {
            titulo: '⚔️ Encontro!', texto: encontroTexto(eu),
            botoes: [
              { tipo: 'resposta', texto: '⚔️ Atacar', id: '/luta atacar' },
              { tipo: 'resposta', texto: '🛡️ Defender', id: '/luta defender' },
              { tipo: 'resposta', texto: '🔥 Habilidade', id: '/luta habilidade' },
            ],
          });
        } catch { return enviar(encontroTexto(eu)); }
      }
      const r = lutarMonstro(eu, Date.now(), acao);
      registrarMetrica(metricas, 'luta');
      if (r.venceu) registrarProgressoGuilda(guildas, eu, id, 1);
      const bonus = r.venceu || r.monstro ? resgatarMissoes(eu) : 0; salvar();
      return enviar(`⚔️ *Batalha*\n\n${r.log.join('\n')}${bonus ? `\n🎯 Missão completa: +${bonus} 🪙 (saldo ${eu.coins})` : ''}`);
    }

    case '/duelo': case '/pvp': {
      if (!eu) return precisaRegistro();
      const [alvoNum, aposta] = arg.split(/\s+/);
      const alvoId = (alvoNum || '').replace(/\D/g, '');
      const alvo = jogadores[alvoId];
      if (!alvo || alvo === eu) return enviar('❌ Usa: /duelo 5585999999999 [aposta 50-500] — manda convite, o outro aceita em 2 min');
      const r = convidarDuelo(eu, normalizar(alvo), id, alvoId, aposta); salvar();
      return enviar(r.ok
        ? `⚔️ *Convite de duelo enviado!*\n*${eu.nome}* desafiou *${alvo.nome}*${r.convite.aposta ? ` valendo ${r.convite.aposta} 🪙` : ' (amistoso)'}.\n👉 *${alvo.nome}*: responde */aceitar* ou */recusar* em até 2 min!`
        : `❌ ${r.erro}`);
    }
    case '/aceitar': case '/recusar': {
      if (!eu) return precisaRegistro();
      const r = responderDuelo(jogadores, id, cmd === '/aceitar');
      const bonus = r.ok && !r.recusado ? resgatarMissoes(eu) : 0; salvar();
      return enviar(r.ok ? r.log.join('\n') + (bonus ? `\n🎯 Missão completa: +${bonus} 🪙` : '') + `\n${proximoPasso(eu)}` : `❌ ${r.erro}`);
    }

    case '/loja': case '/shop':
      return enviarMenu(sock, jid, {
        titulo: '🛒 Loja SD RPG',
        texto: LOJA.map((i) => `${i.emoji} *${i.nome}* — ${i.preco} 🪙\n   ${i.desc}  •  /comprar ${i.id}`).join('\n'),
        botoes: LOJA.slice(0, 3).map((i) => ({ tipo: 'resposta', texto: `${i.emoji} ${i.nome}`, id: `/comprar ${i.id}` })),
      });

    case '/comprar': {
      if (!eu) return precisaRegistro();
      const r = comprar(eu, arg.trim().toLowerCase()); salvar();
      return enviar(r.ok ? `🛒 Comprou ${r.item.emoji} *${r.item.nome}* por ${r.item.preco} 🪙!\nSaldo: ${eu.coins} 🪙${r.conquistas?.length ? `\n🏅 Conquista: ${r.conquistas.map((c) => c.nome).join(', ')}` : ''}\n${proximoPasso(eu, 'comprar')}` : `❌ ${r.erro} (saldo ${eu.coins} 🪙 — ganha mais com /luta e /daily)`);
    }

    case '/inventario': case '/mochila': {
      if (!eu) return precisaRegistro();
      const itens = Object.entries(eu.inventario).filter(([, q]) => q > 0);
      return enviar(itens.length
        ? `🎒 *Mochila de ${eu.nome}*\n` + itens.map(([itemId, q]) => {
            const item = LOJA.find((i) => i.id === itemId);
            return `${item?.emoji || '📦'} ${item?.nome || itemId} ×${q}`;
          }).join('\n') + '\n\nUsa /usar pocao pra curar'
        : '🎒 Mochila vazia. Passa na /loja!');
    }

    case '/usar': {
      if (!eu) return precisaRegistro();
      const r = usarItem(eu, arg.trim().toLowerCase()); salvar();
      return enviar(r.ok ? r.texto : `❌ ${r.erro}`);
    }

    case '/trocar': case '/troca': {
      if (!eu) return precisaRegistro();
      const [alvoNum, itemId, preco] = arg.split(/\s+/);
      const alvo = jogadores[(alvoNum || '').replace(/\D/g, '')];
      if (!alvo) return enviar('❌ Usa: /trocar 5585999999999 pocao [preco] (taxa 10% se vender)');
      const r = trocarItem(eu, normalizar(alvo), (itemId || '').toLowerCase(), preco); salvar();
      return enviar(r.ok ? `🔁 ${r.item.emoji} *${r.item.nome}* foi para *${alvo.nome}*${r.preco ? ` por ${r.preco} 🪙 (taxa ${r.taxa} destruída)` : ''}` : `❌ ${r.erro}`);
    }

    case '/ranking': case '/top': {
      if (arg.trim().toLowerCase() === 'semana') {
        const linhasSemana = rankingSemana(jogadores);
        return enviar(linhasSemana.length ? `🗓️ *Ranking da semana*\n\n${linhasSemana.join('\n')}` : '🗓️ Ninguém pontuou essa semana ainda. /luta atacar');
      }
      const linhas = ranking(jogadores);
      return enviar(linhas.length ? `🏆 *Ranking SD RPG*\n\n${linhas.join('\n')}` : '🏆 Ninguém registrado ainda. Seja o primeiro: /registrar');
    }

    case '/missoes': case '/missao': {
      if (!eu) return precisaRegistro();
      const bonus = resgatarMissoes(eu); salvar();
      return enviar(`🎯 *Missões*\n\n${missoesTexto(eu)}${bonus ? `\n\n🎁 Resgatado: +${bonus} 🪙` : ''}`);
    }

    case '/regras':
      return enviar('📜 *Regras do grupo RPG*\n\n1️⃣ Respeito com todos\n2️⃣ Sem spam nem flood\n3️⃣ Duelo é brincadeira, sem briga\n4️⃣ Trapaça = ban do RPG\n5️⃣ Divirta-se! 🟣');

    case '/aviso': {
      if (!ehAdmin(ids)) return enviar('🔒 Só dono/admin posta aviso.');
      return enviar(`📢 *AVISO*\n\n${arg}`);
    }

    case '/canalrpg': case '/canal': {
      // Anúncio formatado do canal do grupo (posta na conversa atual)
      const titulo = arg || 'Novidades do reino';
      return enviarMenu(sock, jid, {
        titulo: '📣 Canal SD RPG',
        texto: `📣 *CANAL DO GRUPO RPG*\n\n${titulo}\n\n⚔️ Lute, suba de nível e vire lenda!\n🏆 Top atual:\n${ranking(jogadores, 3).join('\n') || '—'}`,
        botoes: [
          { tipo: 'resposta', texto: '🚀 Jogar agora', id: '/menu' },
          { tipo: 'resposta', texto: '🏆 Ranking', id: '/ranking' },
        ],
      });
    }

    case '/clima': {
      const r = await clima(arg || 'Fortaleza').catch(() => null);
      return enviar(r || '🌤️ Cidade não encontrada. Ex: /clima Caucaia');
    }
    case '/cotacao': {
      const r = await cotacao().catch(() => null);
      return enviar(r || '💱 Cotação indisponível agora.');
    }
    case '/cep': {
      const r = await cep(arg).catch(() => null);
      return enviar(r || '📍 CEP inválido. Ex: /cep 61600000');
    }
    case '/foto': {
      const url = await foto(arg || 'wolf').catch(() => null);
      if (!url) return enviar('🖼️ Foto não encontrada.');
      return sock.sendMessage(jid, { image: { url }, caption: `🖼️ ${arg} (Wikimedia Commons)` });
    }

    case '/banco': {
      if (!eu) return precisaRegistro();
      return enviar(`🏦 *Banco de ${eu.nome}*\nGuardado: *${eu.banco} 🪙* • Carteira: ${eu.coins} 🪙\n/depositar 100 • /sacar 50`);
    }
    case '/depositar': {
      if (!eu) return precisaRegistro();
      const r = depositar(eu, arg); salvar();
      return enviar(r.ok ? `🏦 Depositou *${r.valor} 🪙*. Banco: ${eu.banco} • Carteira: ${eu.coins}` : `❌ ${r.erro}`);
    }
    case '/sacar': {
      if (!eu) return precisaRegistro();
      const r = sacar(eu, arg); salvar();
      return enviar(r.ok ? `🏦 Sacou *${r.valor} 🪙*. Banco: ${eu.banco} • Carteira: ${eu.coins}` : `❌ ${r.erro}`);
    }
    case '/extrato': {
      if (!eu) return precisaRegistro();
      return enviar(extratoTexto(eu));
    }
    case '/vender': {
      if (!eu) return precisaRegistro();
      const r = vender(eu, arg.trim().toLowerCase()); salvar();
      return enviar(r.ok ? `🛒 Loja recomprou ${r.item.emoji} *${r.item.nome}* por *${r.valor} 🪙* (30%)\nSaldo: ${eu.coins} 🪙` : `❌ ${r.erro}`);
    }
    case '/chefe': case '/boss': {
      if (!eu) return precisaRegistro();
      const r = lutarChefe(eu);
      if (r.venceu) registrarProgressoGuilda(guildas, eu, id, 1);
      const bonus = resgatarMissoes(eu); salvar();
      return enviar(r.ok ? r.log.join('\n') + (bonus ? `\n🎯 Missão completa: +${bonus} 🪙` : '') : r.semEnergia ? '🍖 Sem energia pro chefe (20). Come algo: /comer carne' : `⏳ Chefe já enfrentado essa semana. Volta em ~${r.faltaDias} dia(s).`);
    }
    case '/habilidades': case '/arvore': {
      if (!eu) return precisaRegistro();
      return enviar(habilidadesTexto(eu));
    }
    case '/aprender': {
      if (!eu) return precisaRegistro();
      const r = aprenderHabilidade(eu, arg.trim()); salvar();
      return enviar(r.ok ? `📚 Aprendeu ${r.habilidade.emoji} *${r.habilidade.nome}*! Usa /habilidade ${r.habilidade.id}` : `❌ ${r.erro}`);
    }
    case '/habilidade': {
      if (!eu) return precisaRegistro();
      if (!arg.trim()) return enviar(habilidadesTexto(eu));
      const r = usarHabilidade(eu, arg.trim()); salvar();
      return enviar(r.ok ? `${r.habilidade.emoji} *${r.habilidade.nome}*! Dano ${r.dano}${r.cura ? ` • curou ${r.cura} HP` : ''}\n🔮 Mana: ${eu.mana}/${eu.manaMax}` : `❌ ${r.erro}`);
    }
    case '/guilda': case '/guildas': {
      if (!eu) return precisaRegistro();
      return enviar(guildaTexto(guildas, eu));
    }
    case '/criar_guilda': {
      if (!eu) return precisaRegistro();
      const r = criarGuilda(guildas, arg, eu, id); salvar();
      return enviar(r.ok ? `🏰 Guilda *${r.guilda.nome}* criada! Você é o líder. 👑` : `❌ ${r.erro}`);
    }
    case '/entrar_guilda': {
      if (!eu) return precisaRegistro();
      const r = entrarGuilda(guildas, arg, eu, id); salvar();
      return enviar(r.ok ? `🏰 Você entrou na guilda *${r.guilda.nome}* (${r.guilda.membros.length} membros)!` : `❌ ${r.erro}`);
    }
    case '/pausar': case '/retomar': {
      if (!ehAdmin(ids)) return enviar('🔒 Só dono/admin pausa o RPG.');
      grupos.__config.pausado = cmd === '/pausar'; salvar();
      return enviar(grupos.__config.pausado ? '⏸️ RPG pausado.' : '▶️ RPG retomado!');
    }
    case '/evento': {
      if (!ehAdmin(ids)) return enviar('🔒 Só dono/admin cria evento.');
      grupos.__config.evento = arg; salvar();
      return enviar(arg ? `🎉 *EVENTO DO REINO*\n\n${arg}\n\n⚔️ Participem! /menu` : '🎉 Evento encerrado.');
    }

    case '/comer': {
      if (!eu) return precisaRegistro();
      const r = comer(eu, arg.trim().toLowerCase() || 'pao'); salvar();
      return enviar(r.ok ? `🍖 Comeu! Energia +${r.restaurou} → *${r.energia}/${eu.energiaMax}*` : `❌ ${r.erro}`);
    }
    case '/energia': case '/fome': {
      if (!eu) return precisaRegistro();
      return enviar(`🍖 Energia de *${eu.nome}*: *${atualizarEnergia(eu)}/${eu.energiaMax}*\nLuta custa 10 • chefe 20 • coletar 5\nCome: /comer pao ou /comer carne (loja)`);
    }
    case '/patente': case '/rankpatente': {
      if (!eu) return precisaRegistro();
      const t = patenteTexto(eu); salvar();
      return enviar(t);
    }
    case '/coletar': {
      if (!eu) return precisaRegistro();
      const r = coletar(eu); salvar();
      return enviar(r.ok
        ? '⛏️ Coletou: ' + Object.entries(r.achados).map(([m, q]) => `${MATERIAIS[m]} ${m} ×${q}`).join(' • ') + `\n🍖 Energia: ${eu.energia}/${eu.energiaMax}`
        : r.erro ? `❌ ${r.erro}` : `⏳ Coleta em cooldown. Faltam ${r.faltaMin} min`);
    }
    case '/ferramentas': case '/craft': {
      if (!eu) return precisaRegistro();
      return enviar(ferramentasTexto(eu));
    }
    case '/criar': {
      if (!eu) return precisaRegistro();
      const r = criarFerramenta(eu, arg.trim()); salvar();
      return enviar(r.ok ? `🔨 Criou ${r.ferramenta.emoji} *${r.ferramenta.nome}*! ${r.ferramenta.desc}` : `❌ ${r.erro}`);
    }
    case '/amaldicoar': {
      if (!eu) return precisaRegistro();
      const alvo = jogadores[arg.replace(/\D/g, '')];
      if (!alvo || alvo === eu) return enviar('❌ Usa: /amaldicoar 5585999999999 (custa 100 🪙 + 20 mana, -20% ATK por 24h)');
      const r = amaldicoar(eu, normalizar(alvo)); salvar();
      return enviar(r.ok ? `🌑 *${alvo.nome}* foi amaldiçoado! -20% de ataque por 24h.` : `❌ ${r.erro}`);
    }
    case '/purificar': {
      if (!eu) return precisaRegistro();
      const r = purificar(eu); salvar();
      return enviar(r.ok ? `✨ Maldição removida!${r.custo ? ` (-${r.custo} 🪙)` : ' (clérigo purifica grátis)'}` : `❌ ${r.erro}`);
    }

    case '/metricas': {
      if (!ehDono(ids)) return enviar('🔒 Métricas são só do dono.');
      return enviar(metricasTexto(jogadores, metricas));
    }
    case '/temporada': case '/season':
      return enviar(temporadaTexto(jogadores));
    case '/missaoguilda': {
      if (!eu) return precisaRegistro();
      if (arg.trim().toLowerCase() === 'resgatar') {
        const r = resgatarMissaoGuilda(guildas, eu, id); salvar();
        return enviar(r.ok ? `🎁 Missão da guilda resgatada: *+${r.recompensa} 🪙* (saldo ${eu.coins})` : `❌ ${r.erro}`);
      }
      const t = missaoGuildaTexto(guildas, eu, id); salvar();
      return enviar(t);
    }
    case '/amigo': {
      if (!eu) return precisaRegistro();
      const alvoId = arg.replace(/\D/g, '');
      if (!jogadores[alvoId]) return enviar('❌ Usa: /amigo 5585999999999 (precisa ter personagem)');
      const r = adicionarAmigo(eu, alvoId); salvar();
      return enviar(r.ok ? `🤝 *${jogadores[alvoId].nome}* entrou pra sua lista de amigos!` : `❌ ${r.erro}`);
    }
    case '/amigos': {
      if (!eu) return precisaRegistro();
      return enviar(amigosTexto(jogadores, eu, id));
    }
    case '/rival': {
      if (!eu) return precisaRegistro();
      return enviar(rivalTexto(jogadores, eu, arg));
    }

    case '/diagnostico': case '/diag': {
      if (!ehAdmin(ids)) return enviar('🔒 Diagnóstico é só dono/admin.');
      return enviar(diagnosticoTexto({ jogadores, grupos, guildas, config }));
    }
    case '/backuprpg': {
      if (!ehDono(ids)) return enviar('🔒 Backup é só do dono.');
      salvar();
      const r = backupEstado(raiz);
      return enviar(`💾 Backup feito: ${r.copiados.length} arquivo(s) (${r.copiados.join(', ') || 'nenhum estado ainda'}) em backups/. Sessão auth/ nunca entra no backup.`);
    }
    case '/restaurarbackup': {
      if (!ehDono(ids)) return enviar('🔒 Restaurar backup é só do dono.');
      if (!arg.trim() && !listarBackups(raiz).length) return enviar('💾 Nenhum backup ainda. Cria com /backuprpg');
      const r = restaurarBackup(raiz, arg.trim());
      if (!r.ok) return enviar(`❌ ${r.erro}. Disponíveis:\n${r.disponiveis.join('\n') || 'nenhum'}`);
      jogadores = carregarJogadores(); grupos = carregarGrupos(); guildas = carregarGuildas();
      grupos.__config = grupos.__config || { pausado: false, evento: '' };
      return enviar(`💾 Backup *${r.backup}* restaurado (${r.restaurados.join(', ')}). Estado anterior salvo em ${r.backupAnterior}. Reinicia o bot pra valer 100%.`);
    }
    case '/meupapel': {
      return enviar(`🎭 Seu papel no SD RPG: *${papelDe(ids, config)}*`);
    }

    default:
      registrarMetrica(metricas, 'invalido'); salvarMetricas(metricas);
      return; // silêncio em texto livre: não hijacka conversa
  }
}

let tentativasReconexao = 0;
async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState(path.join(raiz, 'auth'));
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }) });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u) => {
    if (u.qr && !process.env.NUMERO_BOT) qrcode.generate(u.qr, { small: true });
    if (u.connection === 'open') { tentativasReconexao = 0; console.log('🟣 SD RPG conectado!'); }
    if (u.connection === 'close') {
      const codigo = u.lastDisconnect?.error?.output?.statusCode;
      if (codigo === DisconnectReason.loggedOut) {
        // Logout: NÃO reconecta em loop. Parear de novo é decisão do dono.
        console.log('🔒 Sessão encerrada (logout). Bot parado: apague auth/ manualmente e pareie de novo.');
      } else {
        const espera = esperaReconexao(tentativasReconexao);
        tentativasReconexao += 1;
        console.log(`🔄 Reconectando em ${Math.round(espera / 1000)}s (tentativa ${tentativasReconexao})...`);
        setTimeout(conectar, espera);
      }
    }
  });

  if (process.env.NUMERO_BOT && !state.creds.registered) {
    await new Promise((r) => setTimeout(r, 3000));
    const codigo = await sock.requestPairingCode(process.env.NUMERO_BOT.replace(/\D/g, ''));
    console.log(`📲 Código de pareamento: ${codigo}`);
  }

  // Boas-vindas no grupo
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    if (action !== 'add' || !grupoPermitido(id, config.gruposPermitidos)) return;
    for (const p of participants) {
      await sock.sendMessage(id, {
        text: `👋 Bem-vindo(a) @${numeroDe(p)} ao *SD RPG* 🟣\nCria seu personagem: */registrar SeuNome guerreiro*\nDepois */tutorial* (5 min) e */menu* pra jogar!`,
        mentions: [p],
      }).catch(() => {});
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const m of messages) {
      if (!m.message || m.key.fromMe) continue;
      const jid = m.key.remoteJid;
      const remetente = m.key.participant || jid;
      const texto = m.message.conversation
        || m.message.extendedTextMessage?.text
        || m.message.imageMessage?.caption
        || (() => { try { return JSON.parse(m.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id; } catch { return ''; } })()
        || '';
      const doMenuNumerado = MENU_NUMERADO.find(([n]) => n === texto.trim());
      const comando = texto.startsWith('/') ? texto : doMenuNumerado ? doMenuNumerado[1] : '';
      if (!comando) continue;
      if (!grupoPermitido(jid, config.gruposPermitidos)) continue; // grupo fora da allowlist: silêncio
      // Anti-duplicação: mesma mensagem reentregue não executa 2x.
      if (jaProcessada(processadas, m.key.id)) continue;
      salvarProcessadas();
      const rl = config.rateLimit || {};
      if (!permitidoRateLimit(registroRate, numeroDe(remetente), Date.now(), rl.maxComandos || 20, (rl.janelaSegundos || 60) * 1000)) continue;
      const ids = identidadesDaMensagem(m.key);
      await tratar(sock, jid, m.key.participantAlt || remetente, comando, ids) // prefere número; LID se não vier.catch((e) => console.error('erro comando', sanitizarLog(e.message)));
    }
  });
}

conectar();
