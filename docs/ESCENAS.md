# Escenas y sus `props`

Común a toda escena: `id`, `tipo`, `voz`, `cola` (silencio final, s), `transicion` (`corte`, `flash`, `barrido`),
`subtitulos` (false los quita). `props.vertical` / `props.horizontal` cambian valores en un solo formato.
`…En` es una palabra de la voz (o su posición; -1 = la última): ahí ocurre el efecto. En la voz,
`{dicho|escrito}` dice una cosa y muestra otra. Ejemplos completos: `videos/catalogo/guion.json`.

| tipo | props |
|---|---|
| `gancho` | `pregunta` (`\|` parte líneas), `respuesta`, `romperEn`, `imagen` (tu foto en vez de la diapositiva), `fondo`, `lamina`, `vinetas` |
| `clip` | `video` (video o foto; la foto se acerca sola), `etiqueta`, `en`, `ajuste` (`cover`/`contain`) |
| `mapa` | `desde` [lon,lat], `destino`, `zoom` [de,a], `titulo`, `subtitulo`, `tituloEn` |
| `foto` | `foto`, `sujeto` (PNG recortado, mismo tamaño), `fondo`, `palabra`, `recorteEn`, `detrasEn`, `pielesEn`, `etiquetas` [{t}] |
| `letras` | `palabras` [{t, efecto: `arma`/`salta`/`gira`/`estira`, en}] |
| `dato` | `valor`, `etiqueta`, `en`, `fuente` (obligatoria), `barras` [{n, v}] |
| `variantes` | `titulo`, `items` [{titulo, dato}] |
| `codigo` | `titulo`, `antes`, `despues` (colores), `cambioEn`, `listoEn` |
| `telefono` | `video`, `etiqueta`, `en` |
| `muro` | `videos` (todos distintos), `titulo`, `en` |
| `cierre` | `texto` (`\|` parte líneas), `accion`, `fondo`, `creditos` [líneas] |
| `bloque` | `item` (nombre del catálogo), `variables`, `caja` (`zona`, sin tapar subtítulos, o `pantalla`), `zoom`, `ajuste` (`contain`/`cover`), `en`, `fondo`, `recortar` |

## `bloque`: cualquier item del catálogo de HyperFrames

    { "id": "pedido", "tipo": "bloque", "voz": "Se lo pides a tu agente.",
      "props": { "item": "typed-prompt", "caja": "pantalla", "variables": { "text": "Hazme un video" } } }

- Se baja una vez a `videos/<video>/items/` y ahí se queda; puedes editar su HTML. Sus `variables` están en el
  propio archivo (`data-composition-variables`).
- Los *components* se adaptan al formato y a la duración. Muchos *blocks* duran 10-25 s fijos: si la escena es más
  corta, el render se detiene en vez de cortarlos (`recortar: true` lo permite).
- Texto pequeño: sube `zoom` (crece desde el centro). Mira los dos formatos.
- El chequeo propio (`tools/revisar.mjs`) no ve el texto de dentro del item: lee los avisos `outside_safe_zone` y
  `text_below_floor` de HyperFrames que salen en el borrador, y corrígelos.
- Los fragmentos para pegar (sin línea de tiempo propia) no se pueden montar.
