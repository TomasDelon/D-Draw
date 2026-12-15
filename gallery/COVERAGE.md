# Plan de la galería científica

El atlas incluye 249 dibujos. Hay 192 propuestas con fuente asociada de las 192 de [IDEAS](IDEAS.md). Quedan 0 sin asociación. Los otros 57 dibujos tienen objetivos propios o cubren solo parte de una propuesta. Una fuente asociada identifica una implementación, sin implicar aprobación del usuario.

## Orden de trabajo

1. Comprobar los extremos y las degeneraciones antes de añadir variantes. Revisar la lectura en reposo y durante el movimiento.
2. Completar primero las filas que ya tienen ejemplos, conservando el orden A, B y C dentro de cada tema.
3. Para las demás filas, empezar por A. Reutilizar geometría, relaciones y parámetros del lenguaje. Separar las decisiones de presentación de las operaciones matemáticas.
4. Para cada lote, contrastar las propiedades con cálculos independientes, compilar y recuperar las fuentes, inspeccionar los símbolos, probar los gestos en dos tamaños y revisar antes de publicar.

Se regenera con `node gallery/coverage.cjs --write`. El comando sin argumentos comprueba si el plan está actualizado.

## M01 · Análisis real

- M01-A · [Fuente](studies/review/M01-A.dd) · **Teorema del sándwich.** Acercar el punto al origen entre dos parábolas que aprietan una oscilación.
- M01-B · [Fuente](studies/review/M01-B.dd) · **Límites laterales.** Aproximar dos puntos a un salto y seguir sus alturas distintas.
- M01-C · [Fuente](studies/atlas/M01-C.dd) · **Discontinuidad evitable.** Mover el valor aislado hasta cerrar el hueco de la curva.

## M02 · Sucesiones y series

- M02-A · [Fuente](studies/atlas/M02-A.dd) · **Serie geométrica.** Dividir sucesivamente el resto de un cuadrado y ver qué área queda.
- M02-B · [Fuente](studies/atlas/M02-B.dd) · **Cauchy.** Avanzar el índice inicial y encerrar toda la cola de una sucesión alternante en su intervalo mínimo.
- M02-C · [Fuente](studies/atlas/M02-C.dd) · **Serie alternada.** Saltar a ambos lados de la suma sobre una recta con pasos decrecientes.

## M03 · Cálculo diferencial

- M03-A · [Fuente](studies/review/M03-A.dd) · **Rolle.** Mover una cuerda horizontal sobre una parábola y marcar la tangente paralela entre los extremos.
- M03-B · [Fuente](studies/review/M03-B.dd) · **Valor medio.** Desplazar un extremo de una secante sobre una exponencial y seguir la tangente paralela.
- M03-C · [Fuente](studies/atlas/M03-C.dd) · **Taylor local.** Mover el centro y sombrear el error entre el seno y su aproximación cuadrática.

## M04 · Integración

- M04-A · [Fuente](studies/atlas/M04-A.dd) · **Teorema fundamental.** Arrastrar el límite superior y vincular la altura de la función con la pendiente del área acumulada.
- M04-B · [Fuente](studies/atlas/M04-B.dd) · **Sumas de Darboux.** Bisecar intervalos y ver encogerse la diferencia entre las dos escaleras.
- M04-C · [Fuente](studies/atlas/M04-C.dd) · **Área con signo.** Recorrer una curva que cruza el eje y ver cómo se compensan dos regiones.

## M05 · Cálculo multivariable

- M05-A · [Fuente](studies/review/M05-A.dd) · **Gradiente.** Recorrer una elipse de nivel y ver la normal perpendicular a la tangente.
- M05-B · [Fuente](studies/atlas/M05-B.dd) · **Derivada direccional.** Girar una dirección en el plano y seguir la pendiente del corte vertical.
- M05-C · [Fuente](studies/atlas/M05-C.dd) · **Multiplicadores de Lagrange.** Expandir un nivel circular hasta tocar una restricción elíptica desplazada.

## M06 · Álgebra lineal

- M06-A · [Fuente](studies/atlas/M06-A.dd) · **Núcleo e imagen.** Aplastar un cuadrado hasta un segmento y seguir dos puntos que terminan juntos.
- M06-B · [Fuente](studies/review/M06-B.dd) · **Vectores propios.** Girar un radio y descubrir cuándo su imagen queda sobre la misma recta.
- M06-C · [Fuente](studies/atlas/M06-C.dd) · **Gram–Schmidt.** Mover el segundo vector y separar su proyección del residuo ortogonal.

## M07 · Álgebra abstracta

