# Al escribir o cambiar una escena

- Todo sale del tiempo `t` que recibe la escena: nada de `setTimeout`, reloj ni `Math.random` (usa `V.rnd`).
- El estado inicial va puesto antes de animar; con GSAP, cuidado con `fromTo` y nunca animes `left`/`top`.
- Una escena nunca empieza vacía: algo se ve desde su primer cuadro.
- Movimientos rápidos de 0,3 a 0,6 s; las salidas, más cortas que las entradas; palabras escalonadas 60–120 ms.
- Texto en un `<canvas>` no lo revisa nadie: que sea grande y míralo.
- Al reemplazar texto con un script, comprueba que de verdad cambió.
