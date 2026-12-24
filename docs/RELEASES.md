# SpeechToText 1.0.0 for Windows

[Español](es/RELEASES.md)

The first Windows 11 x64 installer includes Whisper Base, the offline speech engine and the Windows input helper. It installs for the current user. Choose your microphone and shortcut at the end of setup. Spanish is the initial language.

## Try it

- Press **Ctrl + Shift + Space** to start and stop dictation in a compatible field. Use **Record** to keep the text in the editor.
- Select **Base · Spanish** to switch languages, enable automatic detection or download Tiny or Small.
- Use **Settings → Text** for optional correction and assistant features. They require a local Ollama chat model. The assistant shortcut **Ctrl + Shift + Enter** is off by default. Review results before applying them.

## Files and limitations

Download **SpeechToText-1.0.0-win-x64.exe** and **SpeechToText-1.0.0-win-x64.exe.sha256** together. Compare the SHA-256 values using the [installation instructions](../README.md#quick-start). The installer has no code-signing certificate. A matching checksum checks file integrity, not publisher identity.

SpeechToText keeps recordings and drafts in memory. Copy important text before quitting. It skips password fields and cannot type into every Windows control. Use **Copy latest dictation** if insertion fails. Optional text models can misinterpret instructions. Review names and figures.

## Validation

Tested on Windows 11 x64 with simulated audio devices and offline Whisper. Automated checks cover focus changes, Unicode, clipboard preservation, preferences, cancellation, recovery and assistant actions with a simulated provider. The installer test extracts the payload and starts the packaged app in an isolated profile. It does not exercise the interactive installer or uninstaller.
