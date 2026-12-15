<div align="center">
  <img width="224" alt="Serial ClipPRO" src="https://github.com/user-attachments/assets/2953e1f4-7822-4cbd-99e9-09bf8a27694a" />
  <p><a href="https://serialclip.pro"><b><font size="7">Serial ClipPRO</font></b></a></p>

  <p>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml"><img alt="Tests" src="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml/badge.svg?branch=main" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/denishark333/SerialClipPRO-Local-AI?label=Release&color=7c3aed" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/denishark333/SerialClipPRO-Local-AI/total?style=flat&label=Downloads&color=22c55e" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/denishark333/SerialClipPRO-Local-AI?label=Stars&color=eab308" /></a>
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/denishark333/SerialClipPRO-Local-AI?label=License&color=06b6d4" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Windows" src="https://img.shields.io/badge/Windows-x64-0078d4" /></a>
    <a href="#roda-no-meu-pc"><img alt="IA" src="https://img.shields.io/badge/IA-Local%20(Ollama)-8b5cf6" /></a>
  </p>

  <p>
    <a href="https://alternativeto.net/software/serialclippro-local-ai/about/?utm_source=badge&amp;utm_medium=referral"><img alt="Serial ClipPRO | AlternativeTo" src="https://alternativeto.net/static/badges/badge-compact-dark.svg" /></a>
    <br />
    <a href="#star-history">Star History — Histórico de estrelas</a>
  </p>

  <p>
    <a href="README.md">English</a> | <b>Português</b>
  </p>
</div>

![Serial ClipPRO: a IA local encontra os melhores momentos das suas VODs e os transforma em cortes verticais com legenda](assets/readme/01_capa_pt.webp)

**Sua live continua em cada corte.**

Lives longas, pouco tempo para editar? O Serial ClipPRO analisa suas VODs e prepara cortes verticais enquanto você está longe do PC. Depois, você revisa e escolhe o que publicar.

**Tudo no seu computador:** sem conta, sem assinatura, sem créditos e sem limite de horas de VOD.

## Download

