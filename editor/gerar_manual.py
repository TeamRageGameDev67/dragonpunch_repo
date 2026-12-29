#!/usr/bin/env python3
# Gera MANUAL_DRAGONPUNCH.pdf — manual estilizado do editor DragonPunch.
# Exemplos visuais: sprites do Yu Yu Hakusho Final ja adaptados no projeto.
import os
from PIL import Image, ImageDraw
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph,
                                Spacer, Image as RLImage, PageBreak, Table,
                                TableStyle, KeepTogether, HRFlowable)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

BASE = os.path.expanduser("~/workspace/yuyu_megadrive")
ED = os.path.join(BASE, "editor")
AMP = os.path.join(BASE, "arte/snes_ampliado")
CEN = os.path.join(BASE, "arte/cenarios_adaptados")
TMP = "/tmp/dp_manual"
os.makedirs(TMP, exist_ok=True)

# ---------- fontes ----------
for name, path in [("Noto", "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"),
                   ("NotoB", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"),
                   ("NotoI", "/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf")]:
    if os.path.exists(path):
        pdfmetrics.registerFont(TTFont(name, path))
pdfmetrics.registerFontFamily("Noto", normal="Noto", bold="NotoB", italic="NotoI")

BG = HexColor("#140a10"); PANEL = HexColor("#241019"); RED = HexColor("#e33b2e")
ORANGE = HexColor("#ff8a2a"); GOLD = HexColor("#ffc44d"); TXT = HexColor("#f3e9e2")
MUT = HexColor("#c9a9a0"); LINE = HexColor("#7a2430")

# ---------- assets compostos ----------
def strip(files, out, scale=2, gap=6, bg=(24, 12, 18, 255)):
    ims = [Image.open(f).convert("RGBA") for f in files]
    h = max(i.height for i in ims); w = sum(i.width for i in ims) + gap * (len(ims) + 1)
    c = Image.new("RGBA", (w, h + gap * 2), bg)
    x = gap
    for i in ims:
        c.alpha_composite(i, (x, gap + h - i.height)); x += i.width + gap
    c = c.resize((c.width * scale, c.height * scale), Image.NEAREST)
    p = os.path.join(TMP, out); c.convert("RGB").save(p); return p

def boxes_example():
    im = Image.open(os.path.join(AMP, "yusuke_soco_forte_03.png")).convert("RGBA")
    c = Image.new("RGBA", (im.width + 16, im.height + 16), (24, 12, 18, 255))
    c.alpha_composite(im, (8, 8)); d = ImageDraw.Draw(c)
    d.rectangle([38, 34, 82, 122], outline=(80, 200, 255, 255), width=2)   # bbox
    d.rectangle([76, 44, 112, 66], outline=(255, 70, 60, 255), width=2)    # attackbox
    d.ellipse([60, 118, 68, 126], outline=(255, 210, 80, 255), width=2)    # offset
    c = c.resize((c.width * 3, c.height * 3), Image.NEAREST)
    p = os.path.join(TMP, "caixas.png"); c.convert("RGB").save(p); return p

A = {
 "idle": strip([f"{AMP}/yusuke_idle_0{i}.png" for i in (1, 2, 3)], "idle.png"),
 "walk": strip([f"{AMP}/yusuke_walk_0{i}.png" for i in (1, 2, 3, 4)], "walk.png"),
 "golpes": strip([f"{AMP}/yusuke_soco_forte_03.png", f"{AMP}/yusuke_chute_forte_03.png",
                  f"{AMP}/yusuke_agachado_chute_v5.png", f"{AMP}/yusuke_rasteira.png"], "golpes.png"),
 "reigun": strip([f"{AMP}/yusuke_reigun_charge_02.png", f"{AMP}/yusuke_reigun_02.png",
                  f"{AMP}/yusuke_reigun_proj_01.png", f"{AMP}/yusuke_reigun_impacto_01.png"], "reigun.png"),
 "caixas": boxes_example(),
 "prev_p": os.path.join(ED, "previa_personagem.png"),
 "tema_normal": os.path.join(ED, "previa_tema_normal.png"),
 "tema_blue": os.path.join(ED, "previa_tema_dragonblue.png"),
 "tema_yellow": os.path.join(ED, "previa_tema_yellow.png"),
 "luta": os.path.join(ED, "previa_luta_jogavel.png"),
 "musica": os.path.join(ED, "previa_musica.png"),
 "efeitos": os.path.join(ED, "previa_efeitos.png"),
 "prev_c": os.path.join(ED, "previa_cenario.png"),
 "raizen": os.path.join(CEN, "mockup_raizen_yusuke_ampliado_x2.png"),
 "nevoa": os.path.join(CEN, "nevoa/raizen_nevoa_frame_x2.png"),
 "shigure": os.path.join(CEN, "cenario_shigure_x2.png"),
 "capa": os.path.join(ED, "dragonpunch_fundo.jpg"),
 "icone": os.path.join(ED, "dragonpunch_icone.png"),
}

def img(path, width_mm):
    with Image.open(path) as i:
        r = i.height / i.width
    return RLImage(path, width=width_mm * mm, height=width_mm * r * mm)

# ---------- estilos ----------
S = {
 "h1": ParagraphStyle("h1", fontName="NotoB", fontSize=21, leading=25, textColor=GOLD, spaceAfter=4*mm),
 "h2": ParagraphStyle("h2", fontName="NotoB", fontSize=14.5, leading=18, textColor=ORANGE, spaceBefore=6*mm, spaceAfter=2.5*mm),
 "h3": ParagraphStyle("h3", fontName="NotoB", fontSize=11.5, leading=15, textColor=HexColor("#ffb59a"), spaceBefore=4*mm, spaceAfter=2*mm),
 "p": ParagraphStyle("p", fontName="Noto", fontSize=10.3, leading=15, textColor=TXT, spaceAfter=2.6*mm),
 "li": ParagraphStyle("li", parent=ParagraphStyle("x", fontName="Noto", fontSize=10.3, leading=15, textColor=TXT),
                      leftIndent=7*mm, bulletIndent=2*mm, spaceAfter=1.8*mm),
 "cap": ParagraphStyle("cap", fontName="NotoI", fontSize=8.8, leading=12, textColor=MUT, alignment=TA_CENTER, spaceBefore=1.5*mm, spaceAfter=4*mm),
 "cell": ParagraphStyle("cell", fontName="Noto", fontSize=9.3, leading=13, textColor=TXT),
 "cellb": ParagraphStyle("cellb", fontName="NotoB", fontSize=9.3, leading=13, textColor=GOLD),
 "title": ParagraphStyle("title", fontName="NotoB", fontSize=34, leading=38, textColor=white, alignment=TA_CENTER),
 "sub": ParagraphStyle("sub", fontName="Noto", fontSize=14, leading=19, textColor=HexColor("#ffd9c4"), alignment=TA_CENTER),
}
def P(t, s="p"): return Paragraph(t, S[s])
def LI(t): return Paragraph(t, S["li"], bulletText="▸")
def CAP(t): return Paragraph(t, S["cap"])
def NOTE(t):
    tb = Table([[Paragraph("🔥 <b>Dica do dragão:</b> " + t, S["cell"])]], colWidths=[170*mm])
    tb.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,-1), PANEL),
        ("BOX", (0,0), (-1,-1), 0.8, RED), ("LEFTPADDING", (0,0), (-1,-1), 4*mm),
        ("RIGHTPADDING", (0,0), (-1,-1), 4*mm), ("TOPPADDING", (0,0), (-1,-1), 3*mm),
        ("BOTTOMPADDING", (0,0), (-1,-1), 3*mm), ("ROUNDEDCORNERS", [3,3,3,3])]))
    return [Spacer(1, 2*mm), tb, Spacer(1, 3*mm)]
