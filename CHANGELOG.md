# Changelog

[English](CHANGELOG.md) | [Português](CHANGELOG.pt-BR.md)

Release notes, newest first. Entries describe each release; for current features and usage instructions, see the [English README](README.md).

## Serial ClipPRO 3.5.1

- **Effect shorter than 0.3 s:** the **Starts here** and **Ends here** buttons could leave an effect at 0 s, or with its start after its end, and the block looked bigger than it was. **Apply** then refused with "Each effect needs at least 0.3 s.", without showing which one. Now the buttons stop at the 0.3 s minimum, a short effect shows in amber, the block has its real size and an effect of exactly 0.3 s no longer disappears from the timeline. Reported by a user.
- **Clip Editing on its own page:** effects left Clip Review and got their own page in the sidebar. Review keeps ① **Text and title** and ② **Framing**. In the gallery, each clip has **Review** and **Edit**, which open the right page with that clip.
- **Drag the effect edges:** on the timeline, drag the start or end of a block, with the same rule as the buttons: at least 0.3 s, inside the clip, and stopping at the edge of another effect that changes timing.
- **Mode carousel:** Clip selection is now a carousel above the Pipeline Settings, with arrows and keyboard. The mode's color tints the panel, the page and **Start**.
- **Details:** the effects library hint no longer pushes the buttons around on hover, and the Apply confirmation uses a decimal comma in Portuguese.
- **How to Use:** a new Clip Editing section and new images for the Interface, Curation and Clip Review.

## Serial ClipPRO 3.5.0

- **My segments (new mode, no AI):** when you already know what you want, mark the segments while watching the video in a player with a timeline (**Start here**, **New segment here**) or type the times. Each segment, from 3 seconds to 3 minutes, becomes a clip. Ollama does not even need to be open, and a video with no audio is accepted. If the video's format does not open in the player, **Prepare a copy for the player** makes a light copy to watch and mark.
- **Join segments into one clip:** in My segments, the **Join the segments into one video** switch joins segments from up to 5 videos on your computer, in list order, into a clip of up to 3 minutes. A video in another orientation goes in whole, on a blurred background. Requested by the community.
- **Clip editor in three tabs:** in Clip Review, the editor now has ① **Text and title**, ② **Framing** and ③ **Effects**. The vertical preview builds the clip with its framing and shows the title and subtitles in the Channel Branding style.
- **Effects:** in tab ③, stop the video at the spot and pick **Speed** (0.5x to 4x), **Speed ramp**, **Remove part**, **Replay** or **Slow replay**, **Freeze**, **Impact zoom** (at the center or toward a corner), **Shake** or a transition (**Flash**, **Fade to black**, **Blur**, **Glitch**). Each effect becomes a block on a timeline with the audio waveform. The subtitle follows the speed and hides during a replay. In joined clips, dashed lines mark the joins.
- **Title on video:** the curation AI suggests a line for each clip, which stays on screen for the whole clip. Turn it on with **Title in clips**, in Channel Branding (it starts off), and change or clear each clip's title in Clip Review.
- **Subtitle position per clip:** in Clip Review's vertical preview, drag the subtitle to change its height in that clip only; **Back to the Branding default** undoes it.
- **Text to post:** on each clip in the gallery, the AI suggests a title, description and hashtags in the stream's language. The text is editable, saved with the clip and copied in one click.
- **View in steps:** a guided, optional path in the Pipeline (Source, Format, Analysis and Moments). **Full panel** goes back to the usual screen.
- **Whole video in the vertical clip:** without Studio Mode, choose between **Fill the screen** (as before) and **Whole video**, on a blurred or black background, with nothing cut from the sides.
- **Estimated time:** Monitoring shows a forecast for your machine, based on its latest runs, in place of Total recorded.
- **Single interface:** the compact interface, with the sidebar, is now the only one; the classic layout is gone.
- **Report a problem:** a sidebar button opens the GitHub problem form, with the app version already filled in.
- **Free disk space:** the bottom of the sidebar shows the free space on the clips disk, in amber below 10 GB and red below 2 GB.
- **Ollama needs no account:** the AI model card, in First Steps, and the installer's last screen explain that Ollama needs no account and has no usage limit, and that it keeps running in the tray after you close its window.
- **Phone videos recorded upright:** Studio Mode now takes the file's rotation tag into account and builds the framing in the right orientation.
- **Phone videos in HDR or 10-bit:** videos recorded in HDR (HLG or PQ) or in 10 bits, common on recent phones, now become regular 8-bit video, with the colors adjusted. Before, the clip could fail on AMD graphics cards and not play in the app's player.
- **How to Use:** a new My segments section, and the Curation, Clip Review, Channel Branding, Clip Ratings and Publish sections redone with today's screens. Guide images no longer get stuck on an old copy saved by the app.

