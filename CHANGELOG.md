# Changelog — SD RPG

## 2.4.0 — Rodada 4/5 de melhoria (retenção e social)
- Arma fraca inicial: registro entrega a 🗡️ Adaga de Treino (+2 ATK);
  economia ressimulada (espada 1300 na mediana da luta 13, coins ok).
- `/tutorial pular` / `/tutorial retomar`.
- `/metricas` (dono): métricas anônimas locais (`metricas.json`) —
  jogadores, lutas, comandos inválidos, retorno dia seguinte aproximado
  pelo último uso; nenhum texto de conversa.
- `/missaoguilda` cooperativa semanal (progresso coletivo, resgate +200
  uma vez por membro) e chefe com contribuição registrada e recompensa
  proporcional ao dano.
- `/amigo numero`, `/amigos`, `/rival numero` com histórico por dupla.
- `/temporada` e `/ranking semana` (zera segunda). Resto congelado.

## 2.3.0 — Rodada 3/5 de melhoria (jogabilidade)
- `/tutorial` guiado (primeiros 5 min, com progresso) e sugestão de
  próximo comando após registrar/daily/luta/compra/duelo.
- Combate com decisão: `/luta` mostra o encontro e avisa golpe forte;
  `/luta atacar|defender|habilidade` (defender apanha 40%, habilidade
  +60% dano custando 15 energia + 10 mana). Monstro foge em 20 turnos.
- Duelo com aceite: convite expira em 2 min (`/aceitar`/`/recusar`);
  anti-farm: recompensa só no 1º duelo da dupla no dia.
- `/conquistas`: primeira luta/vitória, nível 5, primeira compra, chefe,
  guilda, com aviso ao desbloquear.
- Simulação de economia em teste (20×100 lutas): primeira arma (espada
  1300) na mediana da luta 13 (~15); coins sem explodir.
- Feedback claro de ganho/perda/saldo/próximo passo nas ações principais.

## 2.2.0 — Rodada 2/5 de melhoria (integridade e operação)
- Anti-duplicação: IDs de mensagens processadas persistidos
  (`processadas.json`, últimos 500) — comando/recompensa reentregue pelo
  WhatsApp executa uma vez só (compra/troca duplicada rápida testada).
- Saldo nunca negativo/NaN: `garantirSaldo` no `normalizar`.
- Identidade LID + número: dono/admin reconhecidos por qualquer um dos
  dois (`donoLid`, `administradoresLid`, `moderadoresLid` no config).
- Menu em texto numerado (`/menutexto`, responder 1–6) como fallback
  automático se buttons/lista falharem.
- Reconexão com espera crescente (3s→60s) e parada em logout.
- Dependências travadas em versão exata; lockfile documentado.
- `/restaurarbackup` (dono) restaura backup com validação e salva o
  estado atual antes.
- Docs novos: AUTONOMIA-MUSE.md, PADRAO-MODULOS.md,
  MIGRACAO-E-ROLLBACK.md.

## 2.1.0 — Rodada 1/5 de melhoria (críticas ChatGPT + Claude)
- Checklist de instalação sequencial com validação: só é "pronto" após
  mensagem real respondida no WhatsApp (`/menu` com foto/buttons).
- Aviso de risco Baileys (biblioteca não oficial), recomendação de número
  secundário/dedicado e consentimento explícito antes de conectar.
- Segurança da sessão: `auth/` fora do ZIP, permissões restritas, nunca
  compartilhar QR/código de pareamento, como revogar em Aparelhos conectados.
- `config.json` (exemplo em `config.exemplo.json`): dono, administradores,
  moderadores, grupos permitidos (allowlist) e rate limit por usuário.
- Comandos novos: `/diagnostico` (dono/admin, sem segredos), `/backuprpg`
  (dono, backup do estado sem `auth/`), `/meupapel`.
- Logs sanitizados (sem número completo, código ou token).
- Prompt injection: mensagem de jogador é dado, nunca muda regra/permissão.
- Permissões documentadas: jogador < moderador < admin < dono.

## 2.0.0 — V2
- Raças, regiões por nível, banco, guildas, habilidades, extrato, chefe
  semanal, balanceamento (daily/missões/taxa 10%), energia/fome, patente,
  crafting, maldição, energia anime, SKILL.md e PROMPT-COMPLETO.md.

## 1.0.0 — V1
- Registro, classes, coins, poderes, luta, duelo, trocas, loja, inventário,
  ranking, missões, canal do grupo, menu com foto/buttons, scrapers públicos.
