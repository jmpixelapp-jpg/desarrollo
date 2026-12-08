# DATA-217 — cobertura externa por idioma y variante exactos

**Fecha:** 2026-12-08  
**Área:** adquisición DATA-30 e integración COMPRENSIÓN-30  
**Estado:** instrumentación añadida; los conteos nuevos se generarán en la próxima ejecución de entrenamiento.

## Cambio

El informe de entrenamiento ya diferenciaba la cobertura de DATA-77 (escritura original del proyecto) y la cantidad de ejemplos externos, pero no publicaba una matriz de cobertura externa por par exacto idioma/variante. Eso podía hacer que el 100% de cobertura del modelo combinado se interpretara erróneamente como 100% de cobertura de corpus externo.

Ahora el informe agrega:

- ejemplos externos por par `baseLanguage/languageTag`;
- ejemplos externos por tarea y par idioma-variante;
- idiomas base representados y ausentes en el corpus externo;
- tags exactos representados y ausentes de los 97 objetivos;
- porcentaje de cobertura externa calculado sobre tags exactos;
- validación que rechaza cualquier par externo no incluido en el catálogo oficial.

La cobertura del corpus original DATA-77 continúa informándose por separado.

## Salvaguardas

- No se relajan derechos ni reglas de admisión.
- No se amplía artificialmente la cobertura de variantes.
- Los ejemplos externos conservan sus splits y procedencia.
- No se publica texto fuente.
- La métrica es presencia de ejemplos admitidos, no competencia lingüística.

## Validación pendiente

La nueva matriz se comprobará en la próxima ejecución de entrenamiento con corpus externo. Hasta entonces no se asigna un porcentaje de cobertura externa nuevo.
