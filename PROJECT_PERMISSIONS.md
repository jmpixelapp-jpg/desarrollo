> **ADENDA OPERATIVA VIGENTE — 2026-12-12**
>
> Esta instrucción posterior del propietario limita el alcance operativo de las autorizaciones generales históricas de este documento. Se permite consultar referencias externas lícitas para investigar y desarrollar componentes originales e independientes. La consulta de referencia no autoriza descargar, importar, copiar, almacenar, procesar como corpus, adaptar ni reutilizar contenido externo en corpus, fixtures, datasets, calibración, evaluación o entrenamiento. No utilizar extractos ni derivados textuales externos como datos del proyecto.
>
> Para todas las áreas, continuar el desarrollo con implementaciones propias y datos originales del proyecto que estén admitidos, además de fixtures sintéticos claramente identificados. Los pipelines de adquisición, preparación o entrenamiento con corpus externos quedan deshabilitados. Las autorizaciones generales anteriores se conservan como historial, pero no prevalecen sobre esta restricción operativa posterior. Solo una revisión explícita y documentada del propietario puede modificarla.
>
> Se mantienen los controles de licencias, privacidad, procedencia, seguridad, cuarentenas y separación de particiones; la consulta externa como referencia no debe copiar código, modelos, pesos ni implementaciones de terceros.

# Autorización transversal del propietario — textos y corpus externos

**Vigencia:** 2026-12-06 · **Ámbito:** repositorio completo, áreas 1 (RUNTIME-30), 2 (DATA-30), 3 (COMPRENSIÓN-30) y componentes compartidos.

El propietario autoriza a todo el proyecto a utilizar textos, obras, corpus y otros datos lingüísticos externos como insumos para desarrollar componentes propios. Según los derechos y términos aplicables a cada recurso, el uso puede comprender búsqueda, adquisición, descarga, almacenamiento privado, catalogación, preparación, procesamiento, análisis, extracción de señales, desarrollo, entrenamiento o ajuste de componentes propios, calibración, pruebas, regresión y evaluación. El permiso es transversal y no está limitado a una carpeta o área. No existe una prohibición general «reference-only» ni «test-only». No volver a pedir al propietario una autorización general para utilizar textos o corpus externos: ya está concedida; verificar en cada caso los derechos de la fuente y la finalidad concreta.

Esta autorización del propietario **no sustituye ni amplía los derechos de terceros**. Cada fuente, obra, edición, traducción, transcripción/OCR, anotación, compilación y release debe revisarse para la operación concreta. Registrar procedencia, versión, licencia/permiso, jurisdicción cuando corresponda, atribución, condiciones de acceso, privacidad, finalidad, particiones, retención y checksum. Si los derechos o términos no cubren un uso, bloquear esa fuente para esa operación concreta y buscar una alternativa; no convertir un bloqueo puntual en prohibición global.

La autorización cubre datos, no implementaciones: no autoriza copiar ni incorporar código, software, bibliotecas, APIs, servicios funcionales, motores, modelos preentrenados o pesos de terceros. Los componentes del proyecto siguen siendo propios. Tampoco convierte datos externos en escritos originales del proyecto, autoría propia, corpus humano propio ni etiquetas gold; no libera cuarentenas históricas ni acredita operaciones no ejecutadas.

## Reglas específicas por área y pipeline

- **Áreas 1, 2 y 3:** pueden utilizar fuentes externas admitidas para desarrollar y mejorar sus componentes propios, dentro de sus responsabilidades y contratos.
- **DATA-30 (2/):** DATA-159 documenta el circuito de adquisición y uso de materiales externos. El intake de originales humanos propios conserva requisitos separados de autoría, firmas y aceptación.
- **COMPRENSIÓN-30 (3/):** su política específica desarrolla esta autorización y mantiene la cuarentena de los 29 archivos históricos hasta liberación individual documentada.
- **RUNTIME-30 (1/):** los pipelines concretos de entrenamiento estadístico y neuronal privado mantienen sus autorizaciones y allowlist específica versionada y ampliable. No existe límite de cantidad de fuentes ni de obras por idioma; cada obra debe superar una verificación individual de derechos antes de adquisición/entrenamiento. Esa regla específica no limita el permiso transversal de DATA-30, COMPRENSIÓN-30 ni otros usos de desarrollo permitidos por los derechos de cada fuente.

En caso de conflicto, aplicar esta autorización transversal al permiso general de desarrollo con datos externos y conservar las reglas más específicas de cada pipeline, fuente, release, privacidad, seguridad y distribución cuando regulen una operación concreta. Las antiguas notas «reference-only», «solo referencia», «test-only» o «no corpus externos» quedan sustituidas como prohibiciones generales y se conservan únicamente como registros históricos. Las cuarentenas, exclusiones de fuentes concretas y bloqueos técnicos específicos permanecen vigentes dentro de su alcance.



## Anexo — autorizaciones específicas por área y pipeline

Las siguientes condiciones específicas se conservan además de la autorización transversal anterior. No limitan el permiso general de otras áreas; solo delimitan las fuentes, operaciones, controles y aceptación de la sección correspondiente.