- M07-A · [Fuente](studies/atlas/M07-A.dd) · **Grupo diédrico.** Reflejar y girar un triángulo con un vértice marcado en órdenes opuestos.
- M07-B · [Fuente](studies/atlas/M07-B.dd) · **Clases laterales.** Trasladar un subgrupo de un reloj de doce posiciones.
- M07-C · [Fuente](studies/atlas/M07-C.dd) · **Ciclos de una permutación.** Seguir un elemento hasta que vuelve al origen y comenzar otro ciclo.

## M08 · Teoría de números

- M08-A · [Fuente](studies/atlas/M08-A.dd) · **Algoritmo de Euclides.** Recortar cuadrados máximos de un rectángulo de lados enteros hasta agotarlo.
- M08-B · [Fuente](studies/atlas/M08-B.dd) · **Criba de Eratóstenes.** Avanzar al siguiente primo y tachar únicamente sus nuevos múltiplos.
- M08-C · [Fuente](studies/atlas/M08-C.dd) · **Fracciones de Farey.** Insertar entre dos vecinas su fracción medianta y comparar las nuevas distancias.

## M09 · Geometría euclídea

- M09-A · [Fuente](studies/atlas/M09-A.dd) · **Ortocentro.** Arrastrar un vértice y ver las alturas prolongarse al volverse obtuso el triángulo.
- M09-B · [Fuente](studies/atlas/M09-B.dd) · **Incentro.** Mover un lado y seguir los tres radios perpendiculares de la circunferencia inscrita.
- M09-C · [Fuente](studies/atlas/M09-C.dd) · **Potencia de un punto.** Girar dos secantes desde un punto exterior y comparar los productos como áreas.

## M10 · Cónicas

- M10-A · [Fuente](studies/review/M10-A.dd) · **Parábola.** Desplazar el pie sobre la directriz y construir el punto equidistante del foco.
- M10-B · [Fuente](studies/atlas/M10-B.dd) · **Hipérbola.** Recorrer una rama y superponer las distancias focales para revelar su diferencia constante.
- M10-C · [Fuente](studies/atlas/M10-C.dd) · **Secciones cónicas.** Inclinar un plano en un cono doble para pasar de elipse a parábola e hipérbola.

## M11 · Geometría diferencial

- M11-A · [Fuente](studies/constructions/curvature.dd) · **Círculo osculador.** Recorrer una elipse y seguir el centro y el radio de curvatura.
- M11-B · [Fuente](studies/atlas/M11-B.dd) · **Evoluta.** Dejar la traza de los centros de curvatura y descubrir sus cúspides.
- M11-C · [Fuente](studies/atlas/M11-C.dd) · **Curvaturas principales.** Girar un corte normal en el centro de una silla y ver el cambio de concavidad.

## M12 · Topología

- M12-A · [Fuente](studies/atlas/M12-A.dd) · **Banda de Möbius.** Transportar una pequeña normal y observar su inversión tras una vuelta.
- M12-B · [Fuente](studies/atlas/M12-B.dd) · **Lazo en un anillo.** Contraer un lazo descentrado y comparar con otro que rodea el hueco.
- M12-C · [Fuente](studies/atlas/M12-C.dd) · **Toro.** Seguir en el toro una trayectoria que sale por un lado del cuadrado fundamental y vuelve por el opuesto.

## M13 · Análisis complejo

- M13-A · [Fuente](studies/review/M13-A.dd) · **Inversión compleja.** Arrastrar un punto y ver cómo el recíproco invierte el módulo y cambia el signo del argumento.
- M13-B · [Fuente](studies/atlas/M13-B.dd) · **Raíz cuadrada.** Dar una vuelta al origen y observar el intercambio de las dos raíces.
- M13-C · [Fuente](studies/atlas/M13-C.dd) · **Exponencial.** Desplazar un segmento vertical y ver el círculo que recorre su imagen en un período.

## M14 · Probabilidad

- M14-A · [Fuente](studies/atlas/M14-A.dd) · **Probabilidad condicional.** Redimensionar una región y comparar la intersección con el área que queda como universo.
- M14-B · [Fuente](studies/atlas/M14-B.dd) · **Suma de dados.** Deslizar una diagonal sobre las 36 parejas y contar las que producen cada suma.
- M14-C · [Fuente](studies/atlas/M14-C.dd) · **Falta de memoria.** Desplazar el origen de una cola exponencial y superponer su versión renormalizada.

## M15 · Estadística descriptiva

