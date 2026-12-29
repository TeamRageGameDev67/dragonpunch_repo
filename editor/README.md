# DragonPunch — Editor de Personagens e Cenários

![DragonPunch](dragonpunch_fundo.jpg)

Nome batizado pelo igor em 2026-12-28: dragão vermelho de fundo com a logo
envolta numa bola de fogo. A arte é o fundo do editor (com transparência,
atrás dos painéis) e a tela de abertura do executável.

Editor estilo Fighter Factory, com o fluxo que você já conhece do **OpenBOR**,
gerando dados pro jogo de luta de Mega Drive (SGDK + HAMOOPIG).
Regra do projeto: **criar a partir de sprites existentes** (sheets), sem desenhar do zero.

## Como abrir

- **Windows (recomendado):** baixe `dragonpunch_windows.zip`, extraia a pasta
  inteira e abra **`DragonPunch.exe`**. Não precisa instalar nada.
  (É um app Electron: o zip é grande porque leva o navegador embutido.)
- **Sem baixar o exe:** abra `editor/index.html` em qualquer navegador.

O Yusuke atual já vem carregado como exemplo (31 frames, 12 animações) e o
cenário Raizen Stage com névoa.

## Personagem (fluxo OpenBOR)

1. **Importar sheet** — arraste o PNG. Fatie pela grade (célula ex.: 112×120),
   clique numa célula, ou arraste pra recortar um frame qualquer.
2. **Frames** — clique pra selecionar; **duplo clique** adiciona na animação selecionada.
3. **Animações nomeadas** — `idle`, `walk`, `attack1`, `duck`, `jump`,
   `freespecial`... cada uma com **delay por frame** (ticks a 60fps;
   delay 10 do OpenBOR ≈ 6 ticks) e o **número do estado HAMOOPIG** por baixo
   (100 idle, 101–106 golpes em pé, 200 agachado, 300 pulo, 410/420 walk,
   700+ especiais).
4. **Bbox / Attackbox / Offset** — arraste sobre o frame pra desenhar as caixas;
   no modo offset, clique onde ficam os pés.
5. **Paleta** — contagem automática com snap pra grade 9-bit do Mega Drive;
   avisa se passar de **15 cores** por lutador.
6. **Pré-visualização** — toca a animação com caixas e espelho (P2).

## Cenário

Importe a imagem, recorte **320×224** (tela fixa) ou **512×224** (com câmera),
arraste pra posicionar, veja com lutador de referência e **névoa** animada.
Contagem de cores avisa se passar de 15 (1 paleta) / 30 (2 paletas).

## Exportar

- **JSON do personagem** — backup completo, reimportável no editor.
- **Frames PNG** um a um e **tiras por animação** (canvas uniforme, offset alinhado,
  formato que o rescomp do SGDK espera).
- **Recursos SGDK** — linhas `SPRITE` pro `res/sprite.res` + arquivo `.h` com
  delays, offset, bbox e attackbox de cada frame.
- **Cenário** recortado em PNG + JSON.

### O que ainda falta pra ligar direto na ROM

O editor já exporta arte e dados no formato do projeto. O passo manual que
sobra: colocar as tiras em `yuyu_fight/res/sprite/<personagem>/`, colar as
linhas no `sprite.res` e ligar os estados na FSM (`player.c`) usando os
delays/caixas do `.h`. Próxima versão do editor pode gerar esse código pronto.

## Salvamento

Tudo salva automaticamente no app/navegador ao editar. Pra backup de verdade,
exporte o JSON e guarde junto do projeto.

## Novidades da v0.3 — personagem completo

- **Assistente de personagem completo:** checklist de 25 animações (idle, walk
  frente/trás, dash frente/trás, agachado, pulo, aterrissagem, socos/chutes,
  agachados, aéreos, defesa, pain, queda, levantar, vitória, especial e
  projétil) com status ok/faltando e progresso %. Clicar num item faltando
  cria a animação com o estado HAMOOPIG certo.
- **Frames simplificado:** fluxo óbvio importar → fatiar → arrastar o frame
  pra animação (arrastar-e-soltar de verdade, ou duplo clique, ou o botão
  "Adicionar frame à animação"). Ações avançadas ficam escondidas em
  expansível.