### RUNTIME-30 — autorización específica de entrenamiento y evaluación

**Ampliación expresa del 2026-12-06:** el propietario autoriza el diseño, implementación y entrenamiento privado de los motores estadístico y neuronal propios de RUNTIME-30 con tantas fuentes como sean necesarias, sin límite de cantidad ni de obras por idioma. Cada obra/recurso debe verificarse individualmente como CC0 1.0 o dominio público comprobable y añadirse a la allowlist versionada antes de adquisición. La autorización completa, sus límites de licencia, privacidad, checkpoints y evaluación están en [RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md](1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md). No se requiere autorización adicional por cada nueva fuente.

**Políticas de corpus y entrenamiento vigentes:** `OWNER-CC0-PD-TRAINING-2026-12-05` (estadístico) y `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` (motor neuronal propio)  
**Política de evaluación vigente:** `1/docs/RUNTIME30_AI_EVALUATION_POLICY.md`  
**Ámbito:** exclusivamente RUNTIME-30 (`1/`).

#### Autorización expresa y allowlist versionada ampliable

El propietario autoriza utilizar textos auténticos para entrenar y mejorar componentes lingüísticos desde la allowlist versionada, que puede ampliarse sin solicitar una autorización adicional por cada fuente:

`1/data/external-corpus/authorized-literature-sources-v1.json`

El registro vigente contiene 141 entradas para los 30 idiomas base: 102 archivos de obras del repositorio `tideswellgroup/multilingual-classics-markdown` fijado a un commit, 31 archivos CC0 del recolector de oraciones de Common Voice (incluidas las dos variantes noruegas), siete obras de Project Gutenberg y un escaneo indonesio de dominio público. No son 141 libros: las 31 entradas de Common Voice son archivos de oraciones y el escaneo indonesio requiere OCR. La distribución actual es desigual entre idiomas y debe medirse en cada ejecución. Las entradas son candidatas registradas, no una afirmación de adquisición ni entrenamiento: cada una debe superar comprobaciones de identidad, idioma, licencia, derechos, edición, jurisdicción e integridad antes de entrar al entrenamiento. Las notas de OCR y edición se conservan como señales de calidad; ninguna entrada se considera entrenada hasta superar adquisición e integridad. El registro puede crecer sin límite de fuentes ni de obras por idioma.

Esta autorización sustituye la restricción anterior de uso exclusivo para pruebas y permite ampliar la allowlist sin límite de cantidad. No habilita adaptadores genéricos que evadan la verificación por obra.

#### Usos permitidos

- Adquirir todas las obras verificadas de la allowlist ampliable y utilizarlas para entrenamiento estadístico, neuronal y especialista privado de RUNTIME-30, conforme a las autorizaciones específicas.
- Crear perfiles estadísticos privados derivados, incluyendo el perfil de frecuencias de n-gramas Unicode que el runtime ya consume como evidencia ortográfica.
- Entrenar checkpoints y pesos de un modelo neuronal multilingüe propio en entorno privado, con trazabilidad y controles de memorización, conforme a `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`.
- Ejecutar pruebas del runtime con los textos auténticos y verificar la integración del perfil entrenado.
- Conservar en la salida derivada metadatos de procedencia, licencias, jurisdicción, hashes SHA-256, contadores y métricas agregadas.
- Usar el perfil como **evidencia candidata** del runtime; nunca convertir automáticamente sus puntuaciones en asignación de idioma o en validación lingüística.

#### Límites obligatorios

- La autorización de entrenamiento no convierte estos libros en corpus anotado ni en etiquetas gold. El material no anotado sirve para exposición, análisis exploratorio y pruebas de ejecución, no como referencia automática de corrección.
- El perfil estadístico ya entrenado es ortográfico: no es un modelo neuronal ni aprende por sí solo morfología, sintaxis, semántica, traducción, pragmática o competencia cultural. El motor neuronal propio está autorizado por separado, pero no se considera implementado ni entrenado hasta que existan artefactos y evaluación verificables.
- La muestra indonesia procede de OCR sin revisión independiente; debe quedar identificada como tal.
- Aunque ahora se admiten múltiples obras por idioma, la diversidad de géneros, dialectos, épocas y registros debe medirse; el número de obras por sí solo no demuestra capacidad general.
- No copiar código de terceros. Los modelos y scripts del proyecto deben ser implementaciones propias.

#### Fuentes y usos que siguen bloqueados

Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. Se excluyen CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified y cualquier derecho dudoso. No se aprueba automáticamente ningún corpus por su nombre: Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier otra fuente deben superar la verificación individual CC0/dominio público y quedar registradas en la allowlist. La autorización del propietario ya cubre la incorporación de nuevas fuentes; no se requiere permiso adicional por cada una.

#### Privacidad, almacenamiento y artefactos