- M15-A · [Fuente](studies/review/M15-A.dd) · **Media y mediana.** Alejar un dato extremo y seguir las dos marcas sobre la misma recta.
- M15-B · [Fuente](studies/atlas/M15-B.dd) · **Varianza.** Separar dos observaciones simétricas y hacer crecer los cuadrados de sus desviaciones.
- M15-C · [Fuente](studies/atlas/M15-C.dd) · **Cuantiles.** Desplazar un corte en una muestra ordenada y vincularlo a su escalera acumulada.

## M16 · Inferencia y regresión

- M16-A · [Fuente](studies/atlas/M16-A.dd) · **Mínimos cuadrados.** Girar una recta por el centroide y comparar los cuadrados de los residuos verticales.
- M16-B · [Fuente](studies/atlas/M16-B.dd) · **Intervalos de confianza.** Recorrer muestras prefijadas y destacar qué intervalos cubren la media conocida.
- M16-C · [Fuente](studies/atlas/M16-C.dd) · **Errores de decisión.** Mover un umbral entre dos densidades y seguir las dos colas de error.

## M17 · Ecuaciones diferenciales

- M17-A · [Fuente](studies/atlas/M17-A.dd) · **Campo de pendientes.** Cambiar la condición inicial y trazar la solución tangente a las pequeñas marcas.
- M17-B · [Fuente](studies/atlas/M17-B.dd) · **Equilibrio logístico.** Soltar puntos por encima y por debajo de la capacidad de carga.
- M17-C · [Fuente](studies/atlas/M17-C.dd) · **Estabilidad.** Cambiar el signo de la parte real de dos valores propios complejos y ver una espiral entrar o salir.

## M18 · Análisis numérico

- M18-A · [Fuente](studies/atlas/M18-A.dd) · **Bisección.** Elegir un paso y conservar la mitad con cambio de signo.
- M18-B · [Fuente](studies/atlas/M18-B.dd) · **Newton.** Mover la semilla y seguir las intersecciones sucesivas de las tangentes con el eje.
- M18-C · [Fuente](studies/atlas/M18-C.dd) · **Euler.** Variar el tamaño de paso y comparar una poligonal con la solución exacta.

## M19 · Optimización

- M19-A · [Fuente](studies/atlas/M19-A.dd) · **Descenso de gradiente.** Cambiar el paso en un valle elíptico y ver aparecer el zigzag.
- M19-B · [Fuente](studies/atlas/M19-B.dd) · **Programación lineal.** Girar la normal de coste y desplazar la recta de apoyo hasta el último contacto.
- M19-C · [Fuente](studies/review/M19-C.dd) · **Convexidad.** Recorrer una cuerda y comparar su altura con la de la gráfica en la misma abscisa.

## M20 · Combinatoria y grafos

- M20-A · [Fuente](studies/atlas/M20-A.dd) · **Caminos en retícula.** Mover el destino y separar los caminos según su último paso.
- M20-B · [Fuente](studies/atlas/M20-B.dd) · **Puentes.** Retirar una arista y comprobar si separa dos componentes.
- M20-C · [Fuente](studies/atlas/M20-C.dd) · **Emparejamiento.** Invertir las aristas de un camino aumentante y seguir los dos extremos antes libres.

## F01 · Cinemática

- F01-A · [Fuente](studies/atlas/F01-A.dd) · **Velocidad relativa.** Cambiar el marco de referencia entre el muelle y una barca que cruza un río con corriente.
- F01-B · [Fuente](studies/atlas/F01-B.dd) · **Movimiento circular.** Aproximar dos instantes y ver la diferencia de velocidades apuntar hacia el centro en el límite.
- F01-C · [Fuente](studies/atlas/F01-C.dd) · **Persecución.** Cambiar la velocidad de un móvil que apunta en todo momento a otro con trayectoria recta.

## F02 · Estática

- F02-A · [Fuente](studies/atlas/F02-A.dd) · **Balanza.** Desplazar una pesa y localizar el apoyo que anula el momento total.
- F02-B · [Fuente](studies/atlas/F02-B.dd) · **Cable en V.** Bajar el nudo y seguir las dos tensiones aplicadas en él bajo una carga fija.
- F02-C · [Fuente](studies/atlas/F02-C.dd) · **Vuelco.** Inclinar la base y observar cuándo la vertical del centro de masa sale del apoyo.

## F03 · Dinámica

- F03-A · [Fuente](studies/atlas/F03-A.dd) · **Rozamiento estático.** Aumentar una tracción horizontal y ver crecer la fricción opuesta hasta el umbral.
- F03-B · [Fuente](studies/atlas/F03-B.dd) · **Máquina de Atwood.** Igualar dos masas y después invertir la aceleración al cambiar cuál pesa más.
- F03-C · [Fuente](studies/atlas/F03-C.dd) · **Curva peraltada.** Inclinar la pista y descomponer la normal en vertical y radial para la velocidad sin fricción.