def TBL(rows, widths):
    data = [[Paragraph(c, S["cellb"] if r == 0 else S["cell"]) for c in row] for r, row in enumerate(rows)]
    tb = Table(data, colWidths=[w*mm for w in widths], repeatRows=1)
    tb.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,0), HexColor("#3d1220")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [HexColor("#1d0e16"), HexColor("#27131d")]),
        ("GRID", (0,0), (-1,-1), 0.4, LINE), ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
        ("LEFTPADDING", (0,0), (-1,-1), 3*mm), ("RIGHTPADDING", (0,0), (-1,-1), 3*mm),
        ("TOPPADDING", (0,0), (-1,-1), 2*mm), ("BOTTOMPADDING", (0,0), (-1,-1), 2*mm)]))
    return [tb, Spacer(1, 3*mm)]

# ---------- paginas ----------
def deco(canv, doc):
    canv.saveState(); w, h = A4
    canv.setFillColor(BG); canv.rect(0, 0, w, h, stroke=0, fill=1)
    canv.setStrokeColor(RED); canv.setLineWidth(1.2); canv.line(14*mm, h-13*mm, w-14*mm, h-13*mm)
    canv.setFont("NotoB", 8); canv.setFillColor(ORANGE)
    canv.drawString(14*mm, h-11*mm, "DRAGONPUNCH — MANUAL DO EDITOR")
    canv.setFont("Noto", 8); canv.setFillColor(MUT)
    canv.drawRightString(w-14*mm, 11*mm, f"página {doc.page}")
    canv.drawString(14*mm, 11*mm, "HAMOOPIG + Blaze Engine • Mega Drive")
    canv.restoreState()

def cover(canv, doc):
    canv.saveState(); w, h = A4
    canv.setFillColor(HexColor("#0d0508")); canv.rect(0, 0, w, h, stroke=0, fill=1)
    with Image.open(A["capa"]) as im:
        ih = w * im.height / im.width
    canv.drawImage(A["capa"], 0, h - ih, w, ih)
    canv.setStrokeColor(RED); canv.setLineWidth(1.4)
    canv.line(0, h - ih, w, h - ih)
    canv.restoreState()

doc = BaseDocTemplate(os.path.join(ED, "MANUAL_DRAGONPUNCH.pdf"), pagesize=A4,
    leftMargin=14*mm, rightMargin=14*mm, topMargin=18*mm, bottomMargin=16*mm,
    title="DragonPunch — Manual do Editor", author="DragonPunch")
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
cover_frame = Frame(14*mm, 38*mm, doc.width, 88*mm, id="cover")
doc.addPageTemplates([PageTemplate(id="Capa", frames=[cover_frame], onPage=cover),
                      PageTemplate(id="Pagina", frames=[frame], onPage=deco)])

