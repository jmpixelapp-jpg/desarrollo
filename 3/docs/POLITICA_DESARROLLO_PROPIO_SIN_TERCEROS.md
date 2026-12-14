# Política rectora de desarrollo propio — sin programas de terceros

**Ámbito:** proyecto Motor Literario completo; esta copia y las decisiones operativas de Área 3 viven en `3/docs/`.  
**Prioridad:** obligatoria y transversal.  
**Principio del propietario:** todo el producto, sus algoritmos, motores, modelos, analizadores, adaptadores y herramientas funcionales se diseñan y desarrollan por el propio proyecto. No se resolverán capacidades del producto instalando, integrando, envolviendo o llamando programas de terceros.

## 1. Regla no negociable

**El Motor Literario es desarrollo propio de principio a fin. Nosotros diseñamos, especificamos, implementamos, probamos, documentamos y mantenemos sus componentes.**

No adoptar como solución funcional programas, bibliotecas, frameworks, SDK, paquetes, motores, servicios, APIs, plataformas de IA, modelos preentrenados, correctores, traductores, OCR, parsers, segmentadores, detectores lingüísticos, bases de conocimiento o herramientas de análisis creados por terceros.

No se permite:
- añadir una dependencia de terceros para implementar una función del producto;
- delegar una operación a un ejecutable, servicio web, API o modelo externo;
- incorporar código copiado, adaptado o generado a partir de la implementación de otro proyecto sin autorización explícita y revisión de procedencia/licencia;
- ocultar una dependencia tras un adaptador propio, un proceso local o una interfaz intercambiable;
- declarar que un módulo es propio cuando su comportamiento esencial lo realiza software o un modelo ajeno;
- usar un producto externo como sustituto temporal y dejarlo como dependencia implícita.

La regla aplica a las tres áreas, al anfitrión, a las herramientas internas que se entreguen como parte del producto y a cualquier futura capacidad de los 30 idiomas y 870 pares de traducción.

## 2. Qué significa «desarrollo propio»

Se desarrollarán dentro del proyecto, con código y pruebas propios:
- lectura, decodificación, formatos, estructura documental, OCR si se incorpora, segmentación y mapas de offsets;
- detección de idioma, variante y escritura;
- Unicode, grafemas, normalización reversible y reglas tipográficas;
- tokenización, morfología, sintaxis, semántica, correferencia y análisis narrativo;
- gramática, ortografía, estilo, continuidad, trama, causalidad y evaluación;
- motores de traducción, generación, alineación y control de calidad;
- modelos de datos, persistencia, indexación, búsqueda, caché y orquestación;
- interfaz, herramientas de diagnóstico, pruebas, corpus de validación y documentación.

Cada componente debe tener especificación, responsable/área propietaria, diseño, implementación original, pruebas, límites, historial de cambios y evidencia de validación.

## 3. Herramientas de construcción y plataforma

No confundir software funcional de terceros con infraestructura necesaria para editar, versionar o ejecutar el desarrollo. El objetivo es que **ningún programa externo aporte capacidades al producto final**.

Estado conocido de Área 3 al redactar esta política:
- `3/package.json` declara TypeScript `^5.9.3` como `devDependency`, utilizado por los scripts de typecheck/build. Es una herramienta de compilación externa, no una capacidad de runtime del producto; aun así, debe permanecer inventariada y no se debe presentar como desarrollo propio.
- El paquete declara Node.js `>=22.13.0` como entorno de ejecución. Node.js es infraestructura externa de plataforma, no una biblioteca de dominio.
- GitHub se utiliza como alojamiento/versionado y GitHub Actions como CI. No son motores funcionales del producto.

Estas herramientas actuales son **excepciones de infraestructura explícitas y visibles**, no autorización para añadir más dependencias. Si el propietario exige que también compilador, runtime, sistema operativo, control de versiones y CI sean íntegramente propios, se deberá abrir un proyecto técnico independiente para construir/sustituir esa infraestructura; no afirmar que ya se cumple. Cualquier cambio de esta excepción requiere decisión documentada del propietario.

## 4. Dependencias: política de admisión

