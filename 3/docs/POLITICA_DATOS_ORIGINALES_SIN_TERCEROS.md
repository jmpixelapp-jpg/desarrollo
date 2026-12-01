# Política vinculante de datos originales y exclusión de terceros

**Versión:** 1.0.0  
**Fecha:** 2026-12-01  
**Ámbito:** Carpeta 3 y su corpus de desarrollo/evaluación  
**Estado:** obligatoria

## 1. Decisión

Este proyecto no incorporará, descargará, copiará, transformará, derivará ni usará como datos de entrenamiento o evaluación textos, corpus, diccionarios, traducciones, modelos, anotaciones ni recursos lingüísticos creados o publicados por terceros.

Los análisis de catálogos o fichas de terceros que existan en documentación histórica son únicamente antecedentes de investigación. No autorizan adquisición, descarga, importación, uso indirecto ni sustitución de datos originales propios. No deben convertirse en dependencias, fixtures ni referencias de contenido.

## 2. Clases permitidas

1. **Pruebas sintéticas:** textos redactados específicamente para probar el software. Deben marcarse como sintéticos/no empíricos y permanecer excluidos de cualquier métrica de adquisición, readiness, gold o representatividad.
2. **Obras originales del proyecto:** textos creados expresamente para el proyecto. Permanecen como ORIGINAL_AUTHORED_UNREVIEWED hasta que se demuestre la titularidad/derechos y completen revisión lingüística independiente. No se describen como datos humanos auténticos si fueron redactados por el asistente.
3. **Documentos humanos originales encargados al proyecto:** solo se admiten después de recibir el archivo original, acreditar autoría y cesión/licencia directa al proyecto, registrar la custodia y los hashes, completar revisión de privacidad y obtener dos revisiones lingüísticas independientes con adjudicación.

## 3. Prohibiciones de integridad

- No fabricar autores, hablantes, titulares, contratos, permisos, revisores, firmas, fuentes, hashes verificados ni aprobaciones.
- No etiquetar como nativo/validado un texto por el mero hecho de estar redactado en un idioma o variante.
- No traducir una semilla común y presentarla como composición original independiente.
- No elevar textos sintéticos o asistidos a corpus empírico.
- No copiar muestras de repositorios, páginas, libros, treebanks, datasets, benchmarks ni documentación ajena.
- No incorporar paquetes, herramientas, modelos o dependencias de terceros para generar o validar contenido lingüístico.

## 4. Puertas de admisión

Cada documento humano recibido debe tener procedencia verificable, identificador de obra y autor, referencia privada de derechos, clasificación de privacidad, original recuperable, SHA-256 de bytes originales y texto canónico, longitudes exactas, idioma/variante revisados, separación documental de particiones y snapshot trazable. La revisión gold requiere dos revisores independientes y adjudicación documentada. La evidencia pública no debe exponer datos personales ni contratos.

La puerta de readiness seguirá bloqueada mientras falte cualquiera de los requisitos. Los 157 textos actualmente redactados en el proyecto (30 idiomas base y 97 etiquetas de variante cubiertas) son material de prueba/desarrollo no validado: no equivalen a corpus empírico, autoría humana independiente ni gold.

## 5. Ruta de trabajo autorizada

1. Mantener y ampliar el software de intake, validación, trazabilidad y evaluación usando fixtures sintéticos claramente segregados.
2. Preparar briefs y contratos de encargo, sin fingir que se contactó o contrató a nadie.
3. Recibir documentos humanos originales por una vía privada y local; no subir contratos ni datos personales al repositorio público.
4. Validar con herramientas propias y remitir evidencias al evaluador de Carpeta 3.
5. Informar por separado: textos sintéticos, textos originales asistidos no revisados, documentos humanos recibidos, documentos admitidos y readiness empírico.

## 6. Regla para documentación histórica

Las auditorías de Common Corpus, Universal Dependencies, Common Voice, Leipzig u otros catálogos que aparezcan en la bitácora se consideran investigación histórica no operativa. No son fuentes aprobadas ni datos admitidos. No se debe avanzar su descarga o integración. Si se conserva su documentación, debe quedar claro que no se incorporó ningún material y que la política vigente excluye su uso.

## 7. Estado inicial de esta política

- Material propio redactado: 157 textos; 97/97 etiquetas cubiertas.
- Documentos humanos originales recibidos y acreditados: 0.
- Documentos admitidos como corpus empírico: 0.
- Variantes con readiness empírico: 0/97.
- Recursos de terceros incorporados: 0.
