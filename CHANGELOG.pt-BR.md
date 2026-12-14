# Histórico de versões

[English](CHANGELOG.md) | [Português](CHANGELOG.pt-BR.md)

Notas das versões, da mais recente para a mais antiga. As entradas descrevem cada lançamento; para conhecer os recursos atuais e as instruções de uso, veja o [README em português](README.pt-BR.md).

## Serial ClipPRO 3.5.1

- **Efeito com menos de 0,3 s:** os botões **Começa aqui** e **Termina aqui** podiam deixar um efeito com 0 s, ou com o começo depois do fim, e o bloco aparecia maior do que era. O **Aplicar** recusava com "Cada efeito precisa de pelo menos 0,3 s.", sem mostrar qual. Agora os botões param no mínimo de 0,3 s, um efeito curto aparece em âmbar, o bloco tem o tamanho real e um efeito de exatos 0,3 s não some mais da linha do tempo. Relatado por um usuário.
- **Edição de Cortes numa página própria:** os efeitos saíram da Revisão de Cortes e ganharam uma página na barra lateral. A Revisão fica com ① **Texto e título** e ② **Enquadramento**. Na galeria, cada corte tem **Revisar** e **Editar**, que abrem a página certa já com o corte.
- **Arrastar as bordas dos efeitos:** na linha do tempo, arraste o começo ou o fim de um bloco, com a mesma regra dos botões: pelo menos 0,3 s, dentro do corte, e parando na borda de outro efeito que mexe no tempo.
- **Carrossel de modos:** a Seleção dos cortes virou um carrossel acima das Configurações do Pipeline, com setas e teclado. A cor do modo tinge o painel, a página e o **Iniciar**.
- **Detalhes:** a dica da biblioteca de efeitos não empurra mais os botões ao passar o mouse, e a confirmação do Aplicar usa vírgula decimal em português.
- **Como Usar:** seção nova da Edição de Cortes e imagens novas da Interface, Curadoria e Revisão de Cortes.

## Serial ClipPRO 3.5.0

- **Meus trechos (novo modo, sem IA):** quando você já sabe o que quer, marque os trechos assistindo ao vídeo num player com linha do tempo (**Início aqui**, **Novo trecho aqui**) ou digite os tempos. Cada trecho, de 3 segundos a 3 minutos, vira um corte. O Ollama nem precisa estar aberto, e um vídeo sem áudio é aceito. Se o formato do vídeo não abrir no player, **Preparar cópia para o player** cria uma cópia leve para assistir e marcar.
- **Juntar trechos num corte só:** no Meus trechos, a chave **Juntar os trechos num vídeo só** emenda trechos de até 5 vídeos do computador, na ordem da lista, num corte de até 3 minutos. Um vídeo em outra orientação entra inteiro, com fundo desfocado. A pedido da comunidade.
- **Editar Corte em três abas:** na Revisão de Cortes, o editor agora tem ① **Texto e título**, ② **Enquadramento** e ③ **Efeitos**. A prévia vertical monta o corte com o enquadramento e mostra o título e a legenda no estilo da Marca do Canal.
- **Efeitos:** na aba ③, pare o vídeo no ponto e escolha **Velocidade** (0,5x a 4x), **Rampa de velocidade**, **Remover pedaço**, **Replay** ou **Replay lento**, **Congelar**, **Zoom de impacto** (no centro ou num canto), **Tremor** ou uma transição (**Flash**, **Escurecer**, **Desfoque**, **Glitch**). Cada efeito vira um bloco numa linha do tempo com a onda do áudio. A legenda acompanha a velocidade e some durante o replay. Nos cortes juntados, linhas tracejadas marcam as emendas.
- **Título no vídeo:** a IA da curadoria sugere uma frase para cada corte, que fica fixa durante o corte inteiro. Ligue em **Título nos cortes**, na Marca do Canal (vem desligado), e mude ou apague o título de cada corte na Revisão.
- **Posição da legenda por corte:** na prévia vertical da Revisão, arraste a legenda para mudar a altura só daquele corte; **Voltar ao padrão da Marca** desfaz.
- **Texto para publicar:** em cada corte da galeria, a IA sugere título, descrição e hashtags no idioma da live. O texto é editável, fica salvo com o corte e é copiado num clique.
- **Ver em etapas:** um caminho guiado e opcional no Pipeline (Origem, Formato, Análise e Momentos). **Painel completo** volta à tela de sempre.
- **Vídeo inteiro no corte vertical:** sem o Modo Estúdio, escolha entre **Preencher a tela** (como antes) e **Vídeo inteiro**, com fundo desfocado ou preto, sem cortar as laterais.
- **Tempo estimado:** o Monitoramento mostra uma previsão para a sua máquina, a partir das últimas gerações nela, no lugar do Total registrado.
- **Interface única:** a interface compacta, com a barra lateral, passa a ser a única; o layout clássico saiu.
- **Relatar um problema:** um botão na barra lateral abre o formulário de problema do GitHub, com a versão do app já preenchida.
- **Espaço livre no disco:** o fim da barra lateral mostra o espaço livre do disco dos cortes, em âmbar abaixo de 10 GB e em vermelho abaixo de 2 GB.
- **Ollama sem conta:** o cartão do modelo de IA, em Primeiros Passos, e a tela final do instalador explicam que o Ollama não pede conta nem tem limite de uso, e que continua rodando na bandeja depois de fechar a janela.
- **Vídeo de celular gravado em pé:** o Modo Estúdio agora considera a marca de rotação do arquivo e monta o enquadramento na orientação certa.
- **Vídeo de celular em HDR ou 10 bits:** vídeos gravados em HDR (HLG ou PQ) ou em 10 bits, comuns nos celulares recentes, agora viram vídeo comum de 8 bits, com as cores ajustadas. Antes, o corte podia falhar em placas de vídeo AMD e não tocar no player do app.
- **Como Usar:** seção nova do Meus trechos, e as seções da Curadoria, Revisão de Cortes, Marca do Canal, Avaliação dos Cortes e Publicar refeitas com as telas de hoje. As imagens do guia não ficam mais presas numa versão antiga guardada pelo app.

