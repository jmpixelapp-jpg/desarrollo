# OWN-02-01 — Auditoría de propiedad, dependencias y recursos de Área 2

**ID:** OWN-02-01  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Fecha de corte:** 2026-11-30  
**Estado:** AUDITORÍA ESTÁTICA PARCIAL COMPLETADA / CIERRE TOTAL PENDIENTE  
**Política:** \`docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md\`

## 1. Alcance de la revisión

La revisión inspeccionó el manifiesto del paquete, el árbol versionado de Área 2, los imports de sus módulos TypeScript, los imports de las pruebas, los patrones de ejecución de procesos/red y las referencias a APIs de Unicode provistas por el runtime.

No se instalaron paquetes, no se descargaron programas ni datasets, no se alteraron dependencias y no se modificaron archivos fuera de \`2/\`.

## 2. Manifiesto e infraestructura

\`2/package.json\` declara:

| Elemento | Declaración | Clasificación |
|---|---|---|
| Node.js | \`>=22.13.0\` | Runtime/plataforma de infraestructura |
| TypeScript | \`^5.9.3\` en \`devDependencies\` | Herramienta de desarrollo y compilación |
| Dependencias de runtime | Ninguna declarada | 0 dependencias directas declaradas |
| Scripts | typecheck/build/test con \`tsc\` y \`node:test\` | Infraestructura de construcción y pruebas |

En el árbol versionado de \`2/\` no se encontró \`package-lock.json\`, \`npm-shrinkwrap.json\` ni otro lockfile. Tampoco existe un workflow propio dentro de \`2/\`; los workflows de raíz pertenecen a la coordinación del repositorio.

**Límite de esta evidencia:** sin lockfile no se puede demostrar el árbol transitivo exacto instalado ni las versiones efectivas de todas las herramientas. Por tanto, la auditoría confirma el manifiesto directo, pero no certifica dependencias transitivas ni el entorno instalado de cada desarrollador.

## 3. Imports y módulos de producto

En el corte previo a esta ampliación se revisaron los 33 módulos TypeScript existentes en \`2/src/\`. Todos sus imports de ejecución apuntan a módulos propios relativos del paquete; los imports de tipo también apuntan a contratos internos. No se encontraron imports de paquetes de terceros.

Tras el observador de superficie y el segmentador de grafemas, Área 2 contiene 36 módulos TypeScript. El módulo de grafemas solo importa tipos internos; el observador importa el segmentador, sin ciclo de runtime.

El árbol de Área 2 contiene 42 archivos de prueba versionados tras añadir el observador, el guard de política propia y el segmentador. Los tests usan \`node:test\`, \`node:assert/strict\`, artefactos \`../dist/\` del propio paquete y un helper local. No se identificaron frameworks de pruebas o paquetes externos. El test propio `own-development-policy.test.mjs` automatiza controles de manifiesto, imports estáticos, `require`, cargas dinámicas habituales, procesos y red.

### 3.1 Carga dinámica y ejecución

- No se encontraron llamadas ejecutables a \`require()\` ni a \`import()\` dinámico.
- Algunas expresiones \`import("...")\` de \`built-in-handlers.ts\` aparecen exclusivamente en anotaciones de tipos TypeScript; no cargan módulos en runtime.
- No se encontraron referencias a \`child_process\`, \`spawn\`, \`execFile\`, \`execSync\` ni ejecución de binarios.
- Las apariciones de \`RegExp.exec()\` son operaciones de expresiones regulares de JavaScript; no son ejecución de procesos.
- No se encontraron llamadas de red \`fetch()\`, WebSocket, XMLHttpRequest ni endpoints de servicios externos en los módulos revisados.

Esta conclusión se limita a la inspección estática de los archivos versionados de Área 2 en el corte indicado. Debe repetirse cuando se añadan módulos o cambien imports, manifiestos y workflows.

## 4. Brecha detectada: Unicode provisto por el runtime

No se encontraron bibliotecas Unicode externas, pero sí hay comportamientos lingüísticos que dependen de APIs nativas del runtime y que todavía no son algoritmos propios:

- \`Intl.Segmenter\` se utiliza para segmentación de grafemas y mapeo de offsets en \`src/entity-mentions.ts\` y \`src/reviewed-descriptive-references.ts\`.
- \`String.prototype.normalize()\` y conversiones de mayúsculas/minúsculas dependientes del entorno aparecen en diez módulos: \`entity-mentions.ts\`, \`implicit-subject-candidates.ts\`, \`literary-narrative-provider.ts\`, \`narrative-action-relation-candidates.ts\`, \`narrative-action-relation-graph.ts\`, \`narrative-action-relation-review.ts\`, \`narrative-graph-envelope.ts\`, \`narrative-object-event-mentions.ts\`, \`pronoun-antecedents.ts\` y \`reviewed-descriptive-references.ts\`.

Estas APIs no son programas ni paquetes de terceros instalados; forman parte de la plataforma JavaScript. Sin embargo, **no cumplen por sí mismas la exigencia más estricta de implementar nuestros propios algoritmos Unicode**. \`Intl.Segmenter\` también introduce una dependencia del comportamiento y de los datos Unicode del runtime. \`toLocaleLowerCase()\` sin locale explícito puede variar según el entorno.

### OWN-02-02 — estado: EN PROGRESO / PARCIAL

Desarrollar internamente, con tablas versionadas y pruebas propias. El primer paso ya se incorporó, con límites deliberadamente explícitos:

1. [~] Segmentación inicial de grafemas propia ya implementada en `src/grapheme-segmentation.ts`: marcas combinantes, CR/LF, Hangul, emoji/ZWJ, pares RI y subconjunto de viramas Indic. Usa rangos parciales; no declara UAX #29 completo.
2. [ ] Normalización reversible o representación interna que nunca destruya el texto fuente ni rompa offsets UTF-16.
3. [ ] Conversión/casado Unicode determinista, con reglas por escritura y sin locale implícito del host.
4. [ ] Corpus gold propio de casos Unicode y comparación de cada salida con offsets exactos.
5. [ ] Migración gradual de los consumidores antiguos; `Intl.Segmenter` sigue en `entity-mentions.ts` y `reviewed-descriptive-references.ts` hasta pruebas de regresión y equivalencia de contratos.

El nuevo segmento de grafemas no llama a `Intl.Segmenter` ni a normalización del host. Hasta cerrar OWN-02-02, los extractores antiguos que sí usan esas APIs siguen parcialmente dependientes del runtime, no totalmente propios.

## 5. Recursos, diccionarios y corpus

En el árbol de Área 2 no se encontraron artefactos independientes de corpus, pesos de modelos o datasets externos incorporados como ficheros. Sin embargo, varios módulos contienen tablas de frases, vocabularios o patrones lingüísticos en el propio código. La auditoría de su autoría, procedencia, cobertura por variante y revisión competente no está completa.

Por ello se distingue:

- **Código funcional externo:** no identificado en la inspección estática realizada.
- **Paquetes de runtime externos declarados:** ninguno en el manifiesto.
- **Herramienta externa de desarrollo declarada:** TypeScript.
- **Datos lingüísticos propios:** existen tablas/patrones internos, pero requieren inventario y procedencia por módulo.
- **Corpus propios revisados/gold:** no acreditados para los 30 idiomas.
- **Recursos de Área 1:** G-DATA-30 sigue en 0/30 según la documentación de coordinación; candidatos localizados no son recursos adquiridos ni aprobados.

No reutilizar un manuscrito del usuario como corpus de entrenamiento o evaluación sin autorización específica.

## 6. Resultado de OWN-02-01

| Control | Resultado | Evidencia / límite |
|---|---|---|
| Manifiesto directo | REVISADO | 0 runtime deps declaradas; TypeScript como devDependency |
| Lockfiles | PARCIAL | Ninguno en \`2/\`; sin lockfile no se prueba árbol transitivo |
| Imports de 36 módulos | REVISADO ESTÁTICAMENTE | Imports relativos internos; no paquetes externos identificados |
| Imports de 42 pruebas | REVISADO ESTÁTICAMENTE | Node built-ins y módulos/helpers propios |
| Procesos externos | NO IDENTIFICADOS | Barrido estático; repetir ante cambios |
| Llamadas de red/servicios | NO IDENTIFICADAS | Barrido estático; repetir ante cambios |
| Carga dinámica de módulos | NO IDENTIFICADA | \`import()\` detectado solo en tipos |
| Recursos/corpus | PARCIAL | Sin datasets externos como archivos; tablas internas pendientes de procedencia |
| Unicode propio | PARCIAL | Segmentador propio de grafemas inicial; `Intl.Segmenter` y `String.normalize` siguen en módulos antiguos y cobertura de rangos incompleta |
| CI reproducible de Área 2 | PENDIENTE | No se ejecutó workflow de paquete sobre el commit de esta ampliación |

**Conclusión:** no se identificó delegación funcional a programas, paquetes, modelos o servicios de terceros en los módulos inspeccionados de Área 2. Esto no equivale a certificación total: la falta de lockfile limita la auditoría transitiva; los recursos embebidos necesitan trazabilidad; y las funciones Unicode siguen dependiendo de APIs nativas del runtime.

**Estado:** \`OWN-02-01 = PARCIALMENTE CERRADA\`. Se cierra la inspección inicial de imports/procesos/red; permanecen abiertos los subcontroles de lockfiles/transitivos, procedencia de tablas lingüísticas y auditoría ejecutada en CI.

## 7. Orden de continuidad

1. Añadir y mantener un control automático propio que detecte imports de paquetes externos, cambios de manifiesto, lockfiles, APIs de red y procesos.
2. Completar inventario de tablas/frases por módulo, indicando autoría, idioma, variante, ejemplos, límites y revisión.
3. Ejecutar OWN-02-02: algoritmos internos de Unicode y segmentación, sin instalar dependencias.
4. Continuar en paralelo con la prioridad P0 de adquisición real desde texto fuente; desarrollar corpus propios revisados y coordinar los recursos de Área 1.
5. Mantener G-DATA-30 y G-EXTRACT-30 cerradas hasta contar con evidencia integral 30/30. No comenzar interpretación.