## Serial ClipPRO 3.4.1

- **Link button visible on smaller screens:** in the usual interface, the Settings **File | Link** selector is no longer cut off in narrow windows; without room, it moves below the title.

## Serial ClipPRO 3.4.0

- **Compact Mode (new, optional):** the **Compact** switch at the top changes to an interface where each page fits on one screen. A sidebar gathers the fixed places (Work, Help, Support the project and Clear cache) and opens or collapses with one click; when collapsed, the icons navigate directly. Every page opens with the same title and a one-line explanation. The usual interface is still available: just turn the switch off. In upcoming versions, Compact is expected to become the default interface.
- **Pipeline on one screen (Compact):** settings, monitoring and Studio Mode side by side. The Studio is horizontal, with the video, the phones and the magnifier sized to the row, and a preview error no longer shrinks the video or the phones.
- **Clip Review on one screen (Compact):** the editor, with the horizontal Studio, fits the window without scrolling.
- **What's New:** a new tab with the version history inside the app. It reads the notes from GitHub at the latest published version (offline, it uses the copy bundled with the app) and marks the versions newer than yours.
- **AI model in a list:** in First Steps, the models installed in Ollama appear in an always-open list, with profile, **In use**, video memory and a warning when a model does not fit your graphics card. Click one and confirm with **Select**. In Compact, the Hardware & Folders panel sits beside it, and the AI indicator at the top opens this page.
- **Copy diagnostics in plain sight:** in Compact, the button is also on the Pipeline's Monitoring card.
- **Gallery:** the title is now just **Gallery**, and the header has the same arrangement in English and Portuguese. The Ctrl/Shift hint shows when you hover over the counter.
- **Third-party licenses:** the Copyrights & Channels tab links straight to the third-party licenses file.
- **Channel branding in Webcam + Content scenes:** with the logo set to **Between**, in scenes where the app switches to content only or to the close-up (when the webcam disappears, for example), it moves up to the top instead of staying in the middle of the screen. When the webcam returns, the logo goes back to the split. This applies to new clips and to clips redone in Clip Review.

## Serial ClipPRO 3.3.0