- **Ferramentas só com sprites existentes:** remover fundo por chroma ao
  importar, espelhar frame, compor frame colando pedaço de outro, recolor de
  paleta, criar/aplicar paleta P2 e ampliar 1,5× com limpeza
  (Scale3x + redução por maioria, método do projeto).
- **Propriedades do lutador:** vida, velocidade, força, nome/comando/botão do
  especial e "especial só no chão", salvos no projeto e exportados no `.h`.
- **Conferir personagem:** relatório de erros/avisos (animação faltando,
  canvas múltiplo de 8, frame cortado na borda, paleta > 15, delay inválido,
  bbox/attackbox faltando ou fora do canvas).
- **Projeto completo:** salvar/abrir JSON com propriedades, frames,
  animações e cenário. Exemplo Yusuke completo: 47 frames, 25 animações,
  checklist em 100%.

## Identidade visual DragonPunch

Identidade própria e reconhecível, profissional e familiar no fluxo (painéis
escuros, abas, área central — como quem cria já espera de um editor), mas sem
parecer cópia de outro editor:

- **Marca:** dragão vermelho de asas abertas + logo "DRAGONPUNCH" envolta
  numa bola de fogo (`dragonpunch_fundo.jpg`); ícone recortado da cabeça do
  dragão (`dragonpunch_icone.png`); splash de abertura com a arte cheia e o
  fundo do editor com a arte esmaecida atrás dos painéis.
- **Paleta:** noite roxa profunda (`#14101f`), painéis ameixa escuros,
  brasa/laranja (`#ff5722`), âmbar (`#ffb300`) para destaques e título em
  gradiente de fogo, violeta (`#7c4dff`) para ações primárias, azul para
  bbox e vermelho para attackbox.
- **Tipografia:** título em caixa alta espaçada com gradiente brasa;
  interface em Segoe UI/system-ui, títulos de painel pequenos em caixa alta
  com filete âmbar — hierarquia clara, sem poluir.
- **Linguagem:** português direto, termos do OpenBOR (idle, walk, delay,
  bbox, attackbox, offset) e ícones simples acompanhados de rótulo.

## Filosofia do DragonPunch

> "Eu quero que quem crie se sinta mais profissional sem deixar de se sentir
> livre pra criar." — igor

Na prática: acabamento profissional (interface consistente, checklist,
validação, manual) **sem travar quem cria** — nada de assistente rígido
passo-a-passo obrigatório, nada de punir experimento. Dá pra desfazer
(Ctrl+Z ou botão Desfazer), duplicar frame/animação, testar a animação na
hora na pré-visualização, compor e recolorir à vontade e só conferir o
personagem quando quiser. A ferramenta sugere o caminho completo; quem cria
escolhe o ritmo.

## Barra de menus (topo)

- **Arquivo:** novo projeto, abrir projeto, salvar projeto (Ctrl+S),
  carregar exemplo Yusuke.
- **Editar:** desfazer (Ctrl+Z), refazer (Ctrl+Y), duplicar frame/animação,
  espelhar frame, conferir personagem.
- **Visualizador de VDP:** prévia 320×224 de como fica no Mega Drive, com
  paletas (PAL0 cenário, PAL1 HUD/efeitos/névoa, PAL2 P1, PAL3 P2), tiles
  únicos do cenário, tiles do frame e VRAM estimada de 64 KB.
- **Exportar:** projeto JSON, frames PNG, tiras, recursos SGDK, cenário PNG
  e o manual em PDF.
- **Executar:** pré-visualizar animação, **luta jogável** (prévia com
  teclado contra o espelho com IA) e **exportar ROM pra testes** (projeto
  SGDK completo em .zip, pronto pra compilar com Docker/SGDK).
- **Temas:** Normal (vermelho/fogo), DragonBlue (azul escuro) e Yellow
  Dragon (amarelo e preto), com ✓ no ativo e escolha salva.

## Novidades da v0.4.2 — menu fixo, loop da prévia e walk corrigido

- **Menu superior fixo:** a barra de menus (Arquivo, Editar, Visualizador
  de VDP, Exportar, Executar, Temas) e as abas ficam grudadas no topo
  durante a rolagem — o cabeçalho do dragão rola e sai, o menu não some
  mais ao mover o slider. Conferido em 1366×768 e 1920×1080.
