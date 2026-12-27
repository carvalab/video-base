# Repos parecidos: qué tomamos, qué no y por qué

Revisados en diciembre de 2026 leyendo su código y guías; salvo donde se dice, no los ejecutamos. Se copian
**ideas**, no código. Solo material CC0 (efectos de sonido) entra como archivo, anotado en `assets/FUENTES.json`.
Nada demuestra que ninguna de estas ideas mejore la retención: hay que medirlo (`docs/MEJOR.md`).

| Repo (licencia) | Tomado | No tomado, y por qué |
|---|---|---|
| [digitalsamba/agent-video-toolkit](https://github.com/digitalsamba/agent-video-toolkit) (MIT) | Buscar pantallas vacías y gancho quieto en el video final; comparar versiones renderizando escenas fijas; número siempre con fuente; lista de frases de relleno | GPU en la nube, subida a YouTube, métricas (piden cuentas); recortes (ya salen los dos formatos) |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) (MIT) | Cortes en el ritmo medido de la música; tiempo mínimo de lectura; portada; texto para publicar | Estilos de parodia; efectos reactivos al audio (distraen) |
| [feicaiclub/video-spec-builder](https://github.com/feicaiclub/video-spec-builder) (MIT) | Preguntas del spec (máx. 2 por turno, sin adjetivos vagos); máximo de destellos | Banco largo de preguntas; reglas para videos largos |
| [heygen-com/hyperframes-launches](https://github.com/heygen-com/hyperframes-launches) (Apache-2.0) | Alinear cada sonido por donde suena; storyboard; trampas de render | Sus escenas: hechas para su marca |
| [kmilo93sd/agent-video-editor](https://github.com/kmilo93sd/agent-video-editor) (MIT; audio CC0) | 11 efectos de sonido CC0 | El resto del editor |
| [HyperFrames registry](https://github.com/heygen-com/hyperframes) (Apache-2.0) | Se usa caso por caso al crear una escena (skill `hyperframes-registry`) | Instalarlo entero: no encaja con nuestras escenas y algunos bajan cosas de internet |

## Para más adelante

- Tres ganchos por video y elegir (o probar A/B).
- Voz local de respaldo (Kokoro o Qwen3-TTS 0.6B caben en 6 GB; sin medir aquí; sin acento boliviano).
- Música local (ACE-Step 1.5 2B), texto detrás de una persona (`hyperframes remove-background`).
- Demos de pantalla reconstruidas en HTML, legibles en el teléfono.
