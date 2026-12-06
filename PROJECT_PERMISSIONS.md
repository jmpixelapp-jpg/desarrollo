# Permiso del propietario — RUNTIME-30

**Ampliación expresa del 2026-12-06:** el propietario autoriza el diseño, implementación y entrenamiento privado de un motor neuronal multilingüe propio con las mismas 30 fuentes exactas de la allowlist. La autorización completa, sus límites de licencia, privacidad, checkpoints, evaluación y publicación están en [RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md](1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md). Esta ampliación modifica el límite anterior que restringía el entrenamiento externo al perfil estadístico: desde esta fecha también se permite entrenamiento neuronal propio, sin ampliar las fuentes autorizadas.

**Políticas de corpus y entrenamiento vigentes:** `OWNER-CC0-PD-TRAINING-2026-12-05` (estadístico) y `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` (motor neuronal propio)  
**Política de evaluación vigente:** `1/docs/RUNTIME30_AI_EVALUATION_POLICY.md`  
**Ámbito:** exclusivamente RUNTIME-30 (`1/`).

## Autorización expresa y lista cerrada

El propietario autoriza utilizar textos auténticos para entrenar y mejorar componentes lingüísticos únicamente desde la lista cerrada:

`1/data/external-corpus/authorized-literature-sources-v1.json`

La lista contiene exactamente 30 fuentes/idiomas: 27 obras del repositorio `tideswellgroup/multilingual-classics-markdown` fijado a un commit, con contenido CC0 1.0 y verificación individual de dominio público; dos obras de Project Gutenberg declaradas de dominio público en EE. UU.; y un escaneo indonesio de 1918 con evidencia de dominio público en Indonesia.

Esta autorización sustituye la restricción anterior de uso exclusivo para pruebas. No amplía la lista de fuentes ni habilita adaptadores genéricos.

## Usos permitidos

- Adquirir los 30 textos exactos de la allowlist y utilizarlos para entrenamiento estadístico y entrenamiento privado del motor neuronal propio de RUNTIME-30, conforme a las autorizaciones específicas.
- Crear perfiles estadísticos privados derivados, incluyendo el perfil de frecuencias de n-gramas Unicode que el runtime ya consume como evidencia ortográfica.
- Entrenar checkpoints y pesos de un modelo neuronal multilingüe propio en entorno privado, con trazabilidad y controles de memorización, conforme a `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`.
- Ejecutar pruebas del runtime con los textos auténticos y verificar la integración del perfil entrenado.
- Conservar en la salida derivada metadatos de procedencia, licencias, jurisdicción, hashes SHA-256, contadores y métricas agregadas.
- Usar el perfil como **evidencia candidata** del runtime; nunca convertir automáticamente sus puntuaciones en asignación de idioma o en validación lingüística.

## Límites obligatorios

- La autorización de entrenamiento no convierte estos libros en corpus anotado ni en etiquetas gold. El material no anotado sirve para exposición, análisis exploratorio y pruebas de ejecución, no como referencia automática de corrección.
- El perfil estadístico ya entrenado es ortográfico: no es un modelo neuronal ni aprende por sí solo morfología, sintaxis, semántica, traducción, pragmática o competencia cultural. El motor neuronal propio está autorizado por separado, pero no se considera implementado ni entrenado hasta que existan artefactos y evaluación verificables.
- La muestra indonesia procede de OCR sin revisión independiente; debe quedar identificada como tal.
- Un solo libro por idioma no proporciona diversidad suficiente de género, dialecto, época ni registro para declarar capacidad general.
- No copiar código de terceros. Los modelos y scripts del proyecto deben ser implementaciones propias.

## Fuentes y usos que siguen bloqueados

Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. Se excluyen CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified y cualquier derecho dudoso. No usar Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA ni fuentes no incluidas exactamente en la allowlist. Una fuente nueva requiere revisión y autorización específica.

## Privacidad, almacenamiento y artefactos

- Texto bruto solo en memoria; PDF/imágenes OCR solo en temporales privados con permisos restrictivos.
- Eliminar los textos temporales al completar la adquisición/entrenamiento.
- No versionar, imprimir ni subir corpus bruto, frases, extractos, OCR o anotaciones derivadas.
- Se permite conservar perfiles estadísticos derivados con hashes de n-gramas/frecuencias y checkpoints/pesos neuronales propios, junto con metadatos, licencias, hashes y métricas agregadas. Todos permanecen privados y separados de los textos fuente; los pesos requieren auditoría de memorización antes de distribuirse.
- Los artefactos CI públicos no pueden contener corpus, perfiles privados ni checkpoints/pesos; solo hashes, metadatos no sensibles y métricas agregadas. Los artefactos privados de entrenamiento se retienen de forma limitada y documentada.
- No incorporar automáticamente el perfil al producto empaquetado: primero validar el formato, la integridad y su comportamiento en el runtime.

## Evaluación y aceptación del producto

No habrá validación humana externa obligatoria para RUNTIME-30. El asistente de IA asume la evaluación lingüística interna de morfología, sintaxis, semántica, relaciones, pragmática, ambigüedad, variantes e integración; también debe detectar fallos, corregirlos, ejecutar regresiones y documentar evidencia.

