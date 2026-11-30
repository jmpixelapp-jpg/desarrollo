# Perfil de escrituras desde el documento canónico

**Capacidad:** LNG-008  
**Módulo:** \`src/canonical-document-script-profile.ts\`  
**API pública:** \`profileCanonicalDocumentScripts\`  
**Estado:** VALIDADA como perfil técnico de escritura por documento canónico en CI integrada #46497860157; detección de idioma y corpus multilingüe siguen pendientes.

## 1. Propósito

Llevar LNG-007 desde una función que recibe un bloque a una operación que consume directamente un \`CanonicalTextDocumentModel\`. La operación perfila cada unidad terminal en el orden de lectura canónico y produce un resumen del documento con procedencia por nodo.

La salida describe **escrituras observadas**, no idiomas. El campo de idioma del documento y de cada bloque se mantiene en \`und\`; esta operación no detecta idioma, variante, dialecto ni región.

## 2. Unidades que se examinan

El módulo recorre \`structure.readingOrder\`:
- perfila encabezados, párrafos, citas, código, tablas, bloques y nodos terminales disponibles;
- excluye los nodos \`separator\` porque solo representan espacios o separadores editoriales;
- si una lista tiene ítems hijos, perfila cada \`list-item\` terminal una vez y no vuelve a contar el contenedor \`list\`;
- usa el \`nodeId\`, el tipo del nodo y su rango \`[startUtf16,endUtf16)\` en el texto fuente canónico.

No crea límites lingüísticos nuevos ni reconstruye texto. El bloque se obtiene exactamente con \`model.text.slice(startUtf16,endUtf16)\`. Cada perfil incluye proyecto, documento, revisión, ID del nodo, offsets absolutos y longitud UTF-16.

## 3. Validación de entrada

Antes de procesar, valida:
- versión de modelo y contrato;
- identidad y revisión, formato TXT/Markdown y longitud UTF-16 de la fuente;
- UTF-16 bien formado;
- raíz canónica y cobertura de su rango;
- IDs únicos, rangos dentro de fuente y extractos literales;
- jerarquía padre/hijo, continuidad del orden interno y conectividad desde la raíz;
- orden de lectura sin IDs repetidos, nodos terminales únicamente, secuencia y ausencia de solapamientos;
- presencia de cada nodo terminal en el orden de lectura y ausencia de contenedores con hijos en esa lista.

Una discrepancia estructural rechaza la operación completa. No se inventa una salida parcial basada en un modelo corrupto.

## 4. Presupuestos

| Límite | Valor |
|---|---:|
| Texto de documento que se acepta para perfilar | 64 Mi unidades UTF-16 (límite del modelo canónico) |
| Bloques por operación | 25.000 predeterminados; 100.000 máximo configurable |
| Texto total por operación | 16 Mi unidades UTF-16 |
| Texto por bloque | 256 Ki unidades UTF-16 (LNG-007) |
| Detalles de omisión conservados | 1.000; el contador adicional se mantiene por separado |
| Nodos del modelo | 1.000.000 |

Los límites configurables solo pueden reducirse o mantenerse dentro de los máximos del módulo. Un bloque que supera el límite individual se omite completo; nunca se corta para simular un análisis del bloque entero.

## 5. Estados y omisiones

La operación devuelve:
- \`complete\`: el modelo canónico es completo, la reconstrucción estructural es exacta y todos los bloques terminales fueron perfilados;
- \`partial\`: el modelo fuente es parcial, existen unidades estructurales no cubiertas o uno o más bloques no pudieron perfilarse.

Razones de omisión:
- \`block-exceeds-profile-limit\`;
- \`document-text-budget-exceeded\`;
- \`block-budget-exceeded\`;
- \`profile-unavailable\`.

\`writingSystem.coverageComplete\` distingue conteos completos de conteos parciales. Los estados \`not-profiled\` y \`coverage-incomplete\` evitan reportar falsamente que no hay letras cuando ningún bloque o no todos los bloques se pudieron examinar. Los conteos agregados indican observaciones hechas; la cobertura debe consultarse antes de interpretarlos como perfil integral.

## 6. Resumen del documento

El resumen agrega por separado:
- cantidad de letras por script;
- letras de scripts no soportados;
- total de letras y puntos de código;
- bloques con o sin letras;
- conteos de letras fuertes LTR/RTL y primera dirección fuerte;
- bloques con dirección parcialmente determinada o no clasificada;
- bloques perfilados, bloques omitidos, texto procesado y texto omitido;
- cobertura estructural del modelo y advertencias.

La dirección agregada es una observación sobre las unidades perfiladas, no una instrucción de renderizado. No implementa el algoritmo Unicode Bidirectional Algorithm completo, no resuelve runs visuales ni escritura vertical.

## 7. Pruebas

\`tests/canonical-document-script-profile.test.mjs\` contiene 25 escenarios:
- flujo completo segmentador → modelo canónico → perfil agregado;
- encabezados, párrafos y listas expandidas en ítems;
- mezcla de escrituras entre bloques y salida lingüística \`und\`;
- escrituras no clasificadas y bloques sin letras;
- offsets UTF-16 con emoji y marcas combinantes;
- modelo parcial y documento solo con separadores;
- presupuesto de bloques, presupuesto total y bloque individual excesivo;
- extracción literal, orden de lectura, raíz, esquema, identidad y nodos largos;
- límites inválidos, determinismo, inmutabilidad y aislamiento por revisión.

**Ejecución:** 25/25 escenarios aprobados en CI integrada #46497860157, dentro de Área 1 611/611. Type-check/build 1/2/3 y las suites completas 1/2/3 también aprobaron en el mismo snapshot.

## 8. Límites y siguiente integración

- El modelo canónico actual de esta API cubre TXT/Markdown; EPUB, DOCX y PDF todavía necesitan adaptadores hacia el mismo modelo o un adaptador de bloques equivalente validado.
- No hay detección de idioma/variante: LANG-02 sigue pendiente.
- No se ha validado cobertura lingüística por corpus de los 30 idiomas.
- La heurística de dirección hereda los límites de LNG-007 y no reemplaza un motor bidi de presentación.
- La operación no persiste perfiles; entrega un resultado serializable asociado a una revisión. El anfitrión decide caché, invalidación y sincronización.
- El próximo paso es incorporar perfiles por bloque a los adaptadores de EPUB/DOCX/PDF/OCR mediante contratos equivalentes, preservando página, coordenadas y origen, y después desarrollar detección de idioma independiente con abstención.


## 9. Endurecimiento de integridad de cobertura

Se añadieron comprobaciones para no confiar únicamente en las métricas declaradas por el modelo:
- La suma de rangos de hijos de la raíz se recalcula y se compara con `coveredUnitsUtf16`, `uncoveredUnitsUtf16` y `reconstructionExact`.
- Los hijos terminales de cada contenedor deben cubrir de forma contigua el rango fuente del contenedor. En el modelo actual se aplica a las listas.
- El orden preorden de los nodos debe coincidir con su posición en el array canónico.
- No se aceptan nodos estructurales no raíz de longitud cero.

Se agregaron pruebas de regresión para métricas de integridad que ocultan texto, ítems de lista con huecos, orden preorden alterado, raíz desplazada y consumo correcto del presupuesto cuando un bloque individual supera su límite. La suite de LNG-008 suma 25 escenarios y todos se ejecutaron/aprobaron en CI #46497860157.


## 10. Validación CI — LNG-008

CI [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot a0b599141c5cabd15c2db1b3c17ce29f6009280c, terminó SUCCESS. Type-check/build 1/2/3 aprobados; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración real 21/21. Los 25 nombres de escenario de esta suite aparecen en los logs del run, todos aprobados.

**Cierre:** LNG-008 VALIDADA como perfil de escrituras por nodo terminal del documento canónico, integridad de cobertura, offsets/procedencia, parcialidad y límites. No valida detección de idioma, variante, dialecto, ni cobertura de corpus de los 30 idiomas.
