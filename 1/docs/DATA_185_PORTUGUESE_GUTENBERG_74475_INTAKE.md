# DATA-185 — ampliación de fuente literaria portuguesa para RUNTIME-30

**Fecha:** 7 de diciembre de 2026  
**Área:** 1 — RUNTIME-30 / entrenamiento neuronal y estadístico privado  
**Estado:** obra individual verificada en el registro y adaptador; adquisición y entrenamiento con esta obra pendientes de la siguiente ejecución del workflow.

## Obra añadida

- Project Gutenberg eBook #74475.
- Título registrado: *A escrava Isaura : romance*.
- Autor: Bernardo Guimarães (1825–1884).
- Idioma: portugués (código base `pt`, ISO 639-3 `por`).
- Publicación original declarada: Rio de Janeiro, B. L. Garnier, 1875.
- Derechos indicados por Project Gutenberg: dominio público en Estados Unidos.
- URL de derechos: https://www.gutenberg.org/ebooks/74475
- Texto UTF-8: https://www.gutenberg.org/cache/epub/74475/pg74475.txt

La ficha oficial identifica autor, fechas, idioma, publicación original y estatus de dominio público estadounidense. El archivo de texto expone los mismos datos y los marcadores de inicio del eBook. Se registra como obra específica; no se infiere licencia para otras obras de Brasiliana Digital ni para el repositorio completo.

## Cambios

- Añadida la entrada `project-gutenberg-pt-a-escrava-isaura-74475` a `data/external-corpus/authorized-literature-sources-v1.json`.
- Añadida la identidad exacta (ID, título, autor, idioma, año de fallecimiento y eBook ID) al mapa de fuentes Project Gutenberg en `scripts/external-corpus-policy.mjs`.
- La validación existente exige HTTPS/host permitido, página oficial de derechos, título, autor, idioma, texto UTF-8 y marcadores Gutenberg; mantiene la muestra de texto transitoria.
- Añadida regresión de identidad del autor y actualizado el recuento de familias: 102 archivos CC0/PD del repositorio fijado, 31 sentence collectors Common Voice, 8 obras Gutenberg y 1 escaneo indonesio. Total: 142 entradas.
- La CI detectó dos expectativas obsoletas en pruebas de contrato: el origen de evidencia de preentrenamiento especialista cambió a `runtime-observation`, y una suite histórica aún esperaba siete obras Gutenberg. Se actualizaron esas aserciones para que coincidan con el contrato actual y el nuevo registro; no se cambió el comportamiento del motor.

## Límites

La ejecución #47754018866 entrenó con las 141 entradas anteriores; no incluye esta obra. El registro ahora contiene 142 entradas, pero no se atribuyen documentos, puntos de código, gradientes ni aprendizaje a la nueva obra hasta que una ejecución posterior la descargue, valide y consuma. La autorización de RUNTIME-30 acepta únicamente CC0-1.0 o dominio público verificable por obra y jurisdicción. No se incorporan corpus Apache-2.0 ni HPLT agregados con derechos subyacentes no resueltos.

El entrenamiento v0.4.0 sigue siendo un predictor neuronal propio de siguiente punto de código Unicode; esta ampliación no demuestra comprensión semántica ni cobertura independiente de las 97 variantes.

## Validación pendiente

1. Ejecutar CI de la rama/PR para confirmar build, política y pruebas.
2. En la siguiente ejecución autorizada de `area-1-runtime30-licensed-literature-training.yml`, comprobar adquisición de eBook #74475, derechos, idioma, tamaño/hash y muestra.
3. Confirmar que el reporte cuenta 142 fuentes adquiridas y que el portugués incluye esta obra.
4. Entrenar y evaluar con holdout interno disjunto; registrar ejemplos, pérdida, métricas por idioma y hashes del checkpoint.
5. No declarar persistencia incremental hasta configurar los tres secretos del almacén privado y verificar pull/train/push cifrado.

## Evidencia externa

- Ficha oficial: https://www.gutenberg.org/ebooks/74475
- Texto oficial: https://www.gutenberg.org/cache/epub/74475/pg74475.txt
