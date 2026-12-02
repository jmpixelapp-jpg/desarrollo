# DATA-79 — Reparación conversacional: aclaración y aceptación

**Lote:** OWN-BASE-CLARIFICATION-REPAIR-60-2026-12-02  
**Cobertura:** 30 idiomas base × 2 movimientos conversacionales = 60 registros.  
**Estado:** borradores originales asistidos por IA; no aprobados ni integrados.

## Contenido

- 30 aclaraciones iniciadas por el hablante: corrigen una confusión entre la puerta oriental y el puente del río.
- 30 respuestas del interlocutor que reconocen la aclaración y reformulan el lugar correcto.

Cada fila incluye el texto en lengua objetivo, idioma/script/dirección, función pragmática, span UTF-16 de oración completa y metadatos explícitos de procedencia/revisión. Los offsets se verifican estructuralmente; no prueban naturalidad, adecuación dialectal ni interpretación pragmática.

## Procedencia y límites

Textos redactados para Motor Literario directamente en cada lengua objetivo, sin traducción desde lengua pivote ni copia de datasets externos. Son candidatos IA, no corpus humano/empírico ni gold. Requieren revisión nativa/regional, cultural, de derechos y privacidad. Permanecen fuera de manifiestos y paquetes activos; no incrementan DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`:

```sh
npm run verify:clarification-repair
node --test tests/own-clarification-repair-60.test.mjs
```

El verificador exige 60 filas, dos movimientos por cada idioma, 60 IDs únicos, metadatos de procedencia y spans UTF-16 consistentes.