## F04 · Colisiones

- F04-A · [Fuente](studies/atlas/F04-A.dd) · **Choque elástico.** Hacer que dos masas iguales intercambien velocidades en un carril.
- F04-B · [Fuente](studies/atlas/F04-B.dd) · **Choque inelástico.** Variar una masa y seguir el centro de masa antes y después de la unión.
- F04-C · [Fuente](studies/atlas/F04-C.dd) · **Billar.** Mover el punto de impacto entre discos iguales y separar las velocidades normal y tangencial.

## F05 · Rotación

- F05-A · [Fuente](studies/atlas/F05-A.dd) · **Momento de una fuerza.** Girar la fuerza en una llave y medir la perpendicular al eje de acción.
- F05-B · [Fuente](studies/atlas/F05-B.dd) · **Momento de inercia.** Acercar dos masas al eje y observar el giro con momento angular constante.
- F05-C · [Fuente](studies/atlas/F05-C.dd) · **Centro instantáneo.** Seguir las velocidades de los extremos de una escalera que desliza contra una pared.

## F06 · Gravitación

- F06-A · [Fuente](studies/atlas/F06-A.dd) · **Segunda ley de Kepler.** Comparar los sectores barridos en tiempos iguales cerca y lejos del foco.
- F06-B · [Fuente](studies/atlas/F06-B.dd) · **Baricentro.** Variar la razón de masas y observar las dos órbitas circulares alrededor del centro común.
- F06-C · [Fuente](studies/atlas/F06-C.dd) · **Velocidad orbital.** Cambiar la velocidad tangencial inicial y seguir la transición entre órbitas ligadas y abiertas.

## F07 · Oscilaciones

- F07-A · [Fuente](studies/atlas/F07-A.dd) · **Amortiguamiento.** Aumentar la disipación hasta que la masa vuelva al equilibrio sin cruzarlo.
- F07-B · [Fuente](studies/atlas/F07-B.dd) · **Resonancia.** Variar la frecuencia de excitación y seguir amplitud y desfase en régimen estacionario.
- F07-C · [Fuente](studies/atlas/F07-C.dd) · **Doble péndulo.** Comparar dos lanzamientos con ángulos iniciales próximos durante un tiempo limitado.

## F08 · Ondas y acústica

- F08-A · [Fuente](studies/review/F08-A.dd) · **Onda estacionaria.** Fijar los nodos y seguir una partícula en un vientre de la cuerda.
- F08-B · [Fuente](studies/atlas/F08-B.dd) · **Batidos.** Acercar dos frecuencias y observar cómo se separan los máximos de la envolvente.
- F08-C · [Fuente](studies/atlas/F08-C.dd) · **Doppler.** Mover una fuente subsónica y comparar el espaciado de los frentes a ambos lados.

## F09 · Óptica

- F09-A · [Fuente](studies/constructions/mirror.dd) · **Espejo plano.** Mover un objeto y prolongar dos rayos reflejados hasta su imagen virtual.
- F09-B · [Fuente](studies/atlas/F09-B.dd) · **Prisma.** Girar el prisma y seguir dos colores con índices distintos hasta la salida.
- F09-C · [Fuente](studies/atlas/F09-C.dd) · **Polarización.** Girar el analizador y proyectar el campo eléctrico sobre su eje de transmisión.

## F10 · Electrostática

- F10-A · [Fuente](studies/review/F10-A.dd) · **Campo de dos cargas.** Mover una sonda y sumar en ella los dos campos parciales.
- F10-B · [Fuente](studies/atlas/F10-B.dd) · **Dipolo.** Girar dos cargas opuestas en un campo uniforme y observar el par de fuerzas.
- F10-C · [Fuente](studies/atlas/F10-C.dd) · **Equipotenciales.** Recorrer una curva de potencial constante y seguir la perpendicular local del campo.

## F11 · Magnetismo e inducción

- F11-A · [Fuente](studies/atlas/F11-A.dd) · **Fuerza de Lorentz.** Invertir el signo de la carga y seguir la curvatura opuesta con igual rapidez.
- F11-B · [Fuente](studies/atlas/F11-B.dd) · **Flujo magnético.** Girar una espira y ver cambiar su área proyectada perpendicular al campo.
- F11-C · [Fuente](studies/atlas/F11-C.dd) · **Ley de Lenz.** Deslizar una espira por una zona de campo y observar la corriente al entrar y salir.

