# DATA-236 — Auditoría granular de cobertura del dataset multitarea

Fecha: 2026-12-07  
Rama: `work/data30-coverage-audit-20261207`  
Base: `e67f57401c0c494406c4ef92c30c9e0d0904d959`

## Trabajo implementado

Se añade `scripts/audit-data30-mixed-nine-task-coverage.mjs` para medir, por separado, la cobertura de cada una de las nueve tareas en `train`, `dev` y `test`.

El informe devuelve:
- registros por tarea y partición;
- idiomas base cubiertos en origen y destino;
- idiomas base faltantes por tarea;
- tags exactos presentes;
- para `regional-variant`, cada uno de los tags regionales faltantes en origen y destino;
- estado parcial/completo sin imprimir texto de los corpus.

## Controles de integridad

El auditor:
- carga el registro canónico de 30 idiomas y 97 tags;
- rechaza tags fuera del registro;
- exige entradas y objetivos no vacíos;
- admite únicamente `public-domain` y `CC0-1.0`;
- exige URL HTTPS de origen y evidencia concreta de derechos por documento, además de `public-domain` o `CC0-1.0`;
- verifica identificadores de fuente/documento, SHA-256 y partición;
- comprueba el tipo de supervisión específico de cada tarea y sus estados permitidos;
- rechaza la reutilización del mismo documento entre `train`, `dev` y `test`;
- valida que las etiquetas de reconocimiento y variante coincidan con el idioma base/tag exacto;
- nunca incluye el texto de los documentos en el informe.

No modifica ni descarga corpus y no inicia entrenamiento.

## Criterio de finalización

Para informar cobertura completa de entrenamiento:
1. cada una de las nueve tareas debe cubrir los 30 idiomas base tanto en origen como en destino;
2. la tarea regional debe cubrir los 67 tags regionales exactos en origen y destino.

La cobertura en `dev` y `test` se informa independientemente y no se mezcla con entrenamiento. Este criterio es deliberadamente estricto: la disponibilidad de filas o un piloto ejecutable no equivale a 30/30 ni a 97 variantes.

## Uso

```bash
node scripts/audit-data30-mixed-nine-task-coverage.mjs <directorio-dataset>
```

## Estado y próximos pasos

- [x] Implementar auditoría por tarea, split, idioma base y tag regional.
- [x] Mantener intacta la barrera estricta de lanzamiento existente.
- [x] Añadir pruebas automatizadas de cobertura completa, cobertura parcial, derechos no admitidos, supervisión incorrecta y fuga de documentos entre particiones.
- [ ] Ejecutar sobre el dataset real generado por DATA-235.
- [ ] Usar el informe para dirigir adquisiciones verificadas a los huecos por idioma.
- [ ] No promover el estado a completo hasta que la evidencia del dataset real satisfaga todos los criterios.
