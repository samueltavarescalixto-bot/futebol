# Dupla Play

[Jogar no navegador](https://samueltavarescalixto-bot.github.io/futebol/)

## [Atlas • Domínio dos Mares](https://samueltavarescalixto-bot.github.io/futebol/?jogo=atlas)

Escolha jogar online por convite, contra a IA ou com outra pessoa no mesmo aparelho. Cada turno tem quatro ações para recrutar soldados, conquistar regiões, fortalecer defesas e investir em quatro áreas de evolução. Minas e continentes completos aumentam a renda. Vença tomando a capital rival ou controlando 18 dos 30 territórios. Após 20 rodadas, vence quem controlar mais regiões. As salas expiram após 24 horas sem jogadas.

## Curva FC

Treino e duelos com cinco ataques por pessoa. Escolha faltas, pênaltis, cabeceios ou uma série mista. A linha laranja avisa quando a bola vai encontrar a barreira, a trave ou passar fora. Ajuste força e curva, prepare o movimento e toque na faixa verde. No gol, toque diretamente onde pretende defender ou use um dos seis botões. A sala dá 45 segundos para iniciar e enviar a defesa.

## Nova Duel

Duelo em primeira pessoa para dois jogadores ou contra a IA. O Distrito 09 e o Porto Cinza se alternam. Escolha uma das três classes virtuais, Assalto, Escopeta e Sniper. O escudo recarrega quando está inativo. Use os créditos entre rodadas para melhorar o equipamento. Vence quem conquistar três rodadas.

No celular, mova pelo controle esquerdo e arraste a tela para olhar ao redor. Há botões para mirar, atirar, recarregar e ativar o escudo. No computador, use WASD, mouse, R e Shift. Esc libera o mouse.

## Partidas online

Abra um dos jogos, crie uma sala e envie o convite. Abra o link em um segundo aparelho ou perfil de navegador e clique em Entrar. No Atlas, as salas expiram após 24 horas sem jogadas. Nos outros jogos, o prazo é de uma hora sem atividade.

## Desenvolvimento

Use Node.js 24 ou superior. O comando de início serve os arquivos de `docs/` e as três APIs locais, com SQLite.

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



## Texturas

Materiais da [Poly Haven](https://polyhaven.com/license), distribuídos sob CC0.

- [aerial_asphalt_01](https://polyhaven.com/a/aerial_asphalt_01)
- [concrete_wall_007](https://polyhaven.com/a/concrete_wall_007)
- [red_brick_03](https://polyhaven.com/a/red_brick_03)
- [rusty_metal_04](https://polyhaven.com/a/rusty_metal_04)
- [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks)


