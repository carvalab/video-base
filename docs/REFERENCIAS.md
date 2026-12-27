# Cinco videos que funcionaron, plano a plano

Lanzamientos de HeyGen/HyperFrames en X. Los "me gusta" dependen mucho del tamaño de la cuenta y no hay
datos de retención: sirven para copiar recursos, no como prueba. Cortes y volumen medidos con
`tools/analizar.py` (la detección de cortes es aproximada).

| Video | ♥ | Dura | Primer corte | Plano típico | Voz | Volumen |
|---|---|---|---|---|---|---|
| [Studio](https://x.com/HyperFrames_/status/2107149824189698558) | 3989 | 81 s | 2,7 s | 2,7 s | sin narración | -20 LUFS |
| [Claude Design](https://x.com/HeyGen/status/2048155061751288197) | 1714 | 40 s | 3,0 s | 3,0 s | 81 pal./min | -24 LUFS |
| [Auto-Edits](https://x.com/HyperFrames_/status/2130734015976276188) | 1506 | 49 s | 0,7 s | 0,7 s | casi sin | -9,5 LUFS |
| [Keyframes](https://x.com/HeyGen/status/2072727079855247508) | 926 | 47 s | 15 s | 9 s | sin narración | -18 LUFS |
| [Figma](https://x.com/HeyGen/status/2075627892852351128) | 560 | 64 s | 11 s | 1,3 s | canción | -17 LUFS |

## Gancho (primeros 3 s) y recorrido

- **Studio**: material real, un hombre frente a la pantalla y la hora "11:54 PM" que se escribe sola. A los
  2,7 s, un aviso de Slack: "hay que lanzar Studio mañana". Es una historia con plazo. Luego demostración,
  una frase grande que se mantiene ("el editor de video para agentes y humanos") y logo.
- **Claude Design**: un punto de luz que crece y un título. Es el gancho más flojo. Después, una idea por
  plano de ~3 s con un rótulo corto abajo ("describe un video", "y envía").
- **Auto-Edits**: imagen de cine (un despertador a las 5:00), cortes muy rápidos, y la frase "ya estás haciendo
  lo difícil". Luego muestra el proceso sobre material real.
- **Keyframes**: texto que se mueve desde el primer cuadro ("Motion is hard") en una sola cámara continua.
  Casi no corta: el movimiento hace el trabajo.
- **Figma**: se escribe "hyperframes is genuinely great but…", y siguen tuits reales con la queja resaltada.
  El "pero" sostiene la atención hasta "Until now".

## Lo que tomamos

- Algo se mueve desde el cuadro cero, y antes de los 3 s hay tensión: un plazo, una queja, un "pero".
- Una idea por plano, texto corto y quieto el tiempo de leerlo.
- Material real cuando existe.

## Lo que no

- Volúmenes entre -24 y -9 LUFS: mantenemos -14, el habitual de las redes.
- Casi ninguno narra; los nuestros sí, así que llevan subtítulos.

## heygen-com/hyperframes-launches

Cada lanzamiento guarda `STORYBOARD.md` y `HANDOFF.md`: tabla de tiempos, reglas permanentes del autor
("el zoom va en una sola dirección", "cero solape entre planos") y trampas conocidas. De ahí salen nuestro
`STORYBOARD.md` generado y la lista de correcciones.
