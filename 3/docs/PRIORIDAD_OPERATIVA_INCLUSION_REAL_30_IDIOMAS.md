# Prioridad maestra del proyecto: 30 idiomas, datos originales e interpretación

**Vigencia:** 2026-12-01  
**Alcance cerrado:** exactamente 30 idiomas base.  
**Frentes de trabajo simultáneos:** 1) inclusión efectiva de los 30 idiomas; 2) obtención y almacenamiento de datos originales y conjuntos externos con licencia compatible; 3) desarrollo y ejecución de interpretación. Ningún frente debe esperar a que otro termine para avanzar en tareas independientes. Las puertas de salida siguen controlando las afirmaciones de cobertura y validación, no bloquean el desarrollo paralelo.

## Catálogo oficial e inmutable

| # | Idioma | Código |
|---:|---|---|
| 1 | Inglés | en |
| 2 | Chino mandarín | zh |
| 3 | Español | es |
| 4 | Francés | fr |
| 5 | Alemán | de |
| 6 | Ruso | ru |
| 7 | Japonés | ja |
| 8 | Portugués | pt |
| 9 | Italiano | it |
| 10 | Árabe | ar |
| 11 | Coreano | ko |
| 12 | Neerlandés (holandés) | nl |
| 13 | Hindi | hi |
| 14 | Bengalí | bn |
| 15 | Urdu | ur |
| 16 | Turco | tr |
| 17 | Polaco | pl |
| 18 | Sueco | sv |
| 19 | Persa (farsi) | fa |
| 20 | Indonesio | id |
| 21 | Vietnamita | vi |
| 22 | Griego | el |
| 23 | Hebreo | he |
| 24 | Ucraniano | uk |
| 25 | Rumano | ro |
| 26 | Checo | cs |
| 27 | Tailandés | th |
| 28 | Danés | da |
| 29 | Noruego | no |
| 30 | Tamil | ta |

No agregar, quitar, sustituir ni reordenar idiomas sin una decisión explícita del propietario del proyecto. Los códigos anteriores son los identificadores canónicos de trabajo.

## Secuencia de desarrollo no negociable

### Fase 1 — Carpeta 1: los 30 idiomas
Primero dejar operativos los 30 idiomas: catálogo único, configuración, escritura Unicode, normalización, tokenización/segmentación básica cuando corresponda, pruebas y matriz de cobertura. Cada informe debe mostrar los 30 individualmente. Un idioma solo cuenta como incorporado si tiene configuración y pruebas ejecutables; una mención o un archivo vacío no cuenta.

**Puerta de salida:** 30/30 idiomas configurados y probados, sin ausencias ocultas por un total global.

### Fase 2 — Carpeta 2: obtención de datos originales
En paralelo con las Fases 1 y 3, producir y almacenar lotes originales creados por el proyecto, directamente en cada idioma (no traducir una semilla común). También se permite incorporar material externo cuando su licencia o dominio público, verificados por elemento y jurisdicción pertinente, autoricen expresamente descarga, almacenamiento, entrenamiento y/o evaluación; separar cada categoría de uso y conservar atribución, licencia, procedencia, hash y restricciones. No reutilizar material sin permisos suficientes. Los lotes deben cubrir los 30 idiomas simultáneamente y variar tema, intención, género, longitud, registro y estructura. Cada registro tendrá ID, idioma, tarea, escenario, lote, texto no vacío, fecha, procedencia y estado.

Los textos redactados por el asistente son **datos sintéticos originales de prueba**: son activos reales almacenados y utilizables para probar el sistema, pero no deben etiquetarse como respuestas humanas, datos humanos auténticos ni validación por hablantes nativos. No inventar autores humanos, consentimiento, fuentes, revisiones ni certificaciones. Mantener contadores separados para textos creados, textos revisados y datos humanos (si algún día se incorporan con autorización).

**Puerta de salida:** existen archivos con contenido original y no vacío para cada uno de los 30 idiomas; hashes calculados sobre los bytes almacenados; pruebas de cobertura, unicidad, escritura y procedencia; cantidades visibles por idioma.

### Fase 3 — Carpeta 3: interpretación de los datos obtenidos
En paralelo con las Fases 1 y 2, desarrollar componentes, integrar anotaciones y ejecutar análisis sobre los datos disponibles que tengan procedencia y permiso de uso válidos. Implementar por idioma: lectura/decodificación, normalización segura, segmentación, extracción de rasgos, métricas, interpretación y evaluación. Cada resultado debe enlazar al registro de origen, licencia/procedencia, versión del analizador, idioma, evidencia y estado. No declarar una interpretación realizada si solo existe el módulo, fixture o test sin ejecución sobre datos reales.

**Puerta de salida:** informes reproducibles de interpretación para los 30 idiomas, con resultados, errores, límites y cobertura por idioma.

