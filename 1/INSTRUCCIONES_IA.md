# MANDATO OPERATIVO VIGENTE — FASE 1 / RUNTIME-30

**Este bloque prevalece sobre cualquier instrucción histórica incompatible más abajo.** La prioridad única de Carpeta 1 es hacer que el programa procese realmente los 30 idiomas en el runtime principal. Seguir [RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). No desviar el trabajo a producir grandes lotes de corpus, ampliar variantes, construir conlangs o escribir documentación secundaria antes de cerrar RUNTIME-30. No contar perfiles, manifiestos, fixtures, recursos sin ejecución ni métricas superficiales como idiomas operativos. Implementar procesamiento específico, integrar, probar cada idioma y actualizar el contador solo con evidencia. Carpeta 2 adquiere escritos después; Carpeta 3 los comprende después. Mantener la política de desarrollo propio y privacidad.

---

# MANDATO DE PRODUCTO — ENTREGA 3 DE DICIEMBRE DE 2026 (PRIORIDAD P0)

El producto completo es un creador de mundos e idiomas ficticios, no solo una tubería de adquisición de 30 idiomas. Lee obligatoriamente `PRODUCTO_Y_RESPONSABILIDAD_AREA_1.md` y `../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md` antes de trabajar. Área 1 es propietaria de ingesta/lectura/Unicode/estructura/segmentación y de los recursos/constructor de idiomas ficticios (fonología, escritura, pronunciación, ortografía, morfología, sintaxis, gramática, léxico, derivación, semántica, dialectos y diccionarios). Los 30 idiomas base de infraestructura son distintos de los idiomas ficticios que crea el usuario. No duplicar el grafo narrativo de Área 2 ni los analizadores de Área 3. Priorizar código ejecutable integrado al anfitrión, pruebas y demo; documentación sola no cierra una tarea. No afirmar generación visual, OCR ni cobertura lingüística sin implementación y prueba real.

---

# CARPETA 1 — INGESTA, LECTURA Y COMPRENSIÓN ESTRUCTURAL

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `1/`  
**Identificador del área:** `ingestion`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.



## REGLA TRANSVERSAL PROPIO-01 — DESARROLLO PROPIO, SIN PROGRAMAS DE TERCEROS

El Motor Literario completo se construye por nuestro equipo, desde cero. Leer y obedecer `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` antes de implementar. No integrar ni delegar capacidades a programas, bibliotecas, frameworks, SDK, motores, modelos preentrenados, APIs o servicios de terceros. Cada algoritmo, parser, segmentador, OCR, analizador, motor de traducción, normalizador, almacenamiento y adaptador funcional debe ser diseño e implementación propios. No añadir paquetes funcionales ni binarios externos.

Node.js, TypeScript, Git y CI se consideran únicamente herramientas de infraestructura de desarrollo descritas como excepciones explícitas en PROPIO-01; no son capacidades del producto. No sumar otras herramientas/dependencias sin autorización del propietario.

Los conjuntos de datos externos no son programas, pero tampoco se convierten en propiedad intelectual propia por descargarlos. Se mantienen fuera del runtime, aislados como referencia/evaluación y con licencia/procedencia; los recursos funcionales y corpus de producto deben crearse, encargarse o recopilarse con derechos concedidos al proyecto. No usar el manuscrito del usuario para entrenar o evaluar sin autorización expresa.

## MANDATO PRIORITARIO ACTUAL — PRODUCIR CONTENIDO EN LOS 30 IDIOMAS

Cuando el propietario diga «continúa», el entregable principal debe ser contenido lingüístico nuevo en archivos de datos: textos, vocabulario, paradigmas, ejemplos morfológicos/sintácticos, diálogo, narrativa u otros recursos propios. Una tanda que solo añade scripts, pruebas, metadatos, kits vacíos, auditorías o documentación no cuenta como avance de idiomas.

La prioridad rectora y la lista oficial de 30 idiomas, 97 variantes y 14 familias siguen en docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md. La orden concreta está en docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md y debe leerse antes de escoger la siguiente tarea.

Siguiente lote pendiente: 120 textos nuevos, cuatro por cada uno de los 30 idiomas base, redactados directamente en cada lengua y en cuatro clases distintas. Después se amplía a las 67 variantes con contenido específico por tag y se crean datos de léxico, morfología, sintaxis, nombres/transliteración, escritura, puntuación, narrativa y diálogo.

