> **REGISTRO HISTÓRICO — 2026-12-04, POLÍTICA SUPERADA EL 2026-12-06:** esta auditoría describe los bloqueos implementados bajo la política reference-only vigente en esa fecha. No representa la autorización actual de DATA-30. La política actual permite corpus externos para desarrollo/entrenamiento bajo DATA-159 y PROJECT_PERMISSIONS.md; RUNTIME-30 conserva su allowlist separada. Los hard-stops descritos aquí son deuda técnica que debe migrarse de forma explícita y segura, no una prohibición vigente del propietario. No saltar guards.

---

# Auditoría de bloqueo operativo de corpus externo

Fecha: 2026-12-04
Política vinculante: `PROJECT_PERMISSIONS.md`, ID `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.

## Resultado de inspección

Se inspeccionó el árbol completo de `main` (2.817 archivos) y se revisaron workflows, lanzadores y manifiestos de paquetes relacionados con adquisición, importación y entrenamiento.

Hallazgos críticos:
- `.github/workflows/area-1-authorized-corpus-training.yml` contenía un job manual/push que adquiría Tatoeba y entrenaba perfiles externos.
- `.github/workflows/area-1-cc0-test-corpus.yml` podía descargar texto CC0 al runner para pruebas.
- `1/package.json` exponía comandos directos de adquisición, importación y entrenamiento.
- `1/ENTRENAR_30_IDIOMAS.bat`, `1/ADQUIRIR_30_IDIOMAS.bat`, `1/VERIFICAR_TATOEBA_30.bat` y `1/scripts/prepare-private-training-data.ps1` eran lanzadores heredados de operaciones externas.
- `2/package.json` exponía preparación, descarga e importación para entrenamiento externo.
- Los workflows de recepción externa de Área 2 y el launcher Windows ya tenían gates históricos `if: false`; se mantienen así.
- El workflow Common Voice de Área 1 ejecuta pruebas de importadores/ayuda, no descarga corpora en sus pasos actuales; se conserva como validación de código sin datos externos.

## Mitigaciones aplicadas

1. Deshabilitar el job de entrenamiento externo de Área 1.
2. Deshabilitar los pasos de descarga de corpus CC0 en CI; conservar compilación y pruebas locales/sintéticas.
3. Añadir un hard-stop común para los comandos npm que antes iniciaban adquisición/importación/preparación/entrenamiento externo.
4. Añadir aserciones de política en los puntos de entrada CLI de Tatoeba, CC0, Common Voice, manifiestos/lectores de entrenamiento, UD y Wikisource; importar módulos para pruebas unitarias no ejecuta el bloqueo.
5. Añadir pruebas de regresión que verifican los alias npm, los workflows, los lanzadores BAT/PowerShell y los puntos de entrada CLI.
6. Redirigir los alias peligrosos de los paquetes 1 y 2 al hard-stop.
7. Convertir los cuatro lanzadores BAT y el lanzador PowerShell heredados en avisos bloqueados que terminan sin ejecutar comandos.
8. Mantener habilitadas auditorías, typecheck, build, pruebas sintéticas, normalización Unicode, runtime y generación de recursos originales propios.

## Restricciones

- No ejecutar workflows antiguos con etiquetas de disparo histórico.
- No considerar que CC0 o dominio público conceden por sí solos autorización de incorporación o entrenamiento.
- No promover datos externos a corpus, recursos del producto, índices, modelos ni artefactos descargables.
- Los tests unitarios que ejercitan lógica pura con fixtures sintéticos pueden permanecer; los tests que dependen de corpus externos solo deben ejecutarse con fixtures propios/sintéticos.

## Corrección de validación

La primera ejecución de Área 1 detectó que insertar imports antes del shebang `#!/usr/bin/env node` impedía importar varios CLI en las pruebas. Se corrigió el orden de las líneas en los puntos de entrada afectados. El error era sintáctico y no provenía de los analizadores lingüísticos. La reejecución de CI sobre el HEAD actualizado está pendiente; las ejecuciones intermedias fueron canceladas por nuevos commits concurrentes. También se encontró y bloqueó el antiguo lanzador PowerShell y el BAT de verificación de Tatoeba, que no estaban cubiertos por los primeros cambios.

## Pendiente de cierre

- CI de validación iniciado tras los cambios: Area 1 runtime, Area 2-3 integration y pruebas CC0 sin adquisición. Los resultados finales aún están pendientes de los runners.
- Ejecutar/confirmar el CI completo para los paquetes 1, 2 y 3 tras los cambios.
- Revisar scripts invocados directamente desde rutas no cubiertas por npm.
- Clasificar los artefactos históricos de corpus y sus manifests sin reutilizarlos.
