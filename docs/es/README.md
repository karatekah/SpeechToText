<div align="center">

<img src="../../src/mark.svg" width="96" height="96" alt="Onda de audio y cursor de SpeechToText" />

# SpeechToText

[English](../../README.md) · **Español**

**Dicta en español, incluso sin internet.**

Inicia el dictado desde cualquier aplicación con **Ctrl + Mayús + Espacio**. Edita el texto en SpeechToText y cópialo cuando quieras.

[![Versión 0.0.2](https://img.shields.io/badge/versión-0.0.2-5546d7?style=flat-square)](../../package.json) [![Windows 11 x64](https://img.shields.io/badge/Windows-11_x64-365b8c?style=flat-square)](#inicio-rápido) [![Node.js 24](https://img.shields.io/badge/Node.js-24-256b56?style=flat-square)](#inicio-rápido) [![Whisper Base](https://img.shields.io/badge/Whisper-Base-60647b?style=flat-square)](#procesamiento-local)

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

1. Deja SpeechToText abierto o minimizado. Pulsa **Ctrl + Mayús + Espacio** o selecciona **Grabar**.
2. Empieza a hablar en español cuando aparezca el contador flotante. Repite el atajo o pulsa **Detener**.
3. Si usaste el atajo en un campo de texto compatible de Windows, mantenlo activo. La frase nueva sustituye la selección o se inserta en el cursor.
4. Abre SpeechToText para revisar el texto. Cada dictado comienza en una línea nueva y conserva tus cambios. **Copiar** copia todo el contenido del editor.

<p align="center">
  <img src="../assets/recording-es.png" width="304" alt="Contador flotante de la grabación y botón Cancelar" />
</p>

Para descartar la toma, pulsa **Cancelar** en el indicador o **Esc** con la ventana de SpeechToText activa. El micrófono se detiene y el texto anterior se conserva.

<p align="center">
  <img src="../assets/dictation-es.png" width="460" alt="SpeechToText con una transcripción lista para editar y copiar" />
</p>

Los controles aparecen en español si el sistema está en español. En otros idiomas aparecen en inglés. El reconocimiento de voz funciona en español en ambos casos.

## Procesamiento local

Electron captura el audio en memoria. [El transcriptor](../../src/transcriber.js) envía audio mono de 16 kHz directamente al motor local. Puedes usarlo sin cuenta, clave de API ni tarjeta gráfica dedicada.

La aplicación no guarda grabaciones ni historial. **Guarda el texto que necesites antes de cerrar la ventana.**

La inserción automática usa el control de edición de Windows o la entrada de teclado Unicode en campos compatibles, incluidos los de navegadores. Conserva el portapapeles incluso si copias algo durante la transcripción. Solo el botón **Copiar** reemplaza su contenido.

- **¿Falta el motor o el modelo?** Vuelve a ejecutar `npm run setup`. [El script](../../scripts/setup.js) verifica ambas descargas con SHA-256 y reutiliza los archivos válidos de `.local/`.
- **¿No funciona el micrófono?** Revisa la entrada predeterminada y permite que las aplicaciones de escritorio usen el micrófono en los ajustes de privacidad de Windows.
- **¿Atajo no disponible?** Usa **Grabar** y **Detener**. Para activar el atajo, libera la combinación en la otra aplicación y reinicia SpeechToText.

## Pruebas

En Windows, `npm start` compila el componente de entrada en `.local/` con el compilador de .NET Framework incluido en Windows 11. Ejecuta `npm run test:windows` con el escritorio desbloqueado para comprobar cómo identifica la ventana activa. Mantén activa la ventana de prueba hasta que se cierre.

Ejecuta `npm test` después de la instalación. Las pruebas cubren pulsaciones repetidas, desconexión del micrófono, falta del modelo, audio vacío y silencio. Si Windows tiene una voz de síntesis en español, también transcriben una frase generada con el motor real sin abrir el micrófono.

Para probar el atajo global, minimiza SpeechToText y abre el Bloc de notas. Inicia y detén un dictado con **Ctrl + Mayús + Espacio**. El Bloc de notas debe seguir activo y el texto debe aparecer en SpeechToText. Cancela una segunda grabación y comprueba que se conserva la primera transcripción.