- **Draggable subtitles:** in the Channel Branding simulation, drag the subtitle up or down (or use the arrow keys). It becomes **Custom**, and its height, between 5% and 95%, applies to every layout, Podcast included. It is saved when you release it.
- **Platform interface:** the **Shorts**, **Reels** and **TikTok** buttons above the simulation draw where each app shows its controls, captions and button column, and a message says whether the subtitle is clear or what covers it. It is only a guide: it does not change the clip. Reels covers Instagram and Facebook.
- **No subtitles:** the **Subtitles in clips** switch turns off burned-in subtitles in new clips and in clips redone in Clip Review. Transcription still runs, because curation depends on it, and your subtitle choices stay saved.
- **Smaller subtitles, as a whole:** size goes from 50% to 130%. Below 100%, letters and width shrink together: the subtitle stays centered with margins on the sides. Above 100%, only the letters grow.
- **Windows no longer sleeps mid-run:** while the pipeline runs, the app asks Windows not to sleep, like a video player does. The screen can still turn off, and the power plan is not changed.
- **The app remembers your last run:** curation mode, clip limit, samples, terms, skip-the-start, source and link platform. The chosen video is not remembered.
- **Copy diagnostics:** in the Hardware & Folders panel, one click copies version, Windows, processor, RAM, graphics cards, AI model, free space and the last lines of errors.log, ready to paste into an Issue. The user folder and signed links are removed from the text.
- **Disk space:** the pipeline checks free space before downloading or transcribing and, below 2 GB, stops with a sentence pointing to Clear cache. A full disk mid-run becomes a clear sentence, and finished clips are kept.
- **Clearer errors:** a tab that fails to draw shows a screen with **Try again**, and the other tabs keep working. "Failed to fetch" becomes "ClipPRO did not respond", and unexpected errors appear as a translated sentence, with the details in errors.log.
- **Links:** the platform is decided by the site address, and a link pasted without "https://" now works.
- **Safer export and studio:** export copies to a temporary file first, so a failure midway never leaves a truncated video in Exports. The saved framing is checked when opened, and old pixel presets are converted.
- **Updater backup key:** besides the key that signs releases, the app knows a backup key kept offline, so updates keep working if the main key is ever lost.
- **Ko-fi** in the app header, next to Pix and PayPal.
- **Verified packages:** the installer is built only from Python packages checked by SHA-256, and filelock was updated to 4.3.0.

## Serial ClipPRO 3.2.5

- **Clip Review:** the former Subtitle Review now also adjusts each clip's start and end. New clips keep up to 15 seconds before and after; **Play selection** checks the range and **Restore initial boundaries** goes back to the original choice. Subtitles follow the new timings. Older clips can be adjusted within the material already saved.
- **Each clip downloaded only once:** the review margin comes in the same download as the clip, instead of a second download. If saving the margin fails, the clip is saved without it and the run continues.
- **Steadier YouTube:** the downloaded audio is reused in the pipeline and when extracting clips, and links are only requested again when they fail, which avoids blocks from too many requests. When YouTube blocks the network ("confirm you're not a bot"), the app shows a clear sentence instead of a generic error.
- **Platform choice in the pipeline:** in Link mode, YouTube, Twitch and Kick buttons show an example link for each, and a pasted link picks the platform on its own.
- **Third-party notices and licenses** ship with the installed package.
- **More complete logs:** pipeline progress (source, transcription, faces, AI and FFmpeg) goes to desktop.log, with date and category.
- **Notification:** the gear next to the language button becomes a bell. Its panel asks for a GitHub star, shows what the Star button looks like and opens the repository in your own browser. It opens by itself when the app starts until you check **I already did**.

## Serial ClipPRO 3.2.4

- **More subtitle choices:** nine fonts, Classic and Highlight for each, ten colors, adjustable size and four positions, with a font diagram grid and an interactive simulation in Channel Branding.
- **Clearer Subtitle Review:** the editor identifies its simplified preview and shows the current font, style, color, size and position before regenerating a clip. The clip's saved watermark and framing are retained unless you edit its framing.
- **More resilient pipelines:** stalled audio operations are monitored, temporary curation failures can be retried, cancellation responds during curation and FFmpeg's child processes are stopped too. A face detector failure falls back to the configured framing.
- **Preview and playback fixes:** the studio waits for preview generation; paused players no longer hold media files open. The installed Whisper model loads from disk, and `av` was updated to 18.1.1.
- **Clearer AI status:** red means Ollama is unavailable; yellow means Ollama is available but the selected model is missing. This checks model availability in the installed list, not whether every inference will succeed.
- **Cache and diagnostics:** cleanup includes unused transcript/report JSON files older than 30 days, old activity logs and Social website cache while keeping logins. Expected errors have clearer messages, and the package self-test checks the YuNet face model.

## Serial ClipPRO 3.2.3

