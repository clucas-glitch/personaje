
# Hero 3D Interactivo

## Concepto

La idea principal del proyecto es que el personaje sea una mano en 3D que pueda interactuar con diferentes portales. Cada portal contiene una textura distinta y, al atravesarlo, la mano puede adquirir algunas de esas texturas, como si quedaran impregnadas en su superficie.

De esta manera, conforme avanza por los portales, el personaje va transformándose visualmente y acumulando características de cada espacio que visita. Cada portal representa una transformación y deja una marca en la mano.

La intención es que el recorrido no sea solamente un desplazamiento por diferentes espacios, sino una experiencia en la que el personaje cambia a partir de sus interacciones con el entorno.

## Controles

- **Mouse:** la mano sigue la dirección del cursor, como si lo estuviera mirando.
- **Clic sostenido:** la mano cierra el puño.
- **Rueda del mouse / flechas arriba y abajo:** permiten avanzar o retroceder entre los portales. También cuenta con un modo automático.
- **Teclas 1 / 2 / 3:** permiten cambiar el comportamiento de la cámara y los objetos:
  - **1:** cámara orbita.
  - **2:** la escena se asoma.
  - **3:** el objeto se desplaza.

## Panel de ajustes

El panel permite personalizar diferentes características de los portales:

- Tipo de textura.
- Colores.
- Grosor.
- Frecuencia.
- Velocidad.
- Opacidad individual por portal.
- Herramienta de lupa.
- Opción para borrar las marcas de textura.

## Interacción principal

La interacción más importante es el paso de la mano a través de los portales. Cada uno puede aportar una textura diferente, permitiendo que el personaje conserve visualmente elementos de los espacios que ha recorrido.

**Idea central:** cada lugar por el que pasa la mano deja algo de sí mismo en ella.
## Estructura
- `index.html`: contenido HTML (título, frase, panel)
- `src/style.css`: estilos y **paleta única** (variables `--lime`, `--pink`, etc.)
- `src/config.js`: constantes con nombre (rangos, suavizado, cámara, portales, mano)
- `src/utils.js`: `normalize()`, `map()`, `clamp()`, `lerp()`, `damp()`
- `src/shaders.js`: GLSL de portales, mano y lupa
- `src/main.js`: escena. Los eventos solo guardan el estado del mouse en `input`; el `loop` lo lee y anima.

## Cómo responde al mouse (map + suavizado)
El mouse se normaliza a -1..1 y se suaviza con `damp()` (independiente del fps). Después, `map()` lo convierte a rangos contenidos:
- rotación de la mano (±0.9 rad en yaw, ±0.6 en pitch)
- posición de la cámara o del objeto según el modo
- dirección de la luz del material
- desplazamiento del texto HTML (±14 px)
- posición de la lupa