from reportlab.platypus import NextPageTemplate
story = []
# CAPA
story += [P("MANUAL DO EDITOR — v0.4", "sub"), Spacer(1, 3*mm),
          P("Crie personagens e cenários para jogos de luta e beat 'em up de Mega Drive — "
            "sem precisar programar em C.", "sub"), Spacer(1, 3*mm),
          P("HAMOOPIG • Blaze Engine • fluxo familiar a quem vem do OpenBOR", "sub"),
          NextPageTemplate("Pagina"), PageBreak()]

# 1
story += [P("1. O que é o DragonPunch", "h1"),
 P("O <b>DragonPunch</b> é um editor visual de <b>personagens e cenários</b> para as engines "
   "<b>HAMOOPIG</b> (jogo de luta) e <b>Blaze Engine</b> (beat 'em up), do mesmo criador, "
   "rodando sobre o <b>SGDK</b> no Mega Drive. Ele nasceu de uma ideia simples: facilitar "
   "primeiro para quem cria o jogo e depois para todo mundo — abrindo espaço para mais pessoas "
   "criarem projetos homebrew sem esbarrar na linguagem C."),
 P("Se você vem do <b>OpenBOR</b>, já está em casa: animações nomeadas (<i>idle</i>, <i>walk</i>, "
   "<i>attack1</i>, <i>duck</i>, <i>freespecial</i>), <b>delay</b> por frame, <b>bbox</b>, "
   "<b>attackbox</b> e <b>offset</b> nos pés. Por baixo, o editor traduz tudo para os estados "
   "numerados da HAMOOPIG e para os recursos que o SGDK entende."),
 P("A regra de ouro do projeto: <b>criar a partir de sprites existentes</b> — sheets que você "
   "já tem, editando e combinando frames — mantendo a coesão visual do seu jogo. Neste manual, "
   "todos os exemplos usam o Yusuke e os cenários do <i>Yu Yu Hakusho Final</i> (SNES) já "
   "adaptados para o Mega Drive, do nosso projeto de fã não comercial."),
 img(A["idle"], 120), CAP("Yusuke em idle — o personagem de exemplo que já vem carregado no editor."),
 P("O que você consegue fazer", "h2")]
for t in ["<b>Personagens completos:</b> assistente com checklist de 25 animações e progresso, propriedades do lutador (vida, velocidade, força, comando do especial), importar sheet com remoção de fundo por chroma, fatiar frames, montar animações com delay, bbox/attackbox, offset, paleta de 15 cores com recolor e paleta P2, espelhar, compor frames de pedaços e ampliar 1,5× com limpeza — tudo a partir de sprites existentes.",
          "<b>Conferência automática:</b> botão <i>Conferir personagem</i> com relatório de erros e avisos (animação faltando, canvas, caixas fora, delay, paleta) antes de exportar.",
          "<b>Cenários:</b> importar imagem, recortar para 320×224 ou 512×224, posicionar com lutador de referência, ligar a névoa animada e conferir as cores.",
          "<b>Exportar:</b> JSON reimportável, frames PNG, tiras por animação no formato do rescomp, recursos SGDK (<i>.res</i> + <i>.h</i>) e cenário recortado."]:
    story.append(LI(t))
story += NOTE("O DragonPunch já abre com o Yusuke completo (47 frames, 25 animações, checklist em 100%) e o cenário Raizen Stage com névoa carregados. Mexa neles sem medo: é o melhor jeito de aprender.")

# 2
story += [P("2. Instalação e abertura", "h1"),
 P("No Windows (recomendado)", "h2"),
 P("Baixe <b>dragonpunch_windows.zip</b> — este manual vai dentro dele —, <b>extraia a pasta "
   "inteira</b> e abra <b>DragonPunch.exe</b>. Não precisa instalar nada: é um aplicativo "
   "Electron, e o zip é grande porque leva o navegador embutido. Ao abrir, a arte do dragão "
   "aparece por alguns segundos na tela de abertura e depois o editor surge, com a mesma arte "
   "esmaecida atrás dos painéis."),
 P("Sem o executável", "h2"),
 P("Também dá para abrir <b>editor/index.html</b> em qualquer navegador moderno. A interface e "
   "as funções são as mesmas; o executável só empacota tudo num programa de PC."),
 P("Salvamento automático", "h2"),
 P("Tudo o que você edita <b>salva automaticamente</b> no app/navegador. Mesmo assim, exporte "
   "o <b>JSON</b> do personagem e do cenário de tempos em tempos: ele é o backup de verdade, "
   "reimportável a qualquer momento."),
 P("Visão geral da interface", "h2"),
 P("A interface lembra a dos editores de jogos que você já conhece: painéis laterais escuros, "
   "área central de trabalho e duas abas no topo — <b>Personagem</b> e <b>Cenário</b>. "
   "Na aba de personagem: à esquerda a sheet, no centro o assistente e as animações, à direita "
   "o frame atual com as caixas; embaixo fica o dock compacto de frames, em ordem da esquerda "
   "pra direita — arraste a alça na borda de cima dele pra redimensionar, ou recolha com o botão "
   "▾ quando quiser mais espaço pro centro. A altura e o recolhimento ficam salvos."),
 img(A["prev_p"], 182), CAP("Aba Personagem: Yusuke carregado, bbox desenhada e paleta conferindo 15 cores."),
 img(A["prev_c"], 182), CAP("Aba Cenário: Raizen Stage com lutador de referência, espelho e névoa.")]

