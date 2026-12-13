<div align="center">
  <img width="224" alt="Serial ClipPRO" src="https://github.com/user-attachments/assets/2953e1f4-7822-4cbd-99e9-09bf8a27694a" />
  <p><a href="https://serialclip.pro"><b><font size="6">Serial ClipPRO</font></b></a></p>

  <p>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml"><img alt="Tests" src="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml/badge.svg?branch=main" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/denishark333/SerialClipPRO-Local-AI?label=Release&color=7c3aed" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/denishark333/SerialClipPRO-Local-AI/total?label=Downloads&color=22c55e" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/denishark333/SerialClipPRO-Local-AI?label=Stars&color=eab308" /></a>
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/denishark333/SerialClipPRO-Local-AI?label=License&color=06b6d4" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Windows" src="https://img.shields.io/badge/Windows-x64-0078d4" /></a>
    <a href="#local-processing-and-hardware"><img alt="AI" src="https://img.shields.io/badge/AI-Local%20(Ollama)-8b5cf6" /></a>
  </p>

  <p>
    <a href="https://alternativeto.net/software/serialclippro-local-ai/about/?utm_source=badge&amp;utm_medium=referral"><img alt="Serial ClipPRO | AlternativeTo" src="https://alternativeto.net/static/badges/badge-compact-dark.svg" /></a>
    <br />
    <a href="#star-history">Star History</a>
  </p>

  <p>
    <b>English</b> | <a href="README.pt-BR.md">Português</a>
  </p>
</div>

![Serial ClipPRO: local AI finds the best moments of your VODs and turns them into vertical clips with subtitles](assets/readme/01_capa_en.webp)

**Your stream lives on in every clip.**

Long streams and no time to edit? Serial ClipPRO analyzes your VODs and prepares vertical clips while you are away from your PC. Then you review them and choose what to post.

This repository holds the source code, the installer packages and the public releases of the Windows app.

## Download

