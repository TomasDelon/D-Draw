# Animación autónoma del corte

Type: prototype
Status: resolved
Assignee: Codex

## Question

¿Con qué precisión y peso puede reproducirse el corte móvil sin scripts reutilizando la proyección existente?

Probar sin red, como documento y como imagen. Comparar el radio con √(R² − h²) también entre fotogramas clave, en el ecuador y cerca de los polos. Registrar error, saltos visibles, tamaño, tiempo de generación y estado inicial con animación desactivada. No relajar el validador de SVG directo.

## Answer

Viable para una cámara fija y alturas entre −0,99 R y 0,99 R. Rama local prototype/sphere-motion, archivo sdk/sphere-prototype.html. Abrir en Chromium. Para recuperar el SVG usar figure(initial,true) en la consola. Se adaptó la proyección ortográfica de sdk/source/section.js. Se interpolan el desplazamiento del plano y la escala del círculo con 193 claves sincronizadas en seis segundos. Sin animación quedan los atributos del primer instante.

Chromium 149.0.7827.0 sin conexión reprodujo el documento y cambió la imagen en dos capturas separadas 350 ms. 4 910 bytes sin comprimir. Media de 0,232 ms para generar la cadena en una tanda de 500 tras cargar la página. Sin incluir renderizado. Con pauseAnimations y setCurrentTime en 3 841 instantes equiespaciados, se recuperaron altura y radio de las matrices animadas. Máximo observado de |r − √(1 − h²)| de 0,000366 redondeado hacia arriba. Cambio máximo entre muestras de 0,001406. Interpolación continua, sin garantía sobre la cadencia de otros dispositivos. No se midió el error de rasterización.

El HTML usa JS para explorar la cámara y arrastrar. Girar y ampliar conservaron la altura medida tras el arrastre. El SVG autónomo solo reproduce el movimiento. No es equivalente al reproductor completo. Quedan fuera los polos exactos en movimiento, otros navegadores y el empaquetado interactivo final.

Aprobación de Tomás para el giro continuo, incluido el paso por el polo sur, en prototype/sphere-motion (2dedad0).