## F12 · Fluidos

- F12-A · [Fuente](studies/atlas/F12-A.dd) · **Arquímedes.** Cambiar la densidad de un bloque flotante y observar la fracción sumergida.
- F12-B · [Fuente](studies/atlas/F12-B.dd) · **Continuidad.** Estrechar un conducto y seguir qué distancia recorren dos partículas en el mismo tiempo.
- F12-C · [Fuente](studies/atlas/F12-C.dd) · **Vasos comunicantes.** Variar la densidad de un líquido y comparar las alturas a igual presión en la interfaz.

## F13 · Termodinámica

- F13-A · [Fuente](studies/atlas/F13-A.dd) · **Trabajo de un gas.** Mover un pistón en una expansión isobárica y barrer el área correspondiente en el plano presión-volumen.
- F13-B · [Fuente](studies/atlas/F13-B.dd) · **Ciclo térmico.** Recorrer un lazo rectangular e invertir la orientación para cambiar el signo del trabajo.
- F13-C · [Fuente](studies/atlas/F13-C.dd) · **Difusión térmica.** Avanzar el tiempo y ver cómo se suaviza un perfil inicial en una barra aislada.

## F14 · Física moderna

- F14-A · [Fuente](studies/atlas/F14-A.dd) · **Pozo infinito.** Pasar entre los primeros modos y comparar nodos de la amplitud con ceros de la densidad.
- F14-B · [Fuente](studies/atlas/F14-B.dd) · **Paquete de ondas.** Estrechar una gaussiana y observar el ensanchamiento de su espectro.
- F14-C · [Fuente](studies/atlas/F14-C.dd) · **Reloj de luz.** Variar la velocidad transversal y comparar el trayecto del pulso en dos marcos.

## I01 · Estructuras

- I01-A · [Fuente](studies/review/I01-A.dd) · **Viga biapoyada.** Desplazar una carga puntual y seguir cómo se reparten las reacciones.
- I01-B · [Fuente](studies/atlas/I01-B.dd) · **Cercha triangular.** Mover el nudo superior y distinguir barras traccionadas y comprimidas.
- I01-C · [Fuente](studies/atlas/I01-C.dd) · **Voladizo.** Acercar el punto de carga al empotramiento y comparar la flecha de la punta.

## I02 · Resistencia de materiales

- I02-A · [Fuente](studies/atlas/I02-A.dd) · **Flexión pura.** Curvar una viga y seguir fibras que se alargan y acortan alrededor del eje neutro.
- I02-B · [Fuente](studies/atlas/I02-B.dd) · **Torsión.** Girar un extremo de un cilindro y seguir una generatriz que se vuelve hélice.
- I02-C · [Fuente](studies/atlas/I02-C.dd) · **Círculo de Mohr.** Rotar un elemento y seguir el ángulo doble en el plano de tensiones.

## I03 · Mecanismos

- I03-A · [Fuente](studies/atlas/I03-A.dd) · **Engranajes.** Girar la rueda motriz y seguir dos dientes marcados con distinto número de dientes por rueda.
- I03-B · [Fuente](studies/atlas/I03-B.dd) · **Piñón y cremallera.** Girar el piñón y medir el avance lineal como longitud de arco.
- I03-C · [Fuente](studies/atlas/I03-C.dd) · **Leva.** Girar una excéntrica circular y seguir la altura del seguidor plano.

## I04 · Robótica

- I04-A · [Fuente](studies/constructions/robot.dd) · **Brazo de dos eslabones.** Mover la muñeca y ver las dos soluciones de codo coincidir en el borde alcanzable.
- I04-B · [Fuente](studies/atlas/I04-B.dd) · **Espacio de trabajo.** Variar la longitud de un brazo y ver abrirse el hueco central de la región alcanzable.
- I04-C · [Fuente](studies/atlas/I04-C.dd) · **Robot diferencial.** Variar la velocidad de una rueda y seguir el centro instantáneo de giro.

## I05 · Circuitos

- I05-A · [Fuente](studies/atlas/I05-A.dd) · **Divisor de tensión.** Deslizar el cursor de un potenciómetro ideal y ver el reparto de tensión.
- I05-B · [Fuente](studies/atlas/I05-B.dd) · **Carga RC.** Conmutar entre carga y descarga y seguir la tensión continua en el condensador.
- I05-C · [Fuente](studies/atlas/I05-C.dd) · **Puente de Wheatstone.** Variar una resistencia hasta igualar los potenciales de los nodos centrales.

## I06 · Electrónica