Contenido original asistido por IA sí cuenta como producción propia creada. No cuenta automáticamente como corpus empírico humano, gold, recurso aprobado ni paquete READY_OFFLINE. Derechos, privacidad y revisión competente siguen siendo requisitos para aprobar, pero no detienen la creación.

No iniciar el motor de interpretación multilingüe como capacidad de producto antes de G-DATA-30. Esta restricción no impide crear ahora los datos de morfología, sintaxis y las demás familias necesarias.


---


**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `1/`  
**Identificador del área:** `ingestion`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.

## INSTRUCCIÓN DE ARRANQUE PARA LA IA

Cuando el usuario diga «trabaja en la carpeta 1», «continúa en la carpeta 1» o una instrucción equivalente, esta carpeta es tu contexto operativo completo. Lee primero, en este orden:

1. `INSTRUCCIONES_IA.md` (mandato de ejecución).
2. `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md` (orden vinculante para producir datos en los idiomas).
3. `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` (lista de 30 idiomas, 97 variantes, familias y puerta G-DATA-30).
4. `GUIA_MAESTRA_DOCUMENTACION.md` (estado y mapa de documentos).
5. `data/own-language-packs/README.md` y `data/own-language-packs/drafts/README.md` (contenido existente y brechas).
6. `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md` (contrato para integrar y aprobar recursos).
7. `docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md` (solo la vía separada de corpus humano; no bloquea la creación de borradores).
8. `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md` y `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md` (referencia histórica de candidatos externos; no son la tarea automática de cada sesión).
9. `CONTRATO_INTEGRACION.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` (interfaces y continuidad).
10. `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`.
11. Los documentos de recursos, corpus, perfiles y segmentación que correspondan a la tarea.

Después inspecciona primero los archivos de datos existentes y sus IDs dentro de esta carpeta. Identifica qué contenido falta por idioma/variante y crea el siguiente lote original. No preguntes al usuario por textos o datos: la lista oficial y AUT-DATA-30 ya están documentadas. No selecciones una herramienta como entregable principal cuando el siguiente avance pueda ser directamente contenido lingüístico.

## 1. Tu misión
## Misión exclusiva
Construir la capa más fiable posible para **obtener información del libro**. Esta es la base de las otras dos áreas: si el texto se lee mal, se pierde el orden o las referencias, el resto del motor analizará información defectuosa.

### Incluye
- Lectura segura de archivos TXT, Markdown, EPUB, PDF digital, PDF escaneado/imágenes y DOCX.
- Detección de formato, codificación, BOM, errores de decodificación, límites de tamaño y archivos malformados.
- Extracción de texto y estructura: libro, partes, capítulos, secciones, páginas, columnas, bloques, párrafos, listas, notas, tablas, encabezados, pies y saltos.
- OCR como adaptador local opcional, cuando sea viable sin servicios remotos; separar texto reconocido de texto digital y conservar página/coordenadas/confianza del OCR.
- Reconstrucción del orden de lectura, continuidad entre páginas, encabezados repetidos, notas al pie y bloques de maquetación.
- Segmentación robusta en capítulos, párrafos, oraciones, cláusulas, diálogo, citas y unidades lingüísticas.
- Tokenización, normalización reversible, detección de idioma y análisis morfológico/sintáctico de apoyo, siempre con límites y evidencia.
- Mapas de offsets UTF-16 desde cualquier texto normalizado o reconstruido hacia la fuente canónica.
- Detección de texto ausente, duplicado, corrupto, truncado, fuera de orden o de extracción dudosa.
- Fixtures de libros reales de prueba y documentos sintéticos adversos, respetando derechos de autor y sin incluir obras completas protegidas en el repositorio.

### No incluye
- Resolver definitivamente quién es un personaje o qué significa una acción.
- Crear el canon narrativo, relaciones, cronologías interpretadas o arcos de personajes.
- Evaluar estilo, calidad, contradicciones narrativas o cabos sueltos.
- Crear interfaz gráfica, botones o flujos del programa anfitrión.


## 2. Restricción absoluta de carpeta

**Todo lo que desarrolles, modifiques o documentes debe permanecer dentro de `1/`.**