La aceptación operativa se basa en la política `RUNTIME30_AI_EVALUATION_POLICY.md`: cobertura funcional ejecutada, casos de evaluación por fenómeno/idioma/variante, pruebas adversariales, abstención adecuada, evidencia trazable y regresiones técnicas aprobadas. Los casos creados/anotados por IA se etiquetan `ai-reference` o `internal-evaluation`, nunca `human-gold` ni `independent-gold`.

Mantener separados entrenamiento, ejecución de runtime, evaluación IA, CI y certificación humana. La certificación humana queda `not-required` / `not-in-scope` y no bloquea el producto. No inventar validadores humanos, credenciales, consenso ni resultados. No declarar comprensión completa/universal cuando la cobertura medida no lo demuestre.


---

# Autorización del propietario — COMPRENSIÓN-30 (Área 3)

**Política específica vigente:** 3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md  
**Identificador:** OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06  
**Ámbito:** exclusivamente 3/ — COMPRENSIÓN-30.

El propietario confirma y reafirma el 6 de diciembre de 2026 la autorización para utilizar corpus y datos textuales externos en el desarrollo de COMPRENSIÓN-30, incluidos adquisición, procesamiento, entrenamiento de componentes propios, calibración, regresión y evaluación, siempre que los derechos, licencias, permisos y términos de cada fuente cubran la operación concreta.

Esta autorización es independiente de la allowlist cerrada de RUNTIME-30 descrita arriba: no la amplía ni la modifica. Tampoco autoriza incorporar software, código, bibliotecas, APIs, servicios, motores, modelos preentrenados o pesos de terceros. Los algoritmos y componentes funcionales de COMPRENSIÓN-30 siguen siendo propios.

La autorización del propietario no equivale a aprobación automática de todas las fuentes. Cada obra, release, anotación y finalidad debe pasar la revisión individual de procedencia, licencia, privacidad, condiciones de acceso y custodia descrita en la política específica de Área 3. Los materiales históricos en cuarentena no quedan liberados automáticamente.


---

# Autorización del propietario — DATA-30 (Área 2)

**Identificador documental:** DATA-159 / consolidación 2026-12-06  
**Ámbito:** exclusivamente 2/ — DATA-30.

El propietario autoriza buscar, consultar, descargar, adquirir, almacenar privadamente, preparar, limpiar, normalizar, segmentar, deduplicar, alinear, analizar, evaluar y utilizar materiales lingüísticos externos para desarrollo y entrenamiento de DATA-30, siempre que los derechos, licencias, permisos, términos de acceso y privacidad del recurso concreto cubran la operación prevista. Se incluyen obras narrativas/literarias, diálogos, corpus monolingües, multilingües y paralelos, diccionarios, léxicos, gramáticas, traducciones, transcripciones, anotaciones y recursos lingüísticos equivalentes.

**DATA-30 no tiene una allowlist global cerrada.** La allowlist y los límites descritos en el apartado RUNTIME-30 de este documento se aplican exclusivamente a 1/ y no limitan DATA-30. La autorización general del propietario no sustituye los derechos de terceros ni aprueba automáticamente cada fuente u operación.

Por cada recurso y, cuando corresponda, obra, edición, traducción, transcripción/OCR, anotación y compilación, registrar procedencia, release, URL, autor/titular, idioma/tag con evidencia, licencia/version/atribución, jurisdicción, términos de acceso, privacidad, SHA-256, transformaciones, finalidad y restricciones de redistribución/entrenamiento. CC0 y dominio público verificable se usan dentro del alcance acreditado; CC BY/CC BY-SA requieren cumplir atribución y ShareAlike cuando aplique. NC, ND, derechos desconocidos o términos ambiguos bloquean solo la operación afectada hasta resolverla. No eludir autenticación, paywalls, cuotas, límites API ni términos del proveedor.

La evaluación lingüística de DATA-30 la realiza el asistente de IA según 2/docs/DATA_189_AI_LINGUISTIC_EVALUATION_PROTOCOL.md. No se exige revisión lingüística humana, nativa ni independiente externa. Mantener separados los resultados ai-evaluation/internal-evaluation de human-gold/independent-gold/native-certified, que no deben atribuirse a evaluación IA. Esta decisión no elimina las revisiones legales, de privacidad, autoría/firmas del intake propio ni pruebas técnicas.

Separar corpus externos licenciados, originales asistidos por IA, originales humanos propios y fixtures sintéticos. No contar materiales externos como escritos propios ni gold. No publicar corpus bruto, OCR, extractos ni datos personales salvo que los derechos y permisos lo permitan.

La aceptación de DATA-30 para integración dependiente requiere evidencia real de adquisición y preparación en los 30 idiomas y 97 variantes. Hasta demostrarlo no declarar superada la puerta DATA-30 ni iniciar interpretación dependiente de ese corpus. El desarrollo independiente de otras áreas puede continuar en paralelo.

**Estado técnico:** varios entrypoints de 2/package.json siguen delegando en 1/scripts/external-corpus-policy-block.mjs y terminan bloqueados antes de la operación. Ese guard heredado es una deuda técnica, no una prohibición normativa de DATA-30. Migrarlo a controles específicos por fuente/operación con pruebas; no saltarlo. Ver DATA-191.
