# DATA-30 — auditoría ejecutable de coherencia de permisos externos

**Fecha:** 5 de diciembre de 2026  
**Estado:** implementación propuesta en rama independiente; pendiente de CI y revisión.  
**Alcance:** carpeta `2/` únicamente. No cambia permisos, licencias ni guards de adquisición.

## Motivo

La inspección de `main` detectó una discrepancia entre:

- `PROJECT_PERMISSIONS.md` y `AGENTS.md`, que limitan el uso de corpus externos a RUNTIME-30 (`1/`);
- `2/INSTRUCCIONES_IA.md` y `2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md`, que describen autorización del propietario para adquirir y utilizar materiales externos en desarrollo/entrenamiento de DATA-30;
- `2/README.md`, que conserva el alcance de referencia técnica;
- `2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md`, que ya registra el conflicto y la decisión de no eludir los hard-stops.

La autorización del propietario no reemplaza la licencia del titular ni resuelve por sí sola la precedencia entre estos documentos. La auditoría no decide cuestiones legales ni amplía permisos.

## Implementación

Se añade `scripts/audit-data30-external-policy.mjs`, una lectura local y determinista de los seis documentos de política. Comprueba:

1. si ambos documentos raíz declaran el alcance exclusivo RUNTIME-30;
2. si las instrucciones del área y DATA-159 reclaman adquisición/entrenamiento externo en DATA-30;
3. si README mantiene la regla de referencia únicamente;
4. si DATA-187 ya documenta la discrepancia;
5. disponibilidad, UTF-8 estricto y SHA-256 de los seis documentos.

La salida contiene estados, señales booleanas, códigos de hallazgo y hashes de los documentos de política. No incluye el contenido de los documentos ni datos del corpus.

## Resultado esperado sobre el HEAD inspeccionado

- Estado: `conflict`.
- Uso externo efectivo en DATA-30: `reference-only-no-data30-acquisition-or-training` hasta resolver la discrepancia en la política raíz.
- Adquisición y entrenamiento externos: no habilitados por este auditor.
- La investigación bibliográfica y el desarrollo independiente del código pueden continuar; no se descargan ni procesan textos externos con este módulo.

El CLI devuelve código de salida 2 ante `conflict` o `unresolved` para que la discrepancia no pase inadvertida en una ejecución automatizada.

## Ejecución

```bash
node 2/scripts/audit-data30-external-policy.mjs
```

La prueba `tests/data30-external-policy-consistency.test.mjs` queda incluida automáticamente en el descubrimiento de `scripts/run-project-tests.mjs`.

## Límites

- No es un verificador de licencia por obra ni una opinión jurídica.
- No concede permiso ni modifica `PROJECT_PERMISSIONS.md`, `AGENTS.md` o las guardas de otras áreas.
- No descarga ni abre libros, corpus, diccionarios, transcripciones u OCR.
- No comprueba identidad del autor, titularidad, jurisdicción ni exactitud de las atestaciones.
- No altera contadores de cobertura, G-DATA-30, G-EXTRACT-30, autoría humana ni gold.
- No sustituye las revisiones de las PR de adquisición y entrenamiento abiertas.

## Resolución necesaria antes de importar corpus externos en DATA-30

1. Alinear `PROJECT_PERMISSIONS.md` y `AGENTS.md` con la decisión vigente del propietario para el área 2.
2. Alinear `2/INSTRUCCIONES_IA.md` y `2/README.md` con la misma regla.
3. Revisar cada obra, edición, traducción, transcripción, compilación, licencia, jurisdicción y finalidad.
4. Revisar los hard-stops, workflows y pruebas de los importadores antes de habilitar una operación concreta.

Mientras la discrepancia permanezca, DATA-30 continúa con sus escritos originales propios, intake humano firmado cuando exista, auditorías y desarrollo ejecutable independiente.