# 3 personagem
story += [PageBreak(), P("3. Criando um personagem — passo a passo", "h1"),
 P("Passo 1 — Importar a sheet", "h2"),
 P("Arraste o PNG da sheet para dentro do editor (ou use o botão de importar). A sheet pode "
   "ser de um jogo de SNES/arcade que você esteja adaptando, ou arte sua já recortada. Fundo "
   "transparente é o ideal; se vier com cor sólida de fundo, recorte antes no seu editor de "
   "imagem favorito."),
 P("Passo 2 — Fatiar os frames", "h2")]
for t in ["<b>Grade:</b> informe a largura e a altura da célula (no Yusuke ampliado, 112×120) e o editor fatia a sheet inteira de uma vez.",
          "<b>Clique:</b> clique numa célula para recortar só aquele frame.",
          "<b>Arraste:</b> desenhe um retângulo sobre a sheet para recortar um frame de tamanho livre — útil para golpes com braço ou perna estendidos."]:
    story.append(LI(t))
story += [P("Os frames fatiados aparecem na lista. Clique para selecionar e ver ampliado; "
            "<b>duplo clique</b> adiciona o frame na animação selecionada."),
 img(A["walk"], 150), CAP("Walk do Yusuke: 4 frames fatiados da sheet, ampliados 1,5× com limpeza."),
 P("Passo 3 — Montar as animações nomeadas", "h2"),
 P("Crie ou selecione uma animação na lista — os nomes seguem o costume do OpenBOR — e vá "
   "adicionando frames com duplo clique. Reordene arrastando e remova os que sobrarem. "
   "Cada animação carrega, por baixo, o <b>número do estado HAMOOPIG</b> correspondente:")]
story += TBL([["Animação (OpenBOR)", "Estado HAMOOPIG", "Uso"],
 ["idle", "100", "Guarda parada, pés ancorados"],
 ["attack1…attack6", "101–106", "Socos e chutes em pé (fraco/forte, perto/longe)"],
 ["duck", "200", "Agachado (201–206: golpes agachados e rasteira)"],
 ["jump", "300", "Pulo (301–326: golpes aéreos)"],
 ["walk", "410 / 420", "Andar para frente / para trás"],
 ["freespecial", "700+", "Especial — no Yusuke, o Rei Gun (só no chão!)"]],
 [52, 38, 80])
story += [P("Passo 4 — Delay: o ritmo de cada frame", "h2"),
 P("Selecione um frame da animação e ajuste o <b>delay</b>: quantos <i>ticks</i> ele fica na "
   "tela, a 60 por segundo. É aqui que o golpe ganha peso — antecipação um pouco mais lenta, "
   "disparo rápido e <b>impacto segurado</b> antes de voltar. Referência rápida para quem vem "
   "do OpenBOR: <b>delay 10 de lá ≈ 6 ticks aqui</b>."),
 P("Exemplo — chute forte do Yusuke: joelho sobe, perna vertical, perna lateral estendida "
   "<b>segurada por 14 ticks</b> e só então a recuperação. Sem o hold, o golpe parece leve; "
   "com ele, parece que doeu."),
 img(A["golpes"], 165), CAP("Soco forte, chute forte, chute agachado e rasteira — todos com impacto segurado."),
 P("Passo 5 — Bbox, attackbox e offset", "h2")]
for t in ["<b>Bbox (azul):</b> a caixa do corpo — onde o personagem pode ser atingido. Arraste sobre o frame para desenhar.",
          "<b>Attackbox (vermelha):</b> onde o golpe acerta — no punho, no pé, na ponta da arma. Só nos frames ativos do golpe.",
          "<b>Offset (amarelo):</b> o ponto dos pés, que ancora o sprite no chão. No modo offset, clique onde ficam os pés. Mantenha o mesmo offset em todos os frames da animação para o personagem não deslizar."]:
    story.append(LI(t))
story += [img(A["caixas"], 82),
 CAP("Soco forte com bbox (azul), attackbox no punho (vermelha) e offset nos pés (amarelo)."),
 P("Passo 6 — Paleta: 15 cores por lutador", "h2"),
 P("O Mega Drive tem 4 paletas de 16 cores: cenário, HUD/efeitos, jogador 1 e jogador 2. "
   "Como um índice é o transparente, <b>cada lutador tem 15 cores úteis</b>. O editor conta as "
   "cores do personagem, faz o <i>snap</i> para a grade de 9 bits do console e <b>avisa se "
   "passar de 15</b>. A paleta alternativa do jogador 2 (mirror match) sai de graça: é só "
   "trocar a linha de paleta — o Yusuke de roupa azul/verde do nosso versus nasceu assim.")]
