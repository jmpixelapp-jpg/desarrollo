# OWN-BASE-LEXICAL-ANTONYMY-CONVERSE-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-lexical-antonymy-converse-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

La tanda añade 60 oraciones originales, dos por cada idioma base:

- **30 pares de antonimia gradual:** adjetivos para extremos opuestos de una escala de temperatura (caliente/frío o equivalentes idiomáticos). La oposición es gradual y no una contradicción lógica absoluta.
- **30 pares de relaciones conversas:** dos predicados/construcciones que describen el mismo préstamo desde las perspectivas de quien entrega el objeto y quien lo recibe. Se anotan las construcciones completas cuando la dirección se codifica mediante caso, partículas o marcos verbales, y no solo mediante una raíz léxica.

Idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada fila incluye ID único, idioma/tag base, escritura ISO 15924, dirección, familia, clase de relación, conceptos, dos expresiones objetivo, spans UTF-16, oración, interpretación candidata y procedencia.

- 60 filas JSONL; cobertura 30/30; dos filas por idioma.
- 30 casos de antonimia gradual y 30 de relación conversa.
- 60 IDs y oraciones únicas.
- Spans de oración y de cada expresión reconstruibles mediante `String.slice` con índices UTF-16.
- Escritura/dirección cotejadas con el catálogo, incluidos los idiomas RTL.

Verificador: `scripts/verify-own-lexical-antonymy-converse-60.mjs`  
Pruebas: `tests/own-lexical-antonymy-converse-60.test.mjs`  
Comando: `npm run verify:lexical-antonymy-converse`

Las construcciones conversas no siempre usan verbos diferentes: algunos idiomas emplean la misma raíz con marcos sintácticos, casos, partículas o preposiciones distintos. Las anotaciones capturan la expresión de cada perspectiva, pero requieren revisión nativa para confirmar naturalidad y dirección semántica.

## Límites

Los textos son borradores originales asistidos por IA. Revisión nativa, derechos y privacidad pendientes; no son corpus humano/empírico, no son gold, no están aprobados ni integrados en manifiestos. La validación estructural no certifica equivalencia semántica, naturalidad ni exhaustividad. El lote incrementa únicamente CONTENIDO-30; no modifica DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## Ajuste de revisión estructural — 2026-12-02

La CI inicial señaló una superposición de subcadena en los dos marcos conversos del registro indonesio: `meminjamkan` contiene la secuencia `meminjam`. Para que las anotaciones no seleccionen un fragmento dentro del predicado equivocado, se sustituyeron por dos expresiones completas y no repetidas: `Mira meminjamkan kunci kuningan kepada Arun` y `Arun meminjam kunci itu dari Mira`. Se recalcularon sus spans UTF-16 y se verificó de nuevo el archivo completo: 60 filas y cero errores de spans. La naturalidad lingüística sigue pendiente de revisión competente.