- Dependencias de runtime del producto: **cero dependencias de terceros**.
- SDK, frameworks, paquetes de dominio, modelos preentrenados y servicios externos: **prohibidos**.
- Nuevas herramientas de desarrollo externas: no añadir sin autorización explícita del propietario y justificación documentada; la regla por defecto es no incorporarlas.
- Antes de cada cambio de `package.json`, lockfile, workflow o configuración, auditar el árbol de dependencias y explicar qué ejecuta cada elemento.
- No instalar paquetes por conveniencia. Preferir implementar la capacidad internamente, con alcance acotado y pruebas.
- No descargar ni ejecutar binarios externos como parte de build, test, instalación o runtime del producto.

## 5. Datos, corpus y propiedad intelectual

Desarrollar corpus y fixtures propios siempre que sea posible. Para cualquier material externo utilizado como dato de entrenamiento, calibración o evaluación:
- registrar origen, autor/proveedor, licencia, versión, fecha, checksum, permisos, idioma/variante y finalidad;
- comprobar que la licencia permite el uso concreto;
- separar claramente datos de evaluación de código y componentes funcionales;
- no incorporar código, modelos, pesos, diccionarios o bases de terceros como si fueran propios;
- no usar material sin procedencia o con licencia incompatible.

Los ejemplos de prueba creados por el equipo deben identificarse como sintéticos/propios y no presentarse como corpus representativo real sin evaluación adicional.

## 6. Diseño de algoritmos propios

- Preferir algoritmos deterministas, explicables, auditables y ejecutables localmente.
- Especificar entradas, salidas, complejidad, memoria, límites, casos adversos y criterios de abstención antes de implementar.
- En capacidades lingüísticas, crear perfiles y recursos internos por idioma/variante; no asumir que una regla de un idioma sirve para los demás.
- En traducción, no integrar APIs ni modelos preentrenados ajenos. Diseñar y entrenar/desarrollar el motor propio, sus recursos y su evaluación; documentar de forma realista el coste, datos, hardware y límites. No prometer calidad literaria sin corpus y evaluación humana.
- No llamar «IA propia» a un wrapper que envía texto a un servicio/modelo de terceros.

## 7. Revisión obligatoria de cada contribución

Antes de aceptar una implementación, responder en la documentación:
1. ¿Quién creó el código y los recursos?
2. ¿Qué dependencias directas y transitivas existen?
3. ¿Se ejecuta algún programa, servicio, API o modelo externo?
4. ¿Qué parte exacta del comportamiento es código propio?
5. ¿Qué licencia/procedencia tienen los datos y recursos?
6. ¿Se puede ejecutar offline y reproducir el resultado?
7. ¿Qué pruebas demuestran que el componente funciona sin servicios ni software funcional de terceros?

Si una respuesta no se conoce, el componente queda **pendiente de auditoría** y no se declara propio ni validado.

## 8. Regla de continuidad para cualquier IA o desarrollador

Al iniciar una sesión:
1. Leer esta política antes de modificar código.
2. Leer `3/INSTRUCCIONES_IA.md`, prioridad 30 idiomas, mapa de integración, plan, estado, backlog y bitácora.
3. Inspeccionar código, `package.json`, lockfiles, imports, workflows y CI del área relevante.
4. Identificar el primer pendiente de mayor prioridad y desarrollar una solución propia dentro de la carpeta asignada.
5. No añadir ni recomendar dependencias o servicios de terceros como atajo.
6. Documentar archivos, diseño, pruebas ejecutadas, resultados, dependencias, licencias, límites y commit.
7. Si el cambio requiere otra área, documentar el contrato/propuesta en la carpeta propia; no editar archivos ajenos.

## 9. Relación con la prioridad de 30 idiomas

Esta política no reduce la meta: la obtención y preservación verificable (Fase A), la interpretación (Fase B) y la evaluación de los 870 pares direccionales de traducción son frentes coordinados que avanzan en paralelo en las tareas independientes. Las puertas de salida condicionan la aceptación y la integración dependiente, no el inicio de una fase. Cada capacidad se desarrollará internamente. No declarar cobertura por aceptar códigos, usar un paquete externo o ejecutar un servicio remoto.

## 10. Estado de cumplimiento de Área 3 al crear esta política

- Código de dominio: desarrollado en el repositorio del proyecto; requiere auditoría progresiva de procedencia de cada módulo.
- Dependencias de runtime declaradas en `3/package.json`: ninguna.
- Herramienta externa de desarrollo declarada: TypeScript `^5.9.3`.
- Plataforma/runtime: Node.js; alojamiento y CI: GitHub.
- Auditoría de dependencias transitivas y lockfiles: pendiente de inventario completo.
- Cumplimiento de «cero software externo incluso en la infraestructura»: **no acreditado**. No ocultar esta limitación.
- Cumplimiento del principio de producto propio sin motores/servicios externos: política obligatoria; requiere revisión continua del repositorio completo y de las otras áreas.

