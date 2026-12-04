# DATA-159 — autorización de materiales lingüísticos externos y uso interno de material protegido

**Fecha:** 4 de diciembre de 2026  
**Área responsable:** Carpeta 2 — DATA-30  
**Aplicación:** desarrollo del Motor Literario en los 30 idiomas y 97 tags  
**Fuente normativa:** [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md)

## 1. Decisión del propietario: materiales autorizados

El propietario autoriza expresamente utilizar materiales lingüísticos externos reales para desarrollar nuestro propio Motor Literario. **El permiso no se limita a pruebas ni a corpus de dominio público.** Comprende buscar, consultar y, cuando exista base legítima, obtener, descargar, preparar y usar estos tipos de material:

- **Textos y escritos:** obras completas, fragmentos, narraciones, diálogos, literatura, documentos, textos informativos, entrevistas y ejemplos lingüísticos.
- **Corpus:** corpus monolingües, multilingües, paralelos, comparables, literarios, conversacionales, especializados, anotados y colecciones de textos.
- **Diccionarios y léxicos:** diccionarios monolingües, bilingües y multilingües, léxicos, glosarios, tesauros, terminologías, colocaciones, paradigmas y recursos morfológicos.
- **Traducciones:** traducciones humanas o automáticas, corpus paralelos alineados, memorias de traducción, glosas y ejemplos bilingües.
- **Transcripciones:** transcripciones de obras, audio o vídeo, subtítulos y textos digitalizados, siempre verificando derechos de la obra y de la transcripción.
- **Modelos y pesos preentrenados:** modelos lingüísticos, checkpoints, pesos, tokenizadores y vocabularios asociados, con revisión de sus licencias y términos de uso.
- **Recursos derivados y perfiles lingüísticos:** estadísticas, reglas, perfiles por idioma/variante, listas léxicas derivadas, índices, embeddings, representaciones, alineaciones, anotaciones y otros artefactos construidos a partir de los recursos anteriores.

No rechazar un material simplemente por ser externo o estar protegido por derechos de autor. Primero determinar qué uso concreto está autorizado. **El permiso del propietario es una autorización interna para trabajar en el proyecto; no sustituye los derechos que correspondan a autores, editores, traductores, proveedores o titulares de los recursos.**

## 2. Para qué puede utilizarse en nuestro desarrollo

Según los derechos y condiciones del recurso, el material puede servir para investigación, consulta, análisis lingüístico, diseño e implementación de componentes, extracción de vocabulario, creación o mejora de diccionarios internos, segmentación, normalización, alineación, anotación, pruebas, evaluación y entrenamiento o ajuste de componentes cuando ese uso esté permitido.

La autorización busca que podamos desarrollar nuestras propias capacidades lingüísticas y narrativas. No autoriza apropiarnos de obras ajenas, presentarlas como propias, ni publicar o redistribuir material de terceros sin permiso.

## 3. Regla especial para materiales protegidos por derechos de autor

Cuando un texto, corpus, diccionario, traducción, transcripción, modelo, peso o recurso esté protegido por derechos de autor o sujeto a términos restrictivos, el permiso del propietario establece el siguiente alcance interno:

**Solo como material confidencial para nuestro propio desarrollo interno e individual del Motor Literario.** No publicar, compartir, entregar a terceros, re-alojar, redistribuir, revender ni incorporar el material protegido a paquetes, demos, repositorios públicos, APIs públicas o entregables externos. No incluir en publicaciones extractos sustanciales, archivos fuente, pesos, transcripciones, traducciones o copias del material.

Ese uso interno solo se realizará cuando exista una base legítima para la actividad concreta: licencia aplicable, autorización del titular, contrato o excepción legal vigente que cubra la consulta, descarga, análisis, transformación o entrenamiento pretendidos. **“Uso personal”, “uso privado” o “uso interno” no son por sí solos una excepción universal a los derechos de autor.** No eludir paywalls, DRM, controles de acceso, cuotas, autenticación ni términos de los proveedores. Si no se puede verificar una base legítima, no descargar ni usar ese elemento: buscar una alternativa de dominio público, CC0, CC BY u otra licencia compatible, o pedir autorización al titular.

Para este material protegido, mantener acceso restringido y almacenamiento privado fuera de Git. No subir contenido fuente a issues, pull requests, logs, artefactos públicos o servicios de terceros no autorizados. Los informes de CI deben contener solo métricas agregadas y datos de trazabilidad que no revelen el material.

## 4. Modelos, pesos y recursos derivados

La licencia del modelo/peso es independiente de la licencia de los textos con los que pudo entrenarse. Revisar los términos del modelo exacto: descarga, uso interno, modificación, ajuste, uso comercial, restricciones de campo o usuario, retención, servicio alojado y redistribución. “Open weights” no significa automáticamente que el modelo sea libre ni que permita todos esos usos.

