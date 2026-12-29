# 🐉 DragonPunch

![DragonPunch](editor/dragonpunch_fundo.jpg)

**Editor de personagens, cenários, músicas e efeitos sonoros para jogos de luta
de Mega Drive** — um verdadeiro Fighter Factory para a
[HAMOOPIG](https://github.com/humbertodias/sgdk-hamoopig) (SGDK), com exportação
futura também para a Blaze Engine.

> *“Quem cria se sente mais profissional sem deixar de se sentir livre pra criar.”*
> — filosofia do DragonPunch, por igor

O DragonPunch nasceu de um sonho de infância: pôr as próprias ideias no
Mega Drive sem precisar dominar linguagem C. Ele fala a língua de quem vem do
**OpenBOR** — animações nomeadas, delay por frame, bbox, attackbox e offset —
e traduz tudo, por baixo, para os estados da engine.

**Gratuito, para a comunidade.** Facilitar primeiro para um, depois para todos:
um mundo novo nas homebrews.

## ✨ O que ele faz

- **Personagem completo** — checklist de 25 animações (idle, walk, dash,
  agachado, pulo, aterrissagem, socos/chutes fracos e fortes, aéreos, defesa,
  pain, queda, levantar, vitória, especial, projétil) com progresso e
  conferência automática.
- **Fatiador de sheets** — por grade, clique ou arraste, com remoção de fundo
  por chroma. Frames em dock compacto na parte de baixo, da esquerda pra direita,
  arrastáveis para reordenar, com alça pra redimensionar e botão de
  recolher (v0.4.1). Menu superior e abas fixos no topo durante a
  rolagem, loop ligável na pré-visualização e walk animando na luta
  jogável (v0.4.2).
- **Criar a partir de sprites existentes** — espelhar, compor frame de partes,
  recolor de paleta (P2), ampliar 1,5× com limpeza.
- **Cenários** — recorte 320×224 ou 512×224, lutador de referência, névoa em
  parallax e contagem de cores.
- **Música e efeitos sonoros** — importar, ouvir, loop, tracker leve FM/PSG e
  sons associados aos estados do lutador.
- **Visualizador de VDP** — paletas, tiles e VRAM estimada como o Mega Drive
  enxerga, antes de compilar.
- **Luta jogável dentro do editor** — visualize como está ficando antes de
  exportar, no teclado, com barras de vida e K.O.
- **Exportar ROM pra testes** — gera o projeto SGDK completo (código C das
  animações, tiras em 15 cores, cenário, efeitos). A compilação do `.bin`
  pede SGDK/Docker; o pacote exportado traz as instruções.
- **Temas** — Normal (dragão vermelho), **DragonBlue** e **Yellow Dragon**,
  com a escolha salva entre aberturas.
- **Manual em PDF** estilizado, explicando tudinho: [`MANUAL_DRAGONPUNCH.pdf`](MANUAL_DRAGONPUNCH.pdf).

## 📸 Screenshots

| Personagem | Cenário |
|---|---|
| ![Personagem](docs/screenshots/previa_personagem.png) | ![Cenário](docs/screenshots/previa_cenario.png) |

| Luta jogável | Visualizador de VDP |
|---|---|
| ![Luta jogável](docs/screenshots/previa_luta_jogavel.png) | ![VDP](docs/screenshots/previa_vdp.png) |

| Música | Efeitos sonoros |
|---|---|
| ![Música](docs/screenshots/previa_musica.png) | ![Efeitos](docs/screenshots/previa_efeitos.png) |

### Temas

![Tema Normal](docs/screenshots/previa_tema_normal.png)
![Tema DragonBlue](docs/screenshots/previa_tema_dragonblue.png)
![Tema Yellow Dragon](docs/screenshots/previa_tema_yellow.png)

## 🚀 Como usar

### Só abrir no navegador (sem instalar)

Abra [`editor/index.html`](editor/index.html) em qualquer navegador moderno.
O personagem e o cenário de exemplo já vêm carregados.

### Executável de PC (Windows)

O DragonPunch é um app [Electron](https://www.electronjs.org/). Com
[Node.js](https://nodejs.org/) instalado:

```bash
npm install
npm start          # abre o editor
npm run pack-win   # gera o executável Windows em dist/
```

### Aprender a criar

Leia o [**manual em PDF**](MANUAL_DRAGONPUNCH.pdf) — passo a passo de
personagem, cenário, música, efeitos, exportação e limites do Mega Drive.

## 🎮 Para quem é

Para quem sempre quis criar um jogo de luta no Mega Drive e travava no código.
Você traz a ideia e os sprites; o DragonPunch cuida dos estados, das paletas,
das caixas e da exportação. Profissional no acabamento, livre na criação.

## 🙏 Créditos

- **igor** ([@TeamRageGameDev67](https://github.com/TeamRageGameDev67)) —
  ideia, direção, nome DragonPunch e a visão de abrir a criação para todos.
- **Mimo** — parceiro de desenvolvimento.
- **Daniel Moura / GameDevBoss** — criador da HAMOOPI/HAMOOPIG e da Blaze
  Engine, deixadas gratuitas para a comunidade. Este editor existe por causa
  dessa generosidade.
- **Humberto Dias** — port SGDK da HAMOOPIG
  ([sgdk-hamoopig](https://github.com/humbertodias/sgdk-hamoopig)).
- **Grim** e **Davias** — rips das sheets usadas no exemplo.

## ⚠️ Sobre o exemplo embutido

O personagem e o cenário de exemplo usam sprites adaptados de
*Yu Yu Hakusho Final* (SNES), como **projeto de fã gratuito e não comercial**,
apenas para demonstrar o editor. Yu Yu Hakusho e seus personagens pertencem aos
seus respectivos detentores de direitos. Para o seu jogo, use sprites próprios
ou com permissão.

## 📄 Licença

O código do DragonPunch é distribuído sob a licença **MIT** — veja
[`LICENSE`](LICENSE). Use, modifique e compartilhe livremente, mantendo o
aviso de copyright. Os sprites do exemplo de fã **não** estão cobertos por
essa licença (veja o aviso acima).
