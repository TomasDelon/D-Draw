# Una descripción para las tres salidas

Type: prototype
Status: resolved
Assignee: Codex
Blocked by: 01

## Question

¿Cuánta información debe escribir una IA para crear la figura y modificarla sin duplicar la geometría?

Comparar la receta breve actual con la extensión mínima que exija el ejemplo. Verificar que la misma altura en los tres modos produce el mismo corte y que el perfil visual sigue funcionando sin configuración adicional. Medir creación y segunda edición por separado.

El lector debe poder girar la esfera, acercar y alejar la cámara y arrastrar el plano. Separar parámetros geométricos de cámara y controles. Comparar receta y construcción geométrica declarativa mediante esfera, plano e intersección. Probar una edición que añada el radio ligado al corte. Una segunda construcción distinta debe comprobar si la abstracción se reutiliza.

Antes de medir, fijar un corpus, operaciones permitidas, tokenizador, costes de contexto y edición y criterios de equivalencia. Definir gramática sin ambigüedad, tipos geométricos, dependencias acíclicas y casos degenerados. En un fragmento finito enumerar las expresiones válidas por coste hasta la primera equivalente, explicitando límites y supuestos. Distinguir minimalidad dentro de esa gramática y rendimiento empírico entre lenguajes.

## Protocolo previo

Esfera de radio 2 y cilindro de radio 2 con tapas en ±2. Corte horizontal a altura 1, después mostrar un radio. Equivalencia por sólido, radio, altura y marca, con cámara y animación comunes. Comparar JSON de receta (cilindro y marca experimentales), abreviatura y construcción explícita. Contar o200k_base sin salto final, incluidos espacios internos, edición como inserción literal. Informar por separado del coste de una guía mínima común y de la reescritura completa. No estimar consumo de una conversación.

Fragmento canónico sin espacios, números R en {1,2}, h entero de −R a R. Una receta JSON ordenada o una expresión cut(S,h) o intersect(S(R),plane(z=h)), donde en cut el sólido también se escribe S(R). S es sphere o cylinder. Sufijo opcional .radius o campo JSON show. Solo se permite intersectar un sólido y un plano, el radio consume la sección ya calculada. Sin referencias libres ni recursión. El borde de la esfera da un punto y el cilindro conserva su círculo. Medir todos los candidatos antes de ordenar por coste.

## Answer

Rama prototype/section-language, commit 830a741, sdk/section-prototype.html. El prototipo enumera exactamente 96 cadenas distintas mediante formsFor y las reconoce por igualdad literal. Hay 2 sólidos × (3 + 5 alturas) × 2 opciones de radio = 32 clases semánticas. En cada clase las tres formas producen el mismo SVG estático y cut es el mínimo único por o200k_base. El orden de campos y la ausencia de espacios son parte de este experimento.

Para R=2, h=1, esfera, costes de JSON, cut e intersect respectivamente de 14, 8 y 12 tokens al crear y 18, 9 y 13 al reescribir con radio. En cilindro sumar uno solo al JSON. Insertar literalmente el campo antes de la llave cuesta 5 tokens y añadir .radius cuesta 1. La tokenización del texto completo puede unir tokens. Guía común medida de 66 tokens:

    R in 1,2. Integer h from -R to R. S is sphere or cylinder. JSON: {"kind":"S-section","radius":R,"height":h}, optional "show":"radius". Or cut(S(R),h) or intersect(S(R),plane(z=h)), optional .radius. No spaces.

Chromium 149 sin conexión abrió las seis salidas con radio. La escala inicial del radio de la esfera fue 0,86603 en los tres modos y llegó a 1 al arrastrar al centro o avanzar 0,5 s. En cilindro se mantuvo en 1. Las funciones figure(initial), interactive(initial) y figure(initial,true) exportan desde la descripción, sin incorporar la cámara exploratoria. El HTML es desechable. El SDK no acepta esta sintaxis todavía.

Recomendación provisional para ensayar la edición: cut como abreviatura del caso horizontal. No generalizar a otros planos ni adoptar tres analizadores. El intervalo de enteros es un límite del ensayo. La prueba no acredita el mínimo en otro lenguaje, la comprensión por otra IA ni la calidad de las animaciones en los polos.