story += NOTE("Boa notícia para quem adapta do SNES: o sprite do Yusuke do Yu Yu Final já tinha exatamente 15 cores. Muita sheet 16-bit já nasce quase pronta para o Mega Drive.")
story += [P("Passo 7 — Pré-visualizar", "h2"),
 P("Aperte o play e veja a animação rodando com as caixas desenhadas e o <b>espelho do P2</b> "
   "ao lado. O botão <b>Loop</b>, junto do play, liga e desliga a repetição: ligado, a "
   "animação repete sem parar; desligado, toca uma vez e para no último frame — ótimo "
   "pra conferir golpe com impacto segurado. "
   "Confira: os pés ficam ancorados? A troca de pernas no walk lê na silhueta? O "
   "impacto está segurado? Se algo parecer travado, quase sempre é delay ou frame repetido — "
   "não economize frames onde o movimento pede."),
 img(A["reigun"], 165), CAP("Rei Gun completo: charge na mão, disparo, projétil e impacto — tudo da sheet."),
 P("Passo 8 — Exportar o personagem", "h2")]
for t in ["<b>JSON:</b> backup completo do personagem, reimportável no DragonPunch. Guarde junto do projeto.",
          "<b>Frames PNG:</b> um arquivo por frame, para conferir ou retocar fora.",
          "<b>Tiras por animação:</b> canvas uniforme com offset alinhado — o formato que o rescomp do SGDK espera.",
          "<b>Recursos SGDK:</b> linhas <i>SPRITE</i> para o <i>res/sprite.res</i> e um arquivo <i>.h</i> com delays, offset, bbox e attackbox de cada frame."]:
    story.append(LI(t))


# 3.5 v0.3 personagem completo
story += [P("3.5. Personagem completo (novidades da v0.3)", "h1"),
 P("Assistente e checklist", "h2"),
 P("O cartão <b>Assistente de personagem completo</b> lista as <b>25 animações</b> que um lutador "
   "precisa — idle, walk pra frente e pra trás, dash frente/trás, agachado, pulo, aterrissagem, "
   "soco e chute fraco/forte, golpes agachados e aéreos, rasteira, defesa em pé e agachada, "
   "pain, queda, levantar, vitória, especial e projétil — cada uma com status <b>ok/faltando</b> "
   "e a <b>barra de progresso em %</b>. Clicar num item faltando cria a animação vazia já com o "
   "estado HAMOOPIG certo; clicar num item ok seleciona e mostra a animação. O Yusuke de exemplo "
   "já vem em <b>100% (25/25)</b>."),
 P("Propriedades do lutador", "h2"),
 P("Defina <b>vida, velocidade e força</b>, o <b>nome do especial</b> e o <b>comando</b> dele "
   "(meia-lua pra frente/trás, shoryuken, charge, dois botões + botão de soco/chute), inclusive "
   "se o especial é <b>só no chão</b> — como o Rei Gun. Tudo fica salvo no projeto e sai nos "
   "dados <i>.h</i> exportados."),
 P("Ferramentas a partir de sprites existentes", "h2")]
for t in ["<b>Remover fundo por chroma:</b> ao importar a sheet, a cor sólida do fundo (magenta, verde...) vira transparência, com cor e tolerância ajustáveis.",
          "<b>Espelhar frame:</b> cria a versão virada do frame, com offset e caixas espelhados junto.",
          "<b>Compor frame:</b> recorte um pedaço de qualquer frame arrastando sobre ele e cole sobre outro frame — tronco de um, perna de outro, charge na mão. Nasce um frame novo composto, sem desenhar nada do zero.",
          "<b>Recolor e paleta P2:</b> clique numa cor da paleta e troque no frame ou em todos; o botão de paleta P2 gira o matiz das cores e cria a versão mirror match do lutador.",
          "<b>Ampliar 1,5× limpo:</b> o método do projeto (Scale3x + redução por maioria) dentro do editor — sheet em escala SNES vira tamanho de versus Mega Drive, sem borrão e preservando a paleta."]:
    story.append(LI(t))
story += [P("Conferir personagem e salvar o projeto", "h2"),
 P("Antes de exportar, aperte <b>Conferir personagem</b>: o relatório aponta animações faltando, "
   "frame fora do canvas ou encostando na borda, canvas que não é múltiplo de 8, paleta acima de "
   "15 cores, animação sem delay válido e bbox/attackbox faltando ou fora do frame. "
   "O botão <b>Salvar projeto completo</b> guarda propriedades, frames, animações e cenário num "
   "JSON só, que você abre de volta em <i>Importar</i> e continua editando de onde parou.")]


