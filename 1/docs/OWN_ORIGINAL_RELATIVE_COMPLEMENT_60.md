# OWN-BASE-RELATIVE-COMPLEMENT-60 — 30 idiomas

**Fecha:** 2026-12-01  
**Rama:** `main`  
**Commit del lote:** `f9ae19fa3e0c1c6065b1e01af676180014c48d90`  
**Archivo:** `data/own-language-packs/drafts/own-original-relative-complement-60-v0.1.0.jsonl`

## Contenido incorporado

Se añadieron 60 registros sintácticos nuevos, exactamente dos por idioma base:

- **30 cláusulas relativas:** relación modificativa, cabeza nominal, cláusula relativa y marcador relativo cuando es explícito.
- **30 complementos oracionales:** predicado matriz, cláusula completiva y complementizador explícito, pospuesto, unido o ausente según la construcción de ejemplo.

Los ejemplos se redactaron directamente en cada lengua: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Se conservaron la escritura y la dirección declaradas para cada idioma; árabe, persa, urdu y hebreo están marcados RTL. Los ejemplos de chino, japonés, coreano, tailandés y tamil no presuponen separación por espacios ni un pronombre relativo idéntico al de las lenguas europeas.

## Contrato de cada fila

Cada fila incluye versión, lote, ID, idioma/tag, escritura, dirección, familia `syntax`, tipo de muestra, oración original, relación, spans UTF-16 y anotación candidata. La procedencia declara `assistant-authored-original-draft`, composición directa en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. Los estados nativo, derechos, privacidad, gold y corpus empírico siguen pendientes/no aprobados; `packageIntegration: false`.

Los marcadores nulos expresan construcciones de ejemplo sin nexo explícito, no un marcador inventado. En turco se señala la forma participial/nominalizada que realiza el enlace. En japonés, coreano y tamil se modelan elementos pospuestos o formas adnominales pertinentes al ejemplo. Estas etiquetas son hipótesis de anotación y requieren revisión lingüística competente.

## Verificación reproducida sobre el archivo recuperado desde GitHub `main`

| Comprobación | Resultado |
|---|---:|
| Filas JSONL | 60 |
| IDs únicos | 60 |
| Idiomas base cubiertos | 30/30 |
| Registros por idioma | 2 |
| Cláusulas relativas | 30 |
| Complementos oracionales | 30 |
| Spans recuperan exactamente su texto mediante offsets UTF-16 | 0 errores |
| Tamaño UTF-8 | 83336 bytes |
| SHA-256 | `115c1a18aa320ad6889d64ceb993a62691192adbd947631478b5554de25ad62d` |

El hash se recalculó sobre los bytes UTF-8 del contenido recuperado de `main`; la rutina SHA-256 se contrastó con el vector conocido de `abc`.

## Límites

Es contenido original asistido por IA. **No es corpus humano, corpus empírico, gold, validación nativa ni paquete aprobado.** No se integró en manifiestos. La validación estructural y de offsets no certifica naturalidad, gramática, dialecto ni exhaustividad. No se ejecutaron typecheck, build o CI porque este cambio solo añade datos y documentación; no se modificó código de runtime.