**Esta política es una decisión de dirección del proyecto, no una afirmación de que toda la auditoría ya esté completada.**


## 11. Enmienda histórica del propietario — autorización de corpus externo (2026-12-02; alcance transversal reafirmado 2026-12-06)

El propietario autorizó expresamente el uso de corpus externos para acelerar el desarrollo multilingüe. El 2026-12-06 reafirmó que la autorización es transversal a las áreas 1, 2 y 3, conforme a [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md); esta sección conserva el detalle de su aplicación en Área 3. Esta autorización modifica únicamente la restricción sobre el uso de **datos textuales externos**; no autoriza software, código, modelos, pesos, bibliotecas, APIs, servicios ni dependencias de terceros.

Usos autorizados, sujetos a licencia y trazabilidad:
- análisis de patrones lingüísticos y narrativos como referencia de investigación;
- creación de conjuntos de entrenamiento para algoritmos/modelos desarrollados por el proyecto, solo cuando exista una estrategia de entrenamiento propia, reproducible y documentada;
- evaluación, regresión y calibración de analizadores propios;
- extracción de estadísticas y ejemplos de fenómenos por idioma/variante.

Condiciones obligatorias:
1. Verificar licencia y derechos del documento concreto, no solo la licencia general del agregador o repositorio. Bloquear licencias incompatibles con el uso previsto, restricciones no comerciales cuando el uso sea comercial, textos sin procedencia y derechos inciertos.
2. Registrar fuente, titular/autor cuando conste, URL o identificador estable, versión/release, fecha de obtención, checksum, licencia, atribución requerida, idioma, variante, género, finalidad y restricciones.
3. Mantener separados corpus externos, textos originales propios y fixtures sintéticos. No atribuir autoría propia a textos externos ni presentarlos como producción del proyecto.
4. No copiar anotaciones, código, esquemas propietarios ni implementaciones de los productores. Las anotaciones externas solo podrán usarse como datos/etiquetas si su licencia lo permite y se conserva su procedencia.
5. No considerar un corpus automáticamente gold: idioma/variante, calidad, privacidad, duplicados y anotaciones requieren controles independientes; las etiquetas automáticas no se convierten en verdad de referencia.
6. DATA-30 (Área 2) conserva la adquisición primaria, preparación y custodia de los paquetes compartidos. Área 3 puede investigar, seleccionar y utilizar fuentes externas admitidas; solo realiza adquisición directa cuando el contrato/ficha de la fuente y la política aplicable se la asignen expresamente. Si la fuente utiliza el circuito compartido de DATA-30, Área 3 coordina la solicitud y recepción mediante sus contratos y manifiestos, sin duplicar el intake primario ni modificar la carpeta de Área 2. Esta distribución de responsabilidades no restringe la autorización transversal de datos externos ni impide gestionar fuentes independientes expresamente asignadas a Área 3.
7. No afirmar que se ha entrenado un modelo por el mero hecho de consultar o evaluar un corpus. Todo entrenamiento real exige código propio, datos autorizados, protocolo, recursos computacionales, métricas y resultados reproducibles.

La autorización no elimina la obligación de mantener el código, la arquitectura y los algoritmos funcionales propios. El corpus aporta **datos**, no código ni capacidad de ejecución. Esta enmienda prevalece sobre la prohibición anterior de uso de corpus externos únicamente dentro del alcance aquí descrito.


## 12. Reafirmación del propietario — COMPRENSIÓN-30 (2026-12-06)

El propietario reafirmó que Área 3 está autorizada a utilizar corpus y datos textuales externos como datos de desarrollo, entrenamiento de componentes propios, calibración, regresión y evaluación, siempre sujeto a los derechos y términos de cada fuente. La autorización no se limita a consulta técnica/bibliográfica.

El alcance operativo, los controles por fuente, la custodia y la precedencia documental están definidos en [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md). Esta autorización de datos no modifica las prohibiciones de software, código, modelos, pesos, bibliotecas, APIs, servicios ni dependencias funcionales de terceros establecidas en esta política.
