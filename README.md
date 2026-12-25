<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/mark-reverse.svg" />
  <img src="src/mark.svg" width="112" height="112" alt="TapBeak toucan" />
</picture>

# TapBeak

**English** · [Español](docs/es/README.md)

**Tap. Speak. Tap.**<br>
Offline voice typing for Windows 11 x64.

Put the cursor in a text field, press **Ctrl + Shift + Space** and speak. Press again to write the new phrase at the cursor.

**[Download TapBeak v1.0.0](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe)** · [SHA-256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256) · [Release notes](docs/RELEASES.md) · [MIT](LICENSE)

[Quick start](#quick-start) · [First dictation](#first-dictation) · [Settings](#settings) · [Improve text](#text) · [Tests](#tests) · [Report a bug](https://github.com/karatekah/TapBeak/issues)

</div>

---

## Quick start

### Install on Windows 11 x64

1. Download the installer [TapBeak-1.0.0-win-x64.exe](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe) and the checksum file [TapBeak-1.0.0-win-x64.exe.sha256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256).
2. In the download folder, check the files with PowerShell. The installer is unsigned. Compare the hash with the published value before opening it.
3. Run the installer under your Windows account. Leave the option to open Settings selected. Choose a microphone and shortcut or keep the defaults. Select **Save**.
4. Launch TapBeak from Start and try your [first dictation](#first-dictation). Whisper Base is bundled. Dictation works offline without Node.js or Ollama.

```powershell
Get-FileHash .\TapBeak-1.0.0-win-x64.exe -Algorithm SHA256
Get-Content .\TapBeak-1.0.0-win-x64.exe.sha256
```

Quit from the tray before upgrading. To uninstall, open **Windows Settings → Apps → Installed apps**. Preferences and extra model downloads may remain on the PC.

**Coming from SpeechToText?** Quit the earlier version before opening TapBeak. If TapBeak has no saved settings yet, it reuses your SpeechToText profile to keep your microphone, shortcut and preferences. If Tiny or Small was installed in a different folder, download it again under **Settings → Recognition** or choose Base.

### Run from source

Use **Windows 11 x64**, **Node.js 24** with npm, Git and a microphone. Run these commands in PowerShell.

```powershell
git clone https://github.com/karatekah/TapBeak.git
cd TapBeak
npm ci
npm run setup
npm start
```

The first setup needs internet access. It downloads Electron, the CPU build of [whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) and the [multilingual Base model](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) (about 141 MiB). After setup, run **`npm start`** offline from the project folder.

## First dictation

1. Leave TapBeak open or minimized. Place the cursor in a compatible text field in another app.
2. Press **Ctrl + Shift + Space**. Start speaking when the floating timer appears. Spanish is selected by default.
3. Press the shortcut again and keep the same field focused. The new phrase replaces the selection or goes at the cursor.
4. Review your dictations in TapBeak. Each one starts on a new line and keeps your previous edits.

<p align="center">
  <img src="docs/assets/recording.png" width="304" alt="Floating recording timer and Cancel button" />
</p>

To cancel, select **Cancel** on the indicator or press **Esc** in TapBeak. To dictate only in the editor, start with **Record** or use the shortcut while TapBeak has focus.

<p align="center">
  <img src="docs/assets/dictation.png" width="460" alt="TapBeak with a Spanish transcript ready to edit and copy" />
</p>

If you switch fields, the target closes or Windows blocks input, TapBeak keeps the text for you. Use **Copy latest dictation** before editing to recover just the new phrase. **Copy** always copies the entire editor. Check the destination before pasting because some apps ignore automated input.

The controls appear in Spanish on Spanish systems and in English elsewhere. To change the dictation language, click **Base · Spanish** below the editor.

## Settings

Use **Tab** to move between controls. In the tab bar, use **←**, **→**, **Home** or **End**. Windows contrast themes use native checkboxes and an underlined active tab.

Open **Settings** between recordings. Turn off **Automatic insertion** to keep shortcut dictation in the editor. **Save** applies your changes immediately. **Cancel** or **Esc** discards them. Preferences stay in your local Windows profile.

Use **Dictation shortcut** to choose a new combination or disable the shortcut. The reset arrow restores **Ctrl + Shift + Space**. If Windows rejects a new shortcut, your previous settings stay in effect.

**Microphone** follows the Windows default unless you select a specific input. If you unplug that microphone, reconnect it or choose another one before recording. Opening Settings lists inputs without recording.

Enable **Close to system tray** to keep your draft and shortcut available when you close the window. Click the tray icon to reopen it. Right-click the icon and choose **Quit** to exit. By default closing the window exits the app.

<p align="center">
  <img src="docs/assets/settings.png" width="460" alt="Dictation shortcut, microphone, automatic insertion and system tray settings" />
</p>

### Recognition

Open **Settings → Recognition** or click the model and language below the editor. Choose one of 99 languages or **Auto-detect** to identify the language of each recording. For short phrases, choose a specific language. The app transcribes speech in its original language.

<p align="center">
  <img src="docs/assets/recognition.png" width="460" alt="Dictation language and the Tiny, Base and Small model controls" />
</p>

Select an installed model and press **Save**. The next recording uses your new settings.

| Model | Download size | Best for |
| --- | ---: | --- |
| Tiny | 74 MiB | Faster transcription on modest hardware |
| Base (default) | 141 MiB | A balance of speed and accuracy |
| Small | 465 MiB | Higher accuracy when you can spare more CPU time and memory |

**Download** requires an internet connection. The app checks the size and SHA-256 checksum before making the model available in `.local/`. You can keep dictating with the current model during a download. **Stop download** discards the partial file.

To reclaim disk space, select **Remove** and confirm. To remove the active model, save a different one first. Closing Settings with **Cancel** discards preference changes. Downloads and removals take effect immediately.

### Text

**Improve text** is off by default. When enabled, a local model corrects grammar and punctuation and removes filler words before the new phrase reaches the editor or the active field.

1. Start a recent version of [Ollama for Windows](https://ollama.com/download/windows). Download a local chat model, for example with `ollama pull qwen2.5:0.5b` in PowerShell while online.
2. Open **Settings → Text** and turn on **Improve text**. Use **Find models** to refresh the list. Select your local GGUF model and press **Save**. This choice is independent of Whisper.
3. Try **Record** first to check the result. If the model is missing, returns an unusable reply or takes longer than 15 seconds, the app uses the original transcript. Turn off **Improve text** to return to direct dictation.

Use **Custom instructions** for style preferences, such as “Keep product names unchanged.” The app saves up to 500 characters in your Windows profile. Clear the field and save to remove them. Small models can miss instructions about capitalization or tone and may change the meaning of a phrase. Review important text.

<p align="center">
  <img src="docs/assets/text.png" width="460" alt="Text settings with a local Ollama model and custom instructions" />
</p>

When a correction changes the latest phrase, select **View original**. **Copy original** copies the unedited phrase. **Restore** replaces only that phrase in TapBeak. Text already sent to another app stays as it was. After you edit the draft, you can still copy the original. The next successful dictation or quitting the app clears it.

<p align="center">
  <img src="docs/assets/original.png" width="460" alt="Original dictation with Copy original and Restore actions" />
</p>

TapBeak contacts Ollama only at `127.0.0.1:11434`. It requests local execution with `:local` and checks the model before sending the new phrase and optional instructions. For automatic corrections, audio and previous editor text stay out of the request. If the original keeps appearing, check that Ollama is running, update it and choose a local chat model again. Text correction was tested with Ollama 0.40.25.

### AI assistant

Open **Assistant** and press **Speak** to capture an instruction. Enable **Ctrl + Shift + Enter** in **Settings → Text** to start and stop it independently of dictation.

Choose a local Ollama model in **Settings → Text**. **Improve text** can stay off. Select a passage in TapBeak, use the entire draft or choose **New text**. Say “Summarize in three lines”, “Translate into Spanish” or “Draft a meeting invitation for Friday”. Check the instruction and click **Generate**. Only the instruction and chosen material go to the local model.

<p align="center">
  <img src="docs/assets/assistant.png" width="420" alt="Translation instruction for the entire draft" />
  <img src="docs/assets/result.png" width="420" alt="Editable translation with Discard and Apply buttons" />
</p>

Edit the result before choosing **Apply** to replace the selected passage or the entire draft. **New text** provides no source material and **Append** adds the result at the end. **Discard** or **Esc** leaves your draft untouched, even during generation. The assistant never types into other apps.

Instructions can contain up to 2,000 characters and the source up to 12,000. If the model fails or takes more than a minute, review the instruction and retry. Model quality and context capacity vary. Check names, dates and numbers before applying.

## Local processing

Electron captures audio in memory. [The transcriber](src/transcriber.js) sends 16 kHz mono audio directly to the local engine. No account, API key or dedicated GPU is required.

The app saves no recordings or transcript history. **Copy any text you need before quitting.**

The Windows helper checks the foreground window and focused field. It uses the native edit control or Unicode keyboard input, leaving the clipboard untouched even if you copy something during transcription. Only the copy buttons write to the clipboard. Password fields, read-only controls and apps that do not expose an editable field are excluded.

- **Missing or damaged model?** Download it again in **Settings → Recognition**. If the engine is missing, reinstall the app or, for a source checkout, run `npm run setup` again.
- **Microphone unavailable?** Check the selected input and enable microphone access for desktop apps in Windows privacy settings.
- **Shortcut unavailable?** Use **Record** and **Stop**. Choose a different shortcut or release it in the other app and press **Save** in Settings to try again.

## Build the Windows installer

After setup, run `npm run dist` on Windows x64. The first build downloads a checksum-verified NSIS compiler. The installer and SHA-256 file go to `dist/`. Run `npm run test:installer` to check an isolated extraction without creating Start menu or uninstall entries. The smoke test launches the packaged app with a temporary profile, simulated microphone and a loopback debugging port. It measures startup, checks preferences, cancels three recordings and verifies the repair instructions when the engine is missing. To measure transcription too, set the SPEECH_TEST_WAV environment variable to the path of a disposable speech sample of roughly five seconds before running the test.

Run `npm run release:prepare` after testing. It checks the local documentation links and installer checksum, then writes bilingual GitHub release notes to `dist/` without publishing.

## Tests

On Windows, `npm start` builds the local input helper with the .NET Framework compiler included in Windows 11. Run `npm run test:windows` on an unlocked desktop. Leave the test window focused while it checks selection replacement, Unicode input, focus changes and clipboard preservation.

Run `npm test` after setup. It covers model verification, interrupted downloads, languages, preferences, shortcuts, microphones, recording, silence, destination changes and manual recovery. With the corresponding Windows voices installed, it also tests Spanish dictation and automatic detection of English with synthetic speech and the real offline engine.

Run `npm run test:desktop` to check assistant voice controls, selection, editing, discard, retry, settings, tray behavior, cancellation, text correction, recovery and offline fallback in Electron. It uses a separate profile, simulated microphones and a test provider. The automated tests run without Ollama.

For a manual check, dictate twice into Notepad. Only the second phrase should be added on the second run. Start another dictation and switch windows during transcription. Neither window should receive the phrase. Recover it from TapBeak instead.

## License

TapBeak is [MIT licensed](LICENSE). The installer includes a copy in `TapBeak-LICENSE.txt`. Electron, Chromium, whisper.cpp and the Whisper model retain their own license notices.
