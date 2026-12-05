# DATA-191 — diagnóstico agregado de residuos CJK/Thai sobre escritos del proyecto

**Área:** DATA-30  
**Script:** `scripts/audit-cjk-residual-patterns.mjs`  
**Fuente:** exclusivamente archivos `data/original-written-*/*.jsonl` del proyecto.  
**No usa:** corpus externo, Tatoeba, Common Voice, UD, Wikisource ni datos de terceros.

## Objetivo

Medir dónde el segmentador primario de chino, japonés y tailandés conserva tramos como `unresolved-script-run`, y comparar sus límites con el canal auxiliar `Intl.Segmenter`. La finalidad es priorizar trabajo de cobertura y revisión, no decidir automáticamente qué secuencias son palabras.

## Métricas

El auditor informa por idioma base y por tag BCP 47:

- documentos y observaciones completas/parciales;
- tramos no resueltos, grafemas y puntos de código;
- recurrencia de formas residuales en documentos distintos, sin publicar las superficies ni sus hashes;
- alineación de inicios/finales de los tramos con límites word-like de ICU;
- cobertura de cada tramo por spans ICU: completo, parcial o sin cobertura;
- discrepancias de offsets entre la superficie y el texto fuente.

La salida agregada contiene solo tags y contadores. El workflow escribe su JSON temporal en el runner y presenta un resumen sin texto, IDs documentales, IDs de fuente ni huellas.

## Interpretación

Un tramo no resuelto no es un error gramatical ni una palabra incorrecta: es una zona que el léxico interno provisional aún no clasifica. Un tramo completamente cubierto por ICU tampoco se convierte en palabra aprobada; ICU depende de la versión del runtime y no sustituye revisión humana nativa.

Las recurrencias entre documentos sirven para priorizar candidatos para una cola de revisión independiente. No deben añadirse al léxico primario automáticamente. Cualquier decisión léxica requiere revisión específica de idioma/variante y una fuente/procedencia legítima para la evidencia, conservando holdout documental.

## Ejecución

```bash
npm run audit:cjk-residual-patterns --prefix 2 -- --no-report
```

El código de salida 2 significa que la auditoría encontró documentos parciales o discrepancias de offsets. El workflow de integración conserva ese resultado como diagnóstico visible, sin convertirlo en un gate DATA-30; los errores de ejecución distintos siguen fallando el job.

**No cambia DATA-30, G-DATA-30 ni G-EXTRACT-30.** La adquisición externa permanece sujeta a la política raíz vigente.