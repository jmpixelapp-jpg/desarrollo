# OWN-BASE-AGREEMENT-ORDER-60 — concordancia y orden de constituyentes

**Fecha:** 2026-12-01  
**Rama:** `main`  
**Commit del lote:** `464d2a8de6e38941ea40bdceaba9389db27d3efb`  
**Archivo:** `data/own-language-packs/drafts/own-original-agreement-order-60-v0.1.0.jsonl`

## Contenido añadido

60 registros sintáctico-morfológicos redactados directamente en los 30 idiomas base: exactamente dos por idioma.

1. **30 patrones de concordancia o invariancia:** anotan el controlador nominal, el predicado finito, las formas objetivo que muestran rasgos compartidos y los rasgos candidatos. Cuando la construcción no obliga a marcar persona/número en el verbo o mantiene formas invariantes, se registra expresamente esa estrategia en vez de inventar concordancia. También se señalan casos parciales, como adjetivos con forma plural y verbos sin flexión personal.
2. **30 patrones de orden de constituyentes:** anotan sujeto, predicado, objeto y, cuando aparece, adjunto; el campo `linearOrder` identifica el orden superficial observado en la oración. Incluye muestras SVO, SOV, VSO y V2 con verbo finito en segunda posición.

Cobertura de idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Se preservan escrituras y direcciones; árabe, persa, urdu y hebreo tienen `rtl`.

## Distribución de los patrones de concordancia

| Estado de anotación | Registros | Alcance |
|---|---:|---|
| `overt` | 19 | Marcas visibles de concordancia nominal y/o verbal en el ejemplo |
| `partial` | 4 | Algún rasgo nominal marcado con predicado verbal no flexionado por persona/número, o concordancia parcial |
| `invariant` | 7 | Ejemplo donde no se marca obligatoriamente concordancia flexiva de persona/número |

Estas cifras describen las muestras elegidas, no el inventario completo de cada lengua. Los rasgos y las segmentaciones son candidatos sujetos a revisión lingüística competente.

## Contrato y procedencia

Cada registro incluye versión, lote, ID único, código/tag, escritura, dirección, familia, clase, oración, spans UTF-16 y estado candidato. La procedencia se etiqueta como `assistant-authored-original-draft`, escrita directamente en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. La revisión nativa, los derechos y la privacidad permanecen pendientes; no es gold ni corpus empírico; `packageIntegration: false`.

El patrón de orden describe únicamente el orden de la oración de muestra. No afirma que el idioma tenga un único orden posible, ni representa por sí solo toda su sintaxis. Las notas identifican explícitamente los puntos que necesitan revisión, en especial concordancia honorífica, vocalización y categorías de género/clase.

## Verificación reproducida sobre el archivo recuperado desde GitHub `main`

| Comprobación | Resultado |
|---|---:|
| Filas JSONL | 60 |
| IDs únicos | 60 |
| Idiomas cubiertos | 30/30 |
| Registros por idioma | 2 |
| Patrones de concordancia/invariancia | 30 |
| Patrones de orden | 30 |
| Estados `overt / partial / invariant` | 19 / 4 / 7 |
| Spans UTF-16 y secuencia lineal | 0 errores |
| Tamaño UTF-8 | 80,936 bytes |
| SHA-256 | `b883c3203653515ed40d91839fc17d6e9269e2018c866661a3aaf4189c8a2cc6` |

La secuencia `linearOrder` se comparó con el orden real de inicio de los spans de sujeto, predicado, objeto y adjunto recuperados del texto. El cálculo SHA-256 se verificó también con el vector de prueba conocido `abc`.

## Límites

Contenido original asistido por IA; no equivale a corpus humano/empírico, gold, traducción profesional ni validación por hablantes nativos. No se registró en manifiestos ni se integró al runtime. No se ejecutaron typecheck, build o CI porque esta entrega añade datos y documentación, no código de runtime.