- **Clips that finish the sentence:** videos that fit the Hybrid sample limit are transcribed whole, with no seams. In longer VODs, when a clip touches the edge of a sample, the app transcribes the speech that follows to close the sentence. A clip only goes past 90 seconds, up to 120, to finish the sentence in progress.
- **React tab:** for reaction content. It works like Webcam + Content, and the content follows the faces of the people in the video in each scene. Webcam + Content keeps the position you chose, the right choice for games.
- **Assembled preview in the studio:** in Webcam + Content and React, two phones next to the zoom show the clip as it will come out (webcam + content, and close-up or content only), with **This shot** on the current scene. **Pause Preview** freezes the video and every crop so you can frame calmly.
- **Smarter Clear cache:** removes only what no clip uses (sources of deleted clips, old previews and leftovers from interrupted runs) and shows on the button how much space can be freed.
- **More stability:** clips from Twitch VODs come out with video and audio in sync; the studio preview no longer hangs on a network drop; the suggestion of where the webcam is no longer sticks to the edge; a moved local video shows a clear warning instead of opening another file; the most common link errors show up as a clear sentence.

## Serial ClipPRO 3.2.2

- **A 0 to 10 score on each clip:** clips approved by the AI get a score in a colored circle (red from 0 to 3, yellow from 4 to 7, green from 8 to 10). **Show evaluation** holds the partial scores and the reason. **Sort by score** puts the best first in the gallery, and Subtitle Review follows the same order.
- **Publish without hunting for files:** in the **Social • Publish** tab, the file picker of YouTube, TikTok and the other sites opens straight in the Cortes_Exportados folder. Each site shows a **Logged in** badge when its session is saved in the app.
- **How to Use reorganized:** sections by category (Start Here, Studio Mode and After the Clip), with the new Curation, Channel Branding, Clip Ratings, Subtitle Review and Publish sections. The **How it Works** button sits next to each feature and opens its section.
- **Updates stand out:** the app checks for a new version on its own, in the background, and the button lights up when there is one. The release notes are shown formatted, in the interface language.
- **Simpler First Steps:** only the setup stays, with a shortcut to Curation.

## Serial ClipPRO 3.2.1

- **YouTube on restricted networks:** clips always come from a format with video. When the network only lets the audio through (common with VPN or CGNAT), the app says so right away with a clear message, instead of failing at the end of the render.
- **Refused links get a second chance:** if the platform refuses a clip's download (403) or the link expires, the app asks for fresh links before trying again, instead of repeating the refused one and losing the run.
- **Faster selection in the gallery:** **Ctrl + click** on a clip selects or clears it, and **Shift + click** selects a whole range, with no need to aim at each checkbox.
- **Open folder:** the **Export Selected** button gained a second half that opens the export folder in File Explorer, ready for uploading the clips anywhere.
- **Webcam editor:** in scenes without the webcam, the magnifier goes dark, and in close-up scenes the content frame is hidden, matching what the clip will show.
- **yt-dlp updated** (2026.11.23), tested end to end with YouTube, Twitch and Kick VODs; downloading the YouTube audio is about twice as fast.
- **Steadier logs:** messages no longer use emoji, which could break a run when the output was saved to a file.

## Serial ClipPRO 3.2.0

