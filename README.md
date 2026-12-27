# 🟣 SD RPG — Bot de Grupo de RPG para WhatsApp

Bot completo de RPG em grupo: menus com botões/lista, registro de personagem, coins, poderes, lutas, duelos, trocas, loja, missões e ranking. Código próprio em Node.js (ESM) sobre a Baileys oficial — sem crash, sem spam, sem fake.

> ⚠️ Baileys é conexão não oficial do WhatsApp. Use número secundário e só em grupos onde o bot é bem-vindo. Nenhum "anti-ban" garante nada.

## Instalação

Requer Node.js 18+.

```bash
git clone https://github.com/sdcc137/bot-rpg-sd.git
cd bot-rpg-sd
npm install
```

## Parear e ligar

Opção 1 — QR code (escaneia com o WhatsApp do número do bot):

```bash
npm start
```

Opção 2 — código de pareamento (recomendado), trocando pelos seus números com DDI+DDD, só dígitos:

```bash
NUMERO_BOT=5585900000000 DONO=5585900000000 npm start
```

O terminal mostra o código; no celular: WhatsApp → Aparelhos conectados → Conectar com número de telefone → digite o código.

- `NUMERO_BOT` = número que vai ser o bot
- `DONO` = seu número (libera comandos de dono)
- A sessão fica em `auth/` — **nunca compartilhe nem publique** (apagar = parear de novo)
- Foto de menu opcional: coloque um `assets/menu-rpg.png`; sem ela, o bot usa texto

## Comandos principais

| Comando | O que faz |
|---|---|
| `/menu` | Menu principal com lista e botões |
| `/registrar Nome classe` | Cria personagem (guerreiro/mago/arqueiro/assassino/clerigo) |
| `/perfil` | Status: HP, nível, coins, poder |
| `/saldo` | Seus coins |
| `/daily` | Coins grátis 1×/dia |
| `/duelo numero [aposta]` | Convida para duelo; o outro aceita |
| `/loja` | Loja de itens |
| `/ranking` | Ranking do grupo |

A lista completa está no `/menu` do próprio bot. Utilidades extras usam só APIs públicas sem chave (clima, cotação, CEP, foto de licença livre).

## Segurança

- Rate limit por usuário e logs sanitizados (sem número completo, código ou token)
- Papéis dono/admin/jogador; comandos de dono só para o `DONO`
- Nunca peça nem compartilhe senha, código de verificação ou a pasta `auth/`

## Testes

```bash
npm test
```

## Licença

[MIT](LICENSE) © Emanuel (SD Leggions)
