# video-base

Videos cortos en español, vertical (9:16) y horizontal (16:9) desde un mismo guion, hechos por un agente de
código (Claude Code, opencode o pi) con [HyperFrames](https://github.com/heygen-com/hyperframes). Tú pides y
apruebas; no editas a mano.

## Empezar

Abre la carpeta con tu agente y pídele un video. Las instrucciones están en `AGENTS.md`. A mano:

    npm ci && npm run preparar
    npm run video -- borrador catalogo     # video de prueba con todo lo que sabe hacer

Necesita Node 22.19+, ffmpeg, git y [uv](https://docs.astral.sh/uv/). El render usa sola la GPU que funcione (probado con NVIDIA);
si ninguna abre, usa la CPU.

Es una base para cualquiera: la primera vez el agente te pregunta idioma, voz, plataformas y marca, y lo guarda en
`PERFIL.md`. Tus videos y tu material quedan en tu máquina (git los ignora). Para traer mejoras de la base:
`git pull --rebase && npm ci && npm run preparar`.

## Qué incluye

- Pasos: spec → guion → storyboard → borrador → render → review.
- Escenas: gancho, mapa satelital, foto con recorte, letras, dato, variantes, código, teléfono 3D, muro, clip, cierre.
- Chequeos sacados de correcciones reales (`docs/CORRECCIONES.md`): zona segura, letra mínima, tiempo de lectura,
  pantallas vacías, sonidos a tiempo, volumen, voz entendible, licencias.
- Se actualiza solo: una vez al día, al empezar un video, prueba las versiones nuevas de HyperFrames, sus skills y las librerías.

## Antes de publicar un video

- **Voz**: usa el servicio de Microsoft por una vía no oficial ([edge-tts](https://github.com/rany2/edge-tts)).
  Puede dejar de funcionar y sus condiciones no cubren este uso: puedes cambiarla por tu grabación u otra voz.
- **Mapa**: las imágenes son de Esri; lleva su crédito y revisa [sus condiciones](https://www.esri.com/en-us/legal/terms/full-master-agreement)
  según para qué lo uses.
- Los créditos necesarios quedan en `videos/<nombre>/publicar.txt`.

## Licencias

El código es MIT (`LICENSE`). Lo que el catálogo de HyperFrames deja en `videos/<video>/items/` es Apache 2.0; si un item trae fotos o logos, cámbialos por material con licencia anotada (el origen no siempre viene documentado). Cada archivo de `assets/` tiene autor, licencia y página en `assets/FUENTES.json`.
La música, el mapa y las skills de HyperFrames no están en el repo: se descargan al preparar o al renderizar.
