<div align="center">

<img src="src/mark.svg" width="96" height="96" alt="SpeechToText waveform and text cursor" />

# SpeechToText

**English** · [Español](docs/es/README.md)

**Dictate in Spanish, even offline.**

Record a thought, edit the transcript and copy it into any app.

[![Version 0.0.1](https://img.shields.io/badge/version-0.0.1-5546d7?style=flat-square)](package.json) [![Windows 11 x64](https://img.shields.io/badge/Windows-11_x64-365b8c?style=flat-square)](#quick-start) [![Node.js 24](https://img.shields.io/badge/Node.js-24-256b56?style=flat-square)](#quick-start) [![Whisper Base](https://img.shields.io/badge/Whisper-Base-60647b?style=flat-square)](#local-processing)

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

1. Select **Record** and speak in Spanish.
2. Select **Stop**. The transcript appears when processing finishes.
3. Edit the text and select **Copy**. Each new dictation starts on a new line, keeping your edits.

The floating indicator shows recording time. To discard the current recording, select **Cancel** there or press **Esc** in SpeechToText. The microphone stops and your existing text stays intact.

<p align="center">
  <img src="docs/assets/dictation.png" width="460" alt="SpeechToText with a Spanish transcript ready to edit and copy" />
</p>

The controls follow the system language on Spanish systems and default to English elsewhere. Speech recognition uses Spanish in both cases.

## Local processing

Electron captures audio in memory. [The transcriber](src/transcriber.js) sends 16 kHz mono audio directly to the local engine. No account, API key or dedicated GPU is required.

The app saves no recordings or transcript history. **Copy your text before closing the window.** Copied text stays on the Windows clipboard.

- **Missing model or engine?** Run `npm run setup` again. [Setup](scripts/setup.js) verifies both downloads against pinned SHA-256 hashes and reuses valid files in `.local/`.
- **Microphone unavailable?** Check the default input and enable microphone access for desktop apps in Windows privacy settings.

## Tests

Run `npm test` after setup. The tests cover repeated recording commands, microphone disconnects, missing models, empty input and silence. With a Spanish Windows speech synthesis voice installed, they also transcribe a generated sentence through the real engine without opening the microphone.
