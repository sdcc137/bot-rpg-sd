// Segurança e operação do SD RPG: funções puras/testáveis, sem segredos.
import fs from 'node:fs';
import path from 'node:path';

export const soDigitos = (v) => String(v || '').replace(/\D/g, '');

export function grupoPermitido(jid, gruposPermitidos = []) {
  if (!String(jid || '').endsWith('@g.us')) return true; // privado: quem chamou
  if (!Array.isArray(gruposPermitidos) || gruposPermitidos.length === 0) return true;
  return gruposPermitidos.includes(jid);
}

// Identidade LID + número: aceita um id ou lista de ids (número e/ou LID,
// com ou sem @s.whatsapp.net/@lid). Config pode guardar número e/ou LID.
export const idsNormalizados = (ids) =>
  [...new Set((Array.isArray(ids) ? ids : [ids]).map((v) => soDigitos(String(v || '').split('@')[0])).filter(Boolean))];

export function papelDe(numero, config = {}) {
  const ids = idsNormalizados(numero);
  if (!ids.length) return 'jogador';
  const tem = (lista) => idsNormalizados(lista).some((v) => ids.includes(v));
  if (tem([config.dono, config.donoLid])) return 'dono';
  if (tem([...(config.administradores || []), ...(config.administradoresLid || [])])) return 'admin';
  if (tem([...(config.moderadores || []), ...(config.moderadoresLid || [])])) return 'moderador';
  return 'jogador';
}

// Extrai todas as identidades disponíveis de uma mensagem Baileys:
// participant/remoteJid (pode ser LID) + campos *Alt (número) quando vêm.
export function identidadesDaMensagem(key = {}) {
  return idsNormalizados([
    key.participant, key.participantAlt, key.remoteJid, key.remoteJidAlt,
    key.participantPn, key.participantLid,
  ]);
}

// Anti-duplicação: IDs de mensagens já processadas (comando/recompensa
// repetidos por reentrega do WhatsApp valem uma vez só).
export function jaProcessada(registro, idMensagem, limite = 500) {
  const id = String(idMensagem || '');
  if (!id) return false;
  if (registro.includes(id)) return true;
  registro.push(id);
  while (registro.length > limite) registro.shift();
  return false;
}

export const podeAdministrar = (numero, config) => ['dono', 'admin'].includes(papelDe(numero, config));
export const podeModerar = (numero, config) => ['dono', 'admin', 'moderador'].includes(papelDe(numero, config));

// Rate limit simples por usuário (janela deslizante em memória).
export function permitidoRateLimit(registro, id, agora = Date.now(), max = 20, janelaMs = 60000) {
  const lista = (registro.get(id) || []).filter((t) => agora - t < janelaMs);
  if (lista.length >= max) { registro.set(id, lista); return false; }
  lista.push(agora);
  registro.set(id, lista);
  return true;
}

// Logs nunca levam credencial, código de pareamento ou número completo.
export function sanitizarLog(texto) {
  return String(texto || '')
    .replace(/\b\d{10,15}\b/g, (n) => `${n.slice(0, 4)}***${n.slice(-2)}`)
    .replace(/(pairing|pareamento|codigo|code|token|senha|password)\s*[:=]?\s*\S+/gi, '$1: [oculto]');
}

export function diagnosticoTexto({ jogadores = {}, grupos = {}, guildas = {}, config = {}, versao = '2.2.0' } = {}) {
  const totalJogadores = Object.keys(jogadores).length;
  const totalGuildas = Object.keys(guildas).length;
  const pausado = Boolean(grupos.__config?.pausado);
  const allowlist = Array.isArray(config.gruposPermitidos) && config.gruposPermitidos.length > 0;
  return [
    '🩺 *Diagnóstico SD RPG*',
    `Versão: ${versao}`,
    `Jogadores registrados: ${totalJogadores}`,
    `Guildas: ${totalGuildas}`,
    `RPG pausado: ${pausado ? 'sim' : 'não'}`,
    `Grupos permitidos (allowlist): ${allowlist ? `${config.gruposPermitidos.length} grupo(s)` : 'todos (configure config.json)'}`,
    `Dono configurado: ${soDigitos(config.dono) ? 'sim' : 'não'}`,
    `Admins: ${(config.administradores || []).length} • Moderadores: ${(config.moderadores || []).length}`,
    'Sessão/segredos: não exibidos por segurança 🔒',
  ].join('\n');
}

// Backup do estado (JSONs) antes de mudanças. Nunca copia auth/.
export function backupEstado(raiz, agora = new Date()) {
  const carimbo = agora.toISOString().replace(/[:.]/g, '-');
  const destino = path.join(raiz, 'backups', `backup-${carimbo}`);
  fs.mkdirSync(destino, { recursive: true });
  const copiados = [];
  for (const nome of ['jogadores.json', 'grupos.json', 'guildas.json', 'config.json']) {
    const origem = path.join(raiz, nome);
    if (fs.existsSync(origem)) { fs.copyFileSync(origem, path.join(destino, nome)); copiados.push(nome); }
  }
  return { destino, copiados };
}

// Restauração de backup: volta o estado de backups/<nome> (ou o mais
// recente). Faz backup do estado atual antes; nunca toca em auth/.
export function listarBackups(raiz) {
  const dir = path.join(raiz, 'backups');
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name.startsWith('backup-'))
      .map((e) => e.name).sort();
  } catch { return []; }
}
export function restaurarBackup(raiz, nome = '') {
  const disponiveis = listarBackups(raiz);
  const escolhido = nome ? path.basename(String(nome)) : disponiveis[disponiveis.length - 1];
  if (!escolhido || !disponiveis.includes(escolhido)) {
    return { ok: false, erro: 'backup não encontrado', disponiveis };
  }
  const antes = backupEstado(raiz);
  const origem = path.join(raiz, 'backups', escolhido);
  const restaurados = [];
  for (const arquivo of ['jogadores.json', 'grupos.json', 'guildas.json', 'config.json']) {
    const de = path.join(origem, arquivo);
    if (fs.existsSync(de)) {
      JSON.parse(fs.readFileSync(de, 'utf8')); // valida antes de sobrescrever
      fs.copyFileSync(de, path.join(raiz, arquivo));
      restaurados.push(arquivo);
    }
  }
  return { ok: true, backup: escolhido, restaurados, backupAnterior: path.basename(antes.destino) };
}

// Reconexão com espera crescente (backoff): 3s, 6s, 12s... teto 60s.
export const esperaReconexao = (tentativa) => Math.min(60000, 3000 * 2 ** Math.max(0, tentativa));