Los recursos derivados —por ejemplo, perfiles lingüísticos, embeddings, índices, vocabularios, reglas y estadísticas— pueden utilizarse internamente cuando su elaboración a partir de las fuentes sea legítima. Si contienen, memorizan, permiten reconstruir o siguen sujetos a restricciones del material protegido, conservarlos privados y no compartirlos ni distribuirlos sin autorización/licencia expresa. No publicar pesos ajustados, embeddings, índices ni perfiles derivados de material protegido solo porque el archivo resultante sea distinto del original.

No inferir automáticamente que todo modelo derivado contiene una obra protegida, ni que todo modelo derivado queda libre de restricciones. Evaluar y documentar cada caso según sus fuentes, arquitectura, términos y salida.

## 5. Material libre o con licencia compatible

Para recursos de dominio público o licenciados, puede haber un alcance más amplio, incluida la integración en el producto, siempre que la licencia exacta permita el uso, las transformaciones y la modalidad de distribución previstas:

- **Dominio público verificable / CC0:** uso permitido dentro del ámbito acreditado; conservar procedencia.
- **CC BY:** uso permitido preservando atribución, avisos, licencia y modificaciones.
- **CC BY-SA:** evaluar y documentar ShareAlike y su compatibilidad antes de transformar o distribuir.
- **CC BY-NC:** no usar en actividad comercial salvo autorización adicional o base legal compatible.
- **CC BY-ND:** no crear ni distribuir adaptaciones que la licencia prohíba.
- **Licencia desconocida, contradictoria o no verificable:** mantener bloqueado el uso afectado hasta resolverlo.

No basta con que una página sea accesible o gratuita. Revisar el archivo, paquete, edición o recurso específico.

## 6. Comprobar las capas de derechos por separado

Un mismo recurso puede reunir titulares y condiciones diferentes. Registrar y revisar, según corresponda:

1. Obra original o texto subyacente.
2. Edición, adaptación o traducción.
3. Transcripción digital, corrección editorial, subtítulos o alineación.
4. Diccionario, compilación, corpus o base de datos como conjunto.
5. Anotaciones, metadatos y materiales auxiliares.
6. Modelo/checkpoint/pesos y sus términos propios.
7. Artefactos derivados y restricciones que puedan heredar.

Una obra de dominio público no convierte automáticamente una traducción moderna, una edición crítica, una transcripción nueva o una base de datos en dominio público.

## 7. Registro obligatorio de cada adquisición

Conservar una ficha con proveedor, nombre e identificador del recurso, versión/release, autor/compilador cuando conste, URL exacta, fecha de consulta/descarga, idioma y tag exacto, edición, licencia y URL de licencia, titulares/capas de derechos, base legal del uso interno, atribuciones, restricciones, finalidad, partición, transformaciones, SHA-256, ubicación privada y decisión de uso (interno, entrenamiento, evaluación, producto o bloqueado).

No atribuir a los recursos externos autoría del proyecto. Mantenerlos separados de los escritos originales propios, fixtures sintéticos y conjuntos gold. Una adquisición no equivale a validación humana, revisión nativa ni aprobación gold.

## 8. Instrucción operativa para agentes

- No volver a pedir al propietario una autorización general para buscar y utilizar materiales lingüísticos externos en el desarrollo: ya está concedida.
- Sí verificar siempre los derechos y términos del recurso exacto antes de cada uso concreto.
- Para material protegido por derechos de autor, aplicar el límite de desarrollo interno, confidencial y no redistributivo descrito en la sección 3, y comprobar que la actividad está cubierta por licencia, permiso o excepción legal.
- No interpretar la autorización interna como permiso para publicar, compartir, distribuir o incorporar material protegido al producto.
- Si una fuente está bloqueada, continuar con otras fuentes legítimas compatibles; no detener toda la adquisición.
- No copiar código fuente, bibliotecas, runtimes o software de terceros bajo esta autorización de contenido lingüístico.

## 9. Relación con DATA-154 y DATA-155

DATA-154 fue una ejecución histórica específica de adquisición Wikisource **solo para pruebas**. Esa clasificación sigue aplicándose a los documentos de aquella ejecución y no limita las nuevas adquisiciones legítimas destinadas al desarrollo interno. DATA-155 registra ese lote histórico; no debe interpretarse como una prohibición global de textos o corpus externos.

La regla permanente y completa queda en [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md). Esta ficha DATA-159 concreta el alcance de materiales protegidos, modelos/pesos y recursos derivados para evitar interpretaciones contradictorias.
