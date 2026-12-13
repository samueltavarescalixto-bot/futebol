# Dupla Play

[Jogar no navegador](https://samueltavarescalixto-bot.github.io/futebol/)

## Curva FC

Treino e duelos com cinco ataques por pessoa. Escolha faltas, pênaltis, cabeceios ou uma série mista. Ajuste força e curva, prepare o movimento e toque na faixa verde. No gol, toque diretamente onde pretende defender ou use um dos seis botões. A sala dá 45 segundos para iniciar e enviar a defesa.

## Nova Duel

Uma arena de tiro entre dois robôs. Mova pelo controle esquerdo. Segure o direito para disparar com mira automática ou arraste para mirar. Segure o escudo para bloquear dano. A armadura protege a vida quando o escudo está inativo. Troque de arma e compre melhorias entre rodadas. Quem vencer três rodadas ganha.

No computador, use WASD, mouse, espaço para disparar e Shift para ativar o escudo.

## Partidas online

Abra um dos jogos, crie uma sala e envie o convite. Abra o link em um segundo aparelho ou perfil de navegador e clique em Entrar. As salas expiram após uma hora sem atividade.

## Desenvolvimento

Use Node.js 24 ou superior. O comando de início serve os arquivos de `docs/` e as duas APIs locais, com SQLite.

```sh
npm ci
npm test
npm run build
npm start
```

Abra http://127.0.0.1:4180 em dois perfis de navegador para testar uma partida. O banco local fica em `dupla.sqlite`.

## Publicação

O GitHub Pages publica a pasta `docs/` da branch `main`. Após editar `game/` ou `assets/`, execute `npm run build` e inclua os arquivos gerados no commit. A versão pública usa o servidor de partidas em https://curva-fc-arena-3d.zekfifa.chatgpt.site. A variável `PUBLIC_API` permite escolher outro servidor no momento da compilação.

As rotas em `server/` são a versão portátil da lógica das salas. A hospedagem do servidor é separada do Pages. Alterações nas rotas e na simulação compartilhada também precisam ser publicadas no servidor para valer nas partidas online.

As licenças do Three.js e das fontes Barlow estão em `assets/`.