- I06-A · [Fuente](studies/atlas/I06-A.dd) · **Rectificación ideal.** Recorrer una onda y seguir el par de diodos que conduce en cada semiciclo.
- I06-B · [Fuente](studies/atlas/I06-B.dd) · **Saturación.** Elevar la amplitud de entrada y observar el recorte al alcanzar los límites del amplificador.
- I06-C · [Fuente](studies/atlas/I06-C.dd) · **Disparador Schmitt.** Recorrer la entrada en ambos sentidos y distinguir los dos umbrales de conmutación.

## I07 · Automática

- I07-A · [Fuente](studies/atlas/I07-A.dd) · **Respuesta al escalón.** Mover un par de polos complejos estables y comparar el sobreimpulso.
- I07-B · [Fuente](studies/atlas/I07-B.dd) · **Realimentación.** Mover la referencia y seguir la diferencia que entra al controlador.
- I07-C · [Fuente](studies/atlas/I07-C.dd) · **Estabilidad discreta.** Arrastrar un polo a través del círculo unidad y comparar las muestras sucesivas.

## I08 · Señales

- I08-A · [Fuente](studies/atlas/I08-A.dd) · **Aliasing.** Variar la frecuencia de muestreo y superponer dos ondas que coinciden en todas las muestras.
- I08-B · [Fuente](studies/constructions/convolution.dd) · **Convolución.** Deslizar un pulso rectangular sobre otro y seguir el área común que genera un triángulo.
- I08-C · [Fuente](studies/atlas/I08-C.dd) · **Filtro de media móvil.** Ampliar una ventana sobre muestras ruidosas y seguir el valor filtrado.

## I09 · Comunicaciones

- I09-A · [Fuente](studies/atlas/I09-A.dd) · **Modulación de amplitud.** Aumentar la profundidad y seguir el primer cruce por cero de la envolvente firmada.
- I09-B · [Fuente](studies/atlas/I09-B.dd) · **QPSK.** Mover una muestra entre cuadrantes y destacar el símbolo más cercano.
- I09-C · [Fuente](studies/atlas/I09-C.dd) · **Código de Hamming.** Invertir un bit y localizarlo por la intersección de las comprobaciones fallidas.

## I10 · Lógica digital

- I10-A · [Fuente](studies/atlas/I10-A.dd) · **Sumador de un bit.** Alternar entradas y seguir por separado la suma y el acarreo.
- I10-B · [Fuente](studies/atlas/I10-B.dd) · **Biestable D.** Desplazar un pulso de datos respecto al flanco de reloj y observar el valor capturado.
- I10-C · [Fuente](studies/atlas/I10-C.dd) · **Retardo.** Variar la demora de dos caminos y ver aparecer un pulso espurio a la salida.

## I11 · Hidráulica

- I11-A · [Fuente](studies/atlas/I11-A.dd) · **Prensa hidráulica.** Aumentar el área de un pistón y comparar el recorrido de ambos para el mismo volumen.
- I11-B · [Fuente](studies/atlas/I11-B.dd) · **Venturi.** Variar el estrechamiento y seguir el desnivel de dos tubos piezométricos ideales.
- I11-C · [Fuente](studies/atlas/I11-C.dd) · **Depósito.** Subir la salida y seguir la reducción de carga disponible y velocidad del chorro.

## I12 · Transferencia de calor

- I12-A · [Fuente](studies/atlas/I12-A.dd) · **Muro compuesto.** Mover la interfaz y observar el cambio de pendiente térmica en cada material.
- I12-B · [Fuente](studies/atlas/I12-B.dd) · **Resistencia de contacto.** Variar el contacto entre placas y observar el salto de temperatura.
- I12-C · [Fuente](studies/atlas/I12-C.dd) · **Intercambiador.** Invertir el flujo frío y comparar los perfiles de temperatura a lo largo de los tubos.

## I13 · Instrumentación

- I13-A · [Fuente](studies/atlas/I13-A.dd) · **Cuantización.** Desplazar una tensión continua entre dos umbrales y ver el error de redondeo.
- I13-B · [Fuente](studies/atlas/I13-B.dd) · **Calibración.** Corregir por separado la pendiente y el desplazamiento de una recta de medida.
- I13-C · [Fuente](studies/atlas/I13-C.dd) · **Paralaje.** Mover el ojo frente a una aguja separada de la escala y seguir la lectura aparente.

## I14 · Dibujo técnico

