<div align="center">
  <img width="224" alt="Serial ClipPRO" src="https://github.com/user-attachments/assets/2953e1f4-7822-4cbd-99e9-09bf8a27694a" />
  <p><a href="https://serialclip.pro"><b><font size="6">Serial ClipPRO</font></b></a></p>

  <p>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml"><img alt="Tests" src="https://github.com/denishark333/SerialClipPRO-Local-AI/actions/workflows/testes.yml/badge.svg?branch=main" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/denishark333/SerialClipPRO-Local-AI?label=Release&color=7c3aed" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/denishark333/SerialClipPRO-Local-AI/total?style=flat&label=Downloads&color=22c55e" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/denishark333/SerialClipPRO-Local-AI?label=Stars&color=eab308" /></a>
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/denishark333/SerialClipPRO-Local-AI?label=License&color=06b6d4" /></a>
    <a href="https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest"><img alt="Windows" src="https://img.shields.io/badge/Windows-x64-0078d4" /></a>
    <a href="#will-it-run-on-my-pc"><img alt="AI" src="https://img.shields.io/badge/AI-Local%20(Ollama)-8b5cf6" /></a>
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

**Everything runs on your computer:** no account, no subscription, no credits and no limit on VOD hours.

## Download

Download the `Serial-ClipPRO-3.5.1-Setup-x64.exe` installer from the [latest Release](https://github.com/denishark333/SerialClipPRO-Local-AI/releases/latest) or from [serialclip.pro](https://www.serialclip.pro/). After the first install, new versions can be installed from inside the app.

> Download the **Serial ClipPRO** installer. The "Source code (zip)" and "Source code (tar.gz)" files are the source code, not the ready-to-use app.

## Will it run on my PC?

| Your computer | What works |
|---|---|
| Graphics card with **10 GB or more** (NVIDIA or AMD) | Everything, with the recommended model (**Gemma 4 12B**) |
| Card with **6 to 8 GB** | Everything, with the light model (**Llama 3.1 8B**) |
| Card with less memory, or no card | The AI runs, but much slower. **My segments** (no AI) works normally |

- **Transcription** uses an NVIDIA card (with the installer's NVIDIA acceleration); on other cards, it uses the processor.
- **Rendering** uses NVIDIA, AMD or Intel, and the processor if none is available.
- Windows 10 or 11, 64-bit. Internet is needed to install, download the models and access VODs.

![Runs on your PC: rendering on NVIDIA, AMD, Intel or CPU](assets/readme/07_local_en.webp)

## Installation and first run

1. Run the installer and choose the language.
2. Under **Components**, select the AI model according to the table above. The installer downloads and sets up everything (FFmpeg, Ollama, Whisper): there is nothing else to install.
3. If the **Ollama** window appears, continue with **local use**.
4. Open Serial ClipPRO and start with a short video before a long VOD.

Prefer to go step by step? **View in steps**, at the top of the Pipeline, opens a guided path. **How to Use**, inside the app, explains each feature with images and common questions. Details about installation, folders and updating are in the [full guide](GUIDE.md).

## What the app does

- Processes VODs from Twitch, YouTube and Kick, as well as local videos.
- Finds the best moments across the whole VOD with local AI, quoting the line that justifies each clip.
- **My segments:** mark the segments while watching the video, no AI, and join segments from up to 5 videos into a single clip.
- Works with streams in many languages and of any genre; the **What to look for** field tells it what to prioritize.
- Creates vertical 9:16 clips with animated subtitles and a **title on video** suggested by the AI.
- Puts **your own watermark** on every clip. The app adds no mark of its own.
- Gallery with the AI score and **Text to post** (suggested title, description and hashtags).
- Review of each clip (text and framing) and **Editing** with effects.
- Interface in English or Portuguese.

The AI helps with the selection. Review the clips and subtitles before posting.

![Gallery of finished clips, each with the AI evaluation](assets/readme/05_curadoria_en.webp)

## Analysis modes

| Mode | How it works |
|---|---|
| **Hybrid** | Combines audio peaks with samples from the whole VOD. Recommended for long streams. |
| **In-depth** | Transcribes and analyzes the entire source. Slower. |
| **Peaks** | Evaluates every one of the most intense moments and keeps the highest-scoring ones. |
| **My segments** | No AI: you mark each segment (3 s to 3 min). Each segment becomes a clip, or they all become a single one. |

In the AI modes, clips are picked by score across the whole VOD, not by the order in which they appear. No mode is guaranteed to find every interesting moment. Processing time depends on the VOD length, the connection, the hardware and the chosen settings.

## Framing

Studio Mode sets how the horizontal stream becomes a vertical clip.

**Podcast:** at each camera change, the app looks at the faces: one large face becomes a close-up, two people become split screen. There is nothing to mark.

![Podcast editor: split screen on the wide shot and close-up on the person speaking](assets/readme/02_podcast_en.webp)

**Webcam + Content:** draw the frame around your webcam, whatever its shape. If it moves to another spot, the app finds it again by the face.

![Webcam + content editor with a non-16:9 webcam and the resulting vertical clip](assets/readme/03_webcam_en.webp)

**React:** like Webcam + Content, but the content centers on the face of whoever is in the video.

![A react stream with the person in the video off center and the two clips: in Webcam + Content her face is cut off; in React, centered](assets/readme/08_react_en.webp)

The layout follows each scene: webcam + content, a close-up on the face or content only. Without Studio Mode, choose **Fill the screen** or **Whole video** (on a blurred or black background).

![The three per-scene layouts: webcam + content, close-up and content only](assets/readme/04_cenas_en.webp)

## Your branding and subtitles

In the **Channel Branding** tab:

- **Watermark:** your logo, signature or channel address as a PNG, at the size and position you want. People who find the clip elsewhere know where to watch the stream.
- **Subtitles:** nine fonts, two styles (the spoken word highlighted or the whole phrase), ten colors, size from 50% to 130% and a draggable height.
- **Platform guide:** the **Shorts**, **Reels** and **TikTok** buttons show where each app places its buttons, so the subtitle is not hidden.
- **Title on video:** a line that stays on screen for the whole clip, suggested by the AI.

![Channel Branding: the draft in the app with the TikTok buttons drawn as a guide, and the final clip with the subtitle clear of them, on a podcast close-up](assets/readme/09_marca_en.webp)

## Review and effects

In **Clip Review**, each clip opens in two tabs: **① Text and title** (fix subtitles, change start and end) and **② Framing** (for that clip only). **Clip Editing** holds the effects: speed, speed ramp, remove part, replay, freeze, zoom, shake, glitch and transitions. The gallery cards have shortcuts to both.

![Clip Review editor with the clip start and end bar and the subtitle for the current line](assets/readme/06_legendas_en.webp)

![Clip Editing with speed ramp, glitch, zoom, freeze, flash and slow replay on the timeline, and the same shot of the final clip before and during the zoom](assets/readme/11_efeitos_en.webp)

**My segments** with **Join** builds a single clip from segments of several videos, and **Text to post** suggests a title, description and hashtags in the stream's language.

![My segments with Join turned on: three segments from two episodes in the list and the final clip, a single video](assets/readme/10_trechos_en.webp)

![A clip with the title on screen and the Text to post window with the title, description and hashtags suggested by the AI](assets/readme/12_publicar_en.webp)

The **Social • Publish** tab opens the YouTube, TikTok, Instagram, Kick and Twitch sites inside the app, already in the exported clips folder. Posting is always done by you.

See what changed in each version in the [version history](CHANGELOG.md).

## Common problems

**Windows shows "Windows protected your PC" (SmartScreen).**
The installer does not have a paid code-signing certificate yet. Click **More info** and **Run anyway**. Download only from this repository's Releases or from [serialclip.pro](https://www.serialclip.pro/), and check the SHA256 published in the release notes.

**My antivirus blocked the app.**
Packaged Python apps are often flagged as a false positive. If you downloaded from the official sources, restore it from quarantine and add an exception for the Serial ClipPRO folder.

**"Local AI Engine Unavailable" or Ollama "Closed".**
Open **Ollama** from the Start menu and wait a few seconds.

Other cases (YouTube asking for verification, a full disk, a live stream link) are in the [full guide](GUIDE.md#common-problems). Still stuck? Click **Report a problem** in the sidebar and paste the **Copy diagnostics** text into the Issue.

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

Open http://127.0.0.1:8765. For development with hot reload, keep the backend running and run `npm run dev` in `frontend`. To stop, press **Ctrl+C** in the `main.py` terminal and wait for the prompt to return.

### Tests

The tests use synthetic media generated by FFmpeg and simulate the network, yt-dlp and the AI models, so they download nothing and load no model.

```powershell
$env:CLIPPRO_DATA_DIR = "$env:TEMP\clippro-testdata"
$env:CLIPPRO_IDIOMA = "pt-BR"
python -m unittest discover -s tests
```

The same suite runs on GitHub Actions on every push and pull request.

### Installer

Prepare an x64 Python environment named `build-env` with `pip install --require-hashes -r requirements-build.lock.txt`, install Inno Setup and run `scripts/build_installer.ps1`. The installer, its SHA256 and its signature (`.sig`) go to `dist/installer/`.

How the pipeline, curation, studio, updater, folders and API work: see the [technical details in the full guide](GUIDE.md#technical-details). To contribute, see the [contributing guide](.github/CONTRIBUTING.md).

---

## Code signing policy

Official downloads are published in this repository's Releases and linked from [serialclip.pro](https://www.serialclip.pro/). Version 3.5.1 uses an Ed25519 signature for in-app updates; it does not have a Windows Authenticode signature. SignPath Foundation signing is being prepared and is not yet approved. See the [Code signing policy](.github/CODE_SIGNING.md) and the [application privacy policy](PRIVACY.md).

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

Code under the [MIT](LICENSE) license: free to use, modify and redistribute, including commercially, as long as the copyright notice is kept. Third-party components remain under their own licenses; see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). The bundled fonts use the SIL Open Font License 1.1 or the Apache License 2.0; credits and full licenses are in [assets/fonts](assets/fonts).

Developed by **SerialHealer**.
