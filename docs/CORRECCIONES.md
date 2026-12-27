# Correcciones ya pagadas

Cada fallo de los videos anteriores, convertido en chequeo automático cuando se puede.

| Fallo | Cómo se evita | Dónde |
|---|---|---|
| Subtítulos tapando el contenido | Zona propia para subtítulos + chequeo de choques | `motor/formatos.js`, `tools/revisar.mjs` |
| Texto fuera de la zona segura | Caja común a TikTok/Reels/Shorts + chequeo | `tools/revisar.mjs`, `hyperframes check` |
| Créditos ilegibles (28 px) | Letra mínima 32 px | `tools/revisar.mjs` |
| Créditos encima del sujeto | El cierre los apila bajo la pregunta | `motor/capacidades/cierre.js` |
| Contador congelado | Cuenta hasta el 70 % de la escena; se detectan 3 s quietos | `dato.js`, `tools/medir.py` |
| Pantalla del teléfono en negro | Cuadros extraídos antes, no video en vivo | `telefono.js`, `tools/medir.py` |
| Espalda del teléfono en blanco mucho rato | El giro nunca muestra la espalda | `telefono.js` |
| Fuentes repetidas en el muro | Se rechaza | `tools/lib/reglas.mjs` |
| Videos con pocos keyframes (saltos) | Todo video se recodifica | `tools/lib/armar.mjs` |
| Volumen desparejo | Mezcla a -14 LUFS y se mide | `tools/lib/sonido.mjs`, `medir.py` |
| La voz no se entiende o los subtítulos se atrasan | Se transcribe el video y se compara | `tools/medir.py` |
| Una escena empieza o queda vacía | Se buscan pantallas vacías en cada borrador | `tools/medir.py` |
| Efectos de sonido que llegan tarde | Se mide dónde suena cada archivo y se alinea | `tools/lib/sonido.mjs` |
| Gancho lento | El primer cambio grande antes de los 3 s | `tools/lib/reglas.mjs` |
| Palabra citada que no está en la voz | Se rechaza | `tools/lib/reglas.mjs` |
| Foto sin fuente anotada (una llama se coló así) | Todo archivo de `assets/` debe estar en `FUENTES.json` | `tools/lib/reglas.mjs` |

## Solo se ve mirando (está en la plantilla de review)

- Voz robótica (por eso la voz por defecto es `es-BO-SofiaNeural`).
- Bordes rectos en fotos recortadas, fondos vacíos, mosaicos demasiado oscuros.
- Que cada afirmación se haya comprobado de verdad y que el material sea real.
