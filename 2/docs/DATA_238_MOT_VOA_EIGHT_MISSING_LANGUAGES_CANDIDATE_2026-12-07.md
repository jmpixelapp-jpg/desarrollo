# DATA-238 — Fuente MOT/VOA: recuperación candidata para ocho idiomas pendientes

Fecha: 2026-12-07  
Rama: `work/data30-coverage-audit-main-20261207`

## Hallazgo verificable

Se localizó Multilingual Open Text (MOT), publicado por el BLT Lab de Brandeis. La release más reciente visible en GitHub es `v1.11` (publicada el 2025-05-08). El README del proyecto declara que el material fuente procede de Voice of America y que el material original producido exclusivamente por VOA es de dominio público; la colección MOT se distribuye con licencia CC BY 4.0 y requiere cita/atribución.

La release v1.11 contiene archivos específicos para ocho de los diez idiomas que faltaban en la última auditoría DATA-30:

| Idioma DATA-30 | Código MOT | Asset release v1.11 | Tamaño comprimido |
|---|---|---|---:|
| Griego moderno | ell | `ell_gr_voanews.tgz` | 43,205,160 bytes |
| Persa | fas | `fas_ir_voanews.tgz` | 384,135,156 bytes |
| Indonesio | ind | `ind_voaindonesia.tgz` | 287,744,924 bytes |
| Coreano | kor | `kor_voakorea.tgz` | 343,095,260 bytes |
| Tailandés | tha | `tha_voathai.tgz` | 60,610,755 bytes |
| Turco | tur | `tur_amerikaninsesi.tgz`, `tur_voaturkce.tgz` | 219,280,046 + 264,239,626 bytes |
| Urdu | urd | `urd_urduvoa.tgz` | 267,439,194 bytes |
| Vietnamita | vie | `vie_voatiengviet.tgz` | 356,287,673 bytes |

Persa incluye además un asset Dari (`prs_darivoa.tgz`), que no se asigna automáticamente a `fa`; requiere decisión lingüística separada. MOT no incluye assets identificados para rumano (`ro`) ni tamil (`ta`), por lo que esos dos huecos siguen abiertos.

## Admisión: PD del contenido, CC BY 4.0 de la colección

La documentación oficial de VOA afirma que los textos producidos exclusivamente por VOA son de dominio público y solicita atribución. Advierte que páginas de VOA pueden incluir contenido de terceros (AP, Reuters, AFP, imágenes, gráficos, etc.) que no es de dominio público.

El README de MOT declara:
- material fuente de VOA y texto fuente en dominio público;
- colección MOT bajo CC BY 4.0;
- necesidad de citar el trabajo de MOT.

Por ello la decisión no es importar el archivo entero sin filtros. Se permite avanzar con un adaptador candidato que:
1. procese únicamente registros de tipo `article`;
2. conserve URL original, idioma, ID, título, autores, fechas y procedencia de MOT;
3. exija evidencia de que el texto es original/producido exclusivamente por VOA;
4. excluya artículos o segmentos atribuidos a AP, Reuters, AFP u otros proveedores externos, además de audio, vídeo, fotos, gráficos y comentarios;
5. registre `rightsBasis: "public-domain"` solo para el contenido VOA validado, y registre separadamente `collectionLicense: "CC-BY-4.0"`, atribución y cita de MOT;
6. conserve SHA-256 del archivo original y del texto extraído, y haga deduplicación por documento;
7. deje los registros ambiguos en cuarentena, sin entrenamiento.

No se debe inferir que la licencia CC BY 4.0 de la colección convierte automáticamente en PD cada contenido de terceros. La política DATA-30 de solo PD/CC0 verificable se mantiene intacta.

## Fuentes y release

- MOT repository: https://github.com/bltlab/mot
- MOT release v1.11: https://github.com/bltlab/mot/releases/tag/v1.11
- MOT paper, LREC 2022: https://aclanthology.org/2022.lrec-1.224/
- VOA Terms of Use / Copyright Statement: https://www.voanews.com/p/5338.html
- VOA Learning English copyright statement: https://learningenglish.voanews.com/p/5374.html

## Estado real

- [x] Identificar 8/10 idiomas faltantes con assets concretos de la release.
- [x] Verificar declaración de dominio público del contenido exclusivamente producido por VOA.
- [x] Verificar licencia CC BY 4.0 y atribución de la colección MOT.
- [ ] Descargar los ocho assets seleccionados.
- [ ] Inspeccionar estructura real y metadatos de cada registro.
- [ ] Implementar y probar filtro de contenido original VOA frente a material de terceros.
- [ ] Convertir los registros aprobados a ejemplos PD de DATA-30 con supervisión honesta.
- [ ] Recalcular cobertura por tarea e idioma; no atribuir variantes regionales por inferencia.
- [ ] Investigar fuentes PD/CC0 específicas para rumano y tamil.

**No se afirma que MOT haya sido descargado, filtrado o incorporado al entrenamiento todavía.**
