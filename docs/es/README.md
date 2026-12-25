<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/mark-reverse.svg" />
  <img src="../../src/mark.svg" width="112" height="112" alt="Tucán de TapBeak" />
</picture>

# TapBeak

[English](../../README.md) · **Español**

**Tap. Speak. Tap.**<br>
Dictado sin internet para Windows 11 x64.

Coloca el cursor en un campo de texto, pulsa **Ctrl + Mayús + Espacio** y habla. Repite el atajo para insertar la frase donde está el cursor.

**[Descargar TapBeak v1.0.0](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe)** · [SHA-256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256) · [Notas de la versión](RELEASES.md) · [MIT](../../LICENSE)

[Inicio rápido](#inicio-rápido) · [Primer dictado](#primer-dictado) · [Ajustes](#ajustes) · [Mejorar texto](#texto) · [Pruebas](#pruebas) · [Informar de un error](https://github.com/karatekah/TapBeak/issues)

</div>

---

## Inicio rápido

### Instalar en Windows 11 x64

1. Descarga el instalador [TapBeak-1.0.0-win-x64.exe](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe) y el archivo de verificación [TapBeak-1.0.0-win-x64.exe.sha256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256).
2. Comprueba la descarga con PowerShell desde la carpeta de descargas. El instalador no está firmado. Compara el valor con el publicado antes de abrirlo.
3. Ejecuta el instalador con tu cuenta de Windows. Al finalizar, deja marcada la opción de abrir Ajustes. Elige el micrófono y el atajo o conserva la configuración inicial. Pulsa **Guardar**.
4. Abre TapBeak desde Inicio y sigue el [primer dictado](#primer-dictado). Whisper Base está incluido. El dictado funciona sin internet, Node.js ni Ollama.

```powershell
Get-FileHash .\TapBeak-1.0.0-win-x64.exe -Algorithm SHA256
Get-Content .\TapBeak-1.0.0-win-x64.exe.sha256
```

Para actualizar, sal primero desde la bandeja. Para desinstalar, usa **Configuración de Windows → Aplicaciones → Aplicaciones instaladas**. Tus preferencias y los modelos adicionales pueden permanecer en el equipo.

**¿Ya usabas SpeechToText?** Cierra la versión anterior antes de iniciar TapBeak. Si aún no guardaste ajustes en TapBeak, la aplicación reutiliza tu perfil de SpeechToText para conservar el micrófono, el atajo y las preferencias. Si tenías Tiny o Small en otra carpeta, puedes volver a descargarlos en **Ajustes → Reconocimiento** o elegir Base.

### Ejecutar desde el código fuente

Necesitas **Windows 11 x64**, **Node.js 24** con npm, Git y un micrófono. Ejecuta estos comandos en PowerShell.

```powershell
git clone https://github.com/karatekah/TapBeak.git
cd TapBeak
npm ci
npm run setup
npm start
```

La primera instalación requiere internet para descargar Electron, la versión para CPU de [whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) y el [modelo Base multilingüe](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) de unos 141 MiB. Después puedes ejecutar **`npm start`** sin conexión desde la carpeta del proyecto.

## Primer dictado

1. Deja TapBeak abierto o minimizado. Coloca el cursor en un campo de texto compatible de otra aplicación.
2. Pulsa **Ctrl + Mayús + Espacio**. Empieza a hablar cuando aparezca el contador flotante. El idioma inicial es español.
3. Repite el atajo y mantén activo el mismo campo. La frase nueva sustituye la selección o se inserta en el cursor.
4. Revisa los dictados en TapBeak. Cada uno comienza en una línea nueva y conserva los cambios anteriores.

<p align="center">
  <img src="../assets/recording-es.png" width="304" alt="Contador flotante de la grabación y botón Cancelar" />
</p>

Para cancelar, pulsa **Cancelar** en el indicador o **Esc** en TapBeak. Para dictar solo en el editor, inicia con **Grabar** o usa el atajo con la ventana de TapBeak activa.

<p align="center">
  <img src="../assets/dictation-es.png" width="460" alt="TapBeak con una transcripción lista para editar y copiar" />
</p>

Si cambias de campo, cierras la ventana de destino o Windows bloquea la escritura, TapBeak conserva el texto. Antes de editarlo, pulsa **Copiar último dictado** para recuperar solo la frase nueva. **Copiar** siempre copia todo el editor. Revisa el destino antes de pegar porque algunas aplicaciones ignoran la entrada automática.

Los controles aparecen en español si el sistema está en español. En otros idiomas aparecen en inglés. Para cambiar el idioma del dictado, pulsa **Base · Español** debajo del editor.

## Ajustes

Usa **Tab** para recorrer los controles. En la barra de pestañas puedes usar **←**, **→**, **Inicio** o **Fin**. Los temas de contraste de Windows muestran casillas nativas y subrayan la pestaña activa.

Abre **Ajustes** entre grabaciones. Desactiva **Escritura automática** para que el dictado con el atajo quede solo en el editor. **Guardar** aplica los cambios de inmediato. **Cancelar** o **Esc** los descarta. Las preferencias quedan en tu perfil local de Windows.

En **Atajo de dictado** elige otra combinación o desactiva el atajo. La flecha de restablecimiento recupera **Ctrl + Mayús + Espacio**. Si Windows rechaza el nuevo atajo, se mantienen tus ajustes anteriores.

**Micrófono** usa la entrada predeterminada de Windows hasta que elijas una específica. Si la desconectas, vuelve a conectarla o elige otra antes de grabar. Abrir Ajustes muestra la lista de entradas sin grabar audio.

Activa **Seguir en segundo plano** para conservar el texto y el atajo al cerrar la ventana. Haz clic en el icono de la bandeja de Windows para volver a abrirla. Para salir, haz clic derecho en el icono y elige **Salir**. De forma predeterminada, cerrar la ventana cierra la aplicación.

<p align="center">
  <img src="../assets/settings-es.png" width="460" alt="Ajustes de atajo, micrófono, escritura automática y segundo plano" />
</p>

### Reconocimiento

Abre **Ajustes → Reconocimiento** o pulsa el modelo y el idioma debajo del editor. Elige uno de los 99 idiomas o selecciona **Automático** para detectar el idioma de cada grabación. Para frases cortas, conviene elegir un idioma concreto. La aplicación transcribe en el idioma original.

<p align="center">
  <img src="../assets/recognition-es.png" width="460" alt="Idioma del dictado y controles de los modelos Tiny, Base y Small" />
</p>

Elige un modelo instalado y pulsa **Guardar**. El próximo dictado usará los nuevos ajustes.

| Modelo | Descarga | Cuándo elegirlo |
| --- | ---: | --- |
| Tiny | 74 MiB | Para transcribir más rápido en equipos modestos |
| Base (predeterminado) | 141 MiB | Para equilibrar velocidad y precisión |
| Small | 465 MiB | Para priorizar la precisión si dispones de más CPU y memoria |

**Descargar** requiere internet. La aplicación comprueba el tamaño y la suma SHA-256 antes de habilitar el modelo en `.local/`. Puedes seguir dictando con el modelo actual mientras se descarga otro. **Detener descarga** descarta el archivo parcial.

Para liberar espacio, pulsa **Eliminar** y confirma. Para eliminar el modelo actual, guarda otro primero. Al cerrar Ajustes con **Cancelar** descartas los cambios de preferencias. Las descargas y eliminaciones se aplican de inmediato.

### Texto

**Mejorar texto** viene desactivado. Al activarlo, un modelo local corrige la gramática y la puntuación y elimina muletillas antes de que la frase llegue al editor o al campo activo.

1. Inicia una versión reciente de [Ollama para Windows](https://ollama.com/download/windows). Descarga un modelo de chat local. Por ejemplo, ejecuta `ollama pull qwen2.5:0.5b` en PowerShell con conexión a internet.
2. Abre **Ajustes → Texto** y activa **Mejorar texto**. Usa **Buscar modelos** para actualizar la lista. Elige un modelo GGUF local y pulsa **Guardar**. Esta elección es independiente de Whisper.
3. Prueba primero con **Grabar** para revisar el resultado. Si falta el modelo, la respuesta no es válida o la mejora tarda más de 15 segundos, la aplicación usa la transcripción original. Desactiva **Mejorar texto** para volver al dictado directo.

Usa **Instrucciones personalizadas** para indicar el estilo que prefieres. Por ejemplo, «Conserva los nombres de los productos». La aplicación guarda hasta 500 caracteres en tu perfil de Windows. Para eliminar las instrucciones, vacía el campo y guarda los cambios. Los modelos pequeños pueden ignorar indicaciones de mayúsculas o tono y cambiar el sentido de una frase. Revisa los textos importantes.

<p align="center">
  <img src="../assets/text-es.png" width="460" alt="Ajustes de texto con un modelo local de Ollama e instrucciones personalizadas" />
</p>

Si la corrección cambia la última frase, pulsa **Ver original**. **Copiar original** copia la frase sin modificar. **Restaurar** sustituye solo esa frase en TapBeak. El texto que ya recibió otra aplicación queda intacto. Si editas el borrador, aún puedes copiar el original. El siguiente dictado con texto o el cierre completo de la aplicación lo borra de la memoria.

<p align="center">
  <img src="../assets/original-es.png" width="460" alt="Dictado original con los botones Copiar original y Restaurar" />
</p>

TapBeak solo contacta con Ollama en `127.0.0.1:11434`. Solicita la ejecución local mediante `:local` y comprueba el modelo antes de enviarle la nueva frase y las instrucciones opcionales. En la corrección automática, el audio y el texto previo del editor quedan fuera de la solicitud. Si siempre recibes el original, comprueba que Ollama esté abierto, actualízalo y vuelve a elegir un modelo de chat local. La corrección de texto se probó con Ollama 0.40.25.

### Asistente de IA

Abre **Asistente** y pulsa **Hablar** para grabar una instrucción. Activa **Ctrl + Mayús + Intro** en **Ajustes → Texto** para iniciar y detener la grabación con un atajo independiente del dictado.

Elige un modelo local de Ollama en **Ajustes → Texto**. Puedes dejar **Mejorar texto** desactivado. Selecciona un fragmento en TapBeak, usa el borrador completo o elige **Texto nuevo**. Di «Resume en tres líneas», «Traduce al inglés» o «Redacta una invitación para el viernes». Revisa la instrucción y pulsa **Generar**. Solo la instrucción y el material elegido llegan al modelo local.

<p align="center">
  <img src="../assets/assistant-es.png" width="420" alt="Instrucción de traducción para todo el borrador" />
  <img src="../assets/result-es.png" width="420" alt="Traducción editable con los botones Descartar y Aplicar" />
</p>

Edita el resultado antes de pulsar **Aplicar** para reemplazar la selección o el borrador completo. **Texto nuevo** omite el texto del editor y **Añadir** incorpora el resultado al final. **Descartar** o **Esc** conserva el borrador, incluso durante la generación. El asistente nunca escribe en otras aplicaciones.

La instrucción admite hasta 2000 caracteres y el texto de origen hasta 12 000. Si el modelo falla o supera un minuto, puedes revisar la instrucción y volver a intentarlo. La calidad y la capacidad de contexto dependen del modelo. Revisa nombres, fechas y cifras antes de aplicar.

## Procesamiento local

Electron captura el audio en memoria. [El transcriptor](../../src/transcriber.js) envía audio mono de 16 kHz directamente al motor local. Puedes usarlo sin cuenta, clave de API ni tarjeta gráfica dedicada.

La aplicación no guarda grabaciones ni historial. **Copia el texto que necesites antes de salir.**

El componente de Windows verifica la ventana y el campo activos. Usa el control de edición nativo o la entrada de teclado Unicode y conserva el portapapeles incluso si copias algo durante la transcripción. Solo los botones de copia modifican el portapapeles. Se excluyen las contraseñas, los controles de solo lectura y las aplicaciones que no identifican el campo editable.

- **¿Falta el modelo o está dañado?** Vuelve a descargarlo en **Ajustes → Reconocimiento**. Si falta el motor, reinstala la aplicación o, si trabajas desde el código fuente, ejecuta `npm run setup` de nuevo.
- **¿No funciona el micrófono?** Revisa la entrada seleccionada y permite que las aplicaciones de escritorio usen el micrófono en los ajustes de privacidad de Windows.
- **¿Atajo no disponible?** Usa **Grabar** y **Detener**. Elige otro atajo o libera la combinación en la otra aplicación y pulsa **Guardar** en Ajustes para volver a intentarlo.

## Compilar el instalador de Windows

Tras la preparación, ejecuta `npm run dist` en Windows x64. La primera compilación descarga NSIS y verifica su suma de comprobación. El instalador y el archivo SHA-256 se generan en `dist/`. Ejecuta `npm run test:installer` para comprobar una extracción aislada sin registrar la aplicación en Windows. La prueba abre la aplicación con un perfil temporal, un micrófono simulado y un puerto local de depuración. Mide el arranque, comprueba las preferencias, cancela tres grabaciones y verifica las instrucciones de reparación cuando falta el motor. Para medir también la transcripción, configura la variable de entorno SPEECH_TEST_WAV con la ruta de una muestra de voz de prueba de unos cinco segundos.

Después de las pruebas, ejecuta `npm run release:prepare`. Verifica los enlaces locales y la suma del instalador y prepara las notas bilingües para GitHub en `dist/` sin publicar.

## Pruebas

En Windows, `npm start` compila el componente de entrada con el compilador de .NET Framework incluido en Windows 11. Ejecuta `npm run test:windows` con el escritorio desbloqueado. Mantén activa la ventana de prueba mientras comprueba el reemplazo de texto, la entrada Unicode, los cambios de foco y el portapapeles.

Ejecuta `npm test` después de la instalación. Las pruebas cubren la verificación de modelos, descargas interrumpidas, idiomas, preferencias, atajos, micrófonos, grabación, silencio, cambios de destino y recuperación manual. Si Windows tiene las voces correspondientes, también prueban el dictado en español y la detección automática del inglés con voz sintética y el motor local real.

Ejecuta `npm run test:desktop` para comprobar la voz del asistente, la selección, la edición, el descarte, el reintento, los ajustes, la bandeja, la cancelación, la corrección de texto y la recuperación del original en Electron, incluso si falla el proveedor. La prueba usa un perfil independiente, micrófonos simulados y un proveedor de prueba. Las pruebas automáticas funcionan sin Ollama.

Para comprobarlo manualmente, dicta dos veces en el Bloc de notas. La segunda vez debe añadirse solo la nueva frase. Inicia otro dictado y cambia de ventana durante la transcripción. Ninguna de las dos ventanas debe recibir la frase. Recupérala desde TapBeak.

## Licencia

El código de TapBeak se distribuye bajo la [licencia MIT](../../LICENSE). El instalador incluye una copia en `TapBeak-LICENSE.txt`. Electron, Chromium, whisper.cpp y el modelo de Whisper conservan sus propios avisos de licencia.
