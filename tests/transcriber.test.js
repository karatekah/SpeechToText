const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { transcribe } = require('../src/transcriber')

test('empty input and silence produce no text, even without a model', async () => {
  assert.equal(await transcribe(new Float32Array()), '')
  assert.equal(await transcribe(new Float32Array(16000)), '')
})

test('transcribes a Spanish sentence offline', async t => {
  if (process.platform !== 'win32') return t.skip('Requires Windows speech synthesis')

  // Synthesize a known sentence in memory so no recording needs to ship with the test.
  const pcm = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.Speech
    $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $voice = $speaker.GetInstalledVoices() | Where-Object {
      $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'es'
    } | Select-Object -First 1
    if (-not $voice) { exit 0 }
    $speaker.SelectVoice($voice.VoiceInfo.Name)
    $format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000, 16, 1)
    $stream = [System.IO.MemoryStream]::new()
    $speaker.SetOutputToAudioStream($stream, $format)
    $speaker.Speak('Buenos días. Hoy vamos a preparar una taza de café en la cocina.')
    $speaker.Dispose()
    $stream.WriteTo([Console]::OpenStandardOutput())
  `], { windowsHide: true })
  if (!pcm.length) return t.skip('Install a Spanish Windows voice')

  const audio = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2)
  const text = await transcribe(Float32Array.from(audio, sample => sample / 32768))
  assert.match(text, /taza de café/i)
})