## Serial ClipPRO 3.4.1

- **Botão Link à vista em telas menores:** na interface de sempre, o seletor **Arquivo | Link** das Configurações não é mais cortado em janelas estreitas; sem espaço, ele desce para baixo do título.

## Serial ClipPRO 3.4.0

- **Modo Compacto (novo, opcional):** a chave **Compacto**, no topo, troca para uma interface em que cada página cabe numa tela. Uma barra lateral reúne os lugares fixos (Trabalho, Ajuda, Apoiar o projeto e Limpar cache) e abre ou recolhe num clique; recolhida, os ícones navegam direto. Toda página abre com o mesmo título e uma linha de explicação. A interface de sempre continua disponível: é só desligar a chave. Nas próximas versões, o Compacto deve virar a interface padrão.
- **Pipeline numa tela (Compacto):** configurações, monitoramento e o Modo Estúdio lado a lado. O Estúdio fica na horizontal, com o vídeo, os celulares e a lupa na altura da linha, e um erro no preview não encolhe mais o vídeo nem os celulares.
- **Revisão de Cortes numa tela (Compacto):** o editor, com o Estúdio na horizontal, cabe na janela sem rolar.
- **Novidades:** uma aba nova com o histórico de versões dentro do app. Ela lê as notas do GitHub na versão publicada mais recente (sem internet, usa a cópia que vem no app) e marca as versões mais novas que a sua.
- **Modelo de IA numa lista:** nos Primeiros Passos, os modelos instalados no Ollama aparecem numa lista sempre aberta, com perfil, **Em uso**, memória de vídeo e o aviso de quando não cabe na placa. Clique e confirme em **Selecionar**. No Compacto, o painel Hardware & Pastas fica ao lado, e o indicador da IA no topo abre essa página.
- **Copiar diagnóstico à vista:** no Compacto, o botão também fica no card Monitoramento do Pipeline.
- **Galeria:** o título agora é só **Galeria**, e o cabeçalho tem a mesma arrumação em português e em inglês. A dica do Ctrl/Shift aparece ao passar o mouse no contador.
- **Licenças de terceiros:** a aba Copyrights & Canais leva direto ao arquivo com as licenças de terceiros.
- **Marca do canal nas cenas da Webcam + Conteúdo:** com a marca em **Divisão**, nas cenas em que o app troca para só conteúdo ou para o close (a webcam sumiu, por exemplo), ela sobe para o topo, em vez de ficar parada no meio da tela. Quando a webcam volta, a marca volta para a divisão. Vale para os cortes novos e para os refeitos na Revisão de Cortes.

