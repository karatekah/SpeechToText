<div align="center">

<img src="src/mark.svg" width="96" height="96" alt="SpeechToText waveform and text cursor" />

# SpeechToText

**English** · [Español](docs/es/README.md)

**Dictate in Spanish, even offline.**

Start recording from any app with **Ctrl + Shift + Space**. Edit the transcript in SpeechToText and copy it when you're ready.

[![Version 0.0.2](https://img.shields.io/badge/version-0.0.2-5546d7?style=flat-square)](package.json) [![Windows 11 x64](https://img.shields.io/badge/Windows-11_x64-365b8c?style=flat-square)](#quick-start) [![Node.js 24](https://img.shields.io/badge/Node.js-24-256b56?style=flat-square)](#quick-start) [![Whisper Base](https://img.shields.io/badge/Whisper-Base-60647b?style=flat-square)](#local-processing)

[Quick start](#quick-start) · [First dictation](#first-dictation) · [Tests](#tests) · [Report a bug](https://github.com/karatekah/SpeechToText/issues)

</div>

---

## Quick start

Use **Windows 11 x64**, **Node.js 24** with npm, Git and a microphone. Run these commands in PowerShell.

```powershell
git clone https://github.com/karatekah/SpeechToText.git
cd SpeechToText
npm ci
npm run setup
npm start
```

The first setup needs internet access. It downloads Electron, the CPU build of [whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) and the [multilingual Base model](https://huggingface.co/ggerganov/whisper.cpp/tree/main) (about 142 MiB). After setup, run **`npm start`** offline from the project folder.

## First dictation

1. Leave SpeechToText open or minimized. Press **Ctrl + Shift + Space** or select **Record**.
2. Start speaking in Spanish when the floating timer appears. Press the shortcut again or select **Stop**.
3. If you started with the shortcut in a supported Windows text box, leave it focused. The new phrase replaces the selection or goes at the cursor.
4. Open SpeechToText to review the transcript. Each dictation starts on a new line and keeps your edits. **Copy** copies the entire editor.

<p align="center">
  <img src="docs/assets/recording.png" width="304" alt="Floating recording timer and Cancel button" />
</p>

To discard a recording, select **Cancel** on the indicator or press **Esc** while SpeechToText has focus. The microphone stops and your existing text stays intact.

<p align="center">
  <img src="docs/assets/dictation.png" width="460" alt="SpeechToText with a Spanish transcript ready to edit and copy" />
</p>

The controls follow the system language on Spanish systems and default to English elsewhere. Speech recognition uses Spanish in both cases.

## Local processing

Electron captures audio in memory. [The transcriber](src/transcriber.js) sends 16 kHz mono audio directly to the local engine. No account, API key or dedicated GPU is required.

The app saves no recordings or transcript history. **Keep any text you need before closing the window.**

Automatic insertion uses the Windows edit control or Unicode keyboard input for compatible fields, including browser text boxes. It leaves the clipboard alone, even if you copy something while the speech engine is running. Only the **Copy** button replaces the clipboard.

- **Missing model or engine?** Run `npm run setup` again. [Setup](scripts/setup.js) verifies both downloads against pinned SHA-256 hashes and reuses valid files in `.local/`.
- **Microphone unavailable?** Check the default input and enable microphone access for desktop apps in Windows privacy settings.
- **Shortcut unavailable?** Use **Record** and **Stop**. To enable the shortcut, free it in the other app and restart SpeechToText.

## Tests

On Windows, `npm start` builds the input helper in `.local/` with the .NET Framework compiler included in Windows 11. Run `npm run test:windows` on an unlocked desktop to check how the helper identifies the active window. Leave the test window focused until it closes.

Run `npm test` after setup. The tests cover repeated recording commands, microphone disconnects, missing models, empty input and silence. With a Spanish Windows speech synthesis voice installed, they also transcribe a generated sentence through the real engine without opening the microphone.

To check the global shortcut, minimize SpeechToText and open Notepad. Start and stop a dictation with **Ctrl + Shift + Space**. Notepad should keep focus and the transcript should appear in SpeechToText. Cancel a second recording and check that the first transcript stays intact.
