# OWN-BASE-NEGATION-RECIPROCITY-60 — negación y construcciones recíprocas

**Fecha:** 2026-12-02  
**Batch:** `OWN-BASE-NEGATION-RECIPROCITY-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-negation-reciprocity-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Contenido añadido

Se crearon **60 registros nuevos**, dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Negación oracional | 30 | 30/30 idiomas |
| Acción o relación recíproca | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Las oraciones se compusieron individualmente en la lengua objetivo, sin usar una frase maestra para traducirla en serie. Las estrategias varían entre partículas, auxiliares, morfología verbal, prefijos y construcciones correlativas, posesivas o adverbiales.

## Trazabilidad y anotación

Cada fila incluye idioma y tag base, escritura ISO 15924, dirección, ID único, familia y clase, texto original, autoría asistida y estados separados. Los registros de negación anotan marcador y alcance; los recíprocos anotan participantes, marcador y cláusula del evento. Los offsets usan unidades UTF-16 calculadas sobre la oración literal.

Todos declaran `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false`, `candidate`, revisión nativa/derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

## Verificación reproducible

- Verificador: `scripts/verify-own-negation-reciprocity-60.mjs`
- Pruebas: `tests/own-negation-reciprocity-60.test.mjs`
- Comando: `npm run verify:negation-reciprocity`
- Filas JSONL: 60
- IDs únicos: 60
- Cobertura: 30/30 idiomas
- Tamaño UTF-8: 87315 bytes

El verificador comprueba JSONL, cobertura, dos registros por idioma, unicidad, procedencia, estados, clases de fenómeno y spans UTF-16. Las pruebas incluyen offsets alterados e IDs duplicados.

## Límites

La validación estructural no certifica naturalidad, precisión gramatical ni representatividad. Las construcciones recíprocas con clíticos, posesivos o correlativos requieren especial atención durante la revisión nativa. Las notas analíticas son candidatas, no reglas adjudicadas.

Este lote no es corpus humano o empírico, no es gold, no es un recurso aprobado ni se integra a manifiestos. No incrementa DATA-30 aprobado, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. Revisión competente, derechos y privacidad siguen pendientes.

## Resultado de esta sesión

La prevalidación estructural del lote y de sus spans UTF-16 pasó durante la generación. Las pruebas Node.js, typecheck, build y CI aún deben ejecutarse en GitHub Actions; no se afirma que hayan pasado hasta observar resultados.