## Serial ClipPRO 3.3.0

- **Legenda arrastável:** na simulação da Marca do Canal, arraste a legenda para cima ou para baixo (ou use as setas do teclado). Ela vira **Personalizada** e a altura, entre 5% e 95%, vale em todas as montagens, inclusive no Podcast. É salva ao soltar.
- **Interface das plataformas:** os botões **Shorts**, **Reels** e **TikTok** acima da simulação desenham onde cada app mostra controles, textos e a coluna de botões, e uma mensagem diz se a legenda está livre ou o que a cobre. É só um guia: não muda o corte. Reels vale para Instagram e Facebook.
- **Sem legenda:** a chave **Legenda nos cortes** desliga a legenda queimada nos cortes novos e nos refeitos na Revisão de Cortes. A transcrição continua, porque a curadoria depende dela, e as escolhas de legenda ficam guardadas.
- **Legenda menor por inteiro:** o tamanho vai de 50% a 130%. Abaixo de 100%, a letra e a largura encolhem juntas: a legenda continua centralizada e sobram bordas dos lados. Acima de 100%, só a letra cresce.
- **O Windows não suspende no meio de uma execução:** enquanto o pipeline roda, o app pede ao Windows para não suspender, como um player de vídeo. A tela pode apagar, e o perfil de energia não muda.
- **O app lembra as escolhas da última execução:** modo da curadoria, limite de cortes, amostras, termos, ignorar o início, origem e plataforma do link. O vídeo escolhido não é lembrado.
- **Copiar diagnóstico:** no painel Hardware & Pastas, um clique copia versão, Windows, processador, RAM, placas de vídeo, modelo de IA, espaço livre e as últimas linhas do errors.log, prontos para colar numa Issue. A pasta do usuário e os links assinados saem do texto.
- **Espaço em disco:** o pipeline confere o espaço antes de baixar ou transcrever e, abaixo de 2 GB, para com uma frase que indica o Limpar cache. Disco cheio no meio da execução vira uma frase clara, e os cortes prontos ficam.
- **Erros mais claros:** uma falha ao desenhar uma aba mostra uma tela com **Tentar de novo**, e as outras abas continuam funcionando. "Failed to fetch" vira "O ClipPRO não respondeu", e os erros inesperados aparecem numa frase traduzida, com o detalhe no errors.log.
- **Links:** a plataforma é decidida pelo endereço do site, e um link colado sem o "https://" passa a funcionar.
- **Exportação e estúdio mais seguros:** a exportação copia primeiro para um temporário, e uma falha no meio nunca deixa um vídeo cortado em Exportados. O enquadramento salvo é conferido ao abrir, e presets antigos em pixels são convertidos.
- **Atualizador com chave reserva:** além da chave que assina as versões, o app conhece uma reserva guardada fora do PC, para as atualizações continuarem se a principal se perder.
- **Ko-fi** no cabeçalho do app, ao lado do Pix e do PayPal.
- **Pacotes conferidos:** o instalador é montado só com pacotes do Python conferidos pelo SHA-256, e o filelock foi atualizado para a 4.3.0.

## Serial ClipPRO 3.2.5

