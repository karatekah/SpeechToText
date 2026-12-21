<div align="center">

<img src="../../src/mark.svg" width="96" height="96" alt="Onda de audio y cursor de SpeechToText" />

# SpeechToText

[English](../../README.md) · **Español**

**Dicta en español, incluso sin internet.**

Graba una idea, edita la transcripción y cópiala en cualquier aplicación.

[![Versión 0.0.1](https://img.shields.io/badge/versión-0.0.1-5546d7?style=flat-square)](../../package.json) [![Windows 11 x64](https://img.shields.io/badge/Windows-11_x64-365b8c?style=flat-square)](#inicio-rápido) [![Node.js 24](https://img.shields.io/badge/Node.js-24-256b56?style=flat-square)](#inicio-rápido) [![Whisper Base](https://img.shields.io/badge/Whisper-Base-60647b?style=flat-square)](#procesamiento-local)

[Inicio rápido](#inicio-rápido) · [Primer dictado](#primer-dictado) · [Pruebas](#pruebas) · [Informar de un error](https://github.com/karatekah/SpeechToText/issues)

</div>

---

## Inicio rápido

Necesitas **Windows 11 x64**, **Node.js 24** con npm, Git y un micrófono. Ejecuta estos comandos en PowerShell.

```powershell
git clone https://github.com/karatekah/SpeechToText.git
cd SpeechToText
npm ci
npm run setup
npm start
```

La primera instalación requiere internet para descargar Electron, la versión para CPU de [whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) y el [modelo Base multilingüe](https://huggingface.co/ggerganov/whisper.cpp/tree/main) de unos 142 MiB. Después puedes ejecutar **`npm start`** sin conexión desde la carpeta del proyecto.

## Primer dictado

1. Pulsa **Grabar** y habla en español.
2. Pulsa **Detener**. El texto aparecerá al terminar la transcripción.
3. Edita el texto y pulsa **Copiar**. Cada dictado comienza en una línea nueva y conserva tus cambios.

El indicador flotante muestra el tiempo de grabación. Para descartar la toma, pulsa **Cancelar** en el indicador o **Esc** en SpeechToText. El micrófono se detiene y el texto anterior se conserva.

<p align="center">
  <img src="../assets/dictation-es.png" width="460" alt="SpeechToText con una transcripción lista para editar y copiar" />
</p>

Los controles aparecen en español si el sistema está en español. En otros idiomas aparecen en inglés. El reconocimiento de voz funciona en español en ambos casos.

## Procesamiento local

Electron captura el audio en memoria. [El transcriptor](../../src/transcriber.js) envía audio mono de 16 kHz directamente al motor local. Puedes usarlo sin cuenta, clave de API ni tarjeta gráfica dedicada.

La aplicación no guarda grabaciones ni historial. **Copia el texto antes de cerrar la ventana.** Lo que copies permanecerá en el portapapeles de Windows.

- **¿Falta el motor o el modelo?** Vuelve a ejecutar `npm run setup`. [El script](../../scripts/setup.js) verifica ambas descargas con SHA-256 y reutiliza los archivos válidos de `.local/`.
- **¿No funciona el micrófono?** Revisa la entrada predeterminada y permite que las aplicaciones de escritorio usen el micrófono en los ajustes de privacidad de Windows.

## Pruebas

Ejecuta `npm test` después de la instalación. Las pruebas cubren pulsaciones repetidas, desconexión del micrófono, falta del modelo, audio vacío y silencio. Si Windows tiene una voz de síntesis en español, también transcriben una frase generada con el motor real sin abrir el micrófono.
