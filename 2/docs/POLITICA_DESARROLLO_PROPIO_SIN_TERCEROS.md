# Política rectora de desarrollo propio — sin programas de terceros

**Ámbito:** Motor Literario completo (áreas 1, 2 y 3).  
**Copia operativa:** Área 2 — `2/docs/`.  
**ID:** PROPIO-01 · **Versión:** 1.0.0 · **Prioridad:** obligatoria y transversal.  
**Alineación:** misma regla rectora registrada por Área 3 en `3/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. Cada área mantiene su documentación operativa sin modificar la carpeta propietaria de otra área.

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

Infraestructura conocida de Área 2 en el manifiesto actual:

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

> **Enmienda transversal vigente — 2026-12-06:** las prohibiciones absolutas de las viñetas siguientes son históricas y quedan supersedidas respecto de datos lingüísticos externos por [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md). Las áreas 1, 2 y 3 pueden utilizar corpus externos para desarrollo, procesamiento, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación cuando los derechos/términos de cada fuente/release cubran la operación. Esta enmienda no autoriza software, código, bibliotecas, APIs, servicios, modelos o pesos de terceros, ni convierte datos externos en corpus humano propio o gold.

- Los originales humanos propios, fixtures sintéticos y anotaciones gold del proyecto deben conservar su procedencia real. Los datos externos admitidos se pueden incorporar a flujos de desarrollo dentro de sus derechos, pero deben identificarse como externos y mantenerse separados del inventario de originales propios.
- No incorporar contenido de terceros cuando la licencia, permiso, términos, privacidad o procedencia no cubran el uso concreto. Esta es una restricción por fuente/operación, no una prohibición general de datos externos.
- Cada documento debe declarar `origin: project-created` (DATA-10) o `origin: project-authored` (DATA-11), `rightsHolderReference: project`, `rightsBasis: author-owned`, creador interno, fuente/obra original del proyecto y evidencia de creación. Una cesión o licencia de tercero no convierte el contenido en original humano propio; el uso externo autorizado se registra como externo y no como autoría del proyecto.
- Los diccionarios, corpus, anotaciones y datos lingüísticos externos pueden utilizarse dentro de los derechos y términos verificados; no copiar ni integrar código, reglas ejecutables, software, bibliotecas, modelos, pesos o implementaciones funcionales de terceros.
- Los manuscritos y textos que aporten usuarios para procesarlos como entrada del producto permanecen como datos de usuario aislados; no se incorporan al corpus, fixtures, entrenamiento o evaluación del proyecto sin una autorización específica y compatible con esta política.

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

## 8. Regla de continuidad al abrir cualquier sesión de Área 2

1. Leer `INSTRUCCIONES_IA.md` y esta política antes de tocar código.
2. Leer `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`, `CONTRATO_INTEGRACION.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, la matriz, el backlog, el inventario maestro y la bitácora.
3. Revisar el HEAD de `main` y los cambios recientes; no sobrescribir trabajo concurrente ni editar fuera de `2/`.
4. Consultar el informe `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`; no repetir controles ya ejecutados si no cambió el código. Completar los pendientes: árbol transitivo/lockfile, procedencia de tablas lingüísticas, algoritmos Unicode propios y validación CI. No borrar ni sustituir dependencias sin revisar consumidores y pruebas.
5. Continuar la prioridad P0 de adquisición/preparación propia de DATA-30 y sus flujos externos autorizados, sin asumir la propiedad de la interpretación narrativa. COMPRENSIÓN-30 desarrolla sus capacidades en paralelo; los gates de DATA-30 condicionan la aceptación e integración que dependan de sus paquetes, no el inicio del trabajo independiente de Área 3.
6. Implementar la solución propia dentro de `2/`, añadir pruebas, ejecutar validaciones y documentar resultados exactos.
7. Si una capacidad requiere otra área, documentar el contrato o propuesta dentro de `2/`; no editar archivos ajenos.

## 9. Relación con la prioridad de 30 idiomas

La prioridad RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena dependencias de integración y aceptación, no una secuencia que detenga el desarrollo independiente. DATA-30 adquiere, prepara e ingiere; COMPRENSIÓN-30 desarrolla en paralelo sus capacidades y consume paquetes cuando estén disponibles. G-DATA-30/G-EXTRACT-30 condicionan la aceptación de DATA-30 y las integraciones dependientes. Cada extractor, analizador, recurso funcional y motor será desarrollo propio. No declarar cobertura por aceptar códigos, usar perfiles metadata-only, fixtures sintéticos o servicios externos.

## 10. Estado honesto de cumplimiento de Área 2

Comprobación documental del manifiesto de Área 2 en la revisión actual:

- `2/package.json` declara cero dependencias de runtime y una dependencia de desarrollo directa: TypeScript `^5.9.3`.
- Declara Node.js `>=22.13.0` como entorno.
- No se encontró `2/package-lock.json` ni `2/npm-shrinkwrap.json` en las rutas consultadas. La existencia de otros lockfiles y el árbol transitivo deben verificarse.
- La auditoría completa de imports, cargas dinámicas, ejecución de procesos, workflows, dependencias transitivas y procedencia de todos los recursos aún está pendiente.
- Por tanto, el cumplimiento íntegro de Área 2 **NO está certificado todavía**. La política queda adoptada; la comprobación técnica debe completarse mediante `OWN-02-01`.

**Esta política es una decisión de dirección del proyecto y una regla obligatoria de trabajo. No es una afirmación de que todas las auditorías del repositorio estén terminadas.**


## Enmienda histórica del propietario — originales propios (2026-11-30; alcance aclarado el 2026-12-06)

Esta enmienda conserva su vigencia únicamente para clasificar y aceptar el inventario de originales humanos propios de DATA-10/DATA-11: esos registros deben haber sido creados o encargados específicamente al proyecto y acreditar su autoría y derechos. **No constituye una prohibición general de utilizar datos externos para desarrollo.** La autorización transversal vigente de PROJECT_PERMISSIONS.md y DATA-159 permite usar materiales externos para desarrollo, preparación, procesamiento, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación cuando los derechos y términos de la fuente/release cubran la operación. Los datos externos deben registrarse como externos y no suman a G-DATA-30 como muestras de originales humanos propios.


## 8. Registro histórico — excepción de entrenamiento externo del 2026-12-02 (sustituida en su alcance)

Esta excepción histórica no debe utilizarse como allowlist ni como instrucción de adquisición vigente. La autorización transversal y la política DATA-159 del 2026-12-06 sustituyen su alcance general y exigen admisión por fuente/release, revisión de derechos, privacidad, procedencia y finalidad.

En particular, las referencias antiguas a Tatoeba, CC BY 2.0 FR, FineWeb2 o rutas de workspace no habilitan su adquisición o entrenamiento actual. Para DATA-30, consultar el registro source-specific y DATA-159: Common Voice v27.0 se limita al texto CC0 `sentence` con manifiesto y attestation por locale; Wikisource requiere revisión por obra/jurisdicción y pin exacto; PleIAs full-text y los imports históricos Tatoeba permanecen bloqueados según sus fichas vigentes.

La autorización actual no permite copiar código, añadir dependencias funcionales, usar modelos preentrenados, APIs o servicios externos como implementación. Importadores, entrenadores y código de puntuación deben ser propios. Los datos externos no se convierten en originales humanos propios, QA sintético ni gold.
