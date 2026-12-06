# Política rectora de desarrollo propio — sin programas de terceros

> **ACLARACIÓN DE PRECEDENCIA — 2026-12-06:** esta política regula la propiedad del código, algoritmos y dependencias funcionales. No prohíbe el uso de corpus externos en DATA-30. La prohibición de integrar software, modelos, APIs o servicios de terceros permanece. Para texto/corpus externos prevalecen DATA-159 (autorización del propietario) y PROJECT_PERMISSIONS.md: se permite adquirir y utilizar recursos para desarrollo, pruebas, evaluación y entrenamiento cuando la licencia, los términos, la privacidad, la atribución y los derechos de cada obra/release cubran la operación concreta. No convertir material externo en escrito original del proyecto ni en autoría humana propia. Las enmiendas de 2026-11-30 que prohibían todo contenido externo y la excepción limitada del 2026-12-02 quedan supersedidas por esta aclaración.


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

- **El código, algoritmos, reglas y capacidades funcionales del producto deben ser desarrollo propio.** Los recursos de datos se clasifican por procedencia: originales humanos del proyecto, originales asistidos por IA, corpus externos licenciados/autorizados y fixtures sintéticos. No se mezclan ni se atribuye a una clase la autoría de otra.
- Se permite incorporar corpus externos a DATA-30 para desarrollo, pruebas, evaluación y entrenamiento únicamente tras revisar por separado licencia, términos, privacidad, atribución, jurisdicción y derechos de la obra, edición, traducción, transcripción y base de datos. La autorización de una fuente no se extiende automáticamente a otras versiones ni a otras operaciones.
- Los originales propios deben declarar `origin: project-created` (DATA-10) o `origin: project-authored` (DATA-11), titularidad y evidencia de creación. Los corpus externos deben declarar su origen externo, fuente, versión, licencia, términos y permiso de uso; una licencia de terceros no convierte el contenido en propio.
- No incorporar código, modelos/pesos, reglas ejecutables ni herramientas de terceros como capacidades funcionales. La adquisición de datos lingüísticos externos se rige por el párrafo anterior y DATA-159.
- Los manuscritos y textos que aporten usuarios para procesarlos como entrada del producto permanecen como datos de usuario aislados; no se incorporan al corpus, fixtures, entrenamiento o evaluación del proyecto sin una autorización específica y compatible con esta política.

## 6. Diseño de algoritmos propios

- Preferir algoritmos deterministas, explicables, auditables y ejecutables localmente.
- Especificar entradas, salidas, complejidad, memoria, límites, casos adversos y criterios de abstención antes de implementar.
- Crear perfiles y recursos internos por idioma y variante; no transferir automáticamente reglas entre idiomas.
- En traducción no integrar APIs ni modelos preentrenados ajenos. Desarrollar el motor, recursos, alineación y evaluación propios; documentar costes, datos, hardware y límites reales.
- No llamar «IA propia» a un wrapper que envía texto a un servicio o modelo de terceros.
- No declarar calidad literaria, cobertura ni precisión sin corpus apropiado, métricas y evidencia de evaluación IA conforme a DATA-189; registrar confianza, errores y abstenciones. No se exige revisión lingüística humana.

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
5. Continuar la prioridad P0 de DATA-30: adquirir escritos originales propios y corpus externos autorizados en los 30 idiomas, preservar procedencia/licencia, preparar los datos, evaluar lingüísticamente con DATA-189 y medir brechas. No saltar a interpretación antes de demostrar adquisición en los 30 idiomas.
6. Implementar la solución propia dentro de `2/`, añadir pruebas, ejecutar validaciones y documentar resultados exactos.
7. Si una capacidad requiere otra área, documentar el contrato o propuesta dentro de `2/`; no editar archivos ajenos.

## 9. Relación con la prioridad de 30 idiomas

Esta política no reduce ni cambia el orden aprobado por el propietario: primero obtener y preservar datos reales en los 30 idiomas (G-DATA-30 y G-EXTRACT-30); solo después interpretar correctamente esos datos; finalmente evaluar los 870 pares direccionales de traducción. Cada extractor, analizador, recurso funcional y motor será desarrollo propio. No declarar cobertura por aceptar códigos, usar perfiles metadata-only, fixtures sintéticos o servicios externos.

## 10. Estado honesto de cumplimiento de Área 2

Comprobación documental del manifiesto de Área 2 en la revisión actual:

- `2/package.json` declara cero dependencias de runtime y una dependencia de desarrollo directa: TypeScript `^5.9.3`.
- Declara Node.js `>=22.13.0` como entorno.
- No se encontró `2/package-lock.json` ni `2/npm-shrinkwrap.json` en las rutas consultadas. La existencia de otros lockfiles y el árbol transitivo deben verificarse.
- La auditoría completa de imports, cargas dinámicas, ejecución de procesos, workflows, dependencias transitivas y procedencia de todos los recursos aún está pendiente.
- Por tanto, el cumplimiento íntegro de Área 2 **NO está certificado todavía**. La política queda adoptada; la comprobación técnica debe completarse mediante `OWN-02-01`.

**Esta política es una decisión de dirección del proyecto y una regla obligatoria de trabajo. No es una afirmación de que todas las auditorías del repositorio estén terminadas.**


## Enmienda del propietario — contenido 100 % original (2026-11-30)

**Registro histórico supersedido:** esta enmienda de 2026-11-30 prohibía todo contenido externo. Desde 2026-12-04 prevalece la autorización DATA-159, aclarada el 2026-12-06: los corpus externos pueden adquirirse y utilizarse para DATA-30 bajo revisión específica de derechos, licencia, términos, privacidad y procedencia. La regla de clasificación permanece: los textos externos no se convierten en originales propios ni en autoría humana del proyecto; los textos asistidos por IA tampoco se presentan como humanos.


## 8. Autorización vigente de corpus externos para DATA-30 (DATA-159; aclaración 2026-12-06)

El propietario autorizó la adquisición y el uso de corpus externos en DATA-30 para desarrollo, pruebas, evaluación y entrenamiento, sujeto a revisión específica de derechos y términos por recurso y operación. No permite copiar código ni añadir dependencias funcionales, modelos preentrenados, APIs, servicios externos ni ejecutables. Importadores, preparadores, evaluadores y entrenadores deben ser propios.

Condiciones: expediente por obra/release/fuente y operación; licencia, términos, titularidad, privacidad, atribución y jurisdicción verificadas; rechazar derechos ausentes/desconocidos/restrictivos; respetar retención y redistribución; almacenamiento privado cuando corresponda; separación de originales propios, originales asistidos por IA, corpus externos y fixtures; cobertura por idioma/tag medida desde registros reales; no inferir tags regionales sin evidencia DATA-189.

Los límites de Common Voice, FineWeb2 y cualquier otra fuente deben decidirse por release y artefacto exactos; no inferir que una licencia de texto cubre audio, identificadores, demografía, perfiles o bases de datos. No intentar identificar personas.

Esta autorización permite el uso de corpus externos dentro del alcance documentado para cada fuente y operación; no cambia la titularidad del código ni convierte el texto externo en contenido original del proyecto.
