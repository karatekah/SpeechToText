# TapBeak 1.0.0 para Windows

[English](../RELEASES.md)

El primer instalador para Windows 11 x64 incluye Whisper Base, el motor de voz sin conexión y el componente de escritura de Windows. Se instala para la cuenta actual. Al terminar puedes elegir micrófono y atajo. El idioma inicial es español.

TapBeak es el nuevo nombre de SpeechToText. Esta primera versión estable incluye el tucán en la aplicación, el menú Inicio y la bandeja. Si ya tenías preferencias guardadas en SpeechToText, TapBeak las reutiliza mientras no haya un perfil propio configurado. El código se publica bajo la [licencia MIT](../../LICENSE).

## Primeros pasos

- Pulsa **Ctrl + Mayús + Espacio** para iniciar y detener el dictado en un campo compatible. Usa **Grabar** para mantener el texto en el editor.
- Selecciona **Base · Español** para cambiar de idioma, activar la detección automática o descargar Tiny o Small.
- En **Ajustes → Texto** puedes configurar la corrección y el asistente con un modelo de chat local de Ollama. El atajo **Ctrl + Mayús + Intro** viene desactivado. Revisa los resultados antes de aplicarlos.

## Archivos y limitaciones

Descarga [TapBeak-1.0.0-win-x64.exe](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe) junto con [TapBeak-1.0.0-win-x64.exe.sha256](https://github.com/karatekah/TapBeak/releases/download/v1.0.0/TapBeak-1.0.0-win-x64.exe.sha256). Compara los valores SHA-256 según la [guía de instalación](README.md#inicio-rápido). El instalador carece de firma digital. La suma comprueba la integridad del archivo y no acredita la identidad del editor.

TapBeak mantiene las grabaciones y los borradores en memoria. Copia el texto importante antes de salir. La aplicación omite los campos de contraseña y algunos controles de Windows no admiten escritura automática. Si falla la inserción, usa **Copiar último dictado**. Los modelos opcionales pueden interpretar mal las instrucciones. Revisa nombres y cifras.

## Validación

En Windows 11 x64 pasaron 50 pruebas automáticas y 14 comprobaciones de escritura en Windows. Probamos la interfaz en español e inglés, instalamos y desinstalamos la aplicación con el asistente y verificamos el acceso directo de Inicio y la entrada de desinstalación.

La aplicación instalada abrió y liberó un micrófono físico. Usamos una grabación de prueba en español para comprobar la transcripción sin internet con Whisper Base. También probamos traducción, resumen y redacción con Ollama y Qwen2.5 0.5B. En una prueba de resumen en español, el modelo repitió el texto completo.
