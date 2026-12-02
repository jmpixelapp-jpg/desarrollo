# Carpeta 2 — Adquisición propia de datos en 30 idiomas

**Responsabilidad vigente:** desarrollo autónomo dentro de 2/.  
**Dependencia externa para comenzar o probar:** ninguna.  
**Tecnología:** TypeScript/JavaScript puro.  
**Regla de alcance:** todos los archivos de implementación, pruebas, recursos, informes y documentación de esta continuidad permanecen dentro de 2/.

## Responsabilidad

Construir el recorrido propio que recibe texto fuente con idioma y variante declarados y obtiene, conserva y versiona señales de adquisición para los 30 idiomas. Incluye:

- perfiles ejecutables por idioma: escrituras permitidas, dirección esperada y estrategia de unidades;
- contraste entre idioma declarado y escritura/dirección observadas, con estados consistent, mixed, mismatch, unverifiable y partial;
- observaciones escalares, grafemas, offsets UTF-16 absolutos y fragmentos literales;
- estructura de líneas, párrafos, espacios y candidatos de oración;
- unidades ortográficas, sílabas candidatas o tramos no resueltos conforme a cada escritura;
- citas, puntuación y secuencias numéricas conservadas como spans;
- entrada por lote, control de presupuesto, integridad, hashes, recibos y procedencia;
- separación y versionado de QA sintético propio, texto original humano autorizado y anotaciones gold revisadas.

## Independencia de otras carpetas

El desarrollo de esta área no espera a RUNTIME-30, G-DATA-30, manifiestos, paquetes, extractores ni cambios de las carpetas 1 o 3. El equipo de 2/ crea sus propios perfiles, reglas, datos de prueba, extractores, contratos locales y métricas dentro de esta carpeta. No editar archivos fuera de 2/ ni modificar trabajo de otras áreas.

La integración con otros paquetes puede realizarse posteriormente mediante contratos versionados; no es un requisito previo para implementar o probar el recorrido de adquisición de 2/.

## Qué significa dato real

Un texto sintético creado para una prueba técnica no es texto humano ni corpus empírico. Debe etiquetarse como propio/sintético y no puede contabilizarse como gold. Un manuscrito o fragmento humano solo entra como corpus humano cuando su autoría, autorización, procedencia y revisión están acreditadas. No importar libros, corpus, artículos, diccionarios, traducciones, datasets ni código de terceros; no inventar autores, permisos, revisores ni procedencia.

## Contadores separados

- **PROFILE-30:** perfiles de adquisición propios presentes en código y consumidos por los extractores. En DATA-40: **30/30 implementados**.
- **PROFILE-CHECK-30:** pruebas técnicas de coherencia de escritura para cada perfil, usando fixtures originales propios. Estas pruebas no son corpus empírico.
- **G-EXTRACT-30:** adquisición integral evaluada con fuentes humanas autorizadas, cobertura de familias, variantes, anotación, métricas y revisión. No se eleva por la existencia de perfiles o fixtures.
- **Corpus humano/gold:** se cuenta solo cuando la autoría y revisión reales estén acreditadas.

Ningún contador se modifica manualmente para aparentar progreso.

## Aceptación por idioma

Un idioma se considera con perfil implementado cuando: (1) tiene una entrada propia en el catálogo de perfiles; (2) el observador de superficie consulta ese perfil con texto de entrada; (3) el extractor de unidades elige su estrategia a través del mismo perfil; (4) la salida identifica el perfil y su versión; (5) hay pruebas por idioma de escritura coherente, offsets y reconstrucción literal; (6) mismatch, mezcla, falta de letras y lectura parcial producen estados explícitos; y (7) typecheck, build y suite de 2/ pasan en el mismo commit.

El estado de perfil implementado no significa que todas las particularidades dialectales, léxicas, morfológicas o sintácticas estén cubiertas.

## Próxima secuencia

1. Ampliar perfiles de escritura a variantes/tags regionales sin heredar cobertura no demostrada.
2. Desarrollar reglas propias de límites, signos y unidades específicas por idioma y escritura.
3. Conectar el contraste de perfil con los recibos de lotes y las métricas por documento/variante.
4. Aumentar pruebas adversariales y mediciones por cada idioma, conservando spans y abstenciones.
5. Incorporar corpus originales autorizados y gold revisado únicamente cuando exista esa evidencia.
