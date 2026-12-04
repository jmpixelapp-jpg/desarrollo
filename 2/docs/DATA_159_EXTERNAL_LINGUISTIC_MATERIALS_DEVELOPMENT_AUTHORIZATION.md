# DATA-159 — autorización expresa para utilizar materiales lingüísticos externos en el desarrollo

**Fecha de aclaración del propietario:** 4 de diciembre de 2026  
**Área responsable:** Carpeta 2 — DATA-30 (aplicable también a los componentes lingüísticos del proyecto cuando corresponda).  
**Estado:** autorización del propietario documentada; no sustituye la verificación de derechos de cada recurso.  
**Norma principal:** [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR COMO AUTORIZACIÓN VIGENTE.** Esta ficha fue creada el 4 de diciembre de 2026 (commit `f737a83f5c988a44e4b73bdd1ea3fa01ff3b5cb9`) y describió una autorización general de incorporación/entrenamiento. Las revisiones posteriores del propietario en `PROJECT_PERMISSIONS.md` y `AGENTS.md` establecieron la regla general de consulta de referencia y revocaron ese alcance amplio. La única excepción actual para descargar y usar escritos externos como datos es la autorización específica y limitada de [DATA-162](DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md): pruebas técnicas de DATA-30 y validación posterior de COMPRENSIÓN-30, con derechos por recurso verificados, trazabilidad y almacenamiento privado temporal. **No autoriza entrenamiento, perfiles derivados, producto/runtime, redistribución ni usos fuera de esas pruebas.** En caso de conflicto, prevalecen `PROJECT_PERMISSIONS.md`, `AGENTS.md` y DATA-162 para su alcance limitado.
>

## 1. Decisión inequívoca

**Sí: el proyecto está autorizado a utilizar materiales lingüísticos reales externos para desarrollar el programa.** El permiso no se limita a pruebas, experimentos, investigación preliminar ni entrenamiento interno. Comprende su uso en el trabajo real de DATA-30 y en el desarrollo de los componentes lingüísticos del Motor Literario para los 30 idiomas y 97 tags.

El propietario confirma que se pueden buscar, consultar, descargar, adquirir, preparar y utilizar, según los derechos/licencias aplicables:

- **Textos y escritos:** obras literarias, narraciones, diálogos, documentación, textos informativos, entrevistas, escritos históricos y otros ejemplos auténticos.
- **Corpus:** monolingües, multilingües, paralelos, comparables, anotados, conversacionales, literarios, especializados y colecciones de textos.
- **Diccionarios y recursos léxicos:** diccionarios generales, bilingües y multilingües; léxicos, glosarios, tesauros, terminologías, listas de colocaciones, paradigmas y recursos morfológicos.
- **Traducciones y recursos de traducción:** traducciones humanas o automáticas, corpus paralelos, memorias de traducción, alineaciones, glosas y ejemplos bilingües.
- **Otros recursos lingüísticos:** gramáticas, guías ortográficas, reglas de escritura, transcripciones, anotaciones morfosintácticas, sintácticas, semánticas y pragmáticas, pronunciación/transliteración textual y recursos equivalentes.

## 2. Usos autorizados durante el desarrollo

Cuando la licencia/permiso del recurso concreto lo permita, estos materiales pueden utilizarse para:

1. Investigación lingüística y técnica necesaria para implementar el programa.
2. Adquisición, descarga, almacenamiento privado, catalogación y curación del material.
3. Limpieza, validación, normalización, deduplicación, segmentación, tokenización, alineación y transformación.
4. Construcción, ampliación y evaluación de diccionarios internos, léxicos provisionales, terminologías, reglas y perfiles por idioma/tag.
5. Desarrollo y mejora de analizadores, detectores, segmentadores, clasificadores, extractores y otros componentes.
6. Entrenamiento o ajuste estadístico/de modelos, cuando la licencia permita ese uso y se cumplan sus condiciones.
7. Pruebas, regresión, evaluación, validación y comparación de cobertura/calidad.
8. Integración en el producto final o puesta a disposición del usuario cuando la licencia permita la modalidad concreta de uso/distribución.

No debe aplicarse una restricción general de «solo pruebas» a este permiso. La finalidad de cada adquisición debe registrarse correctamente; un conjunto destinado al desarrollo o entrenamiento no debe etiquetarse falsamente como test-only.

## 3. Condición necesaria: derechos por cada capa del recurso

La autorización del propietario del proyecto **no sustituye los derechos de terceros**. Revisar por separado las capas que pueden tener titulares y licencias distintas:

- obra original o texto subyacente;
- edición, adaptación o traducción;
- transcripción digital y su corrección editorial;
- diccionario, compilación, base de datos o corpus como conjunto;
- anotaciones, alineaciones y metadatos;
- paquete, release, términos del proveedor y condiciones de acceso.

Una obra original de dominio público no convierte automáticamente en dominio público una traducción, una edición crítica, una transcripción moderna o una base de datos. La ficha de adquisición debe registrar el elemento exacto y evidencias verificables.

Reglas prácticas:
- **Dominio público/CC0 verificable:** utilizar dentro del ámbito acreditado y conservar la procedencia.
- **CC BY:** utilizar preservando atribución, avisos, licencia y registro de modificaciones.
- **CC BY-SA:** evaluar y documentar ShareAlike para la transformación y modalidad de distribución previstas; no excluir automáticamente todo recurso CC BY-SA ni ignorar sus obligaciones.
- **NC:** comprobar si el uso real del proyecto es comercial o no comercial y si la licencia lo permite; bloquear el uso incompatible, no el conjunto de materiales externos en general.
- **ND:** no realizar adaptaciones o transformaciones que la licencia prohíba; determinar si el uso concreto de lectura/consulta es admisible.
- **Licencia o titularidad desconocida/contradictoria:** no incorporar ni transformar hasta resolverlo; seguir buscando alternativas verificables.

Para diccionarios y corpus, no basta con copiar la licencia de una página informativa: comprobar los términos del dataset, compilación y archivo descargable. Para traducciones, verificar tanto la obra fuente como la traducción concreta.

## 4. Separación y trazabilidad en DATA-30

Los recursos externos pueden alimentar el desarrollo, evaluación y entrenamiento autorizado, pero deben conservar su identidad externa. No se consideran escritos originales del proyecto, respuestas humanas, gold ni obras cuya autoría pertenezca al propietario. No deben mezclarse contablemente con el inventario de originales propios.

Cada adquisición debe conservar como mínimo: proveedor, recurso y release, URL exacta, fecha, autor/compilador cuando conste, idioma y tag exactos, licencia y URL de licencia, permisos/condiciones, atribución, partición, transformaciones, finalidad, hash SHA-256 y estado de revisión. Los corpus completos se guardan en un espacio privado cuando no haya permiso expreso de redistribución.

Los recursos externos son un complemento legítimo del desarrollo. No sustituyen por sí solos la obligación de mantener escritos propios del proyecto, ni convierten muestras de corpus en evaluación humana o nativa.

## 5. Qué no autoriza esta decisión

Esta autorización de contenido lingüístico no concede permiso para copiar código fuente, scripts, bibliotecas, runtimes, software, servicios o interfaces funcionales de terceros; esos elementos necesitan su propia licencia o autorización. Tampoco autoriza eludir autenticación, cuotas o términos de servicio, recolectar datos personales innecesarios o redistribuir materiales contra su licencia.

## 6. Instrucción para los agentes

No volver a pedir al propietario autorización general para utilizar textos, corpus, diccionarios o traducciones en el desarrollo. La autorización ya está concedida y documentada. Proceder con la búsqueda y adquisición de fuentes verificables, registrar las licencias y usar los recursos cuyo uso previsto sea compatible. Si un recurso falla por derechos, buscar otro; no detener DATA-30 ni convertir un bloqueo puntual en una prohibición global.

La ejecución histórica DATA-154 sigue siendo test-only por la finalidad de aquel lote. Esa clasificación no limita las nuevas adquisiciones destinadas a desarrollo, entrenamiento o incorporación al producto bajo esta autorización permanente. Véase [DATA-155, sección 1](DATA_155_OWNER_AUTHORIZED_TEST_ONLY_CORPUS_AND_GAP_RECOVERY.md#1-alcance-historico-de-esta-autorizacion-de-prueba).