- **Revisão de Cortes:** a antiga Revisão de Legendas agora ajusta também o início e o fim de cada corte. Cortes novos guardam até 15 segundos antes e depois; **Reproduzir seleção** confere o intervalo e **Restaurar limites iniciais** volta à escolha original. As legendas acompanham os novos tempos. Cortes antigos podem ser ajustados dentro do material já salvo.
- **Cada corte baixado uma vez só:** a margem da revisão vem no mesmo download do corte, em vez de um segundo download. Se guardar a margem falhar, o corte fica salvo sem ela e a execução continua.
- **YouTube mais estável:** o áudio baixado é reaproveitado no pipeline e na extração dos cortes, e os links só são consultados de novo quando falham, o que evita bloqueios por excesso de consultas. Quando o YouTube bloqueia a rede ("confirme que você não é um robô"), o app mostra uma frase clara em vez de um erro genérico.
- **Escolha da plataforma no pipeline:** no modo Link, botões de YouTube, Twitch e Kick mostram um exemplo de link de cada uma, e um link colado escolhe a plataforma sozinho.
- **Avisos e licenças de terceiros** vão junto no pacote instalado.
- **Registro mais completo:** o andamento do pipeline (fonte, transcrição, rostos, IA e FFmpeg) vai para o desktop.log, com data e categoria.
- **Notificação:** a engrenagem ao lado do idioma vira um sino. O painel pede uma estrela no GitHub, mostra como é o botão Star e abre o repositório no seu navegador. Ele abre sozinho ao iniciar o app até você marcar **Já apoiei**.

## Serial ClipPRO 3.2.4

- **Mais opções de legenda:** nove fontes, Clássico e Destaque para cada uma, dez cores, tamanho ajustável e quatro posições, com grade de fluxogramas por fonte e simulação interativa na Marca do Canal.
- **Revisão de Legendas mais clara:** o editor identifica sua prévia simplificada e mostra fonte, estilo, cor, tamanho e posição atuais antes de gerar novamente o corte. A marca e o enquadramento salvos com o corte são mantidos, salvo quando você altera seu enquadramento.
- **Pipelines mais resistentes:** operações de áudio travadas são monitoradas, falhas passageiras da curadoria permitem nova tentativa, o cancelamento responde durante a curadoria e os processos filhos do FFmpeg também são encerrados. Falhas no detector de rostos usam o enquadramento configurado.
- **Correções no preview e na reprodução:** o estúdio espera a geração do preview; players pausados deixam de prender os arquivos de mídia. O Whisper instalado carrega do disco e o `av` foi atualizado para 18.1.1.
- **Estado da IA mais claro:** vermelho indica Ollama indisponível; amarelo indica Ollama disponível com o modelo selecionado ausente. A consulta verifica a lista de modelos instalados, sem garantir o sucesso de cada resposta.
- **Cache e diagnóstico:** a limpeza inclui JSONs de transcrições/relatórios sem uso há mais de 30 dias, logs de atividade antigos e cache dos sites da aba Social, preservando os logins. Erros esperados têm mensagens mais claras e o self-test do pacote verifica o modelo de rostos YuNet.

## Serial ClipPRO 3.2.3

- **Cortes que terminam a frase:** vídeos que cabem no limite de amostras do Híbrido são transcritos inteiros, sem emendas. Nas VODs maiores, quando um corte encosta na borda de uma amostra, o app transcreve a fala seguinte para fechar a frase. Um corte só passa dos 90 segundos, até 120, para terminar a frase em andamento.
- **Aba React:** para conteúdo de reação. Funciona como a Webcam + Conteúdo, e o conteúdo segue o rosto das pessoas do vídeo em cada cena. A Webcam + Conteúdo continua com a posição escolhida, o certo para jogos.
- **Prévia montada no estúdio:** na Webcam + Conteúdo e no React, dois celulares ao lado da lupa mostram o corte como vai sair (webcam + conteúdo, e close ou só conteúdo), com **Este plano** na cena atual. **Pausar Preview** congela o vídeo e todos os recortes para enquadrar com calma.
- **Limpar cache mais esperto:** remove só o que nenhum corte usa (bases de cortes apagados, previews antigos e sobras de execuções interrompidas) e mostra no botão quanto espaço dá para liberar.
- **Mais estabilidade:** cortes de VODs da Twitch saem com vídeo e áudio sincronizados; o preview do estúdio não trava numa queda de rede; a sugestão de onde está a webcam não gruda mais na borda; um vídeo local movido mostra um aviso claro em vez de abrir outro arquivo; os erros de link mais comuns aparecem numa frase clara.

## Serial ClipPRO 3.2.2