Baixe o instalador `Serial-ClipPRO-3.5.1-Setup-x64.exe` na [última Release](https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest) ou em [serialclip.pro](https://www.serialclip.pro/). Depois da primeira instalação, as versões novas podem ser instaladas pelo próprio app.

> Baixe o instalador **Serial ClipPRO**. Os arquivos “Source code (zip)” e “Source code (tar.gz)” são o código-fonte, não o aplicativo pronto.

## Roda no meu PC?

| Seu computador | O que funciona |
|---|---|
| Placa de vídeo com **10 GB ou mais** (NVIDIA ou AMD) | Tudo, com o modelo recomendado (**Gemma 4 12B**) |
| Placa com **6 a 8 GB** | Tudo, com o modelo leve (**Llama 3.1 8B**) |
| Placa com menos memória, ou sem placa | A IA roda, mas bem mais devagar. **Meus trechos** (sem IA) funciona normalmente |

- A **transcrição** usa a placa NVIDIA (com a Aceleração NVIDIA do instalador); nas outras, usa o processador.
- A **renderização** usa NVIDIA, AMD ou Intel, e o processador se nenhuma estiver disponível.
- Windows 10 ou 11, 64 bits. Precisa de internet para instalar, baixar os modelos e acessar as VODs.

![Roda no seu PC: renderização em NVIDIA, AMD, Intel ou CPU](assets/readme/07_local_pt.webp)

## Instalação e primeiro uso

1. Execute o instalador e escolha o idioma.
2. Em **Componentes**, marque o modelo de IA de acordo com a tabela acima. O instalador baixa e prepara tudo (FFmpeg, Ollama, Whisper): não é preciso instalar mais nada.
3. Se a janela do **Ollama** aparecer, siga com o **uso local**.
4. Abra o Serial ClipPRO e comece por um vídeo curto antes de uma VOD longa.

Prefere ir passo a passo? **Ver em etapas**, no topo do Pipeline, abre um caminho guiado. **Como Usar**, dentro do app, explica cada recurso com imagens e dúvidas comuns. Os detalhes da instalação, das pastas e da atualização estão no [guia completo](GUIDE.pt-BR.md).

## O que o aplicativo faz

- Processa VODs de Twitch, YouTube e Kick, além de vídeos locais.
- Encontra os melhores momentos da VOD inteira com IA local, citando a fala que justifica cada corte.
- **Meus trechos:** marque os trechos assistindo ao vídeo, sem IA, e junte trechos de até 5 vídeos num corte só.
- Funciona com lives em vários idiomas e de qualquer gênero; o campo **O que procurar** indica o que priorizar.
- Gera cortes verticais 9:16 com legendas animadas e **título no vídeo** sugerido pela IA.
- Coloca **a sua própria marca d'água** em cada corte. O app não coloca nenhuma marca dele.
- Galeria com a nota da IA e o **Texto para publicar** (título, descrição e hashtags sugeridos).
- Revisão de cada corte (texto e enquadramento) e **Edição** com efeitos.
- Interface em português ou inglês.

A IA ajuda na seleção. Revise os cortes e as legendas antes de publicar.

![Galeria de cortes prontos, cada um com a avaliação da IA](assets/readme/05_curadoria_pt.webp)

## Modos de análise

| Modo | Como funciona |
|---|---|
| **Híbrido** | Combina picos de áudio com amostras de toda a VOD. Recomendado para lives longas. |
| **Aprofundado** | Transcreve e analisa a fonte inteira. Mais lento. |
| **Picos** | Avalia todos os momentos mais intensos e fica com os de maior nota. |
| **Meus trechos** | Sem IA: você marca cada trecho (de 3 s a 3 min). Cada trecho vira um corte, ou todos viram um só. |

Nos modos com IA, os cortes são escolhidos pela nota em toda a VOD, não pela ordem em que aparecem. Nenhum modo garante encontrar todos os momentos interessantes. O tempo varia conforme a duração da VOD, a conexão, o hardware e as configurações escolhidas.

## Enquadramento

O Modo Estúdio define como a live na horizontal vira um corte vertical.

**Podcast:** a cada troca de câmera, o app olha os rostos: um rosto grande vira close, duas pessoas viram tela dividida. Não há nada para marcar.

![Editor do Podcast: tela dividida no plano aberto e close em quem está falando](assets/readme/02_podcast_pt.webp)

**Webcam + Conteúdo:** desenhe o quadro em volta da sua webcam, no formato que ela tiver. Se ela mudar de lugar, o app a reencontra pelo rosto.

![Editor de Webcam + conteúdo com uma webcam fora do 16:9 e o corte vertical resultante](assets/readme/03_webcam_pt.webp)

**React:** como a Webcam + Conteúdo, mas o conteúdo se centraliza no rosto de quem está no vídeo.

![Uma live de react com a pessoa do vídeo fora do centro e os dois cortes: na Webcam + Conteúdo o rosto dela sai cortado; no React, centralizado](assets/readme/08_react_pt.webp)

A montagem acompanha cada cena: webcam + conteúdo, close no rosto ou só o conteúdo. Sem o Modo Estúdio, escolha **Preencher a tela** ou **Vídeo inteiro** (com fundo desfocado ou preto).

![As três montagens por cena: webcam + conteúdo, close e só conteúdo](assets/readme/04_cenas_pt.webp)

## Sua marca e suas legendas

Na aba **Marca do Canal**:

- **Marca d'água:** sua logo, assinatura ou endereço do canal em PNG, no tamanho e na posição que você quiser. Quem encontrar o corte em outro lugar sabe onde assistir à live.
- **Legendas:** nove fontes, dois estilos (a palavra falada em destaque ou a frase inteira), dez cores, tamanho de 50% a 130% e altura arrastável.
- **Guia das plataformas:** os botões **Shorts**, **Reels** e **TikTok** mostram onde cada app coloca seus botões, para a legenda não ficar escondida.
- **Título no vídeo:** uma frase fixa durante o corte, sugerida pela IA.

![Marca do Canal: o rascunho no app com os botões do TikTok desenhados como guia e o corte final com a legenda livre deles, num close de podcast](assets/readme/09_marca_pt.webp)

## Revisão e efeitos

Na **Revisão de Cortes**, cada corte abre em duas abas: **① Texto e título** (corrigir legendas, mudar início e fim) e **② Enquadramento** (só daquele corte). Na **Edição de Cortes** ficam os efeitos: velocidade, rampa, remover pedaço, replay, congelar, zoom, tremor, glitch e transições. Os cards da galeria têm atalhos para as duas.

![Editor da Revisão de Cortes com a barra de início e fim do corte e a legenda da fala atual](assets/readme/06_legendas_pt.webp)

![Edição de Cortes com rampa, glitch, zoom, congelar, flash e replay lento na linha do tempo, e o mesmo plano do corte final antes e durante o zoom](assets/readme/11_efeitos_pt.webp)

**Meus trechos** com **Juntar** monta um corte só com trechos de vários vídeos, e o **Texto para publicar** sugere título, descrição e hashtags no idioma da live.

![Meus trechos com Juntar ligado: três trechos de dois episódios na lista e o corte final, um vídeo só](assets/readme/10_trechos_pt.webp)

![Corte com o título na tela e a janela Texto para publicar com título, descrição e hashtags sugeridos pela IA](assets/readme/12_publicar_pt.webp)

A aba **Social • Publicar** abre os sites do YouTube, TikTok, Instagram, Kick e Twitch dentro do app, já na pasta dos cortes exportados. A publicação é sempre feita por você.

Veja as novidades de cada versão no [histórico de versões](CHANGELOG.pt-BR.md).

## Problemas comuns

**O Windows mostra "O Windows protegeu o computador" (SmartScreen).**
O instalador ainda não tem certificado pago de assinatura de código. Clique em **Mais informações** e em **Executar assim mesmo**. Baixe só pelas Releases deste repositório ou por [serialclip.pro](https://www.serialclip.pro/), e confira o SHA256 publicado nas notas da versão.

**O antivírus bloqueou o app.**
Apps em Python empacotados costumam gerar falso positivo. Se baixou pelas fontes oficiais, restaure da quarentena e adicione uma exceção para a pasta do Serial ClipPRO.

**"Local AI Engine Indisponível" ou Ollama "Fechado".**
Abra o **Ollama** pelo menu Iniciar e aguarde alguns segundos.

Outros casos (YouTube pedindo verificação, disco cheio, link de live) estão no [guia completo](GUIDE.pt-BR.md#problemas-comuns). Não resolveu? Clique em **Relatar um problema** na barra lateral e cole o texto do **Copiar diagnóstico** na Issue.

## Apoie o projeto

Se o Serial ClipPRO ajudar na sua rotina, você pode contribuir com seu desenvolvimento:

- [Apoiar com Pix — LivePix](https://livepix.gg/serialhealer)
- [Apoie com PayPal](https://www.paypal.com/donate/?business=6KXEQHVYHLLQ8&no_recurring=0&item_name=Host%2FVPS&currency_code=BRL)
- [Apoie com Ko-fi](https://ko-fi.com/serialhealer)
<div align="center">
  <p><b><font size="6">O Apoio é Voluntário</font></b></p>
  <p><i><font size="6">Todo o valor arrecadado será utilizado para realizar o processo de Code Signing (Assinatura de Código) utilizando um certificado digital emitido por uma Autoridade Certificadora (AC) confiável pela Microsoft.</font></i></p>

</div>



# Desenvolvimento

Aplicação local para transformar arquivos e VODs de Twitch, YouTube e Kick em cortes verticais. Interface React, API FastAPI, yt-dlp, FFmpeg, faster-whisper e Ollama.

## Uso pelo código

Requer Python e Node para desenvolvimento; FFmpeg/ffprobe no PATH e Ollama com ao menos um modelo (`llama3.1` por padrão; `gemma4:12b` recomendado) para processamento. Com uma placa NVIDIA, instale `nvidia-cublas-cu12` no ambiente para transcrever na GPU.

```powershell
python -m venv venv
venv\Scripts\python.exe -m pip install -r requirements.txt
cd frontend
npm ci
npm run build
cd ..
venv\Scripts\python.exe main.py
```

Abra http://127.0.0.1:8765. Para desenvolvimento com atualização automática, mantenha o backend ligado e execute `npm run dev` em `frontend`. Para encerrar, pressione **Ctrl+C** no terminal do `main.py` e aguarde o prompt voltar.

### Testes

Os testes usam mídia sintética gerada pelo FFmpeg e simulam a rede, o yt-dlp e os modelos de IA: não baixam nada nem carregam modelos.

```powershell
$env:CLIPPRO_DATA_DIR = "$env:TEMP\clippro-testdata"
$env:CLIPPRO_IDIOMA = "pt-BR"
python -m unittest discover -s tests
```

A mesma suíte roda no GitHub Actions a cada push e pull request.

### Instalador

Prepare um ambiente Python x64 chamado `build-env` com `pip install --require-hashes -r requirements-build.lock.txt`, instale o Inno Setup e execute `scripts/build_installer.ps1`. O instalador, o SHA256 e a assinatura (`.sig`) ficam em `dist/installer/`.

Como funcionam o pipeline, a curadoria, o estúdio, o atualizador, as pastas e a API: veja os [detalhes técnicos no guia completo](GUIDE.pt-BR.md#detalhes-técnicos). Para contribuir, veja o [guia de contribuição](.github/CONTRIBUTING.pt-BR.md).

---

## Code signing policy

Os downloads oficiais são publicados nas Releases deste repositório e indicados em [serialclip.pro](https://www.serialclip.pro/). A versão 3.5.1 usa assinatura Ed25519 nas atualizações pelo app; não possui assinatura Authenticode do Windows. A assinatura pela SignPath Foundation está em preparação e ainda não foi aprovada. Consulte a [política de assinatura](.github/CODE_SIGNING.md#política-de-assinatura) e a [política de privacidade do aplicativo](PRIVACY.md#política-de-privacidade-do-serial-clippro).

O [workflow manual de validação do instalador](.github/workflows/build-installer.yml) gera um instalador de teste sem assinatura e evidências do build a partir de um commit da `main`. Ele não publica Releases nem utiliza a chave privada do mantenedor.

## Star History

<a href="https://www.star-history.com/?repos=denishark333%2FSerialClipPRO-Local-AI&amp;type=timeline&amp;releases=&amp;legend=bottom-right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;theme=dark&amp;legend=bottom-right" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;legend=bottom-right" />
    <img alt="Gráfico do histórico de estrelas do Serial ClipPRO" src="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;legend=bottom-right" />
  </picture>
</a>

## Licença

Código sob licença [MIT](LICENSE): uso, modificação e redistribuição livres, inclusive comercial, mantendo o aviso de copyright. Componentes de terceiros permanecem sujeitos às respectivas licenças; veja [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). As fontes incluídas usam SIL Open Font License 1.1 ou Apache License 2.0; créditos e licenças completas em [assets/fonts](assets/fonts).

Desenvolvido por **SerialHealer**.
