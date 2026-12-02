# DATA-80 — Litotes y circunloquio eufemístico

**Lote:** OWN-BASE-LITOTES-EUPHEMISM-60-2026-12-02  
**Cobertura:** 30 idiomas base × 2 fenómenos = 60 registros.  
**Estado:** borradores originales asistidos por IA; revisión pendiente; no integrados.

## Fenómenos incluidos

- **Litotes (30):** atenuación por negación de un contrario o de un absoluto, contextualizada mediante un mapa antiguo que conserva cierta utilidad.
- **Circunloquio eufemístico (30):** referencia indirecta a la muerte del guardián del faro, expresada como ausencia o partida.

## Anotación y validación

Cada fila incluye idioma, escritura, dirección, función pragmática y oración completa. Los spans UTF-16 cubren la oración completa como unidad contextual; la delimitación exacta del segmento figurativo queda pendiente de revisión nativa. El verificador exige 60 registros, 30/30 idiomas, dos clases, IDs y oraciones únicos y metadatos de procedencia/revisión.

La validación automática comprueba consistencia estructural; no demuestra naturalidad, convencionalidad, equivalencia pragmática ni adecuación cultural.

## Procedencia y límites

Textos redactados para Motor Literario directamente en cada idioma objetivo, sin traducción desde una lengua pivote ni copia de datasets externos. Son borradores IA, no corpus humano/empírico ni gold. Requieren revisión nativa/regional, cultural, de derechos y privacidad. Permanecen fuera de manifiestos y paquetes activos; no alteran DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`:

```sh
npm run verify:litotes-euphemism
node --test tests/own-litotes-euphemism-60.test.mjs
```