- **Nota de 0 a 10 em cada corte:** os cortes aprovados pela IA ganham uma nota num círculo colorido (vermelho de 0 a 3, amarelo de 4 a 7, verde de 8 a 10). Em **Ver avaliação** ficam as notas parciais e o motivo. **Ordenar por nota** põe os melhores primeiro na galeria, e a Revisão de Legendas segue a mesma ordem.
- **Publicar sem procurar arquivo:** na aba **Social • Publicar**, o seletor de arquivos do YouTube, do TikTok e dos outros sites já abre na pasta Cortes_Exportados. Cada site mostra o selo **Logado** quando a sessão está salva no app.
- **Como Usar reorganizado:** seções por categoria (Começar, Modo Estúdio e Depois do Corte), com as novas seções Curadoria, Marca do Canal, Avaliação dos Cortes, Revisão de Legendas e Publicar. O botão **Como Funciona** aparece ao lado de cada recurso e abre a seção dele.
- **Atualizações em destaque:** o app confere sozinho, em segundo plano, se há versão nova, e o botão acende quando há. As notas da versão aparecem formatadas, no idioma da interface.
- **Primeiros Passos mais direto:** fica só a preparação, com um atalho para a Curadoria.

## Serial ClipPRO 3.2.1

- **YouTube em redes restritas:** os cortes sempre vêm de um formato com imagem. Quando a rede só libera o áudio (comum com VPN ou CGNAT), o app avisa logo no início, com uma mensagem clara, em vez de falhar no fim da renderização.
- **Link recusado ganha nova chance:** se a plataforma recusar o download de um corte (403) ou o link vencer, o app pede links novos antes de tentar de novo, em vez de repetir o recusado e perder a execução.
- **Seleção mais rápida na galeria:** **Ctrl + clique** num corte o marca ou desmarca, e **Shift + clique** marca um intervalo inteiro, sem precisar mirar em cada caixinha.
- **Abrir pasta:** o botão **Exportar Selecionados** ganhou uma segunda metade que abre a pasta de exportação no Explorador de Arquivos, pronta para enviar os cortes a qualquer lugar.
- **Editor da webcam:** nas cenas sem a webcam, a lupa fica escurecida, e nas cenas em close a moldura do conteúdo some, igual ao que o corte vai mostrar.
- **yt-dlp atualizado** (2026.11.23), testado de ponta a ponta com VODs do YouTube, da Twitch e da Kick; o download do áudio do YouTube ficou cerca de duas vezes mais rápido.
- **Logs mais estáveis:** as mensagens não usam mais emojis, que podiam interromper uma execução quando a saída era gravada em arquivo.

## Serial ClipPRO 3.2.0

- **Podcast com rastreamento facial:** o Automático escolhe sozinho, a cada troca de câmera, entre close centrado no rosto e tela dividida com cada pessoa centralizada, pelo detector de rostos YuNet. Não é mais preciso marcar quadros de referência. A prévia do editor mostra cada plano como vai sair: os quadros **Esquerda**, **Direita** e **Close** com nome e cor sobre o vídeo, e as montagens da tela dividida e do close lado a lado, com a do plano atual marcada **Este plano**.
- **Webcam em qualquer formato:** o quadro da webcam deixa de ser travado em 16:9. Webcams verticais, quadradas ou panorâmicas entram inteiras no espaço 16:9 do corte, e as sobras recebem a própria webcam desfocada, sem barras pretas.
- **Webcam + conteúdo por cena:** se a webcam mudar de lugar numa cena, o app a reencontra pelo rosto (um clique no quadro "Webcam reencontrada" leva o seu quadro para lá). Com a câmera em tela cheia, a cena vira close no rosto; sem a webcam, fica só o conteúdo.
- **Como Usar:** seções da Webcam + conteúdo e do Podcast com imagem de exemplo, passos e dúvidas; **Como Funciona**, em cada editor, abre a seção dele.
- **Salvar antes de gerar:** o enquadramento alterado e não salvo é salvo ao iniciar a geração, e o editor avisa quando há alterações pendentes.
- **Marca d'água:** pode ser posicionada arrastando-a na simulação.
- **Atualizador:** valida o certificado do GitHub pelo próprio Windows, resolvendo o erro "CERTIFICATE_VERIFY_FAILED" em alguns PCs.
- **Vídeo sem áudio:** um arquivo local sem trilha de áudio é avisado logo no início, com uma mensagem clara.
- **Segurança:** dependências atualizadas (Pillow, certifi, filelock e outras), com todos os alertas do Dependabot resolvidos.

