# video-base

Videos cortos (9:16 y 16:9) hechos por un agente con HyperFrames. La persona no edita a mano: tú preguntas,
escribes, renderizas y revisas; ella aprueba y publica. Esta base la usa gente distinta: no supongas su país,
idioma, marca ni equipo.

## Primero lo que ya da HyperFrames

No reinventes la rueda. Antes de escribir un efecto, transición, rótulo, gráfico, mapa o maqueta:

1. Busca en el catálogo de HyperFrames (unos 450 bloques y componentes; la búsqueda es en inglés) y en sus
   skills:

       npx hyperframes catalog --query "whip pan transition" --json
       npx hyperframes add <nombre> --dir videos/<video>

2. Si sirve, **móntalo sin escribir código**: una escena `"tipo": "bloque", "props": { "item": "<nombre>" }`
   (props en `docs/ESCENAS.md`). Prefiere los *components*: se adaptan a 9:16, 16:9 y a la duración de la escena.
   Los *blocks* suelen ser de un solo formato, con duración fija y texto en inglés. Pon tu texto en `variables` y
   mira los dos formatos y lee los avisos de HyperFrames (el chequeo propio no ve dentro del item); si no alcanza, adapta su código en `motor/capacidades/`.
3. Escribe algo propio solo si nada sirve, y anota en `SPEC.md` qué buscaste. Guía: `docs/TRAMPAS.md`.

El catálogo no hay que mantenerlo: se refresca solo cada 24 h y `add` baja lo último del repo oficial. Lo ya
bajado no cambia solo (así el video se puede volver a renderizar; `--force` lo rebaja). Si un item pide una
versión más nueva: `npm run actualizar`. No instales skills de la comunidad sin leerlas: ejecutan comandos.

## Primera vez

    npm ci && npm run preparar

- Necesita Node 22.19+, ffmpeg, git y uv. Si falta algo, di qué es y cómo instalarlo; sin permiso no uses `sudo`
  ni instales nada global. Probado en Linux; macOS sin probar; en Windows usa WSL (sin probar).
- Si no existe `PERFIL.md`, cópialo de `plantillas/PERFIL.md` y complétalo preguntando (máximo 2 preguntas por
  turno). Manda sobre los valores de las plantillas (voz, idioma, formatos). Cuando la persona diga «siempre» o
  «nunca», anótalo ahí.
- La GPU se elige sola; cada render dice con qué codificó (`h264_nvenc`, `h264_vaapi`…; `libx264` es CPU,
  más lento pero igual de válido).

## Este archivo manda sobre las skills

Las skills de HyperFrames (`.agents/skills`) enseñan el oficio. Donde choquen con esto, vale esto:

- El video vive en `videos/<nombre>/` (ahí van `SPEC.md` y `guion.json`), no en `index.html` ni con
  `hyperframes init`. Se trabaja con `npm run video`.
- Las skills ya vienen con `npm run preparar`, dentro del proyecto y de la misma versión que el CLI. Faltan a
  propósito `reverse-any-video` y `style-sampling`: son de pago (HyperFrames Pro).
- No ejecutes `skills add`, `skills update`, `upgrade` ni `npm update`, e ignora el aviso «skills out of date or missing»:
  las versiones las llevan `preparar` y `actualizar`.
- No envíes notas de uso ni reportes (`events`, `feedback`), no inicies sesión en HeyGen y no uses nada de pago
  sin permiso.

## Cómo hacer un video

Sigue este orden y no saltes pasos.

1. `npm run video -- nuevo <nombre>` (también mira si hay versión nueva; tarda unos minutos cuando la hay).
2. **Historia**: propón tres historias distintas, no tres títulos de la misma (guía:
   `.agents/skills/hyperframes/references/story.md`). La persona elige.
3. **Spec**: llena `SPEC.md` con la elegida. Cada adjetivo («pro», «moderno») se vuelve un número o un ejemplo
   (`references/spec.md`). **Espera su aprobación.** Si pidió que no pares, decide tú y dilo.
4. **Guion**: `guion.json`. Escenas y `props`: `docs/ESCENAS.md`; ejemplo completo: `videos/catalogo/guion.json`.
   Lee antes `docs/CORRECCIONES.md`.
5. **Storyboard**: `npm run video -- storyboard <nombre>`. Enséñale `STORYBOARD.md`.
6. **Borrador**: `npm run video -- borrador <nombre>`. Mira cuadros del mp4 (ffmpeg), no solo los chequeos.
7. **Render**: `npm run video -- render <nombre>` (deja también portada y `publicar.txt`).
8. **Review**: pide a un agente sin contexto que mire cuadros y marque lo que rompe la lectura o no encaja con lo
   que se dice (tabla en `references/review.md`). Completa `REVIEW.md` y `publicar.txt`. Di qué no verificaste.

## Actualizaciones

- **HyperFrames, sus skills y las librerías**: solas, como mucho una vez al día, al crear un video. Si existe
  `ACTUALIZACION-PENDIENTE.md`, **arréglalo antes del video**: la meta es usar la versión nueva, no quedarse.
- **Mejoras de esta base**: `git pull --rebase && npm ci && npm run preparar`. Si chocan las versiones
  (`VERSIONES.json`, `package*.json`), deja la más nueva y corre `npm run video -- borrador catalogo`.

## Reglas

- Solo se afirma lo que se comprobó; los números llevan fuente.
- Material real. Las fotos y videos de un video van en `videos/<nombre>/assets/` y cada uno se anota en
  `videos/<nombre>/FUENTES.json` (`[{"archivo":"assets/x.jpg","autor":"…","licencia":"…","pagina":"…"}]`).
  El material propio de la persona va en `assets/propios/`. Con CC BY-SA, avisa que obliga a compartir igual.
- Los créditos van en el cierre y en la descripción. Si el video es comercial, revisa que cada licencia y las
  condiciones de Esri (mapa) lo permitan, y dilo.
- La voz usa el servicio de Microsoft por una vía no oficial (edge-tts): el texto sale a internet (nada privado),
  puede fallar o cambiar. Avisa que es voz sintética. Otra voz: `uvx edge-tts --list-voices`; grabación propia:
  `voz.proveedor: "archivos"` y un audio por escena en `videos/<nombre>/voz/<id>.wav`.
- Los videos de la persona, `PERFIL.md` y `assets/propios/` están fuera de git; no los subas ni publiques nada
  sin permiso.
- Nunca captures la pantalla de la persona: usa una pantalla virtual.

## Al cambiar el motor

`npm test` y `npm run video -- borrador catalogo` tienen que pasar y verse bien en los dos formatos.