Go to **Releases** in this repository and download the installer attached to the version you want (`Serial-ClipPRO-3.5.0-Setup-x64.exe` for version 3.5.0). From 3.0.1 on, new versions can also be installed from inside the app (see [Updating](#updating)).

> Download the **Serial ClipPRO** installer. The automatic "Source code (zip)" and "Source code (tar.gz)" files contain the source code, not the ready-to-use app.

## What the app does

- Processes VODs from Twitch, YouTube and Kick, as well as local videos.
- Finds the best moments across the whole VOD with local AI, quoting the line that justifies each clip.
- **My segments:** when you already know what you want, mark the segments while watching the video, no AI. You can join segments from up to 5 videos into a single clip.
- Works with streams in many languages and of any genre; the **What to look for** field tells it which moments to prioritize.
- Creates vertical 9:16 clips with animated subtitles: the word being spoken is highlighted.
- **Title on video:** the AI suggests a line for each clip, which stays on screen for the whole clip.
- Puts **your own watermark** on every clip: your logo, signature or channel address, wherever you want it.
- Lets you adjust the webcam framing and choose which part of the content goes into the vertical clip.
- **Podcast** framing for multi-camera podcasts and interviews: each clip switches on its own between split screen (two people) and close-up.
- Offers a gallery to review, download, export and delete clips, with the AI score and **Text to post** (suggested title, description and hashtags).
- Lets you review each clip in three tabs: text and title, framing and **effects** (speed and speed ramp, remove part, replay, freeze, zoom, shake and transitions).
- Gathers shortcuts to the platforms so you can post manually.
- Interface in English or Portuguese, and updates from inside the app whenever you choose.

The AI helps with the selection. Review the clips and subtitles before posting.

![Gallery of finished clips, each with the AI evaluation](assets/readme/05_curadoria_en.webp)

## Your watermark

Every clip can carry your channel's identity. When a clip is shared or reposted, your name goes with it, so people who find it elsewhere know where to watch the full stream.

- **Your image, not the app's:** use your logo, a signature or your channel address as a PNG. With a transparent background, it sits over the video without a box around it. Serial ClipPRO adds no mark of its own.
- **Set it up once:** in the **Channel Branding** tab, upload the PNG (up to 5 MB and 4096 × 4096 pixels). Uploading turns the watermark on.
- **Size and position:** adjust the width on the simulation. In the **Between** position, the watermark follows the split between webcam and content; in **Manual**, you choose the horizontal and vertical position; **Top** keeps it fixed at the top. With the **Podcast** framing, it always uses **Top**.
- **Click Save branding:** it applies to every new run. **Clip Review** keeps the watermark saved with that clip. Clips already generated are not changed.

To turn it off, uncheck **Apply branding to clips** and save; the image stays saved for later.

## Subtitle customization

In **Channel Branding**, choose the subtitle appearance independently of the watermark:

- **Nine fonts:** Bangers, Anton, Oswald, Space Grotesk, Orbitron, Audiowide, Freckle Face, Permanent Marker and Schoolbell. Each font branches into **Classic** and **Highlight** examples, with its name displayed in its own font.
- **Two styles:** Classic shows the whole phrase at once; Highlight makes the word being spoken 22% larger. Both keep the outline and shadow for readability.
- **Ten colors** and **size from 50% to 130%**. Below 100%, the whole subtitle shrinks, letters and width, and stays centered; above 100%, only the letters grow. The selection cards keep a fixed example size; the simulation follows your adjustments.
- **Bottom, Between, Top and Automatic:** Bottom and Top keep subtitles at the chosen edge. Between uses the webcam/content seam, falling back to the bottom without a webcam or in close-up shots. Automatic keeps subtitles at the bottom in Webcam + Content and React. In Podcast, both Between and Automatic follow the shot: at the seam in split screen and at the bottom in close-up.
- **Custom:** drag the subtitle up or down in the simulation (or use the arrow keys) to place it at any height, between 5% and 95%, in every layout, Podcast included. It is saved when you release it.
- **Platform interface:** the **Shorts**, **Reels** and **TikTok** buttons above the simulation draw where each app shows its controls, captions and button column, and a message says whether the subtitle is clear. It is only a guide: it does not change the clip. Reels covers Instagram and Facebook.
- **Subtitles in clips:** the switch next to the title turns burned-in subtitles off in new clips and in Clip Review. Transcription still runs, because curation depends on it, and your subtitle choices stay saved.
- **Automatically saved:** subtitle choices apply to new runs and when applying **Clip Review**, including older clips. They work with branding turned off. Changing them during a run affects the next run. Saving the watermark still uses **Save branding**.

Bangers, yellow, 100% and Automatic remain the defaults. Choosing another appearance does not change an existing video until you regenerate it.

**Title on video:** in the card of the same name, the **Title in clips** switch turns on a line that stays on screen for the whole clip, in the subtitle font. It starts off. The curation AI suggests each clip's title, and the suggestion is kept even with the switch off. Pick the color and size in the card and drag the title in the simulation to change its height. Each clip's title is changed or cleared in **Clip Review**.

![Channel Branding: the draft in the app with the TikTok buttons drawn as a guide, and the final clip with the subtitle clear of them, on a podcast close-up](assets/readme/09_marca_en.webp)

## Framing

Studio Mode sets how the horizontal stream becomes a vertical clip.

**Podcast:** for podcasts and interviews with several cameras. At each camera change, the app looks at the faces: one large face becomes a close-up, two people become split screen, each centered. There is nothing to mark.

![Podcast editor: split screen on the wide shot and close-up on the person speaking](assets/readme/02_podcast_en.webp)

**Webcam + Content:** draw the frame around your webcam, whatever its shape. Vertical, square or panoramic webcams go in whole, with the leftover space filled by the same webcam, blurred, and no black bars. If the webcam moves to another spot, the app finds it again by the face.

![Webcam + content editor with a non-16:9 webcam and the resulting vertical clip](assets/readme/03_webcam_en.webp)

**React:** for reaction content, where you watch a video with people in it. It works like Webcam + Content, and the content centers, scene by scene, on the face of whoever is in the video. For games, stay on Webcam + Content: fixed portraits in the interface and cutscenes would be mistaken for people.

![A react stream with the person in the video off center and the two clips: in Webcam + Content her face is cut off; in React, centered](assets/readme/08_react_en.webp)

The layout also follows each scene: webcam on screen gives webcam + content, the camera full screen gives a close-up on the face, and without the webcam only the content stays.

**Without Studio Mode:** under **Vertical clip framing**, choose **Fill the screen** (the video is enlarged and the sides are cut) or **Whole video** (the whole video shows, on a **Blurred** or **Black** background, with the subtitles in the bottom band).

![The three per-scene layouts: webcam + content, close-up and content only](assets/readme/04_cenas_en.webp)

The technical details are in [Studio and branding](#studio-and-branding).

## What's new in version 3.5.0

- **My segments:** mark the segments while watching the video, no AI, and join segments from up to 5 videos into a single clip (up to 3 minutes).
- **Effects in Clip Review:** the ③ Effects tab brings speed, speed ramp, remove part, replay, freeze, impact zoom, shake and transitions, on a timeline with the audio waveform.
- **Title on video:** the AI suggests a line for each clip; turn it on in Channel Branding and adjust it in Clip Review.
- **Clip editor in three tabs:** text and title, framing and effects, with a vertical preview that shows the title and subtitles as in the clip.
- **Text to post:** title, description and hashtags suggested by the AI, in the gallery.
- **View in steps:** a guided, optional path in the Pipeline.
- **Single interface:** the compact interface, with the sidebar, is the only one; the old layout is gone.

![My segments with Join turned on: three segments from two episodes in the list and the final clip, a single video](assets/readme/10_trechos_en.webp)

![The ③ Effects tab with speed ramp, glitch, zoom, freeze, flash and slow replay on the timeline, and the same shot of the final clip before and during the zoom](assets/readme/11_efeitos_en.webp)

![A clip with the title on screen and the Text to post window with the title, description and hashtags suggested by the AI](assets/readme/12_publicar_en.webp)

See the [full 3.5.0 release notes](CHANGELOG.md#serial-clippro-350) or the [complete version history](CHANGELOG.md).

## Installation and first run

1. Download the installer from **Releases** and run it, then choose the language (English or Portuguese). The app opens in the same language, and you can switch it later with **PT | EN**.
2. On the **Components** page, choose:
   - **AI models:** select one or more. **Gemma 4 12B** is recommended (needs ~10 GB of video memory); **Llama 3.1 8B** is the lightest. If none is selected, Llama 3.1 is installed.
   - **NVIDIA acceleration (CUDA):** ~4x faster transcription on NVIDIA cards (528 MB download). Selected by default when an NVIDIA card is present.
   - The essential components (app, FFmpeg, Ollama, Whisper, WebView2 and curl_cffi) are always installed.
3. Wait for setup to finish: the bar shows each download and check.
4. If the **Ollama** welcome window appears, continue with **local use**. Cloud models are not needed.
5. When it finishes, open Serial ClipPRO from the installer or from the shortcut it created.

After that, just open the **Serial ClipPRO** shortcut. Other models can be installed later with `ollama pull model-name` and selected in **First Steps**.

### During setup

- An internet connection is required.
- The models are several GB to download and need free disk space.
- Windows may ask for permission to install components.
- If the network fails, retry in the installer or use **Prepare or repair Serial ClipPRO** in the Start menu.
- If a restart is requested, restart the computer and use that same shortcut to finish.
- Setting up Whisper may take a few minutes.

Python and Node.js do not need to be installed on the target computer.

## First test

Start with a short video before processing a long VOD:

1. Choose the analysis mode, at the top of the Pipeline panel.
2. Enter a VOD link (Twitch, Kick or YouTube) or select a local file. Streams that are still live are not accepted. Under **Advanced settings**, choose the stream language.
3. Adjust the framing and branding if you want.
4. Start processing.
5. Review the videos in the gallery and export your favorites.

Prefer to go step by step? **View in steps**, at the top of the Pipeline, opens a guided path (Source, Format, Analysis and Moments); **Full panel** goes back to the usual screen. Monitoring shows a time forecast for your machine, based on its latest runs.

Keep the computer on while processing. The app keeps Windows from sleeping during a run; the screen can still turn off.

## Analysis modes

| Mode | How it works |
|---|---|
| **Hybrid** | Combines audio peaks with samples spread across the whole VOD. Recommended for long streams. |
| **In-depth** | Transcribes and analyzes the entire source, which takes longer to process. |
| **Peaks** | Evaluates every one of the most intense moments of the VOD and keeps the highest-scoring ones. |
| **My segments** | No AI: you mark each segment (3 s to 3 min), while watching in the player or typing the times. Each segment becomes a clip, or they all become a single clip with **Join the segments into one video**. |

In the AI modes, clips are picked by score across the whole VOD, not by the order in which they appear. No mode is guaranteed to find every interesting moment. Processing time depends on the VOD length, the connection, the hardware and the chosen settings.

## Local processing and hardware

Transcription and AI analysis use **Whisper and Ollama on your computer**.

- With **NVIDIA acceleration** installed, Whisper transcribes on the GPU; without it, or without an NVIDIA card, it uses the CPU.
- The curation AI model runs in Ollama; Gemma 4 12B needs ~10 GB of video memory to run fully on the card.
- Rendering tries NVIDIA NVENC, then AMD AMF, then Intel QuickSync and, if none is available, the CPU.
- The model selector in **First Steps** checks the video memory of NVIDIA and AMD cards to recommend a model.

Local processing still needs the internet to download models, access VODs and open the social platforms.

![Runs on your PC: rendering on NVIDIA, AMD, Intel or CPU](assets/readme/07_local_en.webp)

## Where are the files?

The program is installed in `%LOCALAPPDATA%\Programs\Serial ClipPRO\`. Your data is kept separately in:

`%LOCALAPPDATA%\Serial ClipPRO\`

Paste this path into the File Explorer address bar.

| Folder | Contents |
|---|---|
| `Cortes_Prontos` | Videos shown in the gallery. |
| `Cortes_Exportados` | Copies of clips exported in bulk. |
| `transcricoes` | Cache of transcripts, samples, audio maps and curation. |
| `relatorios_curadoria` | Analysis reports. |
| `cache_revisao` | Source files for reviewing clip subtitles. |
| `marca` | Channel logo image and its settings. |
| `logs` | Diagnostic logs. |
| `tools` | FFmpeg and, if installed, NVIDIA acceleration. |
| `atualizacao` | Installer downloaded by the in-app updater; deleted automatically after the update. |

Every clip rated by the AI shows a 0 to 10 score in a circle (red from 0 to 3, yellow from 4 to 7, green from 8 to 10), calculated from the interest, clarity and payoff scores; **Show evaluation** shows those scores and the reason, and **Sort by score** puts the best first (Clip Review follows the same order). Automatic suggestions and older clips have no score.

Deleting a clip from the gallery does not delete copies already exported. The **Download** button lets you choose where to save a single video.

## Social media

The **Social • Publish** tab opens the official YouTube, TikTok, Instagram, Kick and Twitch sites in a window inside the app. You sign in once and the login is saved; the **Logged in** badge shows the platforms with a saved session. When you upload, the site's file picker already opens in the **Cortes_Exportados** folder, and publishing ends on the site itself. BiliBili shows up as **Coming soon**.

For the title, description and hashtags, use **Text to post** on each clip in the gallery: the AI suggests them in the stream's language, you edit and copy. The text is saved with the clip.

Logging in and posting are done manually on the platforms' websites. The app does not post automatically.

If a platform refuses to log in inside the built-in window, use **Open in browser**.

## Updating

**From inside the app (3.0.1 and later):**

1. Next to the version, at the top of the app, is the **Check for updates** button. The app checks quietly on its own when it opens and every 6 hours: when there is a new version, the button lights up green and shows **Update X available**. Click it (or click **Check for updates** at any time).
2. Read what changed, in the release notes in the interface language, and click **Download update**.
3. When the download is verified, click **Install now**. The app closes, the installer shows its progress and Serial ClipPRO reopens on its own.

The automatic check only asks GitHub whether there is a new version; nothing is downloaded or installed without your click. Installing is blocked while a clip is being processed, reviewed or previewed.

**Manually (needed once to go from 3.0.0 to 3.0.1):**

1. Wait for processing to finish and close the app.
2. Download the new version's installer from **Releases**.
3. Run the installer.

Updates replace the previous version in place (one installation, one shortcut) and keep your videos, settings and models. Check the Release notes for any version-specific instructions.

## Common problems

**Windows shows "Windows protected your PC" (SmartScreen).**
The installer does not have a paid code-signing certificate yet, so Windows does not recognize the publisher. Click **More info** and then **Run anyway**. Download only from this repository's Releases or from [serialclip.pro](https://www.serialclip.pro/). To be sure the file is the original, compare its SHA256 with the one in the release notes (`Get-FileHash` in PowerShell).

**My antivirus blocked or removed the app.**
Apps packaged with PyInstaller (Python) are often flagged by heuristic detection, a false positive. If you downloaded from the official sources above, restore the file from quarantine and add an exception for the Serial ClipPRO folder. You can also report the false positive to your antivirus vendor.

**The top of the app shows "Local AI Engine Unavailable", or Ollama shows "Closed".**
Ollama is not running. Open **Ollama** from the Start menu and wait a few seconds. If Ollama shows **Model missing** (yellow), the model chosen in **First Steps** is not installed: choose another one there or install it with `ollama pull model-name`.

**YouTube asks to confirm you are not a bot.**
YouTube has temporarily blocked your network, usually after many requests in a row or when using a VPN. It is not a problem with the video: try again later or on another network, or download the video and use the **File** tab.

**"Low free space" or "the disk filled up".**
The app checks the free space before starting. Use **Clear cache**, in the sidebar, (Review bases are usually the largest part) or free up space on the disk that holds the app's data. Clips that were already finished are kept.

**A live stream link is not accepted.**
The app works with complete videos. When the stream ends, use the VOD link, for example `twitch.tv/videos/…` or `kick.com/channel/videos/…`.

Did not find your problem here? See below how to report it.

## Issues and suggestions

The project is under development. To report a problem, open an **Issue** in this repository; the **Report a problem** button, in the app's sidebar, opens the form directly.

The quickest way: in the app, click **Copy diagnostics** (next to Monitoring, or in the **Hardware & Folders** panel, in First Steps) and paste the text into the Issue. It already includes the version, Windows, processor, RAM, graphics cards, AI model, free space and the latest lines of `errors.log`, without your user folder or signed links. Then add:

- Video source and analysis mode used.
- The step where the problem happened.
- The error message and, if possible, a screenshot.

For installation problems, check:

`%LOCALAPPDATA%\Serial ClipPRO\instalacao.log`

For problems updating from inside the app, also check `%LOCALAPPDATA%\Serial ClipPRO\logs\atualizacao.log`.

Review logs before posting them and remove personal information, tokens or private URLs.

## Support the project

If Serial ClipPRO helps your routine, you can support its development:

- [Support via PayPal](https://www.paypal.com/donate/?business=6KXEQHVYHLLQ8&no_recurring=0&item_name=Host%2FVPS&currency_code=BRL)
- [Support via Pix — LivePix](https://livepix.gg/serialhealer) (Brazil)
- [Support via Ko-fi](https://ko-fi.com/serialhealer)

<div align="center">
  <p><b><font size="6">Support is Voluntary</font></b></p>
  <p><i><font size="6">All funds raised will be used to carry out the code signing process using a digital certificate issued by a Certificate Authority (CA) trusted by Microsoft.</font></i></p>

</div>



# Development

A local app that turns files and VODs from Twitch, YouTube and Kick into vertical clips. React interface, FastAPI API, yt-dlp, FFmpeg, faster-whisper and Ollama.

## Running from source

Development requires Python and Node; processing requires FFmpeg/ffprobe on the PATH and Ollama with at least one model (`llama3.1` by default; `gemma4:12b` recommended). With an NVIDIA card, install `nvidia-cublas-cu12` in the environment to transcribe on the GPU.

```powershell
python -m venv venv
venv\Scripts\python.exe -m pip install -r requirements.txt
cd frontend
npm ci
npm run build
cd ..
venv\Scripts\python.exe main.py
```

Open http://127.0.0.1:8765. For development with hot reload, keep the backend running and run `npm run dev` in `frontend`; open the URL Vite shows. Under **File**, click **Choose video** to open the Windows file picker (also in local browser mode); the video is used in place, with no upload or copy. Under **Link**, paste the URL into the text field.

Closing the browser tab does not stop the server. To stop it, press **Ctrl+C in the terminal running `main.py`** and wait for the prompt to return before starting again. Shutdown asks the pipeline to cancel and waits for tasks to finish; model calls may take a while to respond. If the port is busy, startup reports the conflict without opening another tab. On desktop, close the window after processing finishes or is cancelled; reviews and previews also block closing while they are running. Force-quitting from Task Manager does not guarantee that subprocesses and temporary files are cleaned up.

### Tests

The `tests/` folder holds the automated tests (unittest). They use synthetic media generated by FFmpeg and simulate the network, yt-dlp and the AI models, so they download nothing and load no model. From the project root, with the environment active:

```powershell
$env:CLIPPRO_DATA_DIR = "$env:TEMP\clippro-testdata"
$env:CLIPPRO_IDIOMA = "pt-BR"
python -m unittest discover -s tests
```

`CLIPPRO_DATA_DIR` keeps the test data out of the project folder. The assertions check the Portuguese messages, so `CLIPPRO_IDIOMA` sets that language whatever the Windows language is. The same suite runs on GitHub Actions on every push and pull request. Tests that need FFmpeg are skipped when it is not on the PATH.

## Installer - Windows x64

Distribution uses a single `Serial-ClipPRO-X.Y.Z-Setup-x64.exe` (Inno Setup). The components page shows the essential components (fixed) and the options: AI models and NVIDIA acceleration. After copying the files, the wizard runs `bootstrap.ps1` without a console, with `-Modelos` and `-Gpu`; the script emits `@@PROGRESSO|pct|message` lines, which the wizard uses for its progress bar.

- Models are downloaded through the Ollama API; if Ollama is too old for a model, it is updated and the download is retried. The strongest of the chosen models becomes the curation model (`config_ia.json`).
- NVIDIA acceleration downloads the official `nvidia-cublas-cu12` package from PyPI (pinned SHA256) and extracts only `cublas64_12.dll` and `cublasLt64_12.dll` into `tools/cuda`; CTranslate2 already ships cuDNN.
- The **Prepare or repair** shortcut runs the same setup; with no choice made, it keeps the model already configured.

The program lives in `%LOCALAPPDATA%/Programs/Serial ClipPRO/`, separate from the data in `%LOCALAPPDATA%/Serial ClipPRO/`. Updates and uninstalling keep videos, settings and models. Close the app after operations finish or are cancelled before updating.

To build, prepare a stable x64 Python environment named `build-env`, install `requirements-build.lock.txt` (`pip install --require-hashes -r requirements-build.lock.txt`: each package is checked against its SHA-256; after changing a version, run `scripts/travar_hashes.py`), install Inno Setup and run `scripts/build_installer.ps1`. The output, its SHA256 and its signature (`.sig`) go to `dist/installer/`. Each public release needs to be validated on a clean Windows install first.

### In-app updates

The **Check for updates** button queries the latest GitHub Release (`/api/atualizacao/*`, `core/atualizacao.py`). The header calls `/api/atualizacao/verificar` quietly 5 seconds after opening and every 6 hours, and only lights the button up when there is a new version; downloading and installing depend on the click in the modal. Release notes are shown as Markdown (`NotasMarkdown.jsx`), only in the interface language (the part after `<a id="english"></a>` is the English one). The installer is downloaded to `atualizacao/` in the data folder and accepted only with a valid Ed25519 signature over its version, file name and SHA-256; the public key is embedded in the app. After the download, a hidden PowerShell waits for the app process to exit and runs the installer with `/SILENT /ATUALIZACAO=1`. In that mode the installer reopens the app at the end and runs `bootstrap.ps1` as a repair (without `-Modelos`), so the model chosen in the app is kept. Every installation deletes `_internal` before copying, so no libraries from the previous version are left behind. The new version deletes the downloaded installer when it opens.

Each Release (tag `vX.Y.Z`) must attach the installer **and** its `.sig`; without the signature, the app sends the user to the Release page. `build_installer.ps1` signs with the private key from `CLIPPRO_CHAVE_ATUALIZACAO` or `%USERPROFILE%\.serialclippro\chave-atualizacao.pem`, which never goes into the repository (`scripts/chave_atualizacao.py gerar` creates the key pair; the app also trusts a backup key kept offline, created with `gerar reserva`, so updates keep working if the main key is ever lost; `-SemAssinatura` skips signing for local tests only).

The installer verifies the signatures of the Microsoft/Ollama installers and the SHA256 of FFmpeg and the NVIDIA package. It does not change Defender exclusions or turn Defender off. It writes diagnostics to `instalacao.log`, `self-test.json` and `models-setup.json` in the data folder.

The desktop app blocks closing while the pipeline is running: cancel and wait before closing. A second desktop instance using the same data folder is refused. `CLIPPRO_DATA_DIR` lets you choose a different data directory; in development, data lives in the project root.

## Modes and cost

- **Hybrid:** scans the audio and combines peaks with time coverage. Up to 40 samples of 90 seconds by default (60 minutes of audio to transcribe). It can miss events outside the samples. If the source (without the skipped opening) fits that limit, it is transcribed whole, continuously, with no samples. In longer ones, a clip that touches the edge of a sample gets 30 more seconds of transcript past it, to finish the sentence. The sample limit is separate from the limit on generated clips.
- **Peaks:** one sample per audio peak; all of them are evaluated and clips are picked by score.
- **In-depth** (`contexto` in the API): prepares and transcribes the whole source in chunks; costs more CPU and media reading.
- **My segments** (`manual`): no scan and no curation; each marked segment becomes a clip and only that segment is transcribed, for the subtitles. A file with no audio is accepted. With `juntar`, the segments (from one or more local videos, up to 5 videos and 3 minutes in total) are cut, normalized to the first video's size, frame rate and audio, and joined into a single video (`core/montagem.py`), which then goes on as a single segment; the join points are kept in the review source and show as dashed lines in the Effects tab.

The scan covers the whole source, even without saving the full VOD; ffmpeg writes its position with `-progress`, and the bar moves from 15% to 25% while the scan runs. On Twitch, analysis uses the audio-only variant; on Kick, the lowest video quality (same audio). The audio map, transcribed samples and evaluated chunks are cached: running the same VOD again only redoes what changed (the map is rebuilt if the VOD grew).

Each clip is then extracted from the source. If the download makes no progress for 60 seconds (for example, a dropped connection to the CDN), FFmpeg is stopped and the whole stretch is downloaded again, up to 3 attempts, so a network hiccup does not hang or break the run. Extraction starts a few seconds before the clip and cuts exactly after decoding: video and audio from separate sources (as on Twitch) come out in sync.

Curation sends each chunk to the configured model along with the stream language and the priorities from the **What to look for** field. The response follows a JSON schema; each moment's key line is checked against the transcript, short moments are expanded with the neighboring speech, adjacent candidates are merged and boundaries are snapped to complete sentences and pauses. A clip aims at up to 90 seconds and only goes past that, up to 120, to finish the sentence in progress. If the AI approves nothing, the app suggests segments for review based on neutral signals (provided terms and focus, exclamations, questions, repetition, fast speech).

Final rendering and subtitle review try NVIDIA NVENC, then AMD AMF (`h264_amf`), then Intel QuickSync (`h264_qsv`) and, if all of them fail, the CPU with libx264; an encoder that fails is not retried during the session. Audio is normalized in two passes to -14 LUFS. The Ollama/Whisper steps check for cancellation at the available points; not every call is interrupted instantly.

Before preparing the media, the pipeline checks that Ollama responds and that the configured model is installed. Technical failures are not presented as editorial rejection; only chunks that were never evaluated make the curation partial.

## Studio and branding

The studio preview joins **6 stretches of 10 seconds** spread across the VOD (at 10%, 26%, 42%, 58%, 74% and 90%), so the framing can be checked in different moments of the stream, such as different cameras in a podcast. Short or unknown-length sources fall back to a single stretch (30:00 on Twitch, minute 1 for other sources).

Framing uses percentages of the original image. The preview follows the source's aspect ratio and older presets are not rewritten automatically. The webcam frame can have any shape: draw it around the webcam as it is (16:9, square, vertical, panoramic). The magnifier shows the webcam space of the clip as it will come out.

In the **Channel Branding** tab, upload a PNG (up to 5 MB, 4096 pixels per side), adjust size/position (with the controls or by dragging the watermark in the simulation) and save. It can be a logo or transparent text with the channel address. Automatic positioning follows the webcam/content split; without a webcam, the configured vertical position applies. The simulation shows a 16:9 webcam, not the actual rendered video. Each new run gets a stable copy of the logo; videos already generated are not changed.

Uploading a PNG turns branding on automatically. For an image that is already saved but turned off, check **Apply branding to clips** and save. Unchecking and saving turns it off. The terminal reports the branding state at the start of each run.

With studio mode on, the webcam takes a 16:9 area (1080 × 608) above the content without covering it. A 16:9 frame fills that area; with other shapes, the webcam goes in whole and the leftover space gets the same webcam, blurred, with no black bars and without taking space from the content. If, in a scene, the webcam is outside the drawn frame (shifted or on the other side of the screen), the face detector finds it again and the frame follows, keeping its size; only a face of a size compatible with the webcam that stays still in the scene counts, so game characters do not confuse it. With no reliable face, the drawn frame applies. The magnifier shows the frame found in each scene. The layout also switches on its own per scene: with the camera full screen (a large face in the image), the clip becomes a vertical close-up centered on the face; without the webcam in the scene (camera off, break screen or the streamer out of frame), only the content stays, filling the vertical frame. Scenes shorter than 1.5 s keep the previous layout. The content fills the whole area below, keeping the aspect ratio and cutting the sides when needed, with no padding bars. Without a webcam, the content fills the whole vertical clip. In both cases, **Content position** (or dragging the **Vertical clip** frame over the preview) chooses which part of the image is kept, from left (0%) to right (100%); the default is the center (50%).

In **React** (Studio Mode → React), all of this applies, and the content also follows the people in the video: in each scene, a still face in the content, outside the webcam frame, at least 3.5% of the image width and in the same place in two of the three samples, becomes the center of the content crop (and of the whole vertical clip in content-only scenes). With no such face, **Content position** applies. In Webcam + Content, the content always stays at the chosen position.

In both layouts, two phones next to the zoom show the clip layouts (webcam + content; close-up or content only), with the current scene's one lit and marked **This shot**, and a notice below says what happens in the scene. **Pause Preview**, below the video, freezes the video and every crop on the same frame (also in the Review framing editor).

**Podcast** (Studio Mode → Podcast) is meant for podcasts and interviews with several cameras. Each clip switches on its own, shot by shot, between two framings, chosen by the faces, with nothing to mark:

- At each camera change (FFmpeg `scdet`), the YuNet face detector looks at three frames of the shot, on the CPU. The decision holds for the whole shot, never frame by frame, so the image does not shake.
- **Close-up**, when one large face is shown: a single vertical crop centered on it, with subtitles at the bottom.
- **Split screen**, when two or more faces are shown (or one small face, on the wide shot): the two largest become the top and bottom halves of the clip, each centered on the person, with subtitles on the seam. **Swap who is on top** changes the order.
- In the editor, the preview shows each shot the way the clip will come out, with the same analysis and math: the current shot's frames appear over the video with a name and a color (**Left** in cyan, **Right** in yellow, **Close-up** in lilac), and the split-screen and close-up montages sit side by side, each part bordered in its frame's color and the current shot's montage marked **This shot**. Analyzing the preview takes a few seconds the first time.
- By default, each half zooms in on the face (an area about 6 times the face width, between 30% and 50% of the image, with room above the head). If you adjust the two 9:8 areas in the editor (**Adjust split-screen areas**), the app keeps their size and height and only slides them to the face, always within their half of the video.
- Shots with no visible face (someone turned away, only the table) and shots shorter than 1.5 s keep the previous framing. With no face anywhere in the clip, the whole clip uses split screen.

The watermark always goes at the top. If you also choose Top for subtitles, check their placement against the logo. **How it Works**, in the Podcast editor, opens the Podcast section of **How to Use**.

Subtitles appear in groups of up to 5 words, breaking on pauses and sentence endings. Choose their font, style, color, size and position in [Subtitle customization](#subtitle-customization). The Podcast subtitle positions described above apply to **Automatic** and **Between**; **Top** and **Bottom** override them. Timings come from the transcript; changing the appearance does not fix recognition or sync errors.

## Clip review (beta)

![Clip Review editor with the clip start and end bar and the subtitle for the current line](assets/readme/06_legendas_en.webp)

The gallery and the review use the same ordering: most recent runs first, and the clip's original number in ascending order within each run. Edits do not change this order and deletions do not renumber the rest. The review opens on the list of saved clips; files that exist only in Exports are in a separate filter (**Only in Exports**). The cards show the run identifier to tell apart equal numbers from different sessions.

The **Clip Review** tab opens clips that have a review source available. **Review clip** opens the clip editor, in three tabs:

- **① Text and title:** the subtitle list, with start and end in seconds, **Start/End at current position** and **Play segment**; you can fix text and add or delete subtitles, and timings must be in order with no overlap. The **Title on video** field holds the AI's suggestion (up to 70 characters; empty, the clip has no title). The vertical preview builds the clip with its framing and shows the title and subtitles in the Channel Branding style; drag the subtitle there to change its height in this clip only (**Back to the Branding default** undoes it). The bar under the preview changes the clip's start and end: drag the handles, type the times or use the 0.1 s arrows. New clips keep up to 15 seconds before and after the chosen range; older clips are limited to the material already saved. **Restore initial boundaries** goes back to the original choice.
- **② Framing:** the same editor as Studio Mode over that clip's original: turn the webcam on or off, pick the layout, move or resize the areas and change the content position. The change applies only to that clip and is saved in its review source after a successful render; the Studio Mode default does not change.
- **③ Effects:** stop the video at the spot and pick from the library: **Speed** (0.5x to 4x, all at once), **Speed ramp** (speeds up and comes back gradually), **Remove part**, **Replay** and **Slow replay** (the play repeats right after it; the subtitle hides during the repeat), **Freeze** (the image and the sound stop for 0.5 to 3 s), **Impact zoom** (at the center or toward a corner), **Shake** and the transitions **Flash**, **Fade to black**, **Blur** and **Glitch**. Each effect becomes a block on the timeline (Audio and time, Image and Transition tracks, with the audio waveform); click the block to adjust its start, end and options, or delete it. Up to 40 effects per clip. In clips made with **Join the segments**, dashed lines mark the joins. This tab's preview is fast, on the horizontal original; the exact result comes out when you apply.

**Apply Corrections**, at the top of the editor, shows the range, the effects and the subtitle appearance for confirmation and redoes only the chosen range, the vertical composition, effects, title, branding and subtitles. It keeps the watermark and framing saved with the clip (or your new framing), and applies the **current subtitle and title settings from Channel Branding**, including when editing older clips. Once the video is validated, it replaces the saved clip. Exported copies are left untouched: export again to update them. If rendering fails, the previous video stays available.

Review sources live in `cache_revisao/<unique id>/`: the horizontal original (with the 15 s margin for new clips), the run's logo and a JSON file with the session, final video, framing and subtitles. New pipelines only use their own temporary files and do not remove these sources. Clips created before review sources existed show **Base unavailable** and cannot be reviewed.

The sidebar gathers the pages: under **Work**, Pipeline & Clips, Clip Review, Channel Branding, Social • Publish and Copyrights & Channels; under **Help**, First Steps, How to Use and What's New; at the bottom, **Report a problem**, **Support the project**, **Clear cache** and the free disk space. **Collapse** leaves only the icons. **How to Use** explains each feature in more detail, with common questions and an example image in the interface language. Sections sit in a sidebar by category: **Start Here** (The interface, Curation, My segments, Channel Branding), **Studio Mode** (Webcam + Content, React, Podcast) and **After the Clip** (Clip Ratings, Clip Review, Publish). The **How it Works** button in the Pipeline, My segments, the gallery, Channel Branding, Clip Review, the Social tab and each layout's editor opens its section. **First Steps** keeps the setup (dependencies, AI model, checklist) and ends with a shortcut to Curation. **Clear cache** shows on the button how much space can be freed (from 100 MB) and, before you confirm, what goes and what stays. It removes only what no clip uses: review sources of clips no longer in Prontos or Exportados, old studio previews and leftovers from interrupted runs. The sources of the clips in the gallery and in Exportados, the open video's preview, final clips and exports stay. Cleanup also removes transcript/report JSON files unused for more than 30 days, old activity logs and Social website cache, keeping website logins and errors.log. The pipeline, applying a review and clearing the cache cannot run at the same time.

When a review is applied, unedited phrases keep each word's real timing; in edited phrases and older sources, timing is estimated from each word's length.

Whisper **Small** transcribes speech in every mode (in My segments, only the marked segments), on the NVIDIA GPU when available and on the CPU otherwise. The first run may download the model.

## Gallery and desktop

To select several clips without aiming at each checkbox, **Ctrl + click** anywhere on a clip selects or clears it, and **Shift + click** selects every clip between the last one clicked and this one. A plain click still plays the video. **Open folder**, next to **Export Selected**, opens `Cortes_Exportados` in File Explorer, so exported clips are easy to find when uploading them somewhere else.

In the gallery, deleting releases the players before removing the files. The result separates clips that were deleted, missing and locked; copies in `Cortes_Exportados` are kept.

On desktop, **Download** opens the native "Save as" dialog and copies the clip to the chosen location. Bulk export still uses `Cortes_Exportados` and shows that folder in the result dialog. **Support the project**, in the sidebar, opens the support links (Pix, PayPal and Ko-fi) in the default browser.

**Text to post**, on each clip, asks Ollama (the same model as curation) for a title, a description and hashtags based on what is said in the clip, in the stream's language and with the game terms from the advanced settings. It only runs when you click **Suggest with AI**, with generation stopped. The text is editable and saved with the clip; **Suggest again** replaces it and **Back to the previous text** undoes it.

On desktop, "Open site" in the Social tab opens a separate WebView2 window of the same app; in the browser, it opens another tab. Sessions are stored in the local WebView2 profile, and these windows do not get the Python bridge of the main interface. The sites' file requests are intercepted through the WebView2 DevTools protocol (`Page.setInterceptFileChooserDialog`): the app opens its own picker in `Cortes_Exportados` and hands the file over with `DOM.setFileInputFiles`; if that fails, the Windows picker is used. The **Logged in** badge only checks the name of each site's session cookie, never its value.

## Folders and API

- `core/`: analysis, transcription, selection, composition, branding and execution.
- `api/`: routes, validation, branding and dependency diagnostics.
- `frontend/src/`: React interface.
- `desktop.py`: WebView2 window; `main.py`: server for the browser.
- `Cortes_Prontos/`, `Cortes_Exportados/`: videos; exporting copies the MP4 files.
- `temp_clip_cache/`: previews and temporary files; `transcricoes/`: full cache.
- `relatorios_curadoria/`: decisions and timings; `marca/`: PNG/settings.
- `logs/`: desktop diagnostics. Old clips are not deleted when a new run starts.
- `atualizacao/`: installer downloaded by the updater, removed after the update.

Interface texts live in `frontend/src/i18n/` (`pt.js`, `en.js`); backend messages shown on screen live in `core/textos.py` and follow the interface language.

Main routes: `POST /api/iniciar-pipeline`, `POST /api/stop-pipeline`, `GET /api/status`, `GET /api/clips`, `POST /api/gerar-preview`, `GET/POST /api/studio-config`, `POST /api/exportar-selecionados`, `POST /api/deletar-selecionados`, `GET /api/relatorios-curadoria/{nome}`, `GET/PUT/DELETE /api/marca`, `GET/PUT /api/marca/imagem`, `GET /api/ambiente`, `GET/PUT /api/social`, `GET/PUT /api/ia`, `GET/PUT /api/interface`, `GET /api/atualizacao/verificar`, `GET /api/atualizacao/status`, `POST /api/atualizacao/{baixar,cancelar,instalar}`.

Pipeline parameters: `entrada`, `max_cortes`, `ignorar_inicio_segundos`, `modo_curadoria` (`hibrido`, `contexto`, `picos` or `manual`), `trechos` (in manual mode: start, end and, when joining, each segment's `fonte`), `juntar`, `termos_jogo`, `limite_amostras`, `idioma`, `foco`.

## Diagnostics

The executable accepts `--self-test`: it checks imports, the frontend, the WebView2 runtime, access to Kick (curl_cffi), the presence and loading of the packaged YuNet face model, and the updater's signature check without opening a window or downloading models, and writes `self-test.json` to the data folder. It does not validate window rendering or the full pipeline.

---

## Code signing policy

Official downloads are published in this repository's Releases and linked from [serialclip.pro](https://www.serialclip.pro/). Version 3.5.0 uses an Ed25519 signature for in-app updates; it does not have a Windows Authenticode signature. SignPath Foundation signing is being prepared and is not yet approved. See the [Code signing policy](.github/CODE_SIGNING.md) and the [application privacy policy](PRIVACY.md).

The manual [Installer validation workflow](.github/workflows/build-installer.yml) produces an unsigned test installer and build evidence from a `main` commit. It does not publish Releases or use the maintainer's private signing key.

## Star History

<a href="https://www.star-history.com/?repos=denishark333%2FSerialClipPRO-Local-AI&amp;type=timeline&amp;releases=&amp;legend=bottom-right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;theme=dark&amp;legend=bottom-right" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;legend=bottom-right" />
    <img alt="Serial ClipPRO star history chart" src="https://api.star-history.com/chart?repos=denishark333/SerialClipPRO-Local-AI&amp;type=timeline&amp;legend=bottom-right" />
  </picture>
</a>

## License

Code under the [MIT](LICENSE) license: free to use, modify and redistribute, including commercially, as long as the copyright notice is kept. Third-party components remain under their own licenses; see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). Bangers, Anton, Oswald, Space Grotesk, Orbitron, Audiowide and Freckle Face use SIL Open Font License 1.1; Permanent Marker and Schoolbell use Apache License 2.0. Their credits and full licenses are included in [assets/fonts](assets/fonts).

Developed by **SerialHealer**.