- **Loop da pré-visualização:** botão **🔁 Loop: ligado/desligado** ao lado
  do play — ligado repete a animação, desligado toca uma vez e para no
  último frame. A escolha fica salva entre aberturas.
- **Bug do walk estático corrigido:** andando na luta jogável, o estado
  walk era reiniciado a cada frame e o Yusuke deslizava preso no frame 1.
  Trocar pro estado em que já está virou no-op — na luta do editor e no
  código C gerado pra ROM. Todas as 25 animações do exemplo conferidas
  tocando frame a frame.

## Novidades da v0.4.1 — dock de frames compacto

- Feedback do igor no Windows ("esse quadradão embaixo ocupa muito espaço"):
  o dock inferior de frames encolheu de ~303px pra ~140px de altura
  (controles numa linha só, miniaturas menores, sem espaço vazio), devolvendo
  a tela pro assistente de personagem e pro frame selecionado.
- Alça na borda de cima do dock pra arrastar e redimensionar, botão
  recolher/expandir (▾/▴) — altura e recolhimento salvos entre aberturas.
- Checklist e lista de animações com rolagem própria e prévia do frame sem
  corte, conferido em 1366×768 e 1920×1080.

## Novidades da v0.4 — temas, luta jogável, ROM pra testes, música e efeitos

- **Temas (menu Temas no topo):** **Normal** (dragão vermelho/fogo, o de
  sempre), **DragonBlue** (azul escuro, dragão azul) e **Yellow Dragon**
  (amarelo e preto, dragão amarelo e cinza). A escolha fica salva
  (localStorage) e já abre aplicada, sem flash; fundo, ícone do cabeçalho,
  splash e janela do executável acompanham o tema. As artes azul/amarela são
  recolor da arte original (`recolor_temas.py`), nada desenhado novo.
- **Luta jogável (Executar → Luta jogável, F5):** prévia jogável de verdade
  antes de exportar — seu personagem contra o espelho com IA simples, no
  cenário atual, com névoa, câmera, barras de vida, defesa, pain/queda/K.O.
  e projétil do especial. Controles: setas andam/pulam/agacham (segurar pra
  trás defende, toque duplo dá dash), **A** soco fraco, **S** soco forte,
  **D** chute fraco, **F** chute forte, especial na meia-lua
  (↓↘→ + soco) ou tecla **G**, **R** reinicia. Os efeitos sonoros associados
  tocam na luta.
- **Exportar ROM pra testes (Executar/Exportar):** gera o **projeto SGDK
  completo** em .zip — código C com a FSM gerada das animações, delays, bbox/
  attackbox e propriedades; tiras quantizadas pra paleta do Mega Drive;
  cenário recortado; efeitos sonoros ligados no driver XGM; música e notas
  do tracker; `compilar.bat` + instruções. Honesto: o editor não compila o
  .bin sozinho — compilar exige SGDK (o caminho fácil é o Docker Desktop +
  `compilar.bat`, que gera `out/rom.bin` pra testar no RetroArch/BlastEm).
- **Aba Música:** importar wav/mp3/ogg, ouvir, marcar ponto de loop, ajustar
  volume, forma de onda com marcadores e exportar faixa + config. Vem com o
  **Tema do Torneio das Trevas (sombrio)** de exemplo (132 BPM, loop de
  65,45s). Inclui um **tracker leve FM/PSG** (32 passos, prévia WebAudio no
  espírito YM2612/SN76489, render WAV e exportação das notas JSON/.h).
  Honesto: música na ROM é via driver **XGM** (tracker), não mp3 — converter
  a faixa pra XGM (Furnace/DefleMask) é o próximo passo, documentado no
  pacote exportado.
- **Aba Efeitos Sonoros:** importar efeitos curtos ou criar por síntese
  (soco, chute, impacto, defesa, charge, especial, pulo, K.O. — já vêm 8 de
  exemplo), ouvir, ajustar volume e **associar a um estado** do personagem.
  Efeitos vão de verdade pra ROM: WAV em `res/sfx/` + linhas `WAV … XGM` e o
  código gerado toca cada um no seu estado.
