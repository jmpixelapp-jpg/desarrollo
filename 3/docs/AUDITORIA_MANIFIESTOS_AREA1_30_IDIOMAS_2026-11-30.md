# Auditoría de manifiestos de adquisición — 30 idiomas

**Fecha de lectura:** 2026-11-30  
**Rama:** `main`  
**Alcance:** lectura de los 30 manifiestos `1/data/own-language-packs/packages/<lang>/manifest.json`. No se modificó Área 1.

## Resultado ejecutivo

Se inspeccionaron los 30 manifiestos publicados. Los 30 declaran `schemaVersion: 1.0.0`, `packageVersion: 0.0.0` y `resources: []`. Por tanto, la estructura actual es un catálogo de paquetes objetivo, no una entrega de recursos originales. No hay archivos fuente declarados en esos manifiestos.

| Código | Tags declarados | Recursos |
|---|---:|---:|
| en | 5 | 0 |
| zh | 9 | 0 |
| es | 5 | 0 |
| fr | 4 | 0 |
| de | 4 | 0 |
| ru | 3 | 0 |
| ja | 2 | 0 |
| pt | 3 | 0 |
| it | 3 | 0 |
| ar | 5 | 0 |
| ko | 3 | 0 |
| nl | 3 | 0 |
| hi | 2 | 0 |
| bn | 3 | 0 |
| ur | 3 | 0 |
| tr | 2 | 0 |
| pl | 2 | 0 |
| sv | 3 | 0 |
| fa | 3 | 0 |
| id | 2 | 0 |
| vi | 2 | 0 |
| el | 3 | 0 |
| he | 2 | 0 |
| uk | 2 | 0 |
| ro | 3 | 0 |
| cs | 2 | 0 |
| th | 2 | 0 |
| da | 2 | 0 |
| no | 6 | 0 |
| ta | 4 | 0 |
| **Total** | **97 en manifiestos** | **0** |

## Reconciliación del catálogo noruego

El manifiesto `no/manifest.json` declara seis tags: `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`. El snapshot de Área 3 se actualizó para incluir las seis etiquetas, por lo que el catálogo ejecutable queda alineado con el total de 97 tags de los manifiestos. Bokmål (`nb`) y Nynorsk (`nn`) se mantienen como variantes distintas y requieren evidencia propia; su inclusión en el alcance no significa que haya documentos adquiridos ni que se haya validado su representación.

La reconciliación se implementó en `src/multilingual-corpus-target-variants.ts` y sus pruebas. No se modificó el manifiesto de Área 1.

## Implicaciones para el puente Área 1 → Área 3

1. La versión observada es LNG-003D `1.0.0`, no `1.1.0` como indicaba la versión anterior del documento de puente.
2. Los 30 manifiestos observados no incluyen los campos enriquecidos que el DTO de readiness necesita; en particular, `resources` está vacío y no hay registros de documentos que mapear.
3. El productor debe publicar un contrato/DTO versionado y muestras reales de estructura antes de que Área 3 pueda validar una recepción. Los campos de originalidad, adjudicación, custodia, extracción y digests no deben inferirse.
4. No editar los manifiestos de Área 1 desde Área 3. La decisión sobre tags noruegos corresponde al dueño del catálogo.
5. No crear registros de prueba que simulen una adquisición real ni elevar el contador de cobertura con fixtures.

## Estado de admisión

- Manifiestos auditados: 30/30.
- Manifiestos con recursos declarados: 0/30.
- Registros de corpus originales recibidos: 0.
- Variantes con corpus aceptado: 0/97 del snapshot vigente de Área 3.
- Paquetes listos para evaluación offline: 0/30.

La cifra 0/97 se refiere al alcance ejecutable reconciliado de Área 3. La inclusión de 97 tags define el objetivo de cobertura, no prueba que exista corpus para ninguna variante.

## Recomendación operativa para Área 1

Entregar primero el DTO versionado y aportar documentos originales diferenciados para cada una de las 97 variantes objetivo. Después, incorporar cada recurso con identidad de documento, idioma y variante gold, clasificación de originalidad, procedencia, titular/proveedor, derechos, privacidad, custodia, extracción, SHA-256 del original y texto canónico, partición y referencias de dos revisores más adjudicación. Área 3 volverá a evaluar solo los registros serializados que tengan evidencia trazable; no aceptará declaraciones sin respaldo verificable.