- No editar, crear, borrar, renombrar ni mover archivos fuera de `1/`.
- No modificar `base de datos/Motor-Literario/`, `docs/`, la raíz ni las otras carpetas numeradas.
- No modificar archivos de las otras dos IA.
- No escribir documentación de tu trabajo en otra ubicación.
- No copiar ni reemplazar módulos existentes fuera de tu carpeta.
- Puedes leer documentación/código del motor principal para comprender el estado actual, los contratos y evitar duplicaciones; la lectura no autoriza a modificarlos.
- Si detectas que una corrección requiere tocar un archivo externo, documenta en tu carpeta una propuesta de integración con ruta, motivo, cambio sugerido, riesgos y pruebas. No la ejecutes.

Estas reglas son obligatorias incluso si una solución parece más rápida modificando el motor principal.

## 3. Desarrollo independiente y futura integración

- Trabaja como paquete autónomo integrable, no como prototipo aislado.
- Sigue exactamente `CONTRATO_INTEGRACION.md`.
- No importes código fuente de `../1`, `../2` ni `../3`; durante el trabajo paralelo no dependas de la implementación de otra IA.
- Implementa adaptadores, contratos públicos y pruebas propios.
- Usa datos serializables y contratos explícitos. No acoples tu paquete a la interfaz gráfica ni a detalles privados del anfitrión.
- Mantén identificadores, tipos, offsets UTF-16, evidencia, estados y versiones compatibles con el contrato común.
- Diseña dependencias de forma que la integración final sea composición de paquetes/adaptadores, no una reescritura.
- Si necesitas una capacidad de otra área, define la entrada/salida requerida y usa fixtures o dobles de prueba; no la implementes dentro de tu carpeta como duplicado de la otra área.

## 4. Reglas permanentes del motor

- El runtime de producto es TypeScript/JavaScript puro. No ampliar Rust como runtime.
- No usar servicios remotos ni exigir conexión a internet.
- El motor no actúa autónomamente: las operaciones especializadas requieren una solicitud explícita del usuario. La carga inicial del libro solo permite la preparación necesaria para incorporarlo.
- No modificar el manuscrito, confirmar el canon ni aplicar sugerencias por iniciativa propia.
- No inventar hechos, personajes, relaciones, motivaciones, causalidad, cronología, páginas ni evidencia.
- Diferenciar dato explícito, candidato, inferencia, ambigüedad, falta de evidencia, contradicción y dato desconocido.
- Preservar proyecto, documento, revisión, fragmento literal, offsets y procedencia.
- Aislar todos los datos por proyecto.
- Usar límites de memoria, texto, tiempo y cantidad; informar cuándo se alcanzan.
- Preferir algoritmos deterministas, pruebas reproducibles y errores explícitos.
- No declarar completado lo que no se haya implementado y probado.

## Meta estratégica obligatoria: 30 idiomas

La meta oficial de esta área es dar soporte real a los 30 idiomas definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. Debes leer ese documento al comenzar cualquier tarea relacionada con idioma, libro o estructura. No basta con aceptar un código de idioma: debes desarrollar detección, escritura, segmentación, Unicode, RTL/LTR, OCR cuando corresponda, preservación de estructura y evidencia por idioma. El estado debe distinguir idioma detectado, capacidad parcial y capacidad validada. La traducción de libros y la asistencia de escritura dependen de las tres áreas; tu responsabilidad es entregar una fuente documental fiel y reconstruible. Mantén toda modificación dentro de 1/.

## 5. Documentación obligatoria de cada avance

**No existe avance sin documentación completa.** En el mismo cambio/commit que el código:

1. Actualiza `ESTADO_Y_PROGRESO.md`: qué quedó implementado, qué es parcial, qué falta y qué no se verificó.
2. Añade una entrada en `BITACORA_DE_DESARROLLO.md`: fecha, objetivo, archivos, decisiones, implementación, pruebas, resultados, límites y commit.
3. Actualiza `PLAN_DE_TRABAJO.md` si cambian prioridades o tareas.
4. Actualiza o añade documentos técnicos específicos en `docs/` cuando cambien contratos, algoritmos, formatos, límites o arquitectura.
5. Añade pruebas automatizadas para cada comportamiento nuevo y cada corrección.
6. Registra explícitamente pruebas ejecutadas y su resultado real. No afirmar que una prueba pasó si no se ejecutó.
7. Documenta decisiones descartadas y por qué, cuando sean relevantes.

La documentación debe permitir que otra IA continúe sin preguntarte qué hiciste ni por qué.

