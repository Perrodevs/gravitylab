# GravityLab

**DAY 07 / 30** · 30 Days, 30 Projects por **poshoDEV**

Construye un sistema orbital desde cero, lanza cuerpos con el cursor o explora cómo cambia su trayectoria al modificar la gravedad. El laboratorio corre en el navegador con React, TypeScript, Vite y Canvas 2D.

[Abre GravityLab en GitHub Pages](https://perrodevs.github.io/gravitylab/)

![Sistema solar con estelas orbitales y controles de GravityLab](docs/gravitylab.png)

## Primer experimento

1. Abre **Universo vacío** y elige un tipo de cuerpo. Haz clic o toca para crearlo en reposo. Arrastra desde su punto de partida para darle velocidad en la dirección de la flecha.
2. Selecciona un cuerpo para editar su masa y color, consultar su posición y velocidad o eliminarlo.
3. Usa **Mover** y arrastra para desplazar la cámara. También puedes mantener Shift al arrastrar. La rueda acerca o aleja, y el gesto de dos dedos permite mover y ampliar en pantallas táctiles.
4. Pausa para preparar el experimento y cambia la velocidad temporal entre 0.25× y 4×. **Reiniciar** recupera el escenario cargado y **Limpiar** vacía el lienzo.

Puedes probar un sistema solar simplificado, estrellas binarias, tres cuerpos, un agujero negro, un campo de asteroides y un universo vacío. Están disponibles planetas rocosos, gigantes gaseosos, estrellas, asteroides, cometas y agujeros negros. El navegador guarda gravedad, velocidad temporal y preferencias visuales en LocalStorage.

## Modelo físico

Cada par de cuerpos interactúa por gravedad newtoniana suavizada. La contribución de un cuerpo de masa *m* a la aceleración de otro es `G · m · Δr / (|Δr|² + ε²)^(3/2)`, con `G = 240` ajustable y `ε = 8 UD`. El motor usa leapfrog (kick–drift–kick) con un paso fijo de `1/120 UT`. El control temporal cambia el número de pasos calculados por segundo de pantalla.

Al superponerse dos radios de colisión, el motor fusiona las masas en su centro de masa y conserva el momento lineal a precisión numérica. La fusión disipa energía cinética. Los radios están estilizados y los contactos se evalúan al final de cada paso. Las estelas guardan hasta 264 muestras por cuerpo y el laboratorio admite 100 cuerpos.

UD, UM y UT son unidades de distancia, masa y tiempo de la simulación. Las escalas y los sistemas son ilustrativos. El escenario de tres cuerpos adapta las condiciones iniciales de Carles Simó para la órbita en ocho, publicadas por Chenciner y Montgomery. El suavizado puede desviar la trayectoria después de varias vueltas. [Artículo original](https://annals.math.princeton.edu/articles/12364)

El agujero negro tiene gravedad newtoniana y un anillo dibujado. El modelo es bidimensional y sirve para experimentar con dinámica orbital aproximada.

## Desarrollo

Con Node.js 22.18+ o 24 LTS:

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

El build estático se genera en `dist/`. GitHub Pages sirve ese build estático desde la rama `gh-pages`. La aplicación funciona enteramente en el cliente.

El código original se distribuye bajo la [licencia MIT](LICENSE).
