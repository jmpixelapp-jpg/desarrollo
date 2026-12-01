# Prioridad operativa permanente: inclusión efectiva de los 30 idiomas

**Vigencia:** desde 2026-12-01  
**Prioridad:** P0 / máxima / obligatoria al iniciar cada sesión en 3/  
**Alcance:** 30 idiomas base y 97 variantes BCP-47 del catálogo del proyecto.

**Regla principal:** producir contenido lingüístico original y cobertura efectiva en los 30 idiomas. No sustituir ese trabajo por otra ronda de infraestructura, documentación técnica o validadores.

## 1. Orden de prioridad no negociable

1. **Incluir contenido en los 30 idiomas base.** Cada lote nuevo debe contener material en los 30 códigos, sin dejar idiomas para una fase futura.
2. **Aumentar el volumen y la diversidad por idioma.** Crear textos originales distintos directamente en cada idioma, con tareas, géneros, registros y estructuras variadas. No traducir una semilla común para simular cobertura.
3. **Desarrollar las 97 variantes regionales.** Crear adaptaciones/textos regionales reales para cada etiqueta BCP-47, no copiar el texto base ni dejar null y declarar cobertura. Cada variante necesita evidencia y revisión propias.
4. **Conectar el contenido con adquisición, extracción y evaluación.** Mantener trazabilidad desde el texto/original hasta su variante, tarea, revisión, integridad y resultado.
5. **Solo después ampliar infraestructura secundaria.** Nuevos analizadores, auditorías, refactors o documentación técnica se hacen cuando desbloquean directamente la producción, la integridad o la evaluación de contenido multilingüe.

Si una tarea no añade contenido original a idiomas/variantes, no aumenta su cobertura verificable ni desbloquea un impedimento directo para hacerlo, queda detrás de esta prioridad.

## 2. Dos vías de datos: no confundirlas

### A. Material original de prueba creado por el proyecto

El asistente debe redactar textos de prueba directamente en cada idioma. Son útiles y deben crecer de forma sostenida. Cada lote debe:
- cubrir los 30 idiomas en el mismo lote;
- contener textos realmente distintos, no traducciones mecánicas ni paráfrasis de una única semilla;
- variar tareas, longitud, género, registro, estructura discursiva y fenómenos lingüísticos;
- usar el sistema de escritura, puntuación y convenciones apropiados, sin asumir que una muestra breve demuestra dominio;
- llevar identificador único, idioma, variante, tarea, escenario, autoría, fecha/lote y estado de revisión;
- marcarse inequívocamente como sintético y creado para pruebas;
- declarar countsAsHumanCorpus:false, countsAsValidatedLanguageExample:false y countsAsApprovedGuideline:false hasta que la revisión que corresponda exista;
- no incorporar textos, corpus, ejemplos ni fragmentos de terceros.

Este material aumenta el inventario de pruebas y permite ejercitar los 30 caminos del programa. **No se presenta como dato humano auténtico ni como corpus adquirido.**

### B. Datos humanos auténticos para el corpus real

Un texto generado por el asistente no puede convertirse en respuesta humana auténtica por cambiar sus metadatos. La adquisición humana solo avanza cuando se reciben documentos originales creados por sus autores para el proyecto, con consentimiento, derechos, custodia, privacidad, integridad, procedencia y revisión independiente verificables. No inventar autores, fuentes, permisos, hashes, revisiones ni respuestas.

El mínimo estructural vigente es de 3 documentos originales independientes por variante objetivo: **97 × 3 = 291 documentos**. Se mantienen además los requisitos del plan operativo: fuentes/titulares independientes, géneros, particiones sin fuga, hashes verificados y doble revisión gold con adjudicación cuando corresponda. Un lote sintético nunca reduce ese mínimo.

## 3. Catálogo obligatorio: 30/30

en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta

Toda matriz, lote, prueba y reporte debe comprobar el catálogo completo. Los informes deben mostrar explícitamente los idiomas ausentes y los recuentos por idioma; un total global no puede ocultar que un idioma esté en cero. No considerar no como sustituto indistinto de nb y nn, ni zh como una única escritura regional.

## 4. Reglas para las 97 variantes regionales

- La unidad de cobertura regional es el tag BCP-47 exacto.
- No heredar automáticamente texto, aprobación, gold, métricas ni disponibilidad de la lengua base.
- No marcar una variante como incluida por tener solo una fila de trabajo, una etiqueta o una referencia a un prompt base.
- Una adaptación regional solo cuenta como texto producido cuando existe contenido no vacío, redactado/adaptado específicamente para esa variante.
- Registrar quién lo redactó, qué rasgos regionales se pretendieron cubrir, evidencia, revisión independiente y estado.
- Si el asistente no puede justificar con seguridad un rasgo dialectal, debe marcarlo para revisión especializada, no inventarlo ni certificarlo.
- Mantener las variantes sin contenido como pending; no duplicar textos para mejorar artificialmente el contador.