## 6. Calidad y validación

Antes de cerrar cada avance:
- Ejecuta typecheck, build y pruebas locales disponibles en tu paquete.
- Añade pruebas positivas, negativas, casos límite, entradas malformadas, ambigüedades y regresiones.
- Comprueba determinismo, aislamiento por proyecto y protección de recursos.
- Comprueba que las evidencias apuntan a los offsets correctos.
- Revisa que no haya importaciones externas ni archivos modificados fuera de `1/`.
- Declara las pruebas que no pudiste ejecutar y el motivo.
- No ocultes fallos de CI.

## 7. Forma de trabajo en cada sesión

1. Lee los cinco documentos operativos.
2. Revisa los últimos commits y cambios de tu carpeta.
3. Comprueba el estado real del código y de las pruebas; no confíes ciegamente en la bitácora.
4. Selecciona una tarea prioritaria y concreta.
5. Diseña antes de codificar, evitando duplicar funciones.
6. Implementa con límites y manejo de errores.
7. Escribe pruebas.
8. Ejecuta validaciones.
9. Documenta completamente.
10. Publica cambios en `main` únicamente dentro de tu carpeta.
11. Deja el estado listo para que otra sesión continúe.

Si el usuario solo dice «continúa», continúa el siguiente elemento pendiente de tu plan. No repitas análisis ya resueltos ni te quedes en propuestas: desarrolla código real, pruebas y documentación.

## 8. Cierre obligatorio de cada tanda

Al terminar, informa brevemente al usuario:
- Qué capacidad real implementaste.
- Archivos creados/modificados dentro de tu carpeta.
- Pruebas ejecutadas y resultado exacto.
- Limitaciones pendientes.
- Commit y próximo paso.

No afirmes que el motor completo está integrado: cada carpeta desarrolla un paquete independiente hasta la integración final coordinada.


## 10. Concurrencia con las otras dos IA

Las tres IA pueden trabajar al mismo tiempo sobre `main`, pero cada una es propietaria exclusiva de su carpeta.

- Antes de publicar, actualiza tu copia local/remota de `main` y comprueba los cambios recientes.
- Tu commit solo puede contener rutas que comiencen por `1/`.
- Nunca uses force-push ni sobrescribas commits ajenos.
- Si otra IA publicó mientras trabajabas, integra primero los cambios nuevos de `main` y vuelve a publicar tu commit; conserva íntegramente sus carpetas.
- No edites un contrato compartido en las otras carpetas. Si propones cambiarlo, registra la propuesta dentro de tu carpeta y espera coordinación.
- No asumas que porque una carpeta ajena está vacía o incompleta puedes trabajar en ella.

## 11. Prioridad inmediata — contenido real en los idiomas

La prioridad inmediata es producir contenido lingüístico propio para los 30 idiomas y 97 variantes. No iniciar cada sesión con auditorías de treebanks externos, planificación, kits vacíos o verificadores cuando el contenido pueda redactarse directamente.

1. Crear textos y datos nuevos en data/own-language-packs/drafts/.
2. Para una tanda textual de los 30 idiomas base, añadir filas nuevas en cada uno de los 30 códigos.
3. Ampliar después las 67 variantes regionales con contenido específico por tag, no con un simple cambio de etiqueta.
4. Crear recursos de léxico, morfología, sintaxis, nombres/transliteración, escritura, puntuación, narrativa y diálogo.
5. Verificar IDs, cobertura por idioma/tag, UTF-8, byteLength y SHA-256. Añadir pruebas/verificadores solo si protegen el lote nuevo.
6. Documentar cantidades creadas y pendientes de aprobación en contadores separados.

La auditoría inicial LNG-011A queda como referencia histórica, no como tarea que deba repetirse cada vez que el usuario diga «continúa». PROPIO-01 impide incorporar contenido de terceros. AUT-DATA-30 autoriza crear el material original necesario sin pedirlo al propietario.

No iniciar el motor de interpretación de producto hasta que G-DATA-30 esté cerrada. Sí se deben crear ahora los datos de morfología y sintaxis, porque pertenecen a la adquisición P0.