## Reglas de ejecución
- Trabajar en las tres áreas simultáneamente; las dependencias solo limitan el uso de datos o la declaración de cobertura que todavía no esté validada, nunca el desarrollo independiente.
- La secuencia base 30/30 establece el mínimo de prioridad de cobertura, pero no prohíbe desarrollar en paralelo soporte regional, taxonomías ni infraestructura que sea necesaria para las siete capacidades. Las 97 variantes siguen formando parte del objetivo y de la aceptación final; ningún avance en los 30 códigos base debe presentarse como cobertura de las 97 variantes.
- No contar fixtures antiguos como nuevos datos ni duplicar textos para inflar métricas.
- No presentar pruebas sintéticas como corpus humano.
- No declarar CI, pruebas, hashes o commits como exitosos sin observar su resultado.
- Cada sesión debe dejar cambios concretos en el repositorio: contenido, código, pruebas y bitácora; evitar ciclos de documentación sin producción.
- Mantener el estado y los contadores desglosados para los 30 idiomas, incluso cuando un idioma tenga cero registros.

## Métricas mínimas

| Métrica | Regla |
|---|---|
| Idiomas configurados y probados | máximo 30; objetivo 30 |
| Registros originales almacenados | contar solo textos no vacíos en archivos |
| Registros por idioma | mostrar los 30, incluidos ceros |
| Registros duplicados | no aumentan cobertura |
| Registros interpretados | contar solo ejecuciones con resultado persistido |
| Datos humanos auténticos | contador independiente; no mezclar con sintéticos |

## Estado honesto al reorganizar
La documentación previa de Carpeta 3 registra fixtures sintéticos, lotes de evaluación y componentes de readiness, pero también reconoce que el contenido sintético no constituye corpus humano. Esos activos se conservan como pruebas y no se borran ni se reclasifican. El estado de cada fase debe recalcularse desde archivos y ejecuciones verificables; no se heredan declaraciones de finalización de la antigua planificación de 97 variantes.

## Instrucción para continuar
Leer esta prioridad antes de cualquier tarea. Consultar el estado real de los 30 idiomas. Trabajar en paralelo en las tres áreas y priorizar el siguiente resultado tangible de cada una; mantener gates de evidencia para cerrar cada fase sin bloquear los demás frentes. Producir el siguiente resultado tangible, probarlo y registrar rutas, cantidades y commit. La prioridad es el resultado lingüístico almacenado y ejecutado, no el volumen de documentación.


## Responsabilidad específica de Carpeta 3
Carpeta 3 es propietaria de la interpretación lingüística y contextual de COMPRENSIÓN-30: desarrolla las siete capacidades funcionales, integra evidencias y razona sobre escritos completos. La adquisición primaria, custodia y emisión de snapshots de datos corresponde a Carpeta 2/Área 1 según sus contratos; esta separación de responsabilidades no obliga a Carpeta 3 a esperar esos paquetes para desarrollar o probar trabajo independiente. Puede avanzar con fixtures propios/sintéticos claramente etiquetados, entradas disponibles y corpus externos admitidos por la política específica de Área 3. Cuando los paquetes originales persistidos estén disponibles, los consume mediante los contratos acordados y los usa para las pruebas e integraciones que dependan de ellos. Nunca contabiliza datos sintéticos o externos como corpus humano propio ni como gold.


## Decisión operativa posterior — desarrollo paralelo y datasets externos autorizados

El propietario del proyecto ha indicado expresamente que las tres áreas deben avanzar simultáneamente y que los recursos externos lícitos pueden utilizarse también para entrenamiento y evaluación, no solo como referencia. Esta decisión sustituye cualquier lectura serial de la prioridad anterior. Mantener gates y contadores independientes: un bloqueo de cobertura en un idioma no detiene mejoras de comprensión en los idiomas/datos disponibles; la ausencia de validación humana no invalida pruebas automáticas, pero impide presentarlas como comprensión humana demostrada.

### Fuente externa candidata revisada: LitBank

- Repositorio oficial: https://github.com/dbamman/litbank
- Licencia declarada del dataset: Creative Commons Attribution 4.0 International (CC BY 4.0); conservar atribución, enlace de licencia y aviso de cambios.
- Fenómenos cubiertos: entidades literarias, eventos, correferencia de entidades y atribución de citas/diálogo; aproximadamente 210.532 tokens anotados en muestras de 100 obras en inglés.
- Uso previsto: referencia estructural y, tras normalizar/validar formato y procedencia, entrenamiento/evaluación de los fenómenos que cubre. No extrapolar cobertura multilingüe: es inglés.
- Los textos de origen se describen como procedentes de Project Gutenberg. La licencia del dataset no sustituye la comprobación del estado jurídico de cada texto fuente en la jurisdicción aplicable. No redistribuir texto fuente ni artefactos derivados si su licencia/estatus individual no lo permite.
- No mezclar LitBank con datos humanos propios, datos sintéticos del proyecto ni gold interno; identificar el origen y el split de cada registro.

### Fuente externa revisada con restricción

GLUCOSE declara licencia CC BY-NC 4.0. No incorporarlo a entrenamiento/evaluación hasta verificar que el uso del proyecto es no comercial y compatible con las condiciones; no asumir que NC equivale a permiso comercial.
