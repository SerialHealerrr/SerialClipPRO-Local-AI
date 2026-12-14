# Serial ClipPRO privacy policy

**English** | [Português](#política-de-privacidade-do-serial-clippro)

This policy describes the desktop application and its installer as of version 3.5.1. The project's public website and third-party websites opened by the application have separate network behavior and policies.

## Local processing and storage

Speech transcription and curation run locally with Whisper and the local Ollama service. Serial ClipPRO does not upload source videos, transcripts or curation prompts to the maintainer's server. A selected online VOD is retrieved from its source platform for processing. Local files are read from the selected path.

If the user configures Ollama to use a remote service or a cloud-backed model, requests to that service follow its configuration and provider's policy; the local-processing description assumes local models and a local Ollama endpoint.

Clips, review sources, transcripts, configuration, diagnostic logs and website profiles are stored on the computer. Installed builds normally use `%LOCALAPPDATA%/Serial ClipPRO`; development uses the project folder unless `CLIPPRO_DATA_DIR` is set. Social website sessions are saved in the local WebView2 profile. The app checks cookie names to indicate saved sessions; it does not send cookie values to the maintainer. Publishing through a social website is a manual user action.

## Network requests

- **At startup and while open:** the interface loads its logo from a Twitch CDN. It checks GitHub for a newer Release about five seconds after opening and every six hours. These requests expose ordinary connection information, such as IP address and request headers, to the provider. They do not include the user's videos or transcripts. Version 3.5.1 has no in-app switch to disable these automatic requests; failed requests do not prevent local processing.
- **Installation and repair:** setup downloads missing components, chosen Ollama models and the Whisper model. Providers include Microsoft, Ollama and its model registry, Hugging Face, the FFmpeg distribution provider, and Python package infrastructure. Optional NVIDIA acceleration downloads the NVIDIA cuBLAS package from Python package hosting. Downloads can occur again if a component is absent or incomplete.
- **Online video processing:** requests go to the VOD's platform and associated CDNs. Platforms may receive the selected video URL, connection information and other request data necessary to retrieve it.
- **Updates:** viewing release information contacts GitHub; downloading and installing an update require user action. Installers are downloaded from GitHub's release infrastructure and checked with the app's Ed25519 verification.
- **Social, support and donation links:** opening these services connects directly to the selected third party, which controls its own login, cookies, uploads and payment handling. The maintainer does not receive those passwords or payment details through the app.

No application analytics or automatic diagnostic-upload mechanism is implemented in the current application source. Logs can contain local paths, filenames and processing details; inspect them before sharing them in a public issue. The automatic logo and update requests above still occur even though the app does not implement analytics.

## Third-party services

Relevant policies include [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Microsoft](https://privacy.microsoft.com/privacystatement), [Twitch](https://www.twitch.tv/p/en/legal/privacy-notice/), [Google and YouTube](https://policies.google.com/privacy), [Hugging Face](https://huggingface.co/privacy), [Ollama](https://ollama.com/privacy) and [NVIDIA](https://www.nvidia.com/en-us/about-nvidia/privacy-policy/). Other video platforms, social sites and donation services provide their own policies on their respective websites. Downloads and embedded services are subject to their providers' terms, licenses and privacy policies.

## Retention and contact

Use Clear cache to remove eligible temporary files and old caches. It preserves clips, exports and website logins. Uninstalling the application preserves its data and AI models; remove those separately if you want to erase them, and consider whether Ollama or other applications share a model. Third-party services retain account data under their own policies.

Privacy questions: contato.serialhealer@gmail.com. For a vulnerability or suspected tampering, use the [security policy](.github/SECURITY.md).

## Política de privacidade do Serial ClipPRO

Esta política descreve o aplicativo desktop e o instalador na versão 3.5.1. O site do projeto e os serviços de terceiros abertos pelo app têm comportamento de rede e políticas próprios.

### Processamento e armazenamento locais

A transcrição e a curadoria usam Whisper e o serviço local do Ollama. O Serial ClipPRO não envia vídeos, transcrições ou prompts da curadoria para um servidor do mantenedor. VODs online são obtidas na plataforma de origem; arquivos locais são lidos no caminho escolhido.

Se o usuário configurar o Ollama para um serviço remoto ou modelo em nuvem, os pedidos seguem essa configuração e a política do provedor; a descrição de processamento local pressupõe modelos e endpoint locais.

Cortes, bases de revisão, transcrições, configurações, logs e perfis dos sites ficam no computador. A instalação normalmente usa `%LOCALAPPDATA%/Serial ClipPRO`; o desenvolvimento usa a pasta do projeto, salvo configuração de `CLIPPRO_DATA_DIR`. As sessões dos sites ficam no perfil local do WebView2. O indicador de sessão consulta nomes de cookies, sem enviar seus valores ao mantenedor. Publicar nos sites exige ação manual do usuário.

### Conexões de rede

- **Ao abrir e durante o uso:** a interface carrega sua logo de uma CDN da Twitch. Consulta novas versões no GitHub cerca de cinco segundos após abrir e a cada seis horas. Os provedores recebem dados comuns da conexão, como IP e cabeçalhos, sem os vídeos e transcrições. A versão 3.5.1 não oferece um controle no app para desligar essas consultas automáticas; falhas nessas conexões não impedem o processamento local.
- **Instalação e reparo:** são baixados componentes ausentes, modelos escolhidos do Ollama e o Whisper. Participam Microsoft, Ollama e seu registro de modelos, Hugging Face, o distribuidor do FFmpeg e a infraestrutura de pacotes Python. A aceleração NVIDIA opcional baixa o pacote cuBLAS. Componentes ausentes ou incompletos podem exigir novos downloads.
- **VODs online:** a plataforma e suas CDNs recebem os pedidos necessários para obter o vídeo, incluindo a URL escolhida e dados da conexão.
- **Atualizações:** a consulta usa o GitHub; baixar e instalar exigem ação do usuário. Os instaladores vêm da infraestrutura de Releases e passam pela verificação Ed25519 do app.
- **Redes sociais, apoio e doações:** abrir um serviço conecta o usuário diretamente ao terceiro, que controla login, cookies, uploads e pagamentos. O app não fornece essas senhas ou dados de pagamento ao mantenedor.

O código atual do aplicativo não implementa analytics nem envio automático de diagnóstico. Logs podem conter caminhos, nomes de arquivos e detalhes do processamento: revise-os antes de publicar em uma Issue. A ausência de analytics não elimina as conexões automáticas de logo e atualização descritas acima.

### Serviços de terceiros e retenção

As políticas dos principais serviços estão vinculadas na seção em inglês acima. Plataformas de vídeo, redes sociais e serviços de doação também informam suas políticas nos respectivos sites. Downloads e serviços incorporados seguem os termos, licenças e políticas dos provedores.

Limpar cache remove temporários e caches elegíveis, preservando cortes, exportações e logins. Desinstalar preserva dados e modelos; para apagá-los, remova-os separadamente, considerando modelos compartilhados com o Ollama ou outros aplicativos. Dados em serviços externos seguem a retenção de cada serviço.

Contato: contato.serialhealer@gmail.com. Para vulnerabilidades ou suspeita de adulteração, consulte a [política de segurança](.github/SECURITY.md).