# 3.6 v0.4 temas, luta jogavel, ROM, musica e efeitos
story += [PageBreak(), P("3.6. Novidades da v0.4 — temas, luta jogável, ROM, música e efeitos", "h1"),
 P("Temas: o dragão do seu jeito", "h2"),
 P("No menu <b>Temas</b> (topo, ao lado de Executar) você escolhe a cara do editor: "
   "<b>Normal</b> (dragão vermelho e fogo, o clássico), <b>DragonBlue</b> (azul escuro, "
   "dragão azul) e <b>Yellow Dragon</b> (amarelo e preto, dragão amarelo e cinza). "
   "O ✓ marca o tema ativo, a escolha <b>fica salva</b> e o editor já abre nela — fundo, "
   "ícone, tela de abertura e janela acompanham. As artes azul e amarela são recolor da "
   "arte original do dragão, sem desenhar nada novo."),
 img(A["tema_blue"], 150), CAP("Tema DragonBlue: azul escuro, dragão azul, mesma tela de personagem."),
 img(A["tema_yellow"], 150), CAP("Tema Yellow Dragon: amarelo e preto, contraste forte, dragão amarelo e cinza."),
 P("Luta jogável: visualize antes de exportar", "h2"),
 P("Em <b>Executar → Luta jogável</b> (ou <b>F5</b>) o seu personagem entra no cenário "
   "atual contra o espelho dele com IA simples — névoa, câmera, barras de vida, defesa, "
   "pain, queda, K.O. e o projétil do especial, com os efeitos sonoros associados tocando. "
   "É o teste rápido de delay, caixas e peso dos golpes sem sair do editor."),
 img(A["luta"], 160), CAP("Luta jogável: Yusuke contra o espelho azul no Raizen Stage, com névoa."),
]
story += TBL([["Tecla", "Ação"],
 ["← →", "Andar (segurar pra trás defende; toque duplo dá dash)"],
 ["↑ / ↓", "Pular / agachar"],
 ["A / S", "Soco fraco / soco forte"],
 ["D / F", "Chute fraco / chute forte (agachado: rasteira)"],
 ["↓↘→ + soco, ou G", "Especial (meia-lua ou tecla dedicada)"],
 ["R", "Reiniciar a luta"]], [42, 128])
story += [P("Exportar ROM pra testes", "h2"),
 P("Em <b>Executar → Exportar ROM pra testes</b> o DragonPunch gera um <b>projeto SGDK "
   "completo</b> em .zip: código C com a <b>FSM gerada</b> das suas animações, delays, "
   "bbox/attackbox e propriedades do lutador; tiras quantizadas pra paleta do Mega Drive; "
   "cenário recortado; efeitos sonoros ligados no driver XGM; música e notas do tracker; "
   "e o <i>compilar.bat</i> com instruções. No Windows: instale o <b>Docker Desktop</b> "
   "(grátis), extraia o zip, rode o <i>compilar.bat</i> e a ROM sai em <i>out/rom.bin</i> "
   "pra testar no RetroArch/BlastEm — controles iguais aos da luta jogável, no joypad "
   "(A soco fraco, B chute fraco, C soco forte, X chute forte, especial na meia-lua ou Z)."),
 P("Sendo honesto: o editor <b>não compila o .bin sozinho</b> — compilar exige o SGDK, e o "
   "Docker é o caminho sem instalar toolchain na mão. O pacote já sai pronto pra compilar; "
   "o que ele não faz é fingir que compilou."),
 P("Música e efeitos sonoros", "h2"),
 P("A aba <b>Música</b> importa wav/mp3/ogg, mostra a forma de onda, marca o <b>ponto de "
   "loop</b>, ajusta o volume e exporta faixa + config. Já vem com o <b>Tema do Torneio "
   "das Trevas (sombrio)</b> de exemplo, 132 BPM com loop limpo. Do lado, um <b>tracker "
   "leve FM/PSG</b> de 32 passos compõe no espírito do YM2612/SN76489 com prévia no "
   "navegador, render em WAV e exportação das notas (JSON/.h)."),
 img(A["musica"], 170), CAP("Aba Música: tema sombrio com loop marcado e tracker FM/PSG ao lado."),
 P("A aba <b>Efeitos Sonoros</b> importa efeitos curtos ou cria por <b>síntese</b> — soco, "
   "chute, impacto, defesa, charge, especial, pulo e K.O. já vêm de exemplo. Cada efeito "
   "é <b>associado a um estado</b> do personagem e toca na luta jogável. Na ROM eles vão "
   "de verdade: WAV em <i>res/sfx/</i>, linhas <i>WAV … XGM</i> e o código gerado toca "
   "cada um no seu estado."),
 img(A["efeitos"], 170), CAP("Aba Efeitos Sonoros: síntese, associação por estado e volume."),
]
story += NOTE("Música na ROM é via driver XGM (tracker FM/PSG), não mp3: a faixa exporta com loop e volume marcados, e converter pra XGM (Furnace/DefleMask) é o próximo passo. Os efeitos sonoros, esses sim, já tocam na ROM via XGM PCM.")