## Serial ClipPRO 3.1.0

- **Modo Podcast:** em Modo Estúdio → **Podcast**, podcasts e entrevistas com várias câmeras ganham tela dividida no plano aberto e um corte vertical único no close, alternando sozinhos, plano a plano. Marque um quadro aberto e um close em **Automático**, e o app reconhece cada câmera comparando cada plano com eles, sem detecção de rosto.
- **Como Usar:** uma aba nova, ao lado de **Primeiros Passos**, explica cada recurso com mais detalhes, com dúvidas comuns e um vídeo curto de exemplo no idioma da interface. **Como Funciona**, no editor do Podcast, abre direto nessa seção.
- **Marca d'água no topo:** a nova posição **Topo** deixa a marca fixa em cima do corte. O Podcast usa sempre essa posição, para a marca não disputar espaço com a legenda.
- **Downloads mais estáveis:** se a extração de um corte ficar 60 segundos sem avançar (por exemplo, numa queda de conexão com a CDN da Twitch), o FFmpeg é encerrado e o trecho é baixado de novo, em até 3 tentativas, em vez de travar a execução.
- **Preview do estúdio em 6 trechos:** o preview junta trechos de 10 segundos de pontos diferentes da VOD, para conferir o enquadramento em momentos e câmeras diferentes.

## Serial ClipPRO 3.0.1

- **Atualização pelo próprio app:** o botão **Verificar atualizações**, ao lado da versão, mostra se há versão nova e o que mudou, e instala com um clique. O app só confere quando você pede e só atualiza se você quiser. Cada instalador é verificado pela assinatura digital antes de rodar, e vídeos, configurações e o seu modelo de IA são mantidos.
- **Interface em inglês:** o seletor **PT | EN**, abaixo do cabeçalho, traduz a interface inteira, inclusive as mensagens do processamento. O instalador também está em português e inglês: o idioma escolhido nele é o que o app usa ao abrir (sem escolha, segue o do Windows).
- **Recorte vertical fora do centro:** arraste a moldura para escolher qual parte do conteúdo aparece no corte, ideal para HUDs, chats ou ação fora do centro.
- **Enquadramento por corte:** na **Revisão de Legendas**, corrija a webcam ou o recorte de um corte específico quando a câmera mudou de lugar ou de tamanho na live, sem reprocessar a VOD e sem mudar os outros cortes.
- **Placas AMD e Intel:** a renderização agora usa AMD AMF (testado em placa Radeon) e Intel QuickSync, além da NVIDIA NVENC, e recorre à CPU quando nenhuma está disponível. O seletor de modelos também passou a ler a memória de vídeo das placas AMD.
- **Progresso mais claro:** em VODs longas, a barra avança enquanto o áudio é mapeado e mostra o ponto que está sendo lido (ex.: "04:12:30 de 11:31:59"). O idioma da live fica sempre visível ao lado de **Configurações avançadas**, e o card **IA Engine** mostra o modelo de IA em uso.

## Serial ClipPRO 3.0.0

- **Curadoria refeita:** cortes que começam e terminam em frases completas, momentos curtos ampliados com o contexto ao redor e a fala-chave de cada corte conferida na transcrição.
- **Modelo de IA à sua escolha:** Gemma 4 12B (recomendado), Llama 3.1 8B (leve) e outros; escolha na instalação e troque quando quiser no app.
- **Idioma da live** e **O que procurar**, com modelos prontos para MMORPG, FPS, Just Chatting e Podcast.
- **Legenda em destaque:** a palavra que está sendo falada cresce; o estilo clássico continua disponível na aba Marca.
- **Kick:** VODs com o identificador novo funcionam, e links de live são recusados com a orientação de usar o VOD.
- **Mais rápido:** transcrição na GPU NVIDIA (opcional na instalação) e etapas já feitas reaproveitadas ao processar a mesma VOD de novo.
- **Instalador personalizável:** você escolhe os modelos e a aceleração NVIDIA, e a preparação acontece dentro do assistente, com barra de progresso.