- **Podcast with face tracking:** Automatic picks on its own, at each camera change, between a close-up centered on the face and split screen with each person centered, using the YuNet face detector. Reference frames are no longer needed. The editor preview shows each shot as it will come out: the **Left**, **Right** and **Close-up** frames with a name and a color over the video, and the split-screen and close-up montages side by side, with the current shot's marked **This shot**.
- **Webcam in any shape:** the webcam frame is no longer locked to 16:9. Vertical, square or panoramic webcams go in whole into the 16:9 space of the clip, and the leftover space gets the same webcam, blurred, with no black bars.
- **Webcam + content per scene:** if the webcam moves in a scene, the app finds it again by the face (a click on the "Webcam found again" frame moves your frame there). With the camera full screen, the scene becomes a close-up on the face; without the webcam, only the content stays.
- **How to Use:** Webcam + content and Podcast sections with an example image, steps and questions; **How it Works**, in each editor, opens its section.
- **Save before generating:** changed, unsaved framing is saved when generation starts, and the editor warns about pending changes.
- **Watermark:** can be positioned by dragging it in the simulation.
- **Updater:** validates GitHub's certificate through Windows itself, fixing the "CERTIFICATE_VERIFY_FAILED" error on some PCs.
- **Video without audio:** a local file with no audio track is reported right at the start, with a clear message.
- **Security:** dependencies updated (Pillow, certifi, filelock and others), with every Dependabot alert resolved.

## Serial ClipPRO 3.1.0

- **Podcast mode:** under Studio Mode → **Podcast**, multi-camera podcasts and interviews get split screen on the wide shot and a single vertical crop on the close-up, switching on their own, shot by shot. Mark one wide frame and one close-up in **Automatic**, and the app recognizes each camera by comparing every shot with them, with no face detection.
- **How to Use:** a new tab, next to **First Steps**, explains each feature in more detail, with common questions and a short example video in the interface language. **How it Works**, in the Podcast editor, opens it right at that section.
- **Watermark at the top:** the new **Top** position keeps the watermark fixed at the top of the clip. Podcast always uses it, so it never competes with the subtitles.
- **Steadier downloads:** if extracting a clip stops making progress for 60 seconds (for example, a dropped connection to the Twitch CDN), FFmpeg is stopped and the stretch is downloaded again, up to 3 times, instead of hanging the run.
- **Studio preview in 6 stretches:** the preview joins 10-second stretches from different points of the VOD, so the framing can be checked against different moments and cameras.

## Serial ClipPRO 3.0.1

- **Update from inside the app:** the **Check for updates** button next to the version shows whether a new version exists and what changed, and installs it in one click. The app only checks when you ask and only updates if you want to. Each installer is verified by its digital signature before it runs, and videos, settings and your AI model are kept.
- **English interface:** a **PT | EN** switcher below the header translates the whole interface, including the processing messages. The installer is also in English and Portuguese: the language you pick there is the one the app opens in (otherwise it follows Windows).
- **Off-center vertical crop:** drag the frame to choose which part of the content appears in the clip, great for HUDs, chats or action away from the center.
- **Framing per clip:** in **Subtitle Review**, fix the webcam or the crop of a single clip when the camera moved or changed size during the stream, without reprocessing the VOD and without changing the other clips.
- **AMD and Intel GPUs:** rendering now uses AMD AMF (tested on a Radeon GPU) and Intel QuickSync, besides NVIDIA NVENC, and falls back to the CPU when none is available. The model selector now also reads the video memory of AMD cards.
- **Clearer progress:** on long VODs, the progress bar moves while the audio is mapped and shows the point being read (e.g. "04:12:30 of 11:31:59"). The stream language is always visible next to **Advanced settings**, and the **AI Engine** card shows the AI model in use.

## Serial ClipPRO 3.0.0

- **Rebuilt curation:** clips that start and end on complete sentences, short moments expanded with the surrounding context, and the key line of each clip checked against the transcript.
- **Your choice of AI model:** Gemma 4 12B (recommended), Llama 3.1 8B (lightweight) and others; pick during installation and switch any time in the app.
- **Stream language** and **What to look for**, with ready-made presets for MMORPG, FPS, Just Chatting and Podcast.
- **Highlighted subtitles:** the word being spoken grows; the classic style is still available in the Channel Branding tab.
- **Kick:** VODs with the new identifier work, and live stream links are refused with a hint to use the VOD instead.
- **Faster:** transcription on NVIDIA GPUs (optional during installation), and steps already done are reused when the same VOD is processed again.
- **Customizable installer:** you choose the models and NVIDIA acceleration, and setup runs inside the wizard with a progress bar.
