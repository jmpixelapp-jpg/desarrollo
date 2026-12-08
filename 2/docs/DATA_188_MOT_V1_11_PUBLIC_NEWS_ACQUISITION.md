# DATA-188 — Multilingual Open Text (MOT) v1.11: adquisición de noticias VOA para desarrollo y entrenamiento

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Release fijado:** GitHub release ID 217453338, tag v1.11, publicado el 8 de mayo de 2025  
**Estado:** fuente revisada y allowlist específica implementada; primera ejecución de adquisición/entrenamiento pendiente de CI.

## 1. Decisión de admisión

Se admite MOT v1.11 para adquisición privada y entrenamiento auxiliar de DATA-30 bajo **CC BY 4.0**, conservando atribución. El paper LREC 2022 explica que el contenido original de VOA es de dominio público conforme a 17 U.S.C. §105 y a los términos de uso de VOA; también declara que los documentos no pertenecientes al dominio público fueron filtrados y que se excluyeron mediante métodos automáticos los artículos de Associated Press, AFP y Reuters. El mismo paper declara que la colección se distribuye bajo CC BY 4.0. La licencia de la colección se conserva como CC BY 4.0 de forma conservadora. La implementación de DATA-30 consume únicamente content_type=article, no las páginas de audio, video o foto que también aparecen en el release.

La autorización del propietario para usar fuentes externas está documentada en PROJECT_PERMISSIONS.md y DATA-159. Esta entrada es source-specific: fija release, assets, idiomas, uso, atribución, privacidad y límites. No se reutiliza el código de MOT ni sus herramientas; el importador y entrenador son implementación propia en DATA-30.

Fuentes:
- README oficial fijado: https://github.com/bltlab/mot/blob/v1.11/README.md
- Release v1.11: https://github.com/bltlab/mot/releases/tag/v1.11
- Paper LREC 2022: https://aclanthology.org/2022.lrec-1.224/
- Registro de release/API: https://api.github.com/repos/bltlab/mot/releases/217453338

## 2. Alcance y exclusiones

- Solo se admiten los 16 assets listados en la allowlist del registro DATA-30.
- Solo registros JSON con content_type === article; se excluyen foto, audio, video y snippets. La revisión de fuente se apoya en la exclusión de material no-PD y de AP/AFP/Reuters descrita por los autores del corpus; DATA-30 no incorpora software de extracción del proyecto MOT.
- El site_language debe coincidir exactamente con el ISO-639-3 del asset y mapear a un idioma base del catálogo 30. El origen no contiene evidencia regional fiable; no se infieren tags regionales.
- Se exige URL HTTPS de VOA, título, párrafos, texto útil, tamaño acotado y ausencia de indicadores directos de email/teléfono.
- Se conserva autor/byline, título, URL, fecha, asset, hash del archivo fuente y atribución al conjunto.
- Se indica la transformación realizada: extracción de párrafos de artículos, unión con líneas en blanco, filtrado y deduplicación.
- Los archivos fuente, el JSONL preparado y el modelo auxiliar solo viven en 2/.private-training-corpus/ durante la ejecución efímera. CI publica únicamente métricas agregadas, hashes de assets y resultados, nunca textos, IDs o hashes de documentos.
- No se incorpora al inventario de originales propios DATA-30, corpus humano propio, gold, producto ni runtime.

## 3. Assets fijados

Los tamaños se verifican contra el API oficial del release antes de cada descarga. El SHA-256 del archivo comprimido se calcula localmente porque el API del release no publica un digest por asset.

| Idioma base | ISO-639-3 | Asset | Bytes comprimidos |
|---|---|---|---:|
| bn | ben | ben_voabangla.tgz | 106.095.407 |
| zh | cmn | cmn_voachinese.tgz | 757.528.067 |
| el | ell | ell_gr_voanews.tgz | 43.205.160 |
| en | eng | eng_voanews.tgz | 916.062.539 |
| fa | fas | fas_ir_voanews.tgz | 384.135.156 |
| fr | fra | fra_voaafrique.tgz | 118.514.957 |
| id | ind | ind_voaindonesia.tgz | 287.744.924 |
| ko | kor | kor_voakorea.tgz | 343.095.260 |
| pt | por | por_voaportugues.tgz | 90.729.276 |
| ru | rus | rus_golosameriki.tgz | 444.157.097 |
| es | spa | spa_voanoticias.tgz | 158.451.847 |
| th | tha | tha_voathai.tgz | 60.610.755 |
| tr | tur | tur_voaturkce.tgz | 264.239.626 |
| uk | ukr | ukr_ukrainian_voanews.tgz | 126.059.076 |
| ur | urd | urd_urduvoa.tgz | 267.439.194 |
| vi | vie | vie_voatiengviet.tgz | 356.287.673 |

Total allowlisted: 4.724.356.014 bytes comprimidos. No se descarga todo el conjunto por defecto.

## 4. Primera ejecución

