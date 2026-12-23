<div align="center">

<img src="src/mark.svg" width="96" height="96" alt="SpeechToText waveform and text cursor" />

# SpeechToText

**English** · [Español](docs/es/README.md)

**Dictate in Spanish, even offline.**

Put the cursor in a text field, press **Ctrl + Shift + Space** and speak. Press again to write the new phrase at the cursor.

[![Version 0.0.4](https://img.shields.io/badge/version-0.0.4-5546d7?style=flat-square)](package.json) [![Windows 11 x64](https://img.shields.io/badge/Windows-11_x64-365b8c?style=flat-square)](#quick-start) [![Node.js 24](https://img.shields.io/badge/Node.js-24-256b56?style=flat-square)](#quick-start) [![Whisper Base](https://img.shields.io/badge/Whisper-Base-60647b?style=flat-square)](#local-processing)

[Quick start](#quick-start) · [First dictation](#first-dictation) · [Settings](#settings) · [Tests](#tests) · [Report a bug](https://github.com/karatekah/SpeechToText/issues)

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

The first setup needs internet access. It downloads Electron, the CPU build of [whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) and the [multilingual Base model](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) (about 141 MiB). After setup, run **`npm start`** offline from the project folder.

## First dictation

1. Leave SpeechToText open or minimized. Place the cursor in a compatible text field in another app.
2. Press **Ctrl + Shift + Space**. Start speaking in Spanish when the floating timer appears.
3. Press the shortcut again and keep the same field focused. The new phrase replaces the selection or goes at the cursor.
4. Review your dictations in SpeechToText. Each one starts on a new line and keeps your previous edits.

<p align="center">
  <img src="docs/assets/recording.png" width="304" alt="Floating recording timer and Cancel button" />
</p>

To cancel, select **Cancel** on the indicator or press **Esc** in SpeechToText. To dictate only in the editor, start with **Record** or use the shortcut while SpeechToText has focus.

<p align="center">
  <img src="docs/assets/dictation.png" width="460" alt="SpeechToText with a Spanish transcript ready to edit and copy" />
</p>

If you switch fields, the target closes or Windows blocks input, SpeechToText keeps the text for you. Use **Copy latest dictation** before editing to recover just the new phrase. **Copy** always copies the entire editor. Check the destination before pasting because some apps ignore automated input.

The controls follow the system language on Spanish systems and default to English elsewhere. Speech recognition uses Spanish in both cases.

## Settings

Open **Settings** between recordings. Turn off **Automatic insertion** to keep shortcut dictation in the editor. **Save** applies your changes immediately. **Cancel** or **Esc** discards them. Preferences stay in your local Windows profile.

Use **Dictation shortcut** to choose a new combination or disable the shortcut. The reset arrow restores **Ctrl + Shift + Space**. If Windows rejects a new shortcut, your previous settings stay in effect.

**Microphone** follows the Windows default unless you select a specific input. If you unplug that microphone, reconnect it or choose another one before recording. Opening Settings lists inputs without recording.

Enable **Close to system tray** to keep your draft and shortcut available when you close the window. Click the tray icon to reopen it. Right-click the icon and choose **Quit** to exit. By default closing the window exits the app.

<p align="center">
  <img src="docs/assets/settings.png" width="460" alt="Dictation shortcut, microphone, automatic insertion and system tray settings" />
</p>

### Recognition

Go to **Settings → Recognition** to download Whisper models. Downloads need internet access. Dictation stays local. Each model is checked against its expected size and SHA-256 checksum before use.

Downloads and removals take effect immediately. You can cancel a download and retry it later. Select **Remove** and confirm to reclaim disk space. The model in use is protected.

Choose an installed model and press **Save**. **Tiny** (74 MiB) favors speed, **Base** (141 MiB, the default) balances speed and accuracy, and **Small** (465 MiB) favors accuracy at a higher CPU and memory cost. To remove the current model, save a different one first.

## Local processing

Electron captures audio in memory. [The transcriber](src/transcriber.js) sends 16 kHz mono audio directly to the local engine. No account, API key or dedicated GPU is required.

The app saves no recordings or transcript history. **Copy any text you need before quitting.**

The Windows helper checks the foreground window and focused field. It uses the native edit control or Unicode keyboard input, leaving the clipboard untouched even if you copy something during transcription. Only the copy buttons write to the clipboard. Password fields, read-only controls and apps that do not expose an editable field are excluded.

- **Missing or damaged model?** Download it again in **Settings → Recognition**. If the engine is missing, run `npm run setup` again.
- **Microphone unavailable?** Check the selected input and enable microphone access for desktop apps in Windows privacy settings.
- **Shortcut unavailable?** Use **Record** and **Stop**. Choose a different shortcut or release it in the other app and press **Save** in Settings to try again.

## Tests

On Windows, `npm start` builds the local input helper with the .NET Framework compiler included in Windows 11. Run `npm run test:windows` on an unlocked desktop. Leave the test window focused while it checks selection replacement, Unicode input, focus changes and clipboard preservation.

Run `npm test` after setup. It covers local preferences, shortcut conflicts, microphone selection, recording, cancellation, missing models, silence, destination changes and manual recovery. With a Spanish Windows speech synthesis voice installed, it also transcribes a generated sentence through the real engine without opening the microphone.

Run `npm run test:desktop` to check settings, tray behavior and cancellation in Electron. It uses a separate profile and simulated microphones.

For a manual check, dictate twice into Notepad. Only the second phrase should be added on the second run. Start another dictation and switch windows during transcription. Neither window should receive the phrase. Recover it from SpeechToText instead.
