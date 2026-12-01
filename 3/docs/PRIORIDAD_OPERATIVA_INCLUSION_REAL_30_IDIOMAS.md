# Prioridad maestra del proyecto: 30 idiomas, datos originales e interpretación

**Vigencia:** 2026-12-01  
**Alcance cerrado:** exactamente 30 idiomas base.  
**Orden obligatorio:** 1) inclusión efectiva de los 30 idiomas; 2) obtención y almacenamiento de datos originales en los 30; 3) interpretación de esos datos en los 30.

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
Solo después de cerrar la Fase 1, producir y almacenar lotes originales creados por el proyecto, directamente en cada idioma (no traducir una semilla común, no copiar corpus ni incorporar contenido de terceros). Los lotes deben cubrir los 30 idiomas simultáneamente y variar tema, intención, género, longitud, registro y estructura. Cada registro tendrá ID, idioma, tarea, escenario, lote, texto no vacío, fecha, procedencia y estado.

Los textos redactados por el asistente son **datos sintéticos originales de prueba**: son activos reales almacenados y utilizables para probar el sistema, pero no deben etiquetarse como respuestas humanas, datos humanos auténticos ni validación por hablantes nativos. No inventar autores humanos, consentimiento, fuentes, revisiones ni certificaciones. Mantener contadores separados para textos creados, textos revisados y datos humanos (si algún día se incorporan con autorización).

**Puerta de salida:** existen archivos con contenido original y no vacío para cada uno de los 30 idiomas; hashes calculados sobre los bytes almacenados; pruebas de cobertura, unicidad, escritura y procedencia; cantidades visibles por idioma.

### Fase 3 — Carpeta 3: interpretación de los datos obtenidos
Consumir los registros reales almacenados en la Fase 2. Implementar y ejecutar análisis por idioma: lectura/decodificación, normalización segura, segmentación, extracción de rasgos, métricas, interpretación y evaluación. Cada resultado debe enlazar al registro de origen, versión del analizador, idioma, evidencia y estado. No declarar una interpretación realizada si solo existe el módulo, fixture o test sin ejecución sobre los datos del lote.

**Puerta de salida:** informes reproducibles de interpretación para los 30 idiomas, con resultados, errores, límites y cobertura por idioma.

## Reglas de ejecución
- No trabajar en la Fase 2 mientras la Fase 1 tenga idiomas sin implementar o probar.
- No priorizar variantes regionales, nuevas taxonomías o infraestructura secundaria antes de completar las tres fases base de los 30 idiomas.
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
Leer esta prioridad antes de cualquier tarea. Consultar el estado real de los 30 idiomas. Trabajar exclusivamente en la primera fase incompleta. Producir el siguiente resultado tangible, probarlo y registrar rutas, cantidades y commit. La prioridad es el resultado lingüístico almacenado y ejecutado, no el volumen de documentación.


## Responsabilidad específica de Carpeta 3
Carpeta 3 solo lidera la Fase 3: interpretar datos originales persistidos por Carpeta 2. No debe desplazar las Fases 1 y 2 ni confundir módulos, fixtures o datos sintéticos con corpus humano auténtico.