Lote inicial automático: bn,el,fr,ko,th (671.521.539 bytes comprimidos). Cada idioma tiene un máximo inicial de 5.000 artículos para limitar memoria y permitir una primera validación rápida. El workflow admite ampliar idiomas por ejecución, siempre dentro de la allowlist y con lotes inferiores a 1 GB.

## 5. Implementación propia

- scripts/acquire-mot-public-domain-news.py: consulta el release oficial, comprueba ID/tag, assets y tamaños, descarga solo los assets solicitados, verifica SHA-256 y procesa tar.gz en streaming sin extraer rutas. Rechaza traversal, symlinks/hardlinks, tipos especiales, JSON excesivo y documentos fuera de los filtros.
- scripts/train-mot-voa-profiles.mjs: vuelve a comprobar la política source-specific, valida CC BY 4.0, atribución, URL, idioma y catálogo 30; prepara registros privados y ejecuta el perfil auxiliar de caracteres con partición holdout.
- tests/acquire-mot-public-domain-news.test.mjs: valida la política de release, uso obligatorio de atribución, mapeo ISO-639-3 y esquema de documento.
- .github/workflows/area2-tatoeba-cc0-acquisition.yml: añade un job MOT paralelo al de Tatoeba en eventos push; descarga sin secretos, entrena perfiles privados, publica solo el reporte agregado y elimina el workspace privado.

## 6. Interpretación del entrenamiento

El primer entrenador conectado es un perfil estadístico de n-gramas de caracteres para superficie/identificación lingüística. Es entrenamiento real con artículos, pero no es un motor neuronal ni una prueba de comprensión narrativa. Los artículos MOT no traen anotaciones de personaje, memoria, evento, diálogo, referencia, temporalidad, causalidad o coherencia; no se inventan etiquetas ni se convierten en gold. El texto largo queda preparado como evidencia de adquisición y como fuente no anotada para futuros objetivos autosupervisados compatibles.

No se afirma cobertura adquirida hasta que el workflow termine y el reporte confirme artículos válidos por idioma. La allowlist cubre 16 de los 30 idiomas base de DATA-30: bn, zh, el, en, fa, fr, id, ko, pt, ru, es, th, tr, uk, ur y vi. No se infiere cobertura de las 97 variantes desde los 16 idiomas base.

## 7. Próximos pasos

1. Ejecutar el lote inicial y corregir cualquier fallo de formato, idioma, integridad o URL observado.
2. Revisar artículos y volumen por idioma; aumentar a los demás assets admitidos en lotes de hasta 1 GB.
3. Priorizar los idiomas sin datos de frases Tatoeba suficientes: el, fa, id, ko, ta, th, tr, ur, vi y zh; MOT no cubre ta, por lo que debe localizarse otra fuente.
4. Buscar corpus narrativos largos con anotaciones autorizadas por fuente y mantener separados los textos no anotados.
5. Documentar los resultados reales, los hashes de cada asset y los próximos huecos sin promoverlos al inventario de originales propios.

**Límite:** la revisión de fuente asistida por IA no es revisión humana independiente ni certificación jurídica. La atribución CC BY 4.0 se conserva y cualquier discrepancia en derechos o contenido deja el documento fuera del entrenamiento.


## Ejecución real inicial — SUCCESS

Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48001178689  
Artifact: `data30-mot-v1.11-aggregate-training-report` (ID `16141775620`; SHA-256 `7ecfa7b59b4f740644ff45a07b889414d7ef362cd8e9b8f9839c02d0dc0be8da`).

- Artículos aceptados: **25.000**, 5.000 por idioma; 0 rechazados durante la preparación final y 0 duplicados.
- Idiomas base con adquisición y perfil: **bn, el, fr, ko, th** (5/30). No se reclaman variantes regionales.
- Texto procesado en staging privado: 39.050.327 puntos de código. El informe público agregado no incluye texto, IDs ni hashes individuales.
- Partición determinista: 22.502 documentos de entrenamiento y 2.498 de holdout.
- Evaluación holdout del perfil auxiliar: **2.497/2.498 correctos; top-1 99,96 %; macro-promedio 99,9594 %**.
- Por idioma: bn 492/493 (99,80 %); el 476/476; fr 499/499; ko 506/506; th 524/524.
- Único error: un documento bn clasificado como fr.
- Perfil: 25.000 n-gramas únicos por idioma. Es un **perfil estadístico de n-gramas de caracteres**, no una red neuronal ni una prueba de comprensión narrativa. La evaluación solo compara cinco idiomas, por lo que no debe generalizarse a los 30.
- Modelo persistido únicamente en el workspace privado efímero y eliminado al terminar; solo se publicó el informe agregado.
- Se conserva CC BY 4.0 y atribución requerida en los registros privados preparados.

La ejecución también dejó corriendo la adquisición Wikisource ya existente en el mismo workflow. Para evitar dependencia de Tatoeba, MOT se separó en el workflow de Wikisource; Tatoeba conserva su propio workflow. Las ejecuciones futuras usan comandos de una sola línea y el límite por idioma se aplica antes de analizar más JSON.
