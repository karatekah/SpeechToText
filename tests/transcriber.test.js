const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { transcribe } = require('../src/transcriber')
const { library } = require('../src/models')

test('empty input and silence produce no text, even without a model', async () => {
  assert.equal(await transcribe(new Float32Array()), '')
  assert.equal(await transcribe(new Float32Array(16000)), '')
})

test('unsupported language codes never reach the engine', async () => {
  const samples = new Float32Array(8000).fill(0.1)
  await assert.rejects(transcribe(samples, { language: '--translate' }), /Unknown language/)
})

function synthesize(language) {
  // Synthesize a known sentence in memory so no recording needs to ship with the test.
  const pcm = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.Speech
    $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $voice = $speaker.GetInstalledVoices() | Where-Object {
      $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq '${language}'
    } | Select-Object -First 1
    if (-not $voice) { exit 0 }
    $speaker.SelectVoice($voice.VoiceInfo.Name)
    $format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000, 16, 1)
    $stream = [System.IO.MemoryStream]::new()
    $speaker.SetOutputToAudioStream($stream, $format)
    if ('${language}' -eq 'es') {
      $speaker.Speak('Buenos días. Hoy vamos a preparar una taza de café en la cocina.')
    } else {
      $speaker.Speak('Good morning. Today we are going to make a cup of coffee in the kitchen.')
    }
    $speaker.Dispose()
    $stream.WriteTo([Console]::OpenStandardOutput())
  `], { windowsHide: true })
  const audio = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2)
  return Float32Array.from(audio, sample => sample / 32768)
}

for (const [voice, language, expected] of [
  ['es', 'es', /café en la cocina/i],
  ['en', 'auto', /coffee in the kitchen/i]
]) {
  test('offline transcription with ' + voice + ' speech and language ' + language, async t => {
    if (process.platform !== 'win32') return t.skip('Requires Windows speech synthesis')
    const samples = synthesize(voice)
    if (!samples.length) return t.skip('Install a Windows voice for ' + voice)
    const model = await library.installed('base') ? 'base' : (await library.list()).find(item => item.installed)?.id
    assert.ok(model, 'Install a model before testing offline recognition')
    assert.match(await transcribe(samples, { model, language }), expected)
  })
}
