# Permiso del propietario — materiales lingüísticos externos para desarrollo

**Política vigente:** `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`  
**Norma de autorización:** [DATA-159 — autorización expresa de uso de materiales lingüísticos externos](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)  
**Ámbito:** DATA-30 y componentes lingüísticos relacionados de RUNTIME-30 / COMPRENSIÓN-30.

## 1. Autorización del propietario

El propietario autoriza buscar, consultar, descargar, adquirir, almacenar de forma privada, preparar y utilizar materiales lingüísticos reales externos para el **desarrollo práctico** del Motor Literario en los 30 idiomas y 97 tags, sin limitar el uso a pruebas. La autorización comprende textos, corpus, diccionarios, léxicos, gramáticas, traducciones y recursos lingüísticos descritos en DATA-159.

Cada recurso solo puede utilizarse dentro de los derechos y condiciones que realmente le correspondan. La autorización del propietario del proyecto no sustituye los derechos de terceros ni acredita automáticamente una fuente, obra, edición, transcripción, compilación o anotación.

## 2. Derechos y permisos por recurso

Antes de incorporar un recurso a cualquier workspace de desarrollo, registrar y comprobar por separado:

- la obra original y su autoría;
- la edición, adaptación, prólogo, notas y demás contribuciones;
- la transcripción digital, OCR, corrección editorial o traducción;
- la compilación, base de datos, anotaciones y paquete descargado;
- la licencia, sus condiciones, la URL exacta y la modalidad prevista de uso.

Reglas de admisión:

- **Dominio público / CC0:** admitir solo las capas cuya situación se haya revisado en la jurisdicción y alcance declarados.
- **CC BY:** conservar atribución, avisos y licencia; registrar las modificaciones.
- **CC BY-SA:** documentar la obligación ShareAlike y comprobar que la modalidad de distribución prevista sea compatible.
- **NC:** bloquear usos comerciales o incompatibles; no presumir que el proyecto es no comercial.
- **ND:** no transformar ni adaptar cuando la licencia lo prohíba; determinar si la actividad propuesta es admisible antes de procesar.
- **Licencia, titularidad o alcance desconocidos/contradictorios:** no adquirir para uso funcional hasta resolverlos. Registrar la brecha y buscar una alternativa.

No se debe deducir una licencia de la página general del proveedor cuando la obra, la edición, la transcripción o la base de datos tienen condiciones propias. Una etiqueta «free», «open» o «public domain» sin evidencia verificable no es aprobación.

## 3. Usos y separación de datos

Cuando el recurso y sus derechos lo permitan, el desarrollo autorizado puede incluir adquisición, limpieza, validación, normalización, deduplicación, segmentación, tokenización, alineación, construcción de perfiles lingüísticos, desarrollo de analizadores y evaluación de componentes.

Entrenamiento, ajuste, incorporación a runtime/producto, publicación y redistribución requieren que la licencia y la ficha de uso cubran específicamente esa finalidad. **Ampliación expresa del propietario, 5 de diciembre de 2026:** el allowlist DATA-185 queda autorizado también para entrenamiento estadístico privado de un perfil ortográfico de n-gramas Unicode con claves SHA-256, mediante DATA-194. La ampliación se limita a las cinco fuentes PD/PD/CC0 del catálogo DATA-185, a fuentes que superen el filtro de calidad y al workspace privado. No habilita entrenamiento neuronal, gold, runtime, producto ni redistribución.

Mantener cuatro clases separadas y explícitas:

1. originales humanos escritos/cedidos al proyecto;
2. materiales externos licenciados, con su titular y licencia originales;
3. materiales PD/CC0 usados exclusivamente como pruebas técnicas DATA-163;
4. fixtures sintéticos u originales asistidos por IA.

Los textos externos no se presentan como obras propias, como escritos aportados por el propietario, como gold ni como validación humana/nativa. No se mezclan con el intake author-owned. Los corpus completos se almacenan en workspaces privados ignorados por Git, salvo permiso expreso para otra modalidad.

## 4. Trazabilidad obligatoria

Cada recurso debe conservar como mínimo proveedor, recurso/release, commit o revisión fijada cuando esté disponible, URL exacta, fecha de adquisición, autor/compilador, idioma original, tag exacto, jurisdicción, derechos de cada capa, licencia y URL de licencia, atribución, finalidad autorizada, transformaciones, bytes UTF-8 y SHA-256, calidad conocida, estado de revisión y responsable/referencia de la revisión.

Cada informe de auditoría debe omitir el texto fuente. Los documentos privados pueden contener la información de procedencia y hashes individuales; los resúmenes públicos de CI solo deben publicar agregados que no expongan el contenido ni rutas privadas.

## 5. Guardas heredadas y alcance de DATA-185

La autorización DATA-159 no reactiva de forma indiscriminada los importadores históricos de Tatoeba, Common Voice, Wikisource, Common Corpus ni los pipelines de entrenamiento genérico. Esos entrypoints continúan bloqueados por sus guardas heredadas hasta que cada adaptador tenga revisión de fuente, licencia, idioma, privacidad, manifiesto, almacenamiento y pruebas propias.

DATA-185 establece un recorrido nuevo, cerrado por catálogo, para las cinco obras PD/CC0 con revisión individual ya documentada en `verified-development-source-catalog.json`. DATA-194 añade entrenamiento interno acotado: perfil de frecuencias 1/2/3-gramas de caracteres Unicode, claves hasheadas, sin n-gramas literales ni texto fuente en el modelo. Solo se entrenan fuentes con observación completa, cero omisiones y ajuste consistente de idioma, escritura y dirección. No acepta URL, repositorio, commit, ruta o licencia arbitrarios desde la CLI. Los recursos adicionales requieren una ficha individual y pruebas antes de agregarse al allowlist.

DATA-163 conserva intacta su finalidad **test-only**. Nunca se deben cambiar sus etiquetas o usar su workspace como sustituto del corpus de desarrollo DATA-185.

## 6. Límites y aceptación de DATA-30

La adquisición de material externo autorizado permite desarrollar y probar componentes, pero no satisface por sí sola la autoría original del proyecto ni la revisión humana/nativa de una variante. Una muestra en el idioma base no se cuenta automáticamente como variante regional.

Las pruebas sintéticas verifican propiedades técnicas, no comprensión humana, naturalidad, precisión semántica ni cobertura real. No elevar G-DATA-30, G-EXTRACT-30 ni desbloquear COMPRENSIÓN-30 únicamente por el número de documentos externos adquiridos.

Toda tanda debe actualizar código, pruebas, CI, catálogo de fuentes, bitácora, índice, límites y próximos pasos. No eludir paywalls, autenticación, cuotas, términos de servicio o controles técnicos; minimizar datos personales y excluir material que no sea necesario.

## 7. Precedencia

Esta política actualiza la restricción interna de consulta-only de 3 de diciembre de 2026 únicamente en el ámbito de materiales lingüísticos y de acuerdo con DATA-159. No altera las restricciones de software/código de terceros ni concede derechos sobre software, bibliotecas, servicios o interfaces. Para cada recurso prevalecen las condiciones legales aplicables y su ficha de derechos específica.