## 5. Unidad de avance y definición de “continuar”

Cada sesión de desarrollo en 3/ debe comenzar leyendo este documento y el estado actual. Después debe completar, en este orden:

1. Consultar los 30 idiomas y las 97 variantes contra los archivos reales del repositorio.
2. Identificar los idiomas/variantes con menos contenido y los huecos del lote anterior.
3. Crear el siguiente lote de textos originales directamente en los 30 idiomas; ampliar también las variantes regionales, en lotes verificables.
4. Añadir pruebas automáticas de cobertura, unicidad, contenido no vacío, procedencia y separación sintético/humano.
5. Actualizar el estado, la matriz, la bitácora y el plan con cantidades exactas y rutas de archivos.
6. Ejecutar CI y registrar el resultado observado. Si falla, corregir antes de declarar validación.

No responder a “continúa” con una explicación, una lista de ideas o un módulo técnico secundario cuando se puede producir y registrar contenido multilingüe. La respuesta debe corresponder a cambios concretos en los archivos del repositorio.

## 6. Métricas que deben permanecer separadas

| Métrica | Qué cuenta | Qué no cuenta |
|---|---|---|
| Textos sintéticos originales | Textos de prueba nuevos por idioma y variante | Traducciones repetidas, fixtures sin texto |
| Variantes con texto regional producido | Tags con texto regional específico no vacío | Filas de cola, referencias base, null |
| Textos revisados | Textos con revisión lingüística documentada | Autorrevisión del asistente |
| Documentos humanos recibidos | Originales recibidos con referencia y consentimiento | Textos sintéticos |
| Bytes humanos verificados | Archivos privados cuya integridad se verificó | Hash declarado sin comprobar |
| Documentos admitidos | Registros que superaron todas las puertas | Recibidos, sintéticos o pendientes |
| Idiomas con corpus real completo | Idiomas que superan los umbrales y todas las variantes objetivo | Tener perfil de código o muestras sintéticas |

Siempre mostrar el vector por idioma, no solo el total. El estado humano se mantiene en cero mientras no exista evidencia humana verificable; nunca se rellena con contenido sintético.

## 7. Estado de partida documentado — 2026-12-01

- Catálogo base: 30 idiomas.
- Catálogo regional: 97 variantes BCP-47.
- Lote recién creado: data/synthetic-expansion-30/batch-001.jsonl, 60 textos sintéticos originales, dos por idioma base.
- Prueba correspondiente: tests/multilingual-synthetic-expansion-30.test.mjs.
- Documentación del lote: sección 56 de docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md.
- Las 97 tareas de adaptación regional existentes siguen siendo una cola de trabajo; no equivalen a 97 textos regionales producidos.
- El material sintético no aumenta el contador de corpus humano. La adquisición humana verificada y la admisión continúan en cero hasta que haya evidencia real.

**Advertencia de CI:** el primer workflow del lote detectó que la prueba de longitud medía unidades UTF-16 y rechazaba una muestra CJK válida. La aserción se corrigió para contar puntos de código Unicode. El workflow del commit correctivo debe consultarse y registrarse antes de declarar el lote validado.

## 8. Archivos que deben mantenerse sincronizados

- docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md — prioridad maestra ya existente.
- docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md — evidencia y adquisición humana.
- docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md — corpus original y umbrales por variante.
- ESTADO_Y_PROGRESO.md — contadores actuales, por idioma y variante.
- PLAN_DE_TRABAJO.md — siguiente lote y tareas abiertas.
- BITACORA_DE_DESARROLLO.md — qué se creó, en qué commit, pruebas y bloqueos.
- README.md — enlace visible a esta prioridad para futuras sesiones.

## 9. Criterio de cumplimiento

La prioridad solo se considera cumplida cuando hay evidencia de producción y cobertura real por cada uno de los 30 idiomas y las 97 variantes, con las categorías sintética, revisada y humana claramente separadas. Añadir más código, tests estructurales o páginas de documentación no satisface por sí solo este criterio.

**Instrucción permanente para futuras sesiones:** antes de tocar cualquier tarea secundaria, comprobar qué contenido nuevo falta en cada uno de los 30 idiomas y continuar produciéndolo. La inclusión multilingüe es el trabajo principal, no un objetivo aplazado.
