# Trazabilidad documental de referencias descriptivas — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-descriptive-reference-trails.ts`, con la función `buildNarrativeDescriptiveReferenceTrails`, exportada desde `src/index.ts`.

Recibe una secuencia ordenada de snapshots de un mismo proyecto y referencias descriptivas previamente adaptadas. Verifica que cada evidencia actual corresponde exactamente a un snapshot incluido. Agrupa las apariciones por los IDs de personaje suministrados por el productor upstream y presenta:
- documento y orden recibido;
- fragmento y offsets exactos;
- estado candidate o ambiguous;
- IDs de revisión asociados;
- cantidad de apariciones y documentos distintos.

## Restricciones semánticas

La agrupación por ID upstream no demuestra identidad semántica. El informe marca cada trayectoria como `upstream-id-unverified`.

Las menciones ambiguas se muestran bajo sus IDs candidatos para no perder contexto, pero mantienen el estado `ambiguous`; nunca se convierten en menciones supported. No se infieren alias, cambios de nombre, equivalencias, roles ni correferencia.

El orden es el orden explícito de snapshots recibido; el módulo no inventa cronología. Verifica la evidencia actual, pero conserva la procedencia histórica del perfil sin revalidarla, porque no recibe esos snapshots históricos.

## Pruebas

Se añadió `tests/narrative-descriptive-reference-trails.test.mjs`:
- continuidad estructural entre documentos;
- preservación de ambigüedad para los 30 códigos;
- rechazo de evidencia alterada;
- rechazo de IDs duplicados;
- rechazo de proyectos mezclados y documentos fuera de secuencia.

Los 30 casos son fixtures técnicos sintéticos originales, no textos naturales, datos humanos ni anotaciones gold. No demuestran comprensión lingüística en esos idiomas.

## Validación pendiente

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. No se declara que las pruebas pasen. La validación semántica humana sigue en **0/30 idiomas**.
