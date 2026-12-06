# Área 3 — registro histórico de autorización para corpus humano público

**ESTADO HISTÓRICO:** la prohibición general de uso de corpus externos quedó sustituida por la autorización reafirmada el 2026-12-06. La cuarentena del lote de 29 archivos de este documento permanece vigente.

**Autorización anterior:** 2026-12-03  
**Política actual de COMPRENSIÓN-30:** [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](../../docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md)  
**Nota:** esta ficha solo documenta el lote histórico y no decide la admisión de nuevas fuentes.

## Estado actual

Este documento conserva una autorización anterior y las decisiones posteriores relativas a un lote concreto. El propietario reafirmó el 2026-12-06 la autorización general de COMPRENSIÓN-30 para usar corpus externos como datos de desarrollo, entrenamiento y evaluación cuando la licencia lo permita. Esa reafirmación no libera retrospectivamente este lote histórico.

Desde esa aclaración:
- este lote concreto no se autoriza para continuar su descarga, importación o procesamiento mientras siga en cuarentena;
- los 29 archivos concretos no se autorizan para uso activo, análisis, anotación, evaluación, fixtures, entrenamiento o integración hasta completar una revisión individual y registrar su liberación;
- CC0/dominio público por sí solos no liberan este lote histórico; cada obra y edición requiere revisión individual;
- las pruebas nuevas pueden usar textos originales, fixtures sintéticos o paquetes externos nuevos admitidos conforme a la política vigente de COMPRENSIÓN-30.

## Lote histórico de 29 archivos

Los 29 archivos presentes en `3/corpus/human/` se marcan como **cuarentena histórica / no usar**. Su manifiesto se conserva únicamente como registro de procedencia, autor, origen, licencia declarada y hashes. No constituyen un corpus activo, un conjunto de evaluación, gold, fixtures, material de entrenamiento ni recurso del producto.

Los archivos se mantienen físicamente en el repositorio como registro histórico no procesable en esta actualización no destructiva. No deben abrirse mediante scripts, analizarse, copiarse, transformarse, distribuirse ni integrarse. Su permanencia en Git no significa que estén autorizados para uso.

## Instrucciones futuras

- No volver a ejecutar `audit-public-domain-human-corpus.mjs` ni `analyze-public-domain-human-corpus.mjs`.
- No usar `corpus:public-domain-audit` ni `corpus:public-domain-analyze`.
- No importar fuentes nuevas al directorio `3/corpus/human/`.
- Desarrollar la comprensión narrativa con código propio y consumir corpus externos nuevos a través de paquetes admitidos por Área 2, con procedencia y derechos revisados.
- Mantener los informes anteriores solo como evidencia histórica, con métricas claramente marcadas como no reutilizables.

La liberación de cualquiera de estos 29 registros requiere una decisión fuente-específica nueva, documentada por el propietario, y comprobación independiente de derechos de la obra y de la transcripción/edición exacta. Esta restricción histórica no revoca ni limita la autorización general vigente para nuevas fuentes de COMPRENSIÓN-30 y no requiere volver a preguntar por ese permiso general.
