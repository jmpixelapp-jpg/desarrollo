# OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60 — parte–todo y composición material

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-meronymy-material-composition-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad

Se revisó el inventario JSONL de borradores de los 30 idiomas y las fichas existentes. No se encontró un lote específico que contraste:
- **Relación parte–todo (meronimia):** un componente estructural que constituye una parte de un objeto completo.
- **Composición material:** el material físico del que se forma un artefacto.

Estas relaciones no se equiparan a posesión/existencia, ubicación/trayectoria, instrumento/medio ni acompañamiento. Una bisagra forma parte de una puerta; no es por ello algo que el propietario simplemente posee en el sentido de la relación posesiva. La arcilla es la materia constitutiva del cuenco; no es una herramienta que un agente utiliza para fabricar algo.

## Contenido incorporado

Se añadieron **60 oraciones originales**, exactamente dos en cada idioma base:
| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Parte–todo / componente de un artefacto | 30 | 30/30 idiomas |
| Composición a partir de un material | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Las oraciones se redactaron directamente en la lengua objetivo, adaptando la estrategia de expresión a cada idioma. No se utilizó texto externo, traducción desde una lengua pivote ni un dataset de terceros.

## Contrato de anotación

- Cada fila contiene un ID distinto, idioma/tag, escritura, dirección, estado candidato y procedencia propia.
- Parte–todo: `partSpan`, `wholeSpan` y `relationMarkerSpan`.
- Composición material: `artifactSpan`, `materialSpan` y `compositionMarkerSpan`.
- Todas las anotaciones usan offsets UTF-16 y se comparan con `sentence.slice(startUtf16, endUtf16)`.
- Estados: revisión nativa pendiente, derechos pendientes, privacidad pendiente, no gold, no corpus empírico y sin integración en paquetes.

## Verificación reproducible

- Verificador: `scripts/verify-own-meronymy-material-composition-60.mjs`
- Pruebas: `tests/own-meronymy-material-composition-60.test.mjs`
- Comando: `npm run verify:meronymy-material-composition`
- Prevalidación durante la construcción: 60 filas; 30/30 idiomas; 60 IDs y 60 oraciones únicas; 30 filas de cada clase; 240 spans UTF-16 comprobados sin desajustes.
- CI de GitHub Actions: pendiente de ejecutarse sobre el commit de esta entrega. Esta sesión no declara ejecutados Node.js/npm ni el workflow remoto.

## Límites

Las equivalencias semánticas no prueban que cada forma sea idiomática en todas las regiones ni que la estrategia analítica sea la preferida por sus hablantes. Deben revisarse la terminología de herrajes, la naturalidad de las construcciones parte–todo, las expresiones de materia/composición y las segmentaciones por personas competentes de cada idioma y variante.

Este lote aumenta únicamente **CONTENIDO-30**. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No es corpus humano/empírico, gold, recurso aprobado ni paquete READY_OFFLINE.
