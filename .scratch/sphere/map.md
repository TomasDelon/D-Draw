# D Draw · Una figura, tres salidas

## Destination

Elegir una sintaxis declarativa mínima a partir de una sección de esfera con plano móvil. La misma fuente debe producir SVG estático, interactivo y animado, y permitir que otra IA personalice la figura sin reconstruirla.

## Notes

- Aplicar wayfinder y prototype. Consultar el [glosario](../../GLOSSARY.md). Aislar los experimentos. Conservar las capacidades anteriores, incluidos GIF y las interfaces actuales.
- Partir de la [receta existente](../../sdk/examples/section-short.json). Mantener el estilo compartido, sin valores ni fórmulas por defecto. Las etiquetas deben moverse suavemente.
- Priorizar animación autónoma, automática, sin conexión ni JavaScript. Esta condición se refiere a la salida animada.
- Investigación previa en la rama local research/svg-animation, archivo docs/research/svg-animation.md. La API anterior incrusta un reproductor JS. La exportación de referencia con height [0, 0.8, 0] en cuatro segundos y bucle ocupa 1 723 188 bytes. Es una medición de ese archivo concreto.
- Registrar entradas, resultados, versiones, tokens de creación y edición, bytes y tiempo de generación. Evaluar primero la corrección matemática y visual.

## Decisions so far

- [Animación autónoma del corte](issues/01-animation.md) viable con dos transformaciones sincronizadas y cámara fija.
- [Una descripción para las tres salidas](issues/02-source.md) muestra que cut es la opción más breve en las 32 clases del fragmento ensayado.

## Not yet specified

Hasta dónde se generaliza la sintaxis fuera de la esfera y qué personalizaciones del SVG se pueden conservar tras recompilar.

## Out of scope

Migrar el lenguaje, reemplazar el motor o crear un orquestador durante esta prueba.
