# Semillas originales por variante regional — 67 etiquetas (v0.1.0)

**Área:** 1 — Ingesta · **Etapa:** LNG-011B.18 · **Fecha:** 2026-12-01  
**Rama:** `main` · **Política:** PROPIO-01  
**Estado:** borrador original asistido; 67/67 etiquetas regionales adicionales representadas, revisión pendiente.

## Objetivo

Extender la colección base sin asumir que un idioma es uniforme. Se redactó un párrafo original por cada variante regional adicional del catálogo. El lote no reutiliza la frase base como si fuera una variante nueva: cada fila tiene texto propio, etiqueta regional exacta y nota de revisión.

Archivo: `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`.

## Cobertura por grupo

| Grupo lingüístico | Variantes adicionales |
|---|---:|
| Inglés | 4 |
| Chino mandarín | 8 |
| Español | 4 |
| Francés | 3 |
| Alemán | 3 |
| Ruso | 2 |
| Japonés | 1 |
| Portugués | 2 |
| Italiano | 2 |
| Árabe | 4 |
| Coreano | 2 |
| Neerlandés | 2 |
| Hindi | 1 |
| Bengalí | 2 |
| Urdu | 2 |
| Turco | 1 |
| Polaco | 1 |
| Sueco | 2 |
| Persa/Dari | 2 |
| Indonesio | 1 |
| Vietnamita | 1 |
| Griego | 2 |
| Hebreo | 1 |
| Ucraniano | 1 |
| Rumano | 2 |
| Checo | 1 |
| Tailandés | 1 |
| Danés | 1 |
| Noruego (no, nb, nn) | 5 |
| Tamil | 3 |
| **Total** | **67** |

Los 67 tags adicionales se suman a los 30 códigos base del catálogo: el material preliminar toca las 97 etiquetas objetivo. El lote no completa todas las familias requeridas para cada etiqueta.

## Autoría y revisión

Cada fila queda marcada como `assistant-authored-original-draft`, escrita expresamente para Motor Literario y no traducida desde una fuente declarada. El contenido no se copia de corpus externos. Los estados de hablante nativo, uso regional, derechos, privacidad y calidad gold permanecen pendientes. El autor del borrador no se registra como revisor independiente.

En etiquetas especialmente sensibles (árabe dialectal, chino tradicional, coreano del Norte, persa/Dari, inglés, portugués y noruego), el texto es una hipótesis editorial de partida, no una afirmación normativa. Debe revisarse antes de promoverse.

## Lo que acredita y lo que no

Acredita la existencia de un texto original candidato separado por cada una de las 67 variantes adicionales, con identidad, contenido y trazabilidad.

No acredita corrección nativa, norma regional, representatividad, autoría humana independiente, corpus empírico, derechos jurídicos aprobados, anotación gold ni suficiencia para READY_OFFLINE. Una fila por variante tampoco satisface tres documentos, fuentes independientes ni particiones development/validation/test.

## Verificación

- Verificador: `scripts/verify-own-regional-variant-seeds.mjs`
- Pruebas: `tests/own-regional-variant-seeds.test.mjs`
- Comando: `npm --prefix 1 run verify:regional-variant-seeds`
- Comprueba 67 tags esperados, ausencia de duplicados/faltantes, dirección declarada, estado pendiente, JSONL y SHA-256 de los bytes.

La validación estructural detecta omisiones y alteraciones, pero no juzga si el texto es idiomático.

## Estado de la puerta

No se modifica ningún `manifest.json` ni `resources[]`. No aumenta el número de familias declaradas, pares aprobados ni paquetes READY_OFFLINE. G-DATA-30 permanece bloqueada. Próximo trabajo: ampliar cada variante con más materiales originales de diferentes géneros y desarrollar las familias estructuradas pendientes, manteniendo la revisión marcada como pendiente.


## Corrección del verificador — longitud Unicode (2026-12-01)

La primera ejecución CI (workflow 46694666542) mostró que el umbral de longitud usaba `String.length`, que cuenta unidades UTF-16 y rechazaba textos válidos más compactos en escrituras CJK. Se corrigió para contar puntos de código con `[...text].length` y exigir un mínimo de 20 puntos de código. No se alteró el texto de ninguna muestra ni se rebajaron los criterios de idioma/variante, dirección declarada, procedencia o revisión. La prueba negativa de lote incompleto conserva la comprobación del total de 67 filas.

La primera ejecución de CI aprobó typecheck/build y las suites de Áreas 2 e integración (21/21), pero las tres pruebas nuevas de variantes fallaron por este umbral. La nueva ejecución debe confirmar las pruebas corregidas; no se declara aprobada hasta obtener ese resultado.

## Verificación CI — 2026-12-01

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46696533948 (HEAD `f1be208209c51e006d0ac836c23ccc3ec76e5ba0`). Typecheck/build de las tres áreas correctos. Las seis pruebas nuevas de los lotes regionales pasaron (Área 1 casos 811–816); las tres pruebas de la colección base pasaron (808–810). Área 1 total 997/1000 por tres verificaciones CLDR/UCD previas: hashes XML suplementarios CLDR, conteo UCD esperado 28 frente a 29 y SHA-256 placeholder de `auxiliary/LineBreakTest.txt`. Área 2 887/889 (dos fallos de su piloto de corpus asistido); Área 3 1202/1206 (cuatro fallos de readiness/report/locale bajo su carpeta); integración 21/21. Workflow global FAILURE. No se atribuye aprobación lingüística ni legal a estas pruebas. G-DATA-30 permanece bloqueada.
