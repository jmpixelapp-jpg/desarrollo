# Área 3 — registro histórico de autorización para corpus humano público

<badge color="warning">SUPLANTADA — CUARENTENA — NO EJECUTAR</badge>

**Autorización anterior:** 2026-12-03  
**Política vigente:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`  
**Fuente normativa:** [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

## Estado actual

Este documento conserva una autorización anterior que permitió buscar, descargar e importar muestras humanas declaradas CC0/dominio público para evaluación interna. Esa autorización quedó **supersedida** por la aclaración posterior del propietario: el material de terceros solo puede consultarse lícitamente como referencia para desarrollar nuestros propios componentes de forma independiente.

Desde esa aclaración:
- no se autoriza seguir buscando/descargando textos de terceros para formar el corpus de Área 3;
- no se autoriza importar, copiar, conservar como corpus activo, analizar, anotar, evaluar, usar en fixtures, entrenar o integrar los textos de terceros ya localizados;
- CC0/dominio público no crea una excepción automática al alcance interno actual;
- las pruebas nuevas deben usar solo textos originales o sintéticos creados por el proyecto.

## Lote histórico de 29 archivos

Los 29 archivos presentes en `3/corpus/human/` se marcan como **cuarentena histórica / no usar**. Su manifiesto se conserva únicamente como registro de procedencia, autor, origen, licencia declarada y hashes. No constituyen un corpus activo, un conjunto de evaluación, gold, fixtures, material de entrenamiento ni recurso del producto.

Los archivos se mantienen físicamente en el repositorio como registro histórico no procesable en esta actualización no destructiva. No deben abrirse mediante scripts, analizarse, copiarse, transformarse, distribuirse ni integrarse. Su permanencia en Git no significa que estén autorizados para uso.

## Instrucciones futuras

- No volver a ejecutar `audit-public-domain-human-corpus.mjs` ni `analyze-public-domain-human-corpus.mjs`.
- No usar `corpus:public-domain-audit` ni `corpus:public-domain-analyze`.
- No importar fuentes nuevas al directorio `3/corpus/human/`.
- Desarrollar la comprensión narrativa con ejemplos propios y fixtures sintéticos.
- Mantener los informes anteriores solo como evidencia histórica, con métricas claramente marcadas como no reutilizables.

Cualquier excepción futura requiere una nueva autorización específica, documentada por el propietario, y comprobación independiente de derechos de la obra y de la transcripción/edición exacta. Esta ficha no concede una excepción vigente ni requiere volver a preguntar por el permiso general de consulta de referencia.
