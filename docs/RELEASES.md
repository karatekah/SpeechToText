# TapBeak 1.0.0 for Windows

[Español](es/RELEASES.md)

The first Windows 11 x64 installer includes Whisper Base, the offline speech engine and the Windows input helper. It installs for the current user. Choose your microphone and shortcut at the end of setup. Spanish is the initial language.

SpeechToText is now TapBeak. The first stable release brings the toucan to the app, Start menu and system tray. Existing SpeechToText settings are reused unless you already have a configured TapBeak profile. The code is available under the [MIT license](../LICENSE).

## Try it

- Press **Ctrl + Shift + Space** to start and stop dictation in a compatible field. Use **Record** to keep the text in the editor.
- Select **Base · Spanish** to switch languages, enable automatic detection or download Tiny or Small.
- Use **Settings → Text** for optional correction and assistant features. They require a local Ollama chat model. The assistant shortcut **Ctrl + Shift + Enter** is off by default. Review results before applying them.

## Files and limitations

Download [TapBeak-1.0.0-win-x64.exe](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe) and [TapBeak-1.0.0-win-x64.exe.sha256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256) together. Compare the SHA-256 values using the [installation instructions](../README.md#quick-start). The installer has no code-signing certificate. A matching checksum checks file integrity, not publisher identity.

TapBeak keeps recordings and drafts in memory. Copy important text before quitting. It skips password fields and cannot type into every Windows control. Use **Copy latest dictation** if insertion fails. Optional text models can misinterpret instructions. Review names and figures.

## Validation

On Windows 11 x64, 50 automated tests and 14 Windows input checks passed. We also tested the interface in English and Spanish, installed and uninstalled the app through the setup wizard, and verified the Start menu shortcut and uninstall entry.

The installed app opened and released a physical microphone. We used a prerecorded Spanish sample to test offline transcription with Whisper Base. We also tested translation, summarization and drafting with Ollama and Qwen2.5 0.5B. In one Spanish test the model repeated the original text instead of shortening it.
