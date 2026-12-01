# DATA-08 — Observación propia de límites de cita 0.1.0

**ID:** `2-DATA-08-QUOTE-BOUNDARIES-30-001`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición de datos antes de interpretación  
**Código:** `src/source-quote-observations.ts`  
**API:** `observeNarrativeQuoteBoundaries(snapshot, options?)`  
**Pruebas:** `tests/source-quote-observations.test.mjs`  
**Versión del paquete:** 0.12.33 (el campo agregado se expone también en el observador 0.3.0 / paquete 0.12.34)

## 1. Objetivo

Recuperar del snapshot del documento los delimitadores tipográficos de cita y los tramos literales comprendidos entre ellos. La salida conserva el fragmento original, los offsets UTF-16, la revisión documental, el estilo de delimitador, el anidamiento y las incidencias observables.

Este productor pertenece a DATA-08. **No decide** si el tramo es diálogo, pensamiento, cita editorial, título, lema o texto citado; no atribuye hablantes, destinatarios ni turnos; tampoco interpreta verbos de habla. Una cita encontrada es una señal estructural candidata, no un acto de habla confirmado.

## 2. Delimitadores implementados en el prototipo

El algoritmo propio reconoce un subconjunto explícito:

| Estilo | Forma de apertura/cierre | Alcance de esta versión |
|---|---|---|
| Comillas dobles ASCII | `"` | Simétricas |
| Comillas dobles de ancho completo | `＂` | Simétricas |
| Comillas curvas dobles | `“ … ”` | Pareja asimétrica |
| Comillas bajas/altas | `„ … “` o `„ … ”` | Pareja asimétrica |
| Comillas curvas simples | `‘ … ’` | Cierre condicionado por el contexto; heurística conservadora para apóstrofos |
| Guillemets | `« … »` | Pareja asimétrica |
| Guillemets simples | `‹ … ›` | Pareja asimétrica |
| Esquinas japonesas | `「 … 」` | Pareja asimétrica |
| Esquinas blancas japonesas | `『 … 』` | Pareja asimétrica |
| Comillas dobles tipo prime | `〝 … 〞` | Pareja asimétrica |
| Guillemets invertidos | `» … «` | Regla inicial asociada al código declarado `da`; no se extrapola a otras variantes |

El catálogo es deliberadamente parcial. Que el código de idioma sea uno de los 30 admitidos no significa que la convención tipográfica de ese idioma o de todas sus variantes esté cubierta. El productor recibe el idioma declarado por el snapshot; no detecta idioma, locale, variante, escritura ni dirección.

## 3. Datos emitidos

- `quotedSpans`: tramos completos con `start/end` inclusivos/exclusivos, `contentStart/contentEnd`, `surface`, `content`, delimitadores, ID reproducible dentro de la ejecución y profundidad de anidamiento.
- `openCandidates`: aperturas que llegan al final del texto o al límite del presupuesto sin cierre; nunca se presentan como cita completa.
- `delimiters`: aperturas, cierres emparejados y cierres huérfanos con su span, estilo, profundidad y vínculo al ID de pareja cuando existe.
- `unmatchedClosingCount`, `maximumNestingDepth`, estado de ejecución, unidades procesadas y `unprocessedRange`.
- Procedencia mínima: `projectId`, `documentId`, `revision` e idioma declarado.

Cada span cumple la relación `surface === snapshot.text.slice(start, end)`; el contenido se comprueba contra `contentStart/contentEnd`. Los offsets se expresan en unidades UTF-16 del snapshot original. No se normaliza ni se reescribe el texto.

## 4. Algoritmo y límites de recursos

Se recorre el texto por puntos de código con una pila propia de aperturas. Las parejas asimétricas se cierran solo cuando el delimitador coincide con la apertura superior. Las comillas simétricas alternan apertura/cierre cuando corresponden al marco superior. Se conservan cierres sin pareja y aperturas no cerradas como estados distintos.

Los presupuestos configurables son:
- hasta 2.000.000 de unidades UTF-16 de texto;
- hasta 500.000 puntos de código;
- hasta 250.000 marcas de cita, con valor por defecto de 100.000.

Cuando un presupuesto se agota, la ejecución queda `partial`, el siguiente carácter no procesado no se consume y se informa el rango restante. El límite de texto evita partir un par sustituto. Las aperturas que quedan activas se marcan `open-at-budget` si hubo truncamiento y `unclosed-at-end` si el texto terminó realmente.

La heurística de apóstrofo es aproximada: la comilla curva simple interna entre escalares considerados alfanuméricos se ignora; un cierre simple curvo aislado se omite como ambiguo. Esto reduce ciertos falsos positivos, pero también puede omitir citas reales. La puntuación y la tipografía editorial pueden requerir reglas adicionales por idioma y variante.

## 5. Pruebas incorporadas

Diez grupos automatizados cubren:
1. una muestra sintética para cada uno de los 30 códigos declarados y la reconstrucción literal del span;
2. anidamiento y profundidad;
3. comillas simétricas y múltiples tramos;
4. cierres huérfanos y aperturas no cerradas;
5. apóstrofos curvos internos;
6. límite de cantidad de marcas;
7. límites por puntos de código y UTF-16;
8. offsets después de un carácter suplementario;
9. texto vacío/sin delimitadores;
10. idioma no admitido, getter hostil y presupuesto inválido.

**Estas pruebas son fixtures sintéticas del contrato. No son corpus gold, no evalúan precisión/recall y no demuestran obtención correcta en los 30 idiomas.** Las muestras por código ejercitan el algoritmo y la preservación literal; no prueban que cada ejemplo sea la convención editorial habitual de la variante correspondiente.

## 6. Trabajo pendiente para adquirir datos reales

- Crear corpus originales del proyecto para cada idioma y variante objetivo, con permiso, autoría, contexto, versión y particiones sin fuga.
- Anotar manualmente los límites de cita, citas anidadas, comillas internas, apóstrofos, cierres huérfanos, aperturas incompletas, títulos, citas editoriales y texto mixto.
- Revisar las anotaciones con competencia lingüística por idioma/variante y resolver desacuerdos documentadamente.
- Medir precisión, recall, F1 cuando corresponda, exactitud de offsets, falsos positivos/negativos y tasa de abstención por idioma, variante y estilo.
- Ampliar tablas propias solo a partir de evidencia revisada; no incorporar paquetes, parsers, servicios ni corpus ajenos como motor funcional.
- Integrar señales de verbos de habla y turnos visibles en productores separados, conservando candidatos y evidencia; no atribuir hablantes implícitos.

## 7. Estado de aceptación

**Estado:** prototipo técnico parcial 0.1.0; sin validación lingüística.  
**G-DATA-30:** 0/30 paquetes de recursos completos acreditados en el registro consultado.  
**G-EXTRACT-30:** 0/30 idiomas con adquisición integral validada.  
**DATA-08:** no validado 30/30.  
**Fase 2 de interpretación:** BLOQUEADA.

Ni este módulo ni sus fixtures modifican las puertas globales. La aceptación requiere corpus propios revisados, métricas por idioma/variante/familia y CI reproducible en el mismo snapshot.