# 4 cenario
story += [PageBreak(), P("4. Criando um cenário — passo a passo", "h1"),
 P("Passo 1 — Importar a imagem", "h2"),
 P("Na aba <b>Cenário</b>, arraste a imagem do fundo. Pode ser um cenário adaptado de sheet "
   "(como o Raizen Stage do Yu Yu Final) ou arte sua. Cenários de luta clássicos são largos: "
   "pense em <b>512×224</b> para a câmera andar, ou <b>320×224</b> para tela fixa."),
 P("Passo 2 — Recortar e posicionar", "h2"),
 P("Escolha o tamanho do recorte — <b>320×224</b> (tela fixa) ou <b>512×224</b> (com câmera) — "
   "e arraste para posicionar a janela sobre a imagem. O lutador de referência fica em pé no "
   "chão para você conferir a escala: porta, ringue e fundo têm que casar com o tamanho do "
   "personagem, e os pés dele precisam pousar na linha do chão jogável."),
 img(A["raizen"], 175), CAP("Raizen Stage recortado e adaptado, com o Yusuke ampliado em escala de versus."),
 P("Passo 3 — Cores do cenário", "h2"),
 P("O editor conta as cores e avisa se passar de <b>15</b> (uma paleta) ou <b>30</b> (duas "
   "paletas). Cenário econômico em cores e em tiles únicos deixa VRAM livre para os lutadores "
   "e efeitos — formas grandes e chapadas, no espírito arcade, funcionam melhor que detalhe miúdo."),
 P("Passo 4 — Névoa (o toque especial)", "h2"),
 P("Ligue a <b>névoa animada</b> para ver duas camadas translúcidas passando na frente do "
   "ringue, em parallax: a de trás devagar, a da frente mais rápida, cobrindo os pés dos "
   "lutadores. No Mega Drive não há transparência de verdade: o efeito usa o truque clássico "
   "do <b>quadriculado</b> (dither) que mistura na TV, ocupando só uns 2,9 KB de VRAM e nenhum "
   "sprite. Em emulador nítido o pontilhado aparece — é o charme da época."),
 img(A["nevoa"], 175), CAP("Raizen Stage com névoa em duas camadas — ideia que nasceu olhando o cenário pronto."),
 P("Passo 5 — Exportar o cenário", "h2"),
 P("Exporte o <b>PNG recortado</b> junto do <b>JSON</b> do cenário (posição do recorte, "
   "névoa ligada ou não, contagem de cores). O PNG entra nos recursos do SGDK como imagem de "
   "fundo; o JSON é o seu backup reimportável."),
 img(A["shigure"], 175), CAP("Shigure Stage, outro cenário do Yu Yu Final já adaptado — o próximo da fila.")]

# 5 ROM
story += [P("5. Levando para a ROM (HAMOOPIG)", "h1"),
 P("O DragonPunch exporta arte e dados no formato do projeto. Hoje, o passo final ainda é "
   "manual — e é curto:")]
for i, t in enumerate([
  "Copie as <b>tiras por animação</b> para <i>yuyu_fight/res/sprite/&lt;personagem&gt;/</i> (ou a pasta do seu projeto).",
  "Cole as linhas <i>SPRITE</i> exportadas no arquivo <i>res/sprite.res</i>.",
  "Ligue os estados na FSM (<i>player.c</i>) usando os delays e caixas do arquivo <i>.h</i> gerado — cada animação já sabe o número do seu estado.",
  "Compile com o SGDK e teste a ROM no emulador (RetroArch/BlastEm). Confira andando, agachando, pulando e soltando o especial."]):
    story.append(Paragraph(t, S["li"], bulletText=f"{i+1}."))
story += [P("A próxima versão do editor deve gerar esse código da FSM pronto, fechando o ciclo: "
            "criar no DragonPunch e ver lutando na ROM sem tocar em C. O export para a "
            "<b>Blaze Engine</b> (beat 'em up) vem depois que o jogo de luta estiver redondo — "
            "a ordem que definimos para o projeto.")]
story += [P("Barra de menus e Visualizador de VDP", "h2"),
 P("No topo do editor fica a <b>barra de menus</b>: <b>Arquivo</b> (novo, abrir, salvar com "
   "Ctrl+S, exemplo), <b>Editar</b> (desfazer, refazer, duplicar, espelhar, conferir), "
   "<b>Visualizador de VDP</b>, <b>Exportar</b> (projeto, PNGs, tiras, recursos SGDK, cenário "
   "e este manual), <b>Executar</b> (pré-visualizar animação, luta jogável e exportar ROM "
   "pra testes) e <b>Temas</b> (Normal, DragonBlue e Yellow Dragon). A barra de menus e "
   "as abas ficam <b>fixas no topo</b> durante a rolagem — o menu nunca some da visão."),
 P("O <b>Visualizador de VDP</b> mostra a tela 320×224 como fica no Mega Drive — cenário, os "
   "dois lutadores e a névoa — e estima o hardware: paletas PAL0–PAL3, cores do lutador "
   "(limite 15), tiles únicos do cenário, tiles do frame atual e <b>VRAM estimada</b> dos "
   "64 KB. É o jeito rápido de saber se o personagem e o cenário cabem no console antes de "
   "compilar qualquer coisa."),
 P("Filosofia do DragonPunch", "h2"),
 P("<i>“Eu quero que quem crie se sinta mais profissional sem deixar de se sentir livre pra "
   "criar.”</i> — igor. Na prática: acabamento profissional sem travar quem cria. Nada de "
   "assistente rígido obrigatório nem punição por experimentar: <b>desfazer</b> (Ctrl+Z), "
   "<b>duplicar</b> frame e animação, <b>testar na hora</b> na pré-visualização, compor e "
   "recolorir à vontade, e conferir o personagem só quando quiser. A ferramenta sugere o "
   "caminho completo; quem cria escolhe o ritmo."),
 P("Identidade visual DragonPunch", "h2"),
 P("O DragonPunch tem <b>identidade própria</b>: dragão vermelho e bola de fogo na marca, no "
   "ícone e na tela de abertura; paleta de noite roxa profunda com brasa, âmbar e violeta; "
   "título em gradiente de fogo e interface em português direto, com os termos do OpenBOR. "
   "O fluxo é familiar para quem já usa editores de jogos — painéis escuros, abas e área "
   "central — mas a cara é do dragão, sem parecer cópia de nenhum outro editor.")]