- I14-A · [Fuente](studies/atlas/I14-A.dd) · **Vistas ortogonales.** Mover un vértice de una pieza y seguir sus proyecciones en planta y alzado.
- I14-B · [Fuente](studies/atlas/I14-B.dd) · **Corte de una pieza.** Desplazar el plano de corte por un bloque perforado y rayar solo el material.
- I14-C · [Fuente](studies/atlas/I14-C.dd) · **Desarrollo.** Desplegar lateralmente un cilindro y conservar la longitud de la circunferencia.

## C01 · Búsqueda

- C01-A · [Fuente](studies/atlas/C01-A.dd) · **Búsqueda binaria.** Mover la clave y ver qué mitad del intervalo ordenado se descarta en cada comparación.
- C01-B · [Fuente](studies/atlas/C01-B.dd) · **Dos punteros.** Cambiar la suma objetivo y acercar los extremos de una lista ordenada.
- C01-C · [Fuente](studies/atlas/C01-C.dd) · **Ventana deslizante.** Avanzar una posición y distinguir el dato que sale del que entra en la suma.

## C02 · Ordenación

- C02-A · [Fuente](studies/atlas/C02-A.dd) · **Inserción.** Extraer una ficha y abrir su lugar dentro del prefijo ordenado.
- C02-B · [Fuente](studies/atlas/C02-B.dd) · **Partición en tres vías.** Cambiar el pivote y seguir las regiones menor, igual, desconocida y mayor.
- C02-C · [Fuente](studies/atlas/C02-C.dd) · **Montículo.** Retirar el máximo y seguir el descenso de la nueva raíz en árbol y arreglo.

## C03 · Estructuras lineales

- C03-A · [Fuente](studies/atlas/C03-A.dd) · **Cola circular.** Insertar y retirar hasta que el índice de escritura pase por cero.
- C03-B · [Fuente](studies/atlas/C03-B.dd) · **Pila.** Avanzar sobre una cadena de paréntesis y emparejar el cierre con la apertura superior.
- C03-C · [Fuente](studies/atlas/C03-C.dd) · **Lista enlazada.** Invertir un enlace por paso sin perder la referencia al resto.

## C04 · Árboles

- C04-A · [Fuente](studies/atlas/C04-A.dd) · **Rotación AVL.** Girar dos nodos y conservar en pantalla el orden simétrico de las claves.
- C04-B · [Fuente](studies/atlas/C04-B.dd) · **Trie.** Añadir una palabra y abrir una rama solo a partir de la primera letra diferente.
- C04-C · [Fuente](studies/atlas/C04-C.dd) · **Árbol B.** Insertar una clave en un nodo lleno y seguir la mediana al padre.

## C05 · Algoritmos de grafos

- C05-A · [Fuente](studies/atlas/C05-A.dd) · **Búsqueda en anchura.** Cambiar el origen y ver crecer las capas de distancia.
- C05-B · [Fuente](studies/atlas/C05-B.dd) · **Dijkstra.** Cambiar un peso positivo y ver qué predecesor ofrece una ruta más corta.
- C05-C · [Fuente](studies/atlas/C05-C.dd) · **Kruskal.** Avanzar por peso y destacar el ciclo que impediría añadir la siguiente arista.

## C06 · Autómatas

- C06-A · [Fuente](studies/review/epsilon-closure.dd) · **Cierre épsilon.** Avanzar por transiciones vacías con el cursor inmóvil y después consumir un símbolo.
- C06-B · [Fuente](studies/atlas/C06-B.dd) · **Determinización.** Seguir un conjunto de estados activos y su único estado correspondiente en el autómata determinista.
- C06-C · [Fuente](studies/atlas/C06-C.dd) · **Minimización.** Introducir un sufijo que distingue dos estados y separar su clase.

## C07 · Lenguajes y compiladores

- C07-A · [Fuente](studies/atlas/C07-A.dd) · **Precedencia.** Mover paréntesis y ver cambiar la raíz del árbol de una expresión.
- C07-B · [Fuente](studies/atlas/C07-B.dd) · **Derivación.** Expandir un no terminal y conservar la palabra parcial alineada con las hojas.
- C07-C · [Fuente](studies/atlas/C07-C.dd) · **Ámbitos.** Entrar en un bloque con una variable homónima y seguir a qué declaración se enlaza cada uso.

## C08 · Programación dinámica

- C08-A · [Fuente](studies/atlas/C08-A.dd) · **Distancia de edición.** Cambiar una letra y seguir un camino mínimo de inserciones, borrados y sustituciones.
- C08-B · [Fuente](studies/atlas/C08-B.dd) · **Mochila.** Variar la capacidad y mostrar qué objetos cambian en una solución óptima.
- C08-C · [Fuente](studies/atlas/C08-C.dd) · **Subsecuencia común.** Avanzar por dos palabras y conservar las coincidencias que respetan ambos órdenes.

