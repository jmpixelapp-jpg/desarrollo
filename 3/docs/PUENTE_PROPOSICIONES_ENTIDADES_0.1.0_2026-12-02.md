# Puente multilingüe de proposiciones a entidades 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Vincular menciones de entidad anotadas explícitamente con proposiciones ya representadas en el grafo de cláusulas. La salida permite consultar en qué proposiciones aparece cada ID de entidad.

## Contrato
- Requiere snapshot, informe de grafo compatible, marcos predicativos y menciones explícitas.
- Comprueba proyecto, documento y revisión.
- Verifica cada fragmento exacto contra el texto y exige que quede dentro del span de la proposición.
- Rechaza IDs de mención duplicados y proposiciones desconocidas.
- Agrupa por el mismo `entityId` literal y separa procedencia humana de fixtures sintéticos.

## Límites
La repetición de un ID no resuelve correferencia ni confirma identidad en el mundo real. No se propagan entidades por aristas del grafo ni se infieren pronombres, alias, roles, agencia, causalidad o cronología. La ausencia de una mención anotada no prueba ausencia textual.

## Pruebas
12 casos sintéticos originales en `tests/multilingual-proposition-entity-bridge.test.mjs`. Son especificaciones de prueba escritas; no se declara su ejecución.

## Estado de validación
Módulo 0.1.0. Sin corpus humano incorporado y sin validación lingüística por idioma. No incrementa el recuento de idiomas comprendidos.