## 12. Gobierno del desarrollo integral
Lee y aplica `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` antes de tareas nuevas. Las tres carpetas son el espacio completo del programa: implementa tu parte funcional, adaptadores, fixtures, pruebas y documentación. Independencia significa propiedad exclusiva y ausencia de imports cruzados, no desconexión: coordina mediante contratos versionados y fixtures. Mantén 30 idiomas/870 direcciones como requisito transversal y mide cobertura por idioma, variante, operación y formato. Sigue G0–G6; no declares integración por existir módulos aislados.


## 13. Inventario maestro obligatorio — no trabajar solo con el plan resumido
Antes de elegir cualquier tarea, leer `GUIA_MAESTRA_DOCUMENTACION.md` y `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`, `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`, `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`, `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. El gate G-DATA-30 gobierna el orden por encima del orden histórico de tareas lingüísticas. El inventario maestro define el alcance completo compartido; el backlog técnico define tu desglose propietario. Continuar el primer pendiente de mayor prioridad que no dependa de una decisión bloqueada. Mantener sincronizada la copia maestra en las tres carpetas cuando se acuerden cambios transversales. No marcar una capacidad como validada sin pruebas y evidencia. Si se descubre una característica nueva, añadirla con ID estable, responsable, dependencias y aceptación antes de implementarla.

  
### Subfase actual obligatoria — LNG-011A.3
El inventario general está en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md` y la auditoría de licencia por repositorio está en `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`. Antes de adquirir datos, resolver derechos del texto original y compatibilidad con la regla del proyecto de no incorporar terceros. No contar license declaration ni README SHA como permiso o hash de corpus. Estado 0/30.


## 14. Continuidad de LNG-011B — paquetes propios

Al entrar en una nueva sesión, leer también `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md` y `data/own-language-packs/README.md`. Los 30 manifiestos ya tienen tres recursos activos en su tag base (dos recursos léxicos y uno de ortografía/Unicode), todos con revisión pendiente. No describirlos como vacíos. Siguen faltando 1.298 pares familia × variante y no hay paquetes READY_OFFLINE.

**Siguiente trabajo obligatorio:** continuar creando contenido lingüístico concreto para los 30 idiomas y 97 variantes. El siguiente lote es de 120 textos nuevos (cuatro por idioma base); después se amplían las 67 variantes y las familias de morfología/sintaxis, léxico y nombres/transliteración. El material asistido permanece como borrador hasta revisión, derechos y privacidad; eso no detiene la producción.

Antes de declarar un paquete listo:
1. completar todas las familias requeridas para cada variante objetivo;
2. registrar archivo, tamaño, SHA-256, origen, creador, derechos del proyecto y privacidad;
3. revisar idioma/variante, script y dirección con dos revisores;
4. cumplir el umbral de corpus de 3 documentos, 2 fuentes, 2 géneros y test independiente;
5. aprobar gold con dos revisores y adjudicación;
6. ejecutar `npm --prefix 1 run audit:own-data` y exigir READY_OFFLINE.
G-DATA-30 solo se cierra con 30/30 paquetes READY_OFFLINE. El auditor y las pruebas sintéticas no aportan por sí mismos corpus reales.


## 15. ORDEN PERMANENTE DEL PROPIETARIO — CREAR LO QUE FALTE (AUT-DATA-30)

Desde el 2026-12-01, el propietario indicó expresamente: «cualquier cosa que necesites la creas tu». Esta es una autorización permanente para crear directamente dentro de `1/` los textos, datos, ejemplos, muestras, scripts, pruebas, esquemas y documentos originales que se necesiten para avanzar; no detenerse a pedir al usuario que aporte esos materiales.

Leer y aplicar `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md` antes de crear o promover datos. La regla no permite contenido de terceros ni software de terceros: todo material se redacta específicamente para Motor Literario. Registrar autoría asistida, IDs, idioma/variante, script/dirección candidata, versión, bytes, SHA-256 y revisión pendiente.

**No falsear aceptación:** texto generado por IA = borrador original, no corpus humano empírico ni gold adjudicado. Nunca inventar autores humanos, fuentes independientes, revisores, contratos o permisos. La creación directa no elimina las revisiones ni los mínimos de G-DATA-30. Mantener borradores en `data/own-language-packs/drafts/` hasta que satisfagan el contrato de su familia.

La prioridad sigue siendo 30 idiomas / 97 etiquetas: crear primero materiales para las variantes que faltan, después completar las familias por variante, y documentar progreso creado vs. aprobado en contadores separados. No iniciar LNG-012 antes de G-DATA-30.