story += NOTE("Teste sempre no emulador depois de exportar. Frame andando no ar, perna sumindo na névoa e especial saindo no pulo são bugs que só o olho pega jogando — foi assim que refinamos o Yusuke.")

# 6 limites
story += [P("6. Limites do Mega Drive que importam", "h1")]
story += TBL([["Limite", "Valor", "O que significa para você"],
 ["Resolução", "320×224", "A tela do jogo; cenário com câmera usa 512×224"],
 ["Paletas", "4 × 16 cores", "15 cores úteis por lutador; cenário 15 ou 30"],
 ["VRAM", "64 KB total", "Tiles de tudo dividem o mesmo espaço; cenário econômico ajuda"],
 ["Sprites", "80 na tela, 20 por linha", "Lutadores grandes são compostos de vários sprites pelo SGDK"],
 ["Canvas do frame", "Múltiplo de 8 px", "Ex.: Yusuke ampliado em 112×120, pivô nos pés"],
 ["Delay", "Ticks a 60fps", "Delay 10 do OpenBOR ≈ 6 ticks aqui"]],
 [38, 38, 94])
story += [P("Orçamento saudável por lutador: idle 6 frames, walk 6–8, golpes 4–6 cada, especial "
            "8–12 mais projétil — algo entre 70 e 90 frames no total. O limite real é o seu "
            "tempo de arte, não a engine.")]

# 7 dicas/problemas
story += [P("7. Dicas de quem já apanhou", "h1")]
for t in ["<b>Não desenhe por fora:</b> faltou um frame? Componha de partes dos sprites existentes — tronco de um, perna de outro. A coesão visual agradece.",
          "<b>Amplie com limpeza:</b> sheet de SNES em escala nativa fica pequena na arena; ampliar ~1,5× redesenhando contornos (sem borrão) deixa o lutador grandão como manda o versus.",
          "<b>Segure o impacto:</b> golpe forte pede o último frame segurado antes de voltar para a idle. É o tempero do peso.",
          "<b>Especial é golpe de chão:</b> se o seu especial não foi feito para o ar, bloqueie no pulo — e confira o walk não aparecendo flutuando.",
          "<b>Confira a perna na névoa:</b> frame claro e rápido some sobre efeito translúcido. Hold maior e hitbox na perna resolvem.",
          "<b>Exporte o JSON sempre:</b> autosave é conforto, JSON é backup."]:
    story.append(LI(t))
story += [P("8. Solução de problemas", "h1")]
story += TBL([["Problema", "Causa provável", "Correção"],
 ["O .exe não abre", "Pasta extraída pela metade", "Extraia o zip inteiro e abra o DragonPunch.exe de dentro da pasta"],
 ["Paleta passou de 15 cores", "Sheet com cores demais", "Reduza tons parecidos na sheet; o editor mostra a contagem com snap 9-bit"],
 ["Personagem desliza na animação", "Offset diferente entre frames", "Iguale o offset (pés) em todos os frames da animação"],
 ["Golpe não acerta", "Attackbox fora do frame ativo", "Desenhe a attackbox no frame do impacto, sobre punho/pé"],
 ["Animação travada", "Delay alto ou frame repetido", "Baixe o delay e confira se cada frame tem fase própria"],
 ["Cenário estourando cores", "Imagem detalhada demais", "Simplifique formas e tons; mire 15 ou 30 cores"],
 ["Perdi meu trabalho", "Sem backup", "Reimporte o JSON exportado; da próxima, exporte ao terminar"]],
 [48, 52, 70])

# 9 creditos
story += [P("9. Créditos e espírito do projeto", "h1"),
 P("O DragonPunch nasceu junto do nosso jogo de luta de fã do <b>Yu Yu Hakusho</b> para Mega "
   "Drive — ideia que surgiu num ônibus, virou ROM rodando liso e agora vira ferramenta para "
   "todo mundo. Os exemplos deste manual usam sprites e cenários do <i>Yu Yu Hakusho Final</i> "
   "(SNES) adaptados, com crédito aos rippers das sheets (Grim e Davias, via Sprite Database) "
   "registrado no projeto. É um <b>fangame sem fins comerciais</b>; Yu Yu Hakusho pertence aos "
   "seus detentores de direitos."),
 P("A engine <b>HAMOOPIG</b> é o port para Mega Drive da HAMOOPI, de <b>Daniel Moura "
   "(GameDevBoss)</b>, com o port de <b>Humberto Dias</b>; a <b>Blaze Engine</b> é do mesmo "
   "criador. O DragonPunch existe para que mais gente crie nessas engines: primeiro facilitar "
   "para quem está criando, depois para todos. Um mundo novo se abre nas homebrews — e o "
   "Yusuke foi só a porta de entrada."),
 Spacer(1, 4*mm), img(A["icone"], 42),
 CAP("DragonPunch — crie, exporte, lute. INSERT COIN.")]

doc.build(story)
print("OK", os.path.join(ED, "MANUAL_DRAGONPUNCH.pdf"))