## C09 · Geometría computacional

- C09-A · [Fuente](studies/atlas/C09-A.dd) · **Voronoi.** Mover una semilla y seguir las fronteras de igual distancia.
- C09-B · [Fuente](studies/atlas/C09-B.dd) · **Envolvente convexa.** Sacar un punto del interior y ver qué arista sustituye.
- C09-C · [Fuente](studies/atlas/C09-C.dd) · **Delaunay.** Mover un vértice de un cuadrilátero convexo hasta que la diagonal cambie al cruzar la circunferencia.

## C10 · Gráficos por computador

- C10-A · [Fuente](studies/atlas/C10-A.dd) · **Coordenadas baricéntricas.** Mover un punto dentro de un triángulo y seguir las tres áreas que determinan su color.
- C10-B · [Fuente](studies/atlas/C10-B.dd) · **Perspectiva.** Acercar un segmento a la cámara y construir su imagen con dos rayos.
- C10-C · [Fuente](studies/atlas/C10-C.dd) · **Visibilidad.** Desplazar dos triángulos inclinados y resolver qué superficie está delante en una línea de píxeles.

## C11 · Bases de datos

- C11-A · [Fuente](studies/atlas/C11-A.dd) · **Índice B+.** Elegir un intervalo y seguir el descenso y el recorrido de hojas contiguas.
- C11-B · [Fuente](studies/atlas/C11-B.dd) · **Unión relacional.** Repetir una clave en dos tablas y observar todas las parejas que produce.
- C11-C · [Fuente](studies/atlas/C11-C.dd) · **Transacciones.** Intercalar dos escrituras y lecturas para revelar una actualización perdida.

## C12 · Arquitectura de computadores

- C12-A · [Fuente](studies/atlas/C12-A.dd) · **Caché directa.** Cambiar una dirección y ver cuándo dos bloques compiten por la misma línea.
- C12-B · [Fuente](studies/atlas/C12-B.dd) · **Segmentación.** Introducir una dependencia y seguir la burbuja entre etapas.
- C12-C · [Fuente](studies/atlas/C12-C.dd) · **Complemento a dos.** Avanzar una unidad en un anillo de cuatro bits y localizar el desbordamiento con signo.

## C13 · Sistemas operativos

- C13-A · [Fuente](studies/atlas/C13-A.dd) · **Planificación circular.** Cambiar el cuanto de tiempo y seguir el turno de tres procesos.
- C13-B · [Fuente](studies/atlas/C13-B.dd) · **Paginación.** Recorrer una secuencia y ver qué página se desaloja por uso menos reciente.
- C13-C · [Fuente](studies/atlas/C13-C.dd) · **Fragmentación.** Liberar bloques separados e intentar alojar una petición mayor que cada hueco.

## C14 · Concurrencia y sistemas distribuidos

- C14-A · [Fuente](studies/atlas/C14-A.dd) · **Interbloqueo.** Reordenar dos adquisiciones y cerrar o romper el ciclo de espera.
- C14-B · [Fuente](studies/atlas/C14-B.dd) · **Carrera de datos.** Alternar lecturas y escrituras de dos incrementos y observar el resultado.
- C14-C · [Fuente](studies/atlas/C14-C.dd) · **Relojes de Lamport.** Mover una recepción y actualizar los tiempos lógicos de los eventos posteriores.

## C15 · Redes

- C15-A · [Fuente](studies/atlas/C15-A.dd) · **Ventana de transmisión.** Avanzar una confirmación acumulativa y ver qué paquetes nuevos pueden salir.
- C15-B · [Fuente](studies/atlas/C15-B.dd) · **Propagación y transmisión.** Cambiar la longitud de un enlace y seguir el primer y último bit del paquete.
- C15-C · [Fuente](studies/atlas/C15-C.dd) · **Cola de un enlace.** Acercar llegadas y observar cuándo se llena el búfer y se pierde un paquete.

## C16 · Aprendizaje automático

- C16-A · [Fuente](studies/atlas/C16-A.dd) · **Vecinos más próximos.** Mover una consulta y seguir el círculo que contiene a sus tres vecinos más próximos.
- C16-B · [Fuente](studies/atlas/C16-B.dd) · **K-medias.** Alternar asignación y recálculo de centroides en una nube de ocho puntos.
- C16-C · [Fuente](studies/atlas/C16-C.dd) · **Componentes principales.** Girar un eje de proyección y buscar la mayor dispersión de las sombras.
