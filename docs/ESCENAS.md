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
