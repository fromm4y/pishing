# Caça ao Phishing 🎣

Jogo em dupla para a aula de malwares e ataques cibernéticos (BNCC **EF09CO04**), 9º ano.
Site estático (HTML + CSS + JS puro, sem build, sem backend, sem login), publicado na Vercel.

> Todas as marcas, pessoas, números e endereços são **fictícios**. Os domínios terminam em `.exemplo` e não existem na internet. Nenhum link do jogo é clicável.

## Como funciona

1. A dupla digita um nome (pode ser apelido) e escolhe o nível: 🟢 Fácil, 🟡 Médio ou 🔴 Difícil.
2. São sorteadas **10 mensagens do nível** (6 golpes + 4 seguras) de um banco com 36.
3. **Caça às pistas:** antes de responder, a dupla toca nas partes suspeitas (remetente, link, pressa, pedido de senha ou dinheiro...).
4. A dupla decide **Golpe** ou **Seguro** e vê o que achou (✔), o que faltou (👀) e o que marcou errado (✖), com a explicação.
5. No fim aparece uma **placa** com turma, dupla, nível, pontos e selo, a **revisão** das mensagens erradas e as **5 regras de ouro**.

| Ação | Pontos |
|---|---|
| Resposta certa (golpe/seguro) | +10 |
| Pista encontrada | +5 |
| Marcou algo que não é pista | −2 |

Cada rodada vale no mínimo 0. Os selos são calculados sobre o máximo possível da partida: 🏆 Mestres (90%+), 🥇 Ouro (75%+), 🥈 Prata (50%+) e 🥉 Bronze.

## Roteiro sugerido para a aula (≈ 40 min)

1. **(5 min) Abertura:** pergunte quem já recebeu "taxa de entrega" ou "troquei de número".
2. **(3 min) Configuração:** em cada PC, abra a **👩‍🏫 Área do(a) professor(a)** e digite o código da turma (ex.: `9B`). Ele fica salvo naquele navegador, então nas próximas duplas não precisa redigitar.
3. **(15 min) Rodada 1 no nível Fácil.** As duplas mostram ou fotografam a placa final para o placar.
4. **(10 min) Rodada 2 no nível Médio ou Difícil**, com o botão "Jogar de novo" ou "Trocar nível".
5. **(7 min) Fechamento:** leia as 5 regras de ouro com a turma e discuta as mensagens da revisão que mais derrubaram as duplas (o QR code da lanchonete e o "aur0ra" com zero costumam render boa conversa).

Dicas:
- Sem som por padrão. Se quiser, ligue em **Sons** na área do professor ou no botão 🔇 durante o jogo.
- Dá para desligar o **Modo caça às pistas** para uma versão rápida, só golpe/seguro.
- Funciona sem internet depois de carregado e roda bem em PC fraco: não usa fontes, imagens nem scripts externos.

## Privacidade (alunos menores de idade)

- **Nenhum dado sai do navegador.** A página tem uma Content-Security-Policy que bloqueia qualquer envio (`connect-src 'none'`).
- O **nome da dupla** fica só na memória e some ao recarregar ou fechar a página.
- Só o **código da turma** é salvo (no `localStorage` daquele computador).

## Editar ou criar mensagens

O banco fica em [`js/mensagens.js`](js/mensagens.js). Para marcar uma pista, escreva `[[trecho|tipo]]` dentro do texto:

```js
corpo: 'Sua encomenda está RETIDA. [[Pague a taxa de R$ 2,49|dinheiro]]: [[entregasja-taxa.exemplo/pagar|link]]'
```

Tipos de pista: `remetente`, `link`, `urgencia`, `dados`, `dinheiro`, `oferta`, `contato` e `anexo`.
Use `[[endereço|linkok]]` para um link legítimo, que aparece azul mas não é pista.
Mensagens seguras não têm pistas. Cada nível precisa de pelo menos 6 golpes e 4 seguras.

Depois de editar, rode o validador. Ele confere a resposta, as pistas, o equilíbrio dos níveis, os domínios fictícios e uma lista de marcas reais proibidas:

```bash
node tests/validar-mensagens.js
```

## Testes automáticos

Precisa de Node.js e do Playwright com Chromium.

```bash
node tests/validar-mensagens.js
```

```bash
node tests/partida.test.js
```

O segundo joga partidas completas nos 3 níveis, em 1366×768 e 390×844, com caça às pistas. Ele confere:
- pontos, revelação das pistas, placa e revisão
- teclado e contraste AA
- ausência de links e de requisições externas
- que o nome da dupla não fica salvo
- movimento reduzido

Os prints ficam em `tests/screenshots/`. Para repetir um sorteio, abra o jogo com `?seed=123` na URL.

## Estrutura

```
index.html          telas (início, jogo, final)
css/estilo.css      visual, canais, foco, animações
js/mensagens.js     banco de 36 mensagens + tipos de pista
js/canais.js        desenha SMS, chat, e-mail, DM, navegador e QR
js/efeitos.js       sons (Web Audio, desligados por padrão) e animações
js/jogo.js          sorteio, caça às pistas, pontuação, revisão e placa
tests/              validador do banco e teste Playwright (fora do deploy)
```
