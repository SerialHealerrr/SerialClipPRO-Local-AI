<div align="center">
  <img width="224" alt="Serial ClipPRO" src="https://github.com/user-attachments/assets/2953e1f4-7822-4cbd-99e9-09bf8a27694a" />
  <p><a href="https://serialclip.pro"><b><font size="7">Serial ClipPRO</font></b></a></p>

  <p>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml"><img alt="Tests" src="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml/badge.svg?branch=main" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/denishark333/SerialClipPRO-Local-AI?label=Release&color=7c3aed" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/denishark333/SerialClipPRO-Local-AI/total?label=Downloads&color=22c55e" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/denishark333/SerialClipPRO-Local-AI?label=Stars&color=eab308" /></a>
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/denishark333/SerialClipPRO-Local-AI?label=License&color=06b6d4" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Windows" src="https://img.shields.io/badge/Windows-x64-0078d4" /></a>
    <a href="#processamento-local-e-hardware"><img alt="IA" src="https://img.shields.io/badge/IA-Local%20(Ollama)-8b5cf6" /></a>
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

Este repositório reúne o código-fonte, os pacotes de instalação e as versões públicas do aplicativo para Windows.

## Download

Acesse **Releases**, neste repositório, e baixe o instalador anexado à versão desejada (`Serial-ClipPRO-3.5.0-Setup-x64.exe` na versão 3.5.0). A partir da 3.0.1, as versões novas também podem ser instaladas pelo próprio aplicativo (veja [Atualização](#atualização)).

> Baixe o instalador **Serial ClipPRO**. Os arquivos automáticos “Source code (zip)” e “Source code (tar.gz)” contêm o código-fonte, não o aplicativo pronto.

## O que o aplicativo faz

- Processa VODs de Twitch, YouTube e Kick, além de vídeos locais.
- Encontra os melhores momentos da VOD inteira com IA local, citando a fala que justifica cada corte.
- **Meus trechos:** quando você já sabe o que quer, marque os trechos assistindo ao vídeo, sem IA. Dá para juntar trechos de até 5 vídeos num corte só.
- Funciona com lives em vários idiomas e com qualquer gênero; o campo **O que procurar** indica os momentos que você quer priorizar.
- Gera cortes verticais em formato 9:16 com legendas animadas: a palavra falada fica em destaque.
- **Título no vídeo:** a IA sugere uma frase para cada corte, que fica fixa durante o corte inteiro.
- Coloca **a sua própria marca d'água** em cada corte: sua logo, assinatura ou endereço do canal, onde você quiser.
- Permite ajustar o enquadramento da webcam e escolher qual parte do conteúdo entra no corte vertical.
- Enquadramento **Podcast** para podcasts e entrevistas com várias câmeras: cada corte alterna sozinho entre tela dividida (duas pessoas) e close.
- Oferece uma galeria para revisar, baixar, exportar e excluir cortes, com a nota da IA e o **Texto para publicar** (título, descrição e hashtags sugeridos).
- Permite revisar cada corte em três abas: texto e título, enquadramento e **efeitos** (velocidade e rampa de velocidade, remover pedaço, replay, congelar, zoom, tremor e transições).
- Reúne atalhos para acessar as plataformas e publicar manualmente.
- Interface em português ou inglês, e atualização pelo próprio app quando você quiser.

A IA auxilia na seleção. Revise os cortes e as legendas antes de publicar.

![Galeria de cortes prontos, cada um com a avaliação da IA](assets/readme/05_curadoria_pt.webp)

## Sua marca d'água

Cada corte pode levar a identidade do seu canal. Quando um corte é compartilhado ou repostado, seu nome vai junto, e quem encontrar o vídeo em outro lugar sabe onde assistir à live completa.

- **A sua imagem, não a do app:** use sua logo, uma assinatura ou o endereço do canal em PNG. Com fundo transparente, ela fica sobre o vídeo sem um retângulo em volta. O Serial ClipPRO não coloca nenhuma marca própria.
- **Configure uma vez:** na aba **Marca do Canal**, envie o PNG (até 5 MB e 4096 × 4096 pixels). O envio já ativa a marca d'água.
- **Tamanho e posição:** ajuste a largura na simulação. Na posição **Divisão**, a marca acompanha a divisão entre webcam e conteúdo; em **Manual**, você escolhe a posição horizontal e vertical; **Topo** a deixa fixa em cima. No enquadramento **Podcast**, ela usa sempre o **Topo**.
- **Clique em Salvar marca:** vale para todas as novas execuções. A **Revisão de Cortes** mantém a marca salva com aquele corte. Cortes já gerados não mudam.

Para desligar, desmarque **Aplicar marca aos cortes** e salve; a imagem continua guardada para depois.

## Personalização das legendas

Na aba **Marca do Canal**, escolha a aparência das legendas independentemente da marca d'água:

- **Nove fontes:** Bangers, Anton, Oswald, Space Grotesk, Orbitron, Audiowide, Freckle Face, Permanent Marker e Schoolbell. Cada fonte se ramifica nos exemplos **Clássico** e **Destaque**, com o nome exibido na própria fonte.
- **Dois estilos:** Clássico mostra a frase inteira de uma vez; Destaque deixa a palavra falada 22% maior. Ambos mantêm contorno e sombra para facilitar a leitura.
- **Dez cores** e **tamanho de 50% a 130%**. Abaixo de 100%, a legenda inteira encolhe, letra e largura, e continua centralizada; acima de 100%, só a letra cresce. Os cards de escolha mantêm um tamanho fixo de exemplo; a simulação acompanha os ajustes.
- **Embaixo, Divisão, Topo e Automática:** Embaixo e Topo mantêm a legenda na extremidade escolhida. Divisão usa a emenda entre webcam e conteúdo, voltando para baixo sem webcam ou no close. Automática mantém a legenda embaixo na Webcam + Conteúdo e no React. No Podcast, Divisão e Automática acompanham o plano: na emenda da tela dividida e embaixo no close.
- **Personalizada:** arraste a legenda para cima ou para baixo na simulação (ou use as setas do teclado) para colocá-la em qualquer altura, entre 5% e 95%, em todas as montagens, inclusive no Podcast. Ela é salva ao soltar.
- **Interface das plataformas:** os botões **Shorts**, **Reels** e **TikTok** acima da simulação desenham onde cada app mostra controles, textos e a coluna de botões, e uma mensagem diz se a legenda está livre. É só um guia: não muda o corte. Reels vale para Instagram e Facebook.
- **Legenda nos cortes:** a chave ao lado do título desliga a legenda queimada nos cortes novos e na Revisão de Cortes. A transcrição continua, porque a curadoria depende dela, e as escolhas de legenda ficam guardadas.
- **Salvamento automático:** as escolhas valem para novas execuções e ao aplicar a **Revisão de Cortes**, inclusive em cortes antigos. Funcionam com a marca desativada. Alterações durante uma execução valem para a próxima. A marca d'água continua sendo confirmada em **Salvar marca**.

Bangers, amarelo, 100% e Automática continuam sendo os padrões. Escolher outra aparência só altera um vídeo existente quando ele é gerado novamente.

**Título no vídeo:** no cartão de mesmo nome, a chave **Título nos cortes** liga uma frase fixa durante o corte inteiro, com a fonte da legenda. Ela vem desligada. A IA da curadoria sugere o título de cada corte, e a sugestão fica guardada mesmo com a chave desligada. Escolha a cor e o tamanho no cartão e arraste o título na simulação para mudar a altura. O título de cada corte se muda ou apaga na **Revisão de Cortes**.

![Marca do Canal: o rascunho no app com os botões do TikTok desenhados como guia e o corte final com a legenda livre deles, num close de podcast](assets/readme/09_marca_pt.webp)

## Enquadramento

O Modo Estúdio define como a live na horizontal vira um corte vertical.

**Podcast:** para podcasts e entrevistas com várias câmeras. A cada troca de câmera, o app olha os rostos: um rosto grande vira close, duas pessoas viram tela dividida, cada uma centralizada. Não há nada para marcar.

![Editor do Podcast: tela dividida no plano aberto e close em quem está falando](assets/readme/02_podcast_pt.webp)

**Webcam + Conteúdo:** desenhe o quadro em volta da sua webcam, no formato que ela tiver. Webcams verticais, quadradas ou panorâmicas entram inteiras, e o espaço que sobra recebe a mesma webcam desfocada, sem barras pretas. Se a webcam mudar de lugar, o app a reencontra pelo rosto.

![Editor de Webcam + conteúdo com uma webcam fora do 16:9 e o corte vertical resultante](assets/readme/03_webcam_pt.webp)

**React:** para conteúdo de reação, em que você assiste a um vídeo com pessoas. Funciona como a Webcam + Conteúdo, e o conteúdo se centraliza, cena a cena, no rosto de quem está no vídeo. Em jogos, fique na Webcam + Conteúdo: retratos fixos da interface e cutscenes seriam confundidos com pessoas.

![Uma live de react com a pessoa do vídeo fora do centro e os dois cortes: na Webcam + Conteúdo o rosto dela sai cortado; no React, centralizado](assets/readme/08_react_pt.webp)

A montagem também acompanha cada cena: com a webcam na tela, webcam + conteúdo; com a câmera em tela cheia, close no rosto; sem a webcam, só o conteúdo.

**Sem o Modo Estúdio:** em **Enquadramento do corte vertical**, escolha **Preencher a tela** (o vídeo é ampliado e as laterais são cortadas) ou **Vídeo inteiro** (o vídeo aparece todo, com fundo **Desfocado** ou **Preto**, e a legenda fica na faixa de baixo).

![As três montagens por cena: webcam + conteúdo, close e só conteúdo](assets/readme/04_cenas_pt.webp)

Os detalhes técnicos estão em [Estúdio e marca](#estúdio-e-marca).

## Novidades da versão 3.5.0

- **Meus trechos:** marque os trechos assistindo ao vídeo, sem IA, e junte trechos de até 5 vídeos num corte só (até 3 minutos).
- **Efeitos na Revisão:** a aba ③ Efeitos traz velocidade, rampa de velocidade, remover pedaço, replay, congelar, zoom de impacto, tremor e transições, numa linha do tempo com a onda do áudio.
- **Título no vídeo:** a IA sugere uma frase para cada corte; ligue na Marca do Canal e ajuste na Revisão.
- **Editar Corte em três abas:** texto e título, enquadramento e efeitos, com uma prévia vertical que mostra o título e a legenda como no corte.
- **Texto para publicar:** título, descrição e hashtags sugeridos pela IA, na galeria.
- **Ver em etapas:** um caminho guiado e opcional no Pipeline.
- **Interface única:** a interface compacta, com a barra lateral, é a única; o layout antigo saiu.

![Meus trechos com Juntar ligado: três trechos de dois episódios na lista e o corte final, um vídeo só](assets/readme/10_trechos_pt.webp)

![Aba ③ Efeitos com rampa, glitch, zoom, congelar, flash e replay lento na linha do tempo, e o mesmo plano do corte final antes e durante o zoom](assets/readme/11_efeitos_pt.webp)

![Corte com o título na tela e a janela Texto para publicar com título, descrição e hashtags sugeridos pela IA](assets/readme/12_publicar_pt.webp)

Veja as [notas completas da 3.5.0](CHANGELOG.pt-BR.md#serial-clippro-350) ou o [histórico de todas as versões](CHANGELOG.pt-BR.md).

## Instalação e primeiro uso

1. Baixe o instalador em **Releases**, execute-o e escolha o idioma (português ou inglês). O app abre no mesmo idioma, e você pode trocar depois em **PT | EN**.
2. Na página **Componentes**, escolha:
   - **Modelos de IA:** marque um ou mais. O **Gemma 4 12B** é o recomendado (precisa de ~10 GB de memória de vídeo); o **Llama 3.1 8B** é o mais leve. Se nenhum for marcado, o Llama 3.1 é instalado.
   - **Aceleração NVIDIA (CUDA):** transcrição ~4x mais rápida em placas NVIDIA (download de 528 MB). Vem marcada quando há placa NVIDIA.
   - Os componentes essenciais (aplicativo, FFmpeg, Ollama, Whisper, WebView2 e curl_cffi) são sempre instalados.
3. Aguarde a preparação: a barra mostra cada download e verificação.
4. Se aparecer a janela inicial do **Ollama**, prossiga com o **uso local**. Não é necessário usar modelos cloud.
5. Ao final, abra o Serial ClipPRO pelo instalador ou pelo atalho criado.

Nos próximos usos, basta abrir o atalho **Serial ClipPRO**. Outros modelos podem ser instalados depois com `ollama pull nome-do-modelo` e escolhidos em **Primeiros Passos**.

### Durante a preparação

- É necessária conexão com a internet.
- Os modelos exigem downloads de vários GB e espaço disponível em disco.
- O Windows pode solicitar permissão para instalar componentes.
- Em falhas de rede, tente novamente no instalador ou use **Preparar ou reparar Serial ClipPRO** no menu Iniciar.
- Se houver solicitação de reinício, reinicie o computador e use esse mesmo atalho para concluir.
- A preparação do Whisper pode levar alguns minutos.

Python e Node.js não precisam estar instalados no computador de destino.

## Primeiro teste

Comece com um vídeo curto antes de processar uma VOD longa:

1. Escolha o modo de análise, no topo do painel do Pipeline.
2. Informe o link de uma VOD (Twitch, Kick ou YouTube) ou selecione um arquivo local. Lives em andamento não são aceitas. Em **Configurações avançadas**, escolha o idioma da live.
3. Ajuste o enquadramento e a marca, se desejar.
4. Inicie o processamento.
5. Revise os vídeos na galeria e exporte seus favoritos.

Prefere ir passo a passo? **Ver em etapas**, no topo do Pipeline, abre um caminho guiado (Origem, Formato, Análise e Momentos); **Painel completo** volta à tela de sempre. O Monitoramento mostra uma previsão de tempo para a sua máquina, a partir das últimas gerações.

Mantenha o computador ligado durante o processamento. O app impede que o Windows suspenda no meio de uma execução; a tela ainda pode desligar.

## Modos de análise

| Modo | Como funciona |
|---|---|
| **Híbrido** | Combina picos de áudio com amostras distribuídas ao longo de toda a VOD. Recomendado para lives longas. |
| **Aprofundado** | Transcreve e analisa toda a fonte, exigindo mais tempo de processamento. |
| **Picos** | Avalia todos os momentos mais intensos da VOD e fica com os de maior nota. |
| **Meus trechos** | Sem IA: você marca cada trecho (de 3 s a 3 min), assistindo no player ou digitando os tempos. Cada trecho vira um corte, ou todos viram um corte só com **Juntar os trechos num vídeo só**. |

Nos modos com IA, os cortes são escolhidos pela nota em toda a VOD, não pela ordem em que aparecem. Nenhum modo garante encontrar todos os momentos interessantes. O tempo varia conforme a duração da VOD, a conexão, o hardware e as configurações escolhidas.

## Processamento local e hardware

A transcrição e a análise por IA utilizam **Whisper e Ollama no computador**.

- Com a **Aceleração NVIDIA** instalada, o Whisper transcreve na GPU; sem ela, ou sem placa NVIDIA, usa a CPU.
- O modelo de IA da curadoria roda no Ollama; o Gemma 4 12B precisa de ~10 GB de memória de vídeo para rodar inteiro na placa.
- A renderização tenta NVIDIA NVENC, depois AMD AMF, depois Intel QuickSync e, se nenhum estiver disponível, a CPU.
- O seletor de modelos, em **Primeiros Passos**, confere a memória de vídeo de placas NVIDIA e AMD para recomendar um modelo.

O processamento local não elimina a necessidade de internet para baixar modelos, acessar VODs e abrir as plataformas sociais.

![Roda no seu PC: renderização em NVIDIA, AMD, Intel ou CPU](assets/readme/07_local_pt.webp)

## Onde ficam os arquivos?

O programa fica em `%LOCALAPPDATA%\Programs\Serial ClipPRO\`. Os dados ficam separados, em:

`%LOCALAPPDATA%\Serial ClipPRO\`

Cole esse caminho na barra de endereços do Explorador de Arquivos.

| Pasta | Conteúdo |
|---|---|
| `Cortes_Prontos` | Vídeos disponíveis na galeria. |
| `Cortes_Exportados` | Cópias dos cortes exportados em lote. |
| `transcricoes` | Cache de transcrições, amostras, mapas de áudio e curadoria. |
| `relatorios_curadoria` | Relatórios da análise. |
| `cache_revisao` | Bases para revisar legendas dos cortes. |
| `marca` | Imagem e configuração da marca do canal. |
| `logs` | Registros de diagnóstico. |
| `tools` | FFmpeg e, se instalada, a aceleração NVIDIA. |
| `atualizacao` | Instalador baixado pelo atualizador do app; apagado sozinho depois da atualização. |

Cada corte avaliado pela IA mostra uma nota de 0 a 10 num círculo (vermelho de 0 a 3, amarelo de 4 a 7, verde de 8 a 10), calculada a partir das notas de interesse, clareza e desfecho; **Ver avaliação** mostra essas notas e o motivo, e **Ordenar por nota** põe os melhores primeiro (a Revisão de Cortes segue a mesma ordem). Sugestões automáticas e cortes antigos ficam sem nota.

Excluir um corte da galeria não apaga as cópias já exportadas. O botão **Baixar** permite escolher onde salvar um vídeo individual.

## Redes sociais

A aba **Social • Publicar** abre os sites oficiais do YouTube, TikTok, Instagram, Kick e Twitch numa janela do app. Você entra na conta uma vez e o login fica salvo; o selo **Logado** mostra as plataformas com sessão salva. No envio, o seletor de arquivos do site já abre na pasta **Cortes_Exportados**, e a publicação termina no próprio site. BiliBili aparece como **Em breve**.

Para o título, a descrição e as hashtags, use **Texto para publicar**, em cada corte da galeria: a IA sugere no idioma da live, você edita e copia. O texto fica salvo com o corte.

Login e publicação são feitos manualmente nos sites das plataformas. O aplicativo não publica automaticamente.

Se uma plataforma recusar o login na janela integrada, utilize **Abrir no navegador**.

## Atualização

**Pelo próprio aplicativo (a partir da 3.0.1):**

1. Ao lado da versão, no topo do app, fica o botão **Verificar atualizações**. O app confere sozinho, em silêncio, ao abrir e a cada 6 horas: quando há versão nova, o botão acende em verde e mostra **Atualização X disponível**. Clique nele (ou clique em **Verificar atualizações** a qualquer momento).
2. Veja o que mudou, nas notas da versão no idioma da interface, e clique em **Baixar atualização**.
3. Com o download verificado, clique em **Instalar agora**. O app fecha, o instalador mostra o progresso e o Serial ClipPRO reabre sozinho.

A verificação automática só consulta o GitHub para saber se há versão nova; nada é baixado nem instalado sem o seu clique. A instalação fica bloqueada enquanto um corte está sendo processado, revisado ou pré-visualizado.

**Manualmente (necessário uma vez para passar da 3.0.0 para a 3.0.1):**

1. Aguarde o processamento terminar e feche o aplicativo.
2. Baixe o instalador da nova versão em **Releases**.
3. Execute o instalador.

As atualizações substituem a versão anterior no mesmo lugar (uma instalação, um atalho) e preservam vídeos, configurações e modelos. Consulte as notas da Release para eventuais instruções específicas.

## Problemas comuns

**O Windows mostra "O Windows protegeu o computador" (SmartScreen).**
O instalador ainda não tem um certificado pago de assinatura de código, então o Windows não reconhece o autor. Clique em **Mais informações** e depois em **Executar assim mesmo**. Baixe só pelas Releases deste repositório ou por [serialclip.pro](https://www.serialclip.pro/). Para ter certeza de que o arquivo é o original, compare o SHA256 dele com o das notas da versão (`Get-FileHash` no PowerShell).

**O antivírus bloqueou ou removeu o app.**
Apps empacotados com PyInstaller (Python) costumam ser acusados pela detecção heurística, um falso positivo. Se você baixou pelas fontes oficiais acima, restaure o arquivo da quarentena e adicione uma exceção para a pasta do Serial ClipPRO. Você também pode informar o falso positivo ao fabricante do antivírus.

**O topo do app mostra "Local AI Engine Indisponível", ou o Ollama aparece como "Fechado".**
O Ollama não está aberto. Abra o **Ollama** pelo menu Iniciar e aguarde alguns segundos. Se o Ollama aparecer como **Modelo ausente** (amarelo), o modelo escolhido em **Primeiros Passos** não está instalado: escolha outro lá ou instale com `ollama pull nome-do-modelo`.

**O YouTube pede para confirmar que você não é um robô.**
O YouTube bloqueou sua rede por um tempo, geralmente depois de muitos acessos seguidos ou com VPN. Não é um problema do vídeo: tente mais tarde ou em outra rede, ou baixe o vídeo e use a aba **Arquivo**.

**"Pouco espaço livre" ou "o disco encheu".**
O app confere o espaço livre antes de começar. Use **Limpar cache**, na barra lateral, (as bases da Revisão costumam ser a maior parte) ou libere espaço no disco onde ficam os dados do app. Os cortes já prontos são mantidos.

**Um link de live não é aceito.**
O app trabalha com vídeos completos. Quando a live terminar, use o link do VOD, por exemplo `twitch.tv/videos/…` ou `kick.com/canal/videos/…`.

Não achou seu problema aqui? Veja abaixo como relatar.

## Problemas e sugestões

O projeto está em desenvolvimento. Para relatar um problema, abra uma **Issue** neste repositório; o botão **Relatar um problema**, na barra lateral do app, abre o formulário direto.

O jeito mais rápido: no app, clique em **Copiar diagnóstico** (ao lado do Monitoramento, ou no painel **Hardware & Pastas**, em Primeiros Passos) e cole o texto na Issue. Ele já traz a versão, o Windows, o processador, a memória RAM, as placas de vídeo, o modelo de IA, o espaço livre e as últimas linhas do `errors.log`, sem a sua pasta de usuário nem links assinados. Depois, informe:

- Origem do vídeo e modo de análise utilizado.
- Etapa em que ocorreu o problema.
- Mensagem de erro e, se possível, uma captura de tela.

Para problemas de instalação, consulte:

`%LOCALAPPDATA%\Serial ClipPRO\instalacao.log`

Para problemas ao atualizar pelo app, consulte também `%LOCALAPPDATA%\Serial ClipPRO\logs\atualizacao.log`.

Revise os logs antes de publicá-los e remova informações pessoais, tokens ou URLs privadas.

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

Abra http://127.0.0.1:8765. Para desenvolvimento com atualização automática, mantenha o backend ligado e execute `npm run dev` em `frontend`; acesse a URL indicada pelo Vite. Em **Arquivo**, clique em **Selecionar vídeo** para abrir o seletor do Windows (também no modo navegador local); o vídeo é usado diretamente, sem upload ou cópia. Em **Link**, cole a URL no campo digitável.

Fechar a aba do navegador não encerra o servidor. Para encerrar, pressione **Ctrl+C no terminal que executou `main.py`** e aguarde o retorno do prompt antes de iniciar novamente. O encerramento solicita cancelamento do pipeline e aguarda as tarefas terminarem; chamadas de modelos podem demorar a responder. Se a porta estiver ocupada, a inicialização informa o conflito sem abrir outra aba. No desktop, feche a janela após terminar/cancelar o processamento; revisões e previews também bloqueiam o fechamento enquanto estão ativos. Encerramento forçado pelo Gerenciador de Tarefas não garante a limpeza de subprocessos ou temporários.

### Testes

A pasta `tests/` reúne os testes automatizados (unittest). Eles usam mídia sintética gerada pelo FFmpeg e simulam a rede, o yt-dlp e os modelos de IA: não baixam nada nem carregam modelos. Na raiz do projeto, com o ambiente ativo:

```powershell
$env:CLIPPRO_DATA_DIR = "$env:TEMP\clippro-testdata"
$env:CLIPPRO_IDIOMA = "pt-BR"
python -m unittest discover -s tests
```

`CLIPPRO_DATA_DIR` mantém os dados dos testes fora da pasta do projeto. As verificações conferem as mensagens em português, então `CLIPPRO_IDIOMA` fixa esse idioma qualquer que seja o do Windows. A mesma suíte roda no GitHub Actions a cada push e pull request. Os testes que precisam do FFmpeg são pulados quando ele não está no PATH.

## Instalador - Windows x64

A distribuição usa um único `Serial-ClipPRO-X.Y.Z-Setup-x64.exe` (Inno Setup). A página de componentes mostra os essenciais (fixos) e as opções: modelos de IA e aceleração NVIDIA. Depois da cópia dos arquivos, o assistente executa `bootstrap.ps1` sem console, com `-Modelos` e `-Gpu`; o script emite linhas `@@PROGRESSO|pct|mensagem`, que o assistente usa na barra de progresso.

- Modelos são baixados pela API do Ollama; se o Ollama for antigo demais para um modelo, ele é atualizado e o download refeito. O mais forte entre os escolhidos vira o modelo da curadoria (`config_ia.json`).
- A aceleração NVIDIA baixa o pacote oficial `nvidia-cublas-cu12` do PyPI (SHA256 fixo) e extrai só `cublas64_12.dll` e `cublasLt64_12.dll` para `tools/cuda`; o CTranslate2 já traz o cuDNN.
- O atalho **Preparar ou reparar** roda a mesma preparação; sem escolha, mantém o modelo já configurado.

O programa fica em `%LOCALAPPDATA%/Programs/Serial ClipPRO/`, separado dos dados em `%LOCALAPPDATA%/Serial ClipPRO/`. Atualizações e desinstalação preservam vídeos, configurações e modelos. Feche o aplicativo após terminar/cancelar as operações antes de atualizar.

Para compilar, prepare um ambiente Python estável x64 chamado `build-env`, instale `requirements-build.lock.txt` (`pip install --require-hashes -r requirements-build.lock.txt`: cada pacote é conferido pelo SHA-256; ao mudar uma versão, rode `scripts/travar_hashes.py`), instale Inno Setup e execute `scripts/build_installer.ps1`. O resultado, seu SHA256 e sua assinatura (`.sig`) ficam em `dist/installer/`. O fluxo requer validação em Windows limpo antes de cada distribuição pública.

### Atualização pelo app

O botão **Verificar atualizações** consulta a última Release do GitHub (`/api/atualizacao/*`, `core/atualizacao.py`). O cabeçalho chama `/api/atualizacao/verificar` em silêncio 5 segundos depois de abrir e a cada 6 horas, e só acende o botão quando há versão nova; o download e a instalação dependem do clique no modal. As notas da Release são mostradas como Markdown (`NotasMarkdown.jsx`), só no idioma da interface (o trecho depois de `<a id="english"></a>` é o inglês). O instalador é baixado para `atualizacao/` na pasta de dados e só é aceito com uma assinatura Ed25519 válida sobre a versão, o nome do arquivo e o SHA-256; a chave pública vem embutida no app. Depois do download, um PowerShell oculto espera o processo do app encerrar e roda o instalador com `/SILENT /ATUALIZACAO=1`. Nesse modo, o instalador reabre o app ao final e roda o `bootstrap.ps1` como reparo (sem `-Modelos`), mantendo o modelo escolhido no app. Toda instalação apaga a `_internal` antes de copiar, para não sobrarem bibliotecas da versão anterior. A versão nova apaga o instalador baixado ao abrir.

Cada Release (tag `vX.Y.Z`) precisa anexar o instalador **e** o `.sig`; sem a assinatura, o app leva o usuário à página da Release. O `build_installer.ps1` assina com a chave privada de `CLIPPRO_CHAVE_ATUALIZACAO` ou `%USERPROFILE%\.serialclippro\chave-atualizacao.pem`, que nunca entra no repositório (`scripts/chave_atualizacao.py gerar` cria o par de chaves; o app também confia numa chave reserva guardada fora do PC, criada com `gerar reserva`, para as atualizações continuarem se a principal se perder; `-SemAssinatura` pula a assinatura, só para testes locais).

O instalador verifica assinaturas dos instaladores Microsoft/Ollama e o SHA256 do FFmpeg e do pacote NVIDIA. Não altera exclusões nem desativa o Defender. Registra diagnóstico em `instalacao.log`, `self-test.json` e `models-setup.json` na pasta de dados.

O desktop bloqueia fechamento enquanto o pipeline estiver ativo: cancele e aguarde antes de fechar. Uma segunda instância desktop usando a mesma pasta de dados é recusada. `CLIPPRO_DATA_DIR` permite escolher outro diretório de dados; no desenvolvimento, os dados ficam na raiz do projeto.

## Modos e custo

- **Híbrido:** varre o áudio e combina picos com cobertura temporal. Até 40 amostras de 90 segundos por padrão (60 minutos de áudio para transcrição). Pode perder acontecimentos fora das amostras. Se a fonte (sem a abertura ignorada) couber nesse limite, ela é transcrita inteira, de forma contínua, sem amostras. Nas maiores, um corte que encosta na borda de uma amostra ganha mais 30 segundos de transcrição além dela, para terminar a frase. O limite de amostras é diferente do limite de cortes gerados.
- **Picos:** uma amostra por pico de áudio; todas são avaliadas e os cortes saem pela nota.
- **Aprofundado** (`contexto` na API): prepara e transcreve toda a fonte em blocos; custa mais CPU e leitura de mídia.
- **Meus trechos** (`manual`): não há varredura nem curadoria; cada trecho marcado vira um corte e só ele é transcrito, para a legenda. Um arquivo sem áudio é aceito. Com `juntar`, os trechos (de um ou mais vídeos locais, até 5 vídeos e 3 minutos no total) são cortados, normalizados para o tamanho, a taxa de quadros e o áudio do primeiro vídeo e emendados num vídeo só (`core/montagem.py`), que segue como um único trecho; os pontos de emenda ficam na base de revisão e aparecem tracejados na aba Efeitos.

A varredura percorre toda a fonte, mesmo sem salvar a VOD integral; o ffmpeg grava a posição com `-progress`, e a barra avança de 15% a 25% durante a varredura. Na Twitch, a análise usa a variante só de áudio; na Kick, a menor qualidade de vídeo (mesmo áudio). Mapa de áudio, amostras transcritas e blocos avaliados ficam em cache: uma nova execução da mesma VOD só refaz o que mudou (o mapa é refeito se a VOD cresceu).

Depois, cada corte é extraído da fonte. Se o download ficar 60 segundos sem avançar (por exemplo, uma queda de conexão com a CDN), o FFmpeg é encerrado e o trecho inteiro é baixado de novo, em até 3 tentativas, para uma instabilidade de rede não travar nem derrubar a execução. A extração entra alguns segundos antes do corte e corta exato depois de decodificar: vídeo e áudio de fontes separadas (como na Twitch) saem sincronizados.

A curadoria envia cada bloco ao modelo configurado com o idioma da live e as prioridades do campo **O que procurar**. A resposta segue um esquema JSON; a fala-chave de cada momento é conferida na transcrição, momentos curtos são ampliados com a fala vizinha, candidatos adjacentes são fundidos e os limites são ajustados a frases completas e pausas. O corte mira até 90 segundos e só passa disso, até 120, para terminar a frase em andamento. Se a IA não aprovar nada, o app sugere trechos para revisão por sinais neutros (termos e foco informados, exclamações, perguntas, repetições, fala acelerada).

A renderização final e a revisão de legendas tentam NVIDIA NVENC, depois AMD AMF (`h264_amf`), depois Intel QuickSync (`h264_qsv`) e, se todos falharem, CPU com libx264; um encoder que falhar não é tentado de novo na sessão. O áudio é normalizado em duas passagens a -14 LUFS. As etapas com Ollama/Whisper verificam cancelamento nos pontos disponíveis; nem toda chamada é interrompida instantaneamente.

Antes de preparar a mídia, o pipeline verifica se o Ollama responde e se o modelo configurado está instalado. Falhas técnicas não são apresentadas como rejeição editorial; só blocos sem avaliação tornam a curadoria parcial.

## Estúdio e marca

O preview do estúdio junta **6 trechos de 10 segundos** espalhados pela VOD (em 10%, 26%, 42%, 58%, 74% e 90%), para conferir o enquadramento em momentos diferentes da live, como as câmeras diferentes de um podcast. Fontes curtas ou sem duração conhecida usam um trecho só (30:00 na Twitch, minuto 1 nas demais origens).

O enquadramento usa percentuais da imagem original. O preview acompanha a proporção da fonte e presets anteriores não são regravados automaticamente. O quadro da webcam pode ter qualquer formato: desenhe-o em volta da webcam como ela é (16:9, quadrada, vertical, panorâmica). A lupa mostra o espaço da webcam no corte como vai sair.

Na aba **Marca do Canal**, envie um PNG (até 5 MB, 4096 pixels por dimensão), ajuste tamanho/posição (pelos controles ou arrastando a marca na simulação) e salve. Pode ser logo ou texto transparente com o endereço do canal. A posição automática acompanha a divisão webcam/conteúdo; sem webcam, vale a posição vertical configurada. A simulação ilustra uma webcam 16:9, não o vídeo renderizado real. Cada nova execução recebe uma cópia estável da marca; não altera vídeos já gerados.

O envio de um PNG ativa a marca automaticamente. Para uma imagem já salva e desativada, marque **Aplicar marca aos cortes** e salve. Desmarcar e salvar desativa a aplicação. O terminal informa o estado da marca no início de cada execução.

Com o modo estúdio ativo, a webcam ocupa uma área 16:9 (1080 × 608) acima do conteúdo, sem cobri-lo. Um quadro 16:9 preenche essa área; em outros formatos, a webcam entra inteira e as sobras recebem a própria webcam desfocada, sem barras pretas e sem tirar espaço do conteúdo. Se, numa cena, a webcam estiver fora do quadro desenhado (deslocada ou do outro lado da tela), o detector de rostos a reencontra e o quadro vai junto, com o mesmo tamanho; só conta um rosto de tamanho compatível com a webcam e parado na cena, para personagens de jogo não confundirem. Sem um rosto confiável, vale o quadro desenhado. A lupa mostra o quadro reencontrado em cada cena. A montagem também troca sozinha por cena: com a câmera em tela cheia (um rosto grande na imagem), o corte vira um close vertical centrado no rosto; sem a webcam na cena (câmera desligada, tela de intervalo ou o streamer fora de quadro), fica só o conteúdo, no vertical inteiro. Cenas com menos de 1,5 s seguem a anterior. O conteúdo preenche toda a área abaixo, mantendo a proporção e cortando as laterais quando necessário, sem faixas de preenchimento. Sem webcam, o conteúdo ocupa o corte vertical inteiro. Nos dois casos, **Posição do conteúdo** (ou arrastar a moldura **Corte vertical** sobre o preview) escolhe qual parte da imagem fica no corte, da esquerda (0%) à direita (100%); o padrão é o centro (50%).

No **React** (Modo Estúdio → React), tudo isso vale, e o conteúdo também acompanha as pessoas do vídeo: em cada cena, um rosto parado no conteúdo, fora do quadro da webcam, com pelo menos 3,5% da largura da imagem e no mesmo lugar em duas das três amostras, vira o centro do recorte do conteúdo (e do corte vertical inteiro nas cenas só com conteúdo). Sem esse rosto, vale a **Posição do conteúdo**. Na Webcam + Conteúdo, o conteúdo fica sempre na posição escolhida.

Nos dois layouts, dois celulares ao lado da lupa mostram as montagens do corte (webcam + conteúdo; close ou só conteúdo), com a da cena atual acesa e marcada **Este plano**, e um aviso abaixo diz o que acontece na cena. **Pausar Preview**, abaixo do vídeo, congela o vídeo e todos os recortes no mesmo quadro (também no ajuste de enquadramento da Revisão).

O **Podcast** (Modo Estúdio → Podcast) é para podcasts e entrevistas com várias câmeras. Cada corte alterna sozinho, plano a plano, entre dois enquadramentos, escolhidos pelos rostos, sem marcar nada:

- Em cada troca de câmera (`scdet` do FFmpeg), o detector de rostos YuNet olha três quadros do plano, na CPU. A decisão vale para o plano inteiro, nunca quadro a quadro, para a imagem não tremer.
- **Close**, quando aparece um rosto grande: um corte vertical único centrado nele, com a legenda embaixo.
- **Tela dividida**, quando aparecem dois rostos ou mais (ou um pequeno, no plano aberto): os dois maiores viram as metades de cima e de baixo do corte, cada uma centrada na pessoa, com a legenda na emenda. **Inverter quem fica em cima** troca a ordem.
- No editor, a prévia mostra cada plano como o corte vai sair, com a mesma análise e as mesmas contas: os quadros do plano atual aparecem sobre o vídeo com nome e cor (**Esquerda** em ciano, **Direita** em amarelo, **Close** em lilás), e as montagens da tela dividida e do close ficam lado a lado, com a borda de cada parte na cor do seu quadro e a do plano atual marcada com **Este plano**. A análise do preview leva alguns segundos na primeira vez.
- No padrão, cada metade dá zoom no rosto (área de cerca de 6 vezes a largura do rosto, entre 30% e 50% da imagem, com espaço acima da cabeça). Se você ajustar as duas áreas 9:8 no editor (**Ajustar áreas da tela dividida**), o app mantém o tamanho e a altura delas e só as desliza até o rosto, sempre dentro da sua metade do vídeo.
- Planos sem rosto visível (pessoa de costas, só a mesa) e planos com menos de 1,5 s seguem o enquadramento anterior. Sem nenhum rosto no corte, ele sai inteiro em tela dividida.

A marca d'água fica sempre no topo. Se escolher Topo também para a legenda, confira sua posição em relação à logo. **Como Funciona**, no editor do Podcast, abre a seção do Podcast em **Como Usar**.

As legendas aparecem em grupos de até 5 palavras, quebrando em pausas e finais de frase. Escolha fonte, estilo, cor, tamanho e posição em [Personalização das legendas](#personalização-das-legendas). As posições descritas acima para o Podcast valem para **Automática** e **Divisão**; **Topo** e **Embaixo** substituem esse comportamento. Os tempos vêm da transcrição; mudar a aparência não corrige erros de reconhecimento ou sincronização.

## Revisão de cortes (teste)

![Editor da Revisão de Cortes com a barra de início e fim do corte e a legenda da fala atual](assets/readme/06_legendas_pt.webp)

Galeria e revisão usam a mesma ordenação: execuções mais recentes primeiro e número original do corte em ordem crescente dentro de cada execução. Edições não alteram essa ordem e exclusões não renumeram os demais. A revisão abre na lista de salvos; arquivos que existem apenas em Exportados ficam em um filtro separado. Os cards mostram a identificação da execução para distinguir números iguais de sessões diferentes.

A aba **Revisão de Cortes** abre os cortes com base disponível. **Revisar corte** abre o **Editar Corte**, em três abas:

- **① Texto e título:** a lista de legendas, com início e fim em segundos, **Início/Fim na posição atual** e **Ouvir trecho**; é possível corrigir texto, adicionar ou excluir legendas, e os tempos devem estar em ordem e sem sobreposição. O campo **Título no vídeo** traz a sugestão da IA (até 70 caracteres; vazio, o corte sai sem título). A prévia vertical monta o corte com o enquadramento e mostra o título e a legenda no estilo da Marca do Canal; arraste a legenda nela para mudar a altura só neste corte (**Voltar ao padrão da Marca** desfaz). A barra embaixo da prévia muda o início e o fim do corte: arraste as alças, digite os tempos ou use as setas de 0,1 s. Cortes novos guardam até 15 segundos antes e depois do intervalo escolhido; cortes antigos ficam limitados ao material já guardado. **Restaurar limites iniciais** volta à escolha original.
- **② Enquadramento:** o mesmo editor do Modo Estúdio sobre o original daquele corte: ligue ou desligue a webcam, escolha o layout, mova ou redimensione as áreas e mude a posição do conteúdo. A mudança vale só para aquele corte e fica salva na base de revisão dele depois de uma renderização válida; o padrão do Modo Estúdio não muda.
- **③ Efeitos:** pare o vídeo no ponto e escolha na biblioteca: **Velocidade** (0,5x a 4x, de uma vez), **Rampa de velocidade** (acelera e volta aos poucos), **Remover pedaço**, **Replay** e **Replay lento** (o lance se repete logo depois; a legenda some na repetição), **Congelar** (a imagem e o som param de 0,5 a 3 s), **Zoom de impacto** (no centro ou num canto), **Tremor** e as transições **Flash**, **Escurecer**, **Desfoque** e **Glitch**. Cada efeito vira um bloco na linha do tempo (faixas Áudio e tempo, Imagem e Transição, com a onda do áudio); clique no bloco para ajustar o começo, o fim e as opções, ou excluir. São até 40 efeitos por corte. Em cortes feitos com **Juntar os trechos**, linhas tracejadas marcam as emendas. A prévia dessa aba é rápida, no original horizontal; o resultado exato sai ao aplicar.

**Aplicar Correções**, no topo do editor, mostra o intervalo, os efeitos e a aparência da legenda para confirmar e refaz somente o intervalo escolhido, a composição vertical, os efeitos, o título, a marca e a legenda. Mantém a marca e o enquadramento salvos com o corte (ou o novo enquadramento escolhido) e aplica as **configurações atuais de legenda e título da Marca do Canal**, inclusive em cortes antigos. Após validação do vídeo, substitui o corte salvo. Cópias exportadas permanecem intactas: exporte novamente para atualizá-las. Em caso de erro de renderização, o vídeo anterior permanece disponível.

As bases ficam em `cache_revisao/<id único>/`: original horizontal (nos cortes novos, com a margem de 15 s), marca da execução e JSON com sessão, vídeo final, enquadramento e legendas. Novos pipelines usam apenas seus próprios temporários e não removem essas bases. Cortes gerados antes de existir a base de revisão aparecem como **Base indisponível** e não podem ser revisados.

A barra lateral reúne as páginas: em **Trabalho**, Pipeline & Cortes, Revisão de Cortes, Marca do Canal, Social • Publicar e Copyrights & Canais; em **Ajuda**, Primeiros Passos, Como Usar e Novidades; embaixo, **Relatar um problema**, **Apoiar o projeto**, **Limpar cache** e o espaço livre no disco. **Recolher** deixa só os ícones. **Como Usar** explica cada recurso com mais detalhes e dúvidas comuns, com uma imagem de exemplo no idioma da interface. As seções ficam numa barra lateral por categoria: **Começar** (A interface, Curadoria, Meus trechos, Marca do Canal), **Modo Estúdio** (Webcam + Conteúdo, React, Podcast) e **Depois do Corte** (Avaliação dos Cortes, Revisão de Cortes, Publicar). O botão **Como Funciona** no Pipeline, no Meus trechos, na galeria, na Marca do Canal, na Revisão de Cortes, na aba Social e no editor de cada layout abre a seção dele. **Primeiros Passos** fica com a preparação (dependências, modelo da IA, checklist) e termina com um atalho para a Curadoria. **Limpar cache** mostra no botão quanto espaço pode ser liberado (a partir de 100 MB) e, antes de confirmar, o que sai e o que fica. Remove só o que nenhum corte usa: bases de revisão de cortes que não estão mais em Prontos nem em Exportados, previews antigos do estúdio e sobras de execuções interrompidas. Ficam as bases dos cortes da galeria e de Exportados, o preview do vídeo aberto, os finais e as exportações. A limpeza também remove JSONs de transcrições/relatórios sem uso há mais de 30 dias, logs de atividade antigos e cache dos sites da aba Social, preservando os logins e o errors.log. Pipeline, aplicação de revisão e limpeza são mutuamente exclusivos.

Ao aplicar uma revisão, frases não editadas mantêm o tempo real de cada palavra; nas editadas e nas bases antigas, o tempo é estimado pelo tamanho de cada palavra.

Whisper **Small** transcreve as falas em todos os modos (no Meus trechos, só os trechos marcados), na GPU NVIDIA quando disponível e na CPU nos demais casos. O primeiro uso pode baixar o modelo.

## Galeria e desktop

Para selecionar vários cortes sem mirar em cada caixinha, **Ctrl + clique** em qualquer parte de um corte o marca ou desmarca, e **Shift + clique** marca todos os cortes entre o último clicado e este. O clique simples continua tocando o vídeo. **Abrir pasta**, ao lado de **Exportar Selecionados**, abre `Cortes_Exportados` no Explorador de Arquivos, para achar os cortes exportados na hora de enviá-los a outro lugar.

Na galeria, a exclusão libera os players antes de remover os arquivos. O resultado separa cortes excluídos, ausentes e bloqueados; as cópias em `Cortes_Exportados` são preservadas.

No desktop, **Baixar** abre o seletor nativo “Salvar como” e copia o corte para o destino escolhido. A exportação em lote continua usando `Cortes_Exportados` e informa essa pasta no modal de resultado. **Apoiar o projeto**, na barra lateral, abre os links de apoio (Pix, PayPal e Ko-fi) no navegador padrão.

**Texto para publicar**, em cada corte, pede ao Ollama (o mesmo modelo da curadoria) um título, uma descrição e hashtags a partir da fala do corte, no idioma da live e com os termos do jogo das configurações avançadas. Só roda no clique em **Sugerir com a IA**, com a geração parada. O texto é editável e fica salvo com o corte; **Sugerir de novo** troca e **Voltar ao texto anterior** desfaz.

No desktop, “Abrir site” da aba Social abre uma janela WebView2 separada do mesmo aplicativo; no navegador, abre outra aba. As sessões ficam no perfil local do WebView2 e essas janelas não recebem a ponte Python da interface principal. O pedido de arquivo dos sites é interceptado pelo protocolo de depuração do WebView2 (`Page.setInterceptFileChooserDialog`): o app abre o próprio seletor em `Cortes_Exportados` e entrega o arquivo com `DOM.setFileInputFiles`; se falhar, vale o seletor do Windows. O selo **Logado** confere só o nome do cookie de sessão de cada site, nunca o valor.

## Pastas e API

- `core/`: análise, transcrição, seleção, composição, marca e execução.
- `api/`: rotas, validação, marca e diagnóstico de dependências.
- `frontend/src/`: interface React.
- `desktop.py`: janela WebView2; `main.py`: servidor para navegador.
- `Cortes_Prontos/`, `Cortes_Exportados/`: vídeos; a exportação copia os MP4.
- `temp_clip_cache/`: previews e temporários; `transcricoes/`: cache completo.
- `relatorios_curadoria/`: decisões e tempos; `marca/`: PNG/configuração.
- `logs/`: diagnósticos do desktop. Cortes antigos não são apagados ao iniciar um processamento.
- `atualizacao/`: instalador baixado pelo atualizador, removido depois da atualização.

Os textos da interface ficam em `frontend/src/i18n/` (`pt.js`, `en.js`); as mensagens do backend exibidas na tela ficam em `core/textos.py` e seguem o idioma da interface.

Rotas principais: `POST /api/iniciar-pipeline`, `POST /api/stop-pipeline`, `GET /api/status`, `GET /api/clips`, `POST /api/gerar-preview`, `GET/POST /api/studio-config`, `POST /api/exportar-selecionados`, `POST /api/deletar-selecionados`, `GET /api/relatorios-curadoria/{nome}`, `GET/PUT/DELETE /api/marca`, `GET/PUT /api/marca/imagem`, `GET /api/ambiente`, `GET/PUT /api/social`, `GET/PUT /api/ia`, `GET/PUT /api/interface`, `GET /api/atualizacao/verificar`, `GET /api/atualizacao/status`, `POST /api/atualizacao/{baixar,cancelar,instalar}`.

Parâmetros do pipeline: `entrada`, `max_cortes`, `ignorar_inicio_segundos`, `modo_curadoria` (`hibrido`, `contexto`, `picos` ou `manual`), `trechos` (no modo manual: início, fim e, ao juntar, a `fonte` de cada trecho), `juntar`, `termos_jogo`, `limite_amostras`, `idioma`, `foco`.

## Diagnóstico

O executável aceita `--self-test`: verifica imports, frontend, runtime WebView2, o acesso à Kick (curl_cffi), a presença e o carregamento do YuNet incluído no pacote e a verificação de assinatura do atualizador sem abrir janela nem baixar modelos; grava `self-test.json` na pasta de dados. Não valida a renderização da janela nem o pipeline completo.

---

## Code signing policy

Os downloads oficiais são publicados nas Releases deste repositório e indicados em [serialclip.pro](https://www.serialclip.pro/). A versão 3.5.0 usa assinatura Ed25519 nas atualizações pelo app; não possui assinatura Authenticode do Windows. A assinatura pela SignPath Foundation está em preparação e ainda não foi aprovada. Consulte a [política de assinatura](.github/CODE_SIGNING.md#política-de-assinatura) e a [política de privacidade do aplicativo](PRIVACY.md#política-de-privacidade-do-serial-clippro).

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

Código sob licença [MIT](LICENSE): uso, modificação e redistribuição livres, inclusive comercial, mantendo o aviso de copyright. Componentes de terceiros permanecem sujeitos às respectivas licenças; veja [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). Bangers, Anton, Oswald, Space Grotesk, Orbitron, Audiowide e Freckle Face usam SIL Open Font License 1.1; Permanent Marker e Schoolbell usam Apache License 2.0. Créditos e licenças completas acompanham os arquivos em [assets/fonts](assets/fonts).

Desenvolvido por **SerialHealer**.