- Texto bruto solo en memoria; PDF/imágenes OCR solo en temporales privados con permisos restrictivos.
- Eliminar los textos temporales al completar la adquisición/entrenamiento.
- No versionar, imprimir ni subir corpus bruto, frases, extractos, OCR o anotaciones derivadas.
- Se permite conservar perfiles estadísticos derivados con hashes de n-gramas/frecuencias y checkpoints/pesos neuronales propios, junto con metadatos, licencias, hashes y métricas agregadas. Todos permanecen privados y separados de los textos fuente; los pesos requieren auditoría de memorización antes de distribuirse.
- Los artefactos CI públicos no pueden contener corpus, perfiles privados ni checkpoints/pesos; solo hashes, metadatos no sensibles y métricas agregadas. Los artefactos privados de entrenamiento se retienen de forma limitada y documentada.
- No incorporar automáticamente el perfil al producto empaquetado: primero validar el formato, la integridad y su comportamiento en el runtime.

#### Evaluación y aceptación del producto

No habrá validación humana externa obligatoria para RUNTIME-30. El asistente de IA asume la evaluación lingüística interna de morfología, sintaxis, semántica, relaciones, pragmática, ambigüedad, variantes e integración; también debe detectar fallos, corregirlos, ejecutar regresiones y documentar evidencia.

La aceptación operativa se basa en la política `RUNTIME30_AI_EVALUATION_POLICY.md`: cobertura funcional ejecutada, casos de evaluación por fenómeno/idioma/variante, pruebas adversariales, abstención adecuada, evidencia trazable y regresiones técnicas aprobadas. Los casos creados/anotados por IA se etiquetan `ai-reference` o `internal-evaluation`, nunca `human-gold` ni `independent-gold`.

Mantener separados entrenamiento, ejecución de runtime, evaluación IA, CI y certificación humana. La certificación humana queda `not-required` / `not-in-scope` y no bloquea el producto. No inventar validadores humanos, credenciales, consenso ni resultados. No declarar comprensión completa/universal cuando la cobertura medida no lo demuestre.

 
 ---

### DATA-30 — autorización específica de adquisición y fuentes
 
 **Identificador:** `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`  
 **Política operativa:** [DATA-159 — autorización expresa para utilizar materiales lingüísticos externos](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)  
 **Ámbito:** exclusivamente Área 2 / carpeta `2/`.
 
 El propietario autorizó buscar, adquirir, descargar, almacenar privadamente, preparar, procesar y utilizar materiales lingüísticos externos para el desarrollo real de los componentes propios, incluido entrenamiento y evaluación, siempre que la licencia, el dominio público o el permiso del titular cubra cada operación concreta. La autorización general ya está concedida; no volver a solicitarla. Cada obra, release, edición, traducción, transcripción/OCR, anotación y compilación conserva revisión de derechos, jurisdicción, procedencia, condiciones de acceso, privacidad, atribución y hash.
 
 **Fuentes operables por estado del registro:** Common Voice v27.0 permite únicamente el campo `sentence` CC0-1.0, con manifiesto oficial y attestation por locale; Wikisource requiere revisión por obra/jurisdicción y pin exacto de página, revisión y licencia de transcripción. PleIAs permanece bloqueado para adquisición full-text mientras no exista lector seguro que supere el límite de row-group y verifique el shard; los imports y artefactos históricos Tatoeba no son reutilizables. Cualquier otra fuente necesita evaluación y entrada source-specific en el registro antes de su uso.
 
 Los corpus externos permanecen separados de los escritos originales del proyecto, del intake humano propio, de los escritos asistidos por IA y de los datos sintéticos. No aumentan la cobertura de los 194 slots propios ni se convierten en gold. El permiso de entrenamiento no implica permiso de redistribución ni integración automática al producto. No copiar código, bibliotecas, servicios, APIs, modelos ni pesos de terceros; los importadores, entrenadores y motores siguen siendo propios. No eludir autenticación, cuotas ni condiciones de acceso.
 
 Los materiales históricos que tengan una decisión específica de cuarentena permanecen en ella; la autorización general de nuevas adquisiciones no los libera retroactivamente.


---

### COMPRENSIÓN-30 — autorización específica del área

**Política específica vigente:** 3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md  
**Identificador:** OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06  
**Ámbito:** exclusivamente 3/ — COMPRENSIÓN-30.

El propietario confirma y reafirma el 6 de diciembre de 2026 la autorización para utilizar corpus y datos textuales externos en el desarrollo de COMPRENSIÓN-30, incluidos adquisición, procesamiento, entrenamiento de componentes propios, calibración, regresión y evaluación, siempre que los derechos, licencias, permisos y términos de cada fuente cubran la operación concreta.

Esta autorización es independiente de la allowlist cerrada de RUNTIME-30 descrita arriba: no la amplía ni la modifica. Tampoco autoriza incorporar software, código, bibliotecas, APIs, servicios, motores, modelos preentrenados o pesos de terceros. Los algoritmos y componentes funcionales de COMPRENSIÓN-30 siguen siendo propios.

La autorización del propietario no equivale a aprobación automática de todas las fuentes. Cada obra, release, anotación y finalidad debe pasar la revisión individual de procedencia, licencia, privacidad, condiciones de acceso y custodia descrita en la política específica de Área 3. Los materiales históricos en cuarentena no quedan liberados automáticamente.
