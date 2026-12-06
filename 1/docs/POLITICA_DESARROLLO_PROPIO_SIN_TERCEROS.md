# Política rectora de desarrollo propio — sin programas de terceros

**Ámbito:** Motor Literario completo (áreas 1, 2 y 3).  
**Copia operativa:** Área 1 — `1/docs/`.  
**ID:** PROPIO-01 · **Versión:** 1.0.0 · **Prioridad:** obligatoria y transversal.  
**Alineación:** misma regla rectora registrada por Área 2 en `2/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` y Área 3 en `3/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. Cada área mantiene su documentación operativa sin modificar la carpeta propietaria de otra área.

## 1. Regla no negociable del propietario

**Todo el Motor Literario es desarrollo propio, desde cero y con trabajo de nuestro equipo. Nosotros diseñamos, especificamos, implementamos, probamos, documentamos y mantenemos sus capacidades.**

No resolver funciones del producto instalando, integrando, envolviendo, llamando o delegando trabajo a programas de terceros. No se permite adoptar como solución funcional bibliotecas, frameworks, SDK, paquetes, motores, servicios, APIs, plataformas de IA, modelos preentrenados, correctores, traductores, OCR, parsers, segmentadores, detectores lingüísticos, bases de conocimiento ni herramientas de análisis creadas por terceros.

Queda prohibido:

- Añadir una dependencia de terceros para implementar una capacidad del producto.
- Delegar una operación a un ejecutable, servicio web, API, plataforma o modelo externo.
- Copiar, adaptar o incorporar código ajeno sin autorización expresa del propietario y revisión de procedencia/licencia.
- Ocultar una dependencia tras un adaptador propio, un proceso local o una interfaz intercambiable.
- Declarar propio un módulo cuyo comportamiento esencial lo realiza software o un modelo ajeno.
- Utilizar un producto externo como solución provisional y dejarlo como dependencia implícita.
- Descargar o ejecutar binarios externos como parte de la instalación, compilación, pruebas o runtime del producto.

La regla se aplica a las tres áreas, al anfitrión y a todas las capacidades futuras: ingesta, OCR, Unicode, detección de idioma, lingüística, inteligencia narrativa, análisis literario, traducción, generación, persistencia, búsqueda, evaluación e interfaz.

## 2. Qué debemos construir nosotros

Se desarrollarán dentro del proyecto, con especificaciones, código, recursos y pruebas propios:

- Lectura, decodificación, formatos, estructura documental, OCR si se incorpora, segmentación y mapas de offsets.
- Detección de idioma, variante, escritura y dirección.
- Unicode, grafemas, normalización reversible y reglas tipográficas.
- Tokenización, léxico, morfología, sintaxis, semántica, correferencia y análisis narrativo.
- Gramática, ortografía, estilo, continuidad, trama, causalidad y evaluación.
- Motores de traducción, generación, alineación y control de calidad.
- Modelos de datos, persistencia, indexación, búsqueda, caché y orquestación.
- Herramientas internas de diagnóstico, pruebas, corpus propios de validación y documentación.

Cada componente tendrá responsable/área propietaria, especificación, diseño, implementación original, pruebas, límites, historial y evidencia de validación. Un adaptador propio no convierte en propio un motor externo al que delega el trabajo.

## 3. Herramientas de construcción e infraestructura

No confundir las herramientas generales necesarias para desarrollar, compilar, versionar y ejecutar el código con las capacidades funcionales del producto. **Ningún programa externo debe aportar capacidades al Motor Literario final.**

Infraestructura conocida de Área 1 en el manifiesto actual:

- Node.js `>=22.13.0`: entorno de ejecución/plataforma.
- TypeScript `^5.9.3`: dependencia de desarrollo para typecheck/build; no es una capacidad de dominio ni una dependencia de runtime.
- Git, GitHub y GitHub Actions: herramientas de versionado, alojamiento y CI; no son motores funcionales del producto.

Estas herramientas son excepciones de infraestructura explícitas y visibles, no permiso para sumar dependencias. Si el propietario exige que también el sistema operativo, runtime, compilador, control de versiones y CI sean íntegramente propios, deberá abrirse un proyecto técnico separado para construir o sustituir esa infraestructura. No afirmar que esa infraestructura ya es propia.

## 4. Política de dependencias

- Dependencias de runtime del producto: **cero dependencias de terceros**.
- Paquetes de dominio, bibliotecas funcionales, frameworks, SDK, motores, modelos preentrenados y servicios externos: **prohibidos**.
- No instalar paquetes por conveniencia. La capacidad se implementa en el área propietaria con código propio y pruebas.
- No añadir herramientas externas de desarrollo sin autorización explícita del propietario y justificación documentada.
- Antes de modificar package.json, cualquier lockfile, workflow o configuración, inspeccionar el árbol de dependencias y explicar qué ejecuta cada elemento.
- La existencia de una herramienta en el entorno de desarrollo no autoriza a integrarla ni distribuirla como parte del producto.

## 5. Datos, corpus y propiedad intelectual

- Priorizar corpus, fixtures, anotaciones gold, léxicos y recursos lingüísticos creados o curados por el propio proyecto.
- No incorporar diccionarios, modelos, pesos, reglas ejecutables ni bases de conocimiento de terceros como implementación funcional del producto.
- Los textos y corpus externos pueden utilizarse para desarrollo, procesamiento, entrenamiento/calibración, pruebas, regresión y evaluación de componentes propios conforme a la autorización transversal de `../../PROJECT_PERMISSIONS.md` y siempre que los derechos/términos de cada fuente/release cubran el uso concreto.
- Mantener los datos externos separados del código y de los recursos funcionales del runtime; su uso como dato no autoriza a incorporar la implementación, software, modelos o pesos de terceros.
- La consulta de documentación como referencia, por sí sola, no concede derechos de reutilización; la autorización de datos externos proviene de `PROJECT_PERMISSIONS.md` y de las licencias/permisos aplicables.
- Un manuscrito del usuario no se convierte en corpus de entrenamiento o evaluación por el mero hecho de ser procesado. Hace falta autorización expresa y específica.

## 6. Diseño de algoritmos propios

- Preferir algoritmos deterministas, explicables, auditables y ejecutables localmente.
- Especificar entradas, salidas, complejidad, memoria, límites, casos adversos y criterios de abstención antes de implementar.
- Crear perfiles y recursos internos por idioma y variante; no transferir automáticamente reglas entre idiomas.
- En traducción no integrar APIs ni modelos preentrenados ajenos. Desarrollar el motor, recursos, alineación y evaluación propios; documentar costes, datos, hardware y límites reales.
- No llamar «IA propia» a un wrapper que envía texto a un servicio o modelo de terceros.
- No declarar calidad literaria, cobertura ni precisión sin corpus apropiado, métricas y revisión competente.

## 7. Revisión obligatoria de cada contribución

Antes de aceptar código o recursos, documentar:

1. Quién creó el código, algoritmo y recurso.
2. Qué dependencias directas y transitivas existen.
3. Si se ejecuta algún programa, servicio, API o modelo externo.
4. Qué parte exacta del comportamiento se realiza con código propio.
5. Qué origen, permiso y licencia tienen los datos de prueba.
6. Si el comportamiento se ejecuta localmente y puede reproducirse.
7. Qué pruebas demuestran que funciona sin software funcional ni servicios de terceros.

Si una respuesta no se conoce, el componente queda **PENDIENTE DE AUDITORÍA** y no se declara propio ni validado.

## 8. Regla de continuidad al abrir cualquier sesión de Área 1

1. Leer `INSTRUCCIONES_IA.md`, `GUIA_MAESTRA_DOCUMENTACION.md` y esta política antes de tocar código.
2. Leer `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`, `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`, `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`, `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`, `CONTRATO_INTEGRACION.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`.
3. Revisar el HEAD de `main` y los cambios recientes; no sobrescribir trabajo concurrente ni editar fuera de `2/`.
4. Ejecutar primero la auditoría de cumplimiento `OWN-01-01` de manifiestos, lockfiles, imports, carga dinámica, procesos externos, workflows y recursos. No borrar ni sustituir dependencias sin revisar consumidores y pruebas.
5. Continuar en paralelo la prioridad de recursos propios y el uso de corpus externos autorizados para desarrollar componentes propios. Los permisos generales de datos externos no eliminan la allowlist específica que rige los pipelines de entrenamiento estadístico/neural de RUNTIME-30. No integrar software ni modelos de terceros.
6. Implementar la solución propia dentro de `2/`, añadir pruebas, ejecutar validaciones y documentar resultados exactos.
7. Si una capacidad requiere otra área, documentar el contrato o propuesta dentro de `2/`; no editar archivos ajenos.

## 9. Relación con la prioridad de 30 idiomas

Esta política exige desarrollo propio y no establece una secuencia que detenga otras áreas: RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan en paralelo. G-DATA-30 y G-EXTRACT-30 condicionan la aceptación de sus capacidades y las integraciones dependientes; no bloquean el trabajo independiente. Cada extractor, analizador, recurso funcional y motor será desarrollo propio. No declarar cobertura por aceptar códigos, usar perfiles metadata-only, fixtures sintéticos o servicios externos.

## 10. Estado honesto de cumplimiento de Área 1

Comprobación documental del manifiesto de Área 1 en la revisión actual:

- `1/package.json` declara cero dependencias de runtime y una dependencia de desarrollo directa: TypeScript `^5.9.3`.
- Declara Node.js `>=22.13.0` como entorno.
- No se encontró `1/package-lock.json` ni `1/npm-shrinkwrap.json` en el listado de la carpeta 1 consultado. La existencia de otros lockfiles y el árbol transitivo deben verificarse.
- La auditoría completa de imports, cargas dinámicas, ejecución de procesos, workflows, dependencias transitivas y procedencia de todos los recursos aún está pendiente.
- Por tanto, el cumplimiento íntegro de Área 1 **NO está certificado todavía**. La política queda adoptada; la comprobación técnica debe completarse mediante `OWN-01-01`.

**Esta política es una decisión de dirección del proyecto y una regla obligatoria de trabajo. No es una afirmación de que todas las auditorías del repositorio estén terminadas.**

## 11. Adenda autorizada — corpus externos únicamente para entrenamiento (2026-12-02)

El propietario ha concedido autorización expresa para utilizar corpus lingüísticos externos como datos de entrenamiento del modelo multilingüe de 30 idiomas. Esta adenda prevalece únicamente sobre las frases de esta política que prohibían la incorporación de corpus externos para ese fin.

El alcance se limita a datos textuales o de voz cuya licencia concreta permita el uso y entrenamiento previsto, con registro de procedencia, licencia, atribución, versión, fecha de adquisición y hash. Para el primer importador de Área 1 se admiten exclusivamente Tatoeba CC0 1.0 y CC BY 2.0 FR, con exclusión de registros PROBLEM, no aprobados, huérfanos o sin titular identificado. El audio no queda autorizado por esta adenda: necesita revisión de licencia por grabación.

Esta excepción **no** autoriza código ajeno, bibliotecas, frameworks, dependencias funcionales, modelos o pesos preentrenados, APIs de inferencia ni servicios externos como componentes del producto. La API oficial de la fuente solo se usa durante el proceso de adquisición de datos, no en el runtime del Motor Literario. El importador se implementa con código propio y herramientas nativas de Node.

Los datos externos se almacenan separados de los recursos propios y fuera de los commits públicos. No se cuentan como producción original, corpus propio, datos humanos revisados ni gold; tampoco cierran por sí solos DATA-30, RUNTIME-30 o COMPRENSIÓN-30. No se mezclan los datos de entrenamiento con validation/test.

La adenda aplica al flujo de adquisición y entrenamiento autorizado de Área 1. No modifica por sí sola los contratos ni las políticas propietarias de las áreas 2 y 3. Cualquier transferencia de estos datos a otras áreas deberá conservar exactamente su procedencia y licencia, respetar sus contratos y mantener la distinción entre datos externos y desarrollo propio.
