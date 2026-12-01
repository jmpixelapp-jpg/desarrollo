# LNG-011B.23 — Matriz operativa de captación por variante y familia

**Área:** 1 — Ingesta  
**Rama:** main  
**Comando:** `npm --prefix 1 run plan:own-data`  
**Prioridad:** P0 — adquisición antes de interpretación  
**Estado:** generador y pruebas añadidos; ejecución CI pendiente.

## 1. Propósito

El inventario manual de 30 idiomas y 97 variantes debe convertirse en una cola de trabajo que enumere cada combinación requerida de variante BCP 47 × familia de recurso. El generador lee únicamente el registro local y los manifiestos; no consulta red, no descarga recursos, no genera contenido lingüístico, no cambia manifiestos y no altera los contadores de adquisición.

Con el alcance actual, el resultado esperado es 97 × 14 = 1358 pares familia-variante. El número real se calcula siempre desde los manifiestos actuales, no se fija como constante.

## 2. Familias oficiales

La matriz usa directamente `LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES` de `src/language-data-package.ts`:

1. `orthography-unicode`
2. `grapheme-segmentation`
3. `word-segmentation`
4. `sentence-segmentation`
5. `lexicon`
6. `morphology`
7. `syntax`
8. `punctuation-typography`
9. `names-transliteration`
10. `regional-variation`
11. `literary-corpus`
12. `dialogue-corpus`
13. `gold-evaluation`
14. `ocr-reference`

## 3. Estados de la matriz

| Estado | Significado |
|---|---|
| `not-declared` | No hay recurso declarado para ese par. |
| `declared-review-pending-or-invalid` | Hay uno o más recursos declarados, pero al menos uno no tiene revisión aprobada. |
| `declared-review-approved-integrity-unchecked` | Todos los recursos declarados indican revisión aprobada; el generador no comprueba bytes, hash, derechos ni calidad. |

**Ningún estado de esta matriz significa por sí solo que el dato real haya sido adquirido.** La auditoría `audit:own-data` debe verificar los bytes y hashes; los expedientes de derechos, autoría, privacidad y revisión competente deben comprobarse por separado. Los borradores asistidos por IA siguen siendo borradores y no se convierten en corpus empírico.

## 4. Uso

- Ver matriz JSON en stdout: `npm --prefix 1 run plan:own-data`.
- Escribir una copia nueva dentro de `1/`: `npm --prefix 1 run plan:own-data -- --write reports/own-language-intake-plan.json`.

El destino de `--write` debe permanecer dentro de la carpeta `1/` y no puede existir previamente; el comando no sobrescribe archivos. La matriz exportada incluye cada par, los IDs de recursos declarados, estados de revisión y resúmenes por idioma.

## 5. Pruebas

`tests/create-own-language-intake-plan.test.mjs` cubre:
- expansión de 30 paquetes y 14 familias por variante;
- ausencia de falsos claims de adquisición;
- distinción entre revisión pendiente y aprobación declarada;
- rechazo de registros incompletos/duplicados y listas de familias incorrectas.

Estas pruebas son estructurales y no certifican adquisición, exactitud lingüística, derechos ni integridad de archivos. La ejecución real debe quedar demostrada por CI antes de marcar esta entrega como validada.

## 6. Estado de datos

La matriz es una herramienta de planificación. No incorpora corpus ni cambia G-DATA-30. Los paquetes completos acreditados continúan en 0/30 hasta que existan recursos originales, autorizados, íntegros y revisados para todas las familias y variantes exigidas.


## Orden operativo vigente

Esta matriz es una herramienta auxiliar de planificación, no el entregable de cada sesión. Cuando el propietario diga «continúa», crear el siguiente lote de contenido lingüístico en data/own-language-packs/drafts/. No dedicar la sesión a regenerar la matriz ni a escribir otro plan, salvo que un error impida comprobar el lote concreto. Primer lote pendiente: 120 textos nuevos (cuatro por cada uno de los 30 idiomas base); después, variantes regionales y recursos de morfología/sintaxis. La matriz ayuda a escoger tags/familias, no reemplaza los datos.
