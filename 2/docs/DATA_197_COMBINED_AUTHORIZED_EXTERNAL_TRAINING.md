# DATA-197 — entrenamiento privado combinado de corpus externos autorizados

**Fecha:** 5 de diciembre de 2026.  
**Estado:** DATA-197/198 validado; se amplía la adquisición combinada con DATA-199 para una obra rumana individual. La inclusión real de rumano en el perfil queda pendiente del nuevo workflow.

## Objetivo

Unificar en una sola ejecución privada las fuentes aprobadas por DATA-185, la fuente danesa DATA-196 y la obra rumana individual DATA-199 cuando supere sus controles. Cada entrada se audita de forma independiente antes de copiar sus documentos a un workspace combinado. No se relajan licencias, no se habilitan nuevas fuentes y no se mezclan textos externos con el corpus original propio.

- DATA-185: cinco obras individuales PD/PD/CC0 aprobadas para desarrollo y perfil estadístico privado.
- DATA-196: Project Gutenberg eBook 13175, *Ved Vejen*, Herman Bang, danés, con su licencia, atribución y alcance específico de entrenamiento privado.
- DATA-199: RoDraCor TEI `ro000021`, *Farmazonul din Hârlău* (1840), Vasile Alecsandri, rumano; obra original PD en Brasil, digitalización CC-BY-3.0 y markup TEI CC0, con capas separadas.

## Implementación

- Orquestador: `scripts/train-combined-authorized-development-profile.mjs`.
- Auditorías exportadas DATA-196 `auditProjectGutenbergDanish()` y DATA-199 `auditRodracorRomanian()`.
- Entrenador: reutiliza DATA-194 (n-gramas Unicode 1/2/3 con claves SHA-256).
- Pruebas: `tests/combined-authorized-development-profile.test.mjs`.
- Workflow: `.github/workflows/area2-data197-combined-authorized-training.yml`.
- Workspace combinado privado: `2/.private-combined-development-corpus/` (ignorado por Git).

## Flujo ejecutable

1. Ejecuta las auditorías offline DATA-185, DATA-196 y DATA-199: comprueba allowlists, derechos exactos, manifiestos y hashes.
2. Copia solo los directorios fuente auditados, sin symlinks ni tipos especiales y con límites de archivos/bytes.
3. Reentrena el perfil desde cero en workspace privado. DATA-194 incluye solo fuentes completas, sin omisiones y con idioma/escritura/dirección consistentes.
4. Reaudita el perfil y graba políticas, procedencia, idiomas candidatos, exclusiones y hashes sin reproducir texto.
5. Publica en CI solo métricas agregadas y elimina los cuatro workspaces temporales al finalizar.

## Límites de entrenamiento y uso

El resultado es una línea base estadística ortográfica, no un modelo neuronal y no modifica pesos de un LLM. El perfil no guarda texto, fragmentos ni n-gramas literales: solo frecuencias y hashes de n-gramas. Los recursos conservan su licencia y atribución en manifiestos privados.

Todos los usos quedan limitados a desarrollo/entrenamiento estadístico interno: runtime=false, product=false, gold=false y redistribution=false. El resultado no acredita escritos originales propios, no cuenta como cobertura G-DATA-30 y no habilita COMPRENSIÓN-30. No infiere variantes regionales: cada fuente acredita únicamente su tag base exacto.

Las fuentes mixtas o incompletas no se fuerzan al entrenamiento. Se conservan en la lista de exclusión junto con códigos de razón.

## Uso local

Primero adquirir los workspaces privados por separado:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources all --workspace 2/.private-development-corpus
npm --prefix 2 run acquire:project-gutenberg-danish-development -- --workspace=2/.private-pg-danish-corpus
npm --prefix 2 run acquire:rodracor-romanian-development -- --workspace=2/.private-rodracor-ro-corpus
```

Después entrenar el perfil unificado:

```bash
npm --prefix 2 run train:combined-authorized-development-profile -- \
  --data185-workspace=2/.private-development-corpus \
  --data196-workspace=2/.private-pg-danish-corpus \
  --data199-workspace=2/.private-rodracor-ro-corpus \
  --workspace=2/.private-combined-development-corpus
```

Auditarlo sin descargar otra vez:

```bash
npm --prefix 2 run audit:combined-authorized-development-profile -- \
  --workspace=2/.private-combined-development-corpus
```

Los cuatro workspaces contienen textos externos y deben permanecer privados, fuera de Git y de carpetas públicas.

## Resultado de la primera ejecución real (5 de diciembre de 2026)

Run [#47505969692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505969692): `success`. Pasaron build, 3 pruebas DATA-197, la suite completa de Área 2 (**1.314/1.314; 0 fallos**), adquisición renovada de los cinco recursos DATA-185, adquisición de DATA-196, unión de workspaces, entrenamiento, auditoría del perfil y limpieza de los tres workspaces efímeros.

| Métrica | Resultado |
|---|---:|
| Fuentes candidatas | 6 |
| Idiomas base candidatos | 6 |
| Fuentes entrenadas | 4 |
| Idiomas entrenados | 4 |
| Idiomas del perfil | da, en, fr, pt |
| Puntos de código entrenados | 961.912 |
| Fuentes excluidas | 2 |
| Estado del perfil | `profile-audit-passed` |

**Exclusiones conservadas:** `es-tomochic-1911-pd-cc0` fue excluida por `language-fit-not-consistent`, `script-fit-not-consistent` y `direction-fit-not-consistent`. `it-i-canti-leopardi-1920-pd-cc0` fue excluida por `language-fit-not-consistent` y `script-fit-not-consistent`. No se normalizaron ni corrigieron esos textos para forzarlos al perfil.

SHA-256 del perfil combinado: `79825d3f96eeaad05471b96841d6088dbb359bf0da448336e1c351db88330f07`. El perfil contiene únicamente frecuencias de n-gramas Unicode de orden 1/2/3 con claves SHA-256. No contiene el texto literal. Los tres workspaces con textos externos y el perfil se eliminaron al completar el job; el archivo fuente no quedó persistido en Git.

**Interpretación:** el entrenamiento conjunto está demostrado para cuatro fuentes elegibles en cuatro idiomas base. No representa los 30 idiomas ni las 97 variantes, no añade escritos originales propios y no actualiza pesos de un modelo neuronal. La exclusión de español e italiano preserva la separación entre texto recibido y texto apto para el perfil estadístico.

## Validación real

El workflow DATA-197 vuelve a adquirir ambos conjuntos desde sus fuentes autorizadas, verifica las auditorías offline y produce un perfil combinado en staging efímero. El informe debe registrar número de fuentes candidatas, idiomas base, fuentes incluidas/excluidas, códigos de razón, fuentes/idiomas entrenados, puntos de código, hash del perfil y resultado de auditoría.

La integración queda demostrada solo cuando el workflow concluye correctamente; los tests sintéticos o el código incorporado no cuentan como entrenamiento real.

## DATA-198 — comparación de referencia con nuevos escritos

Se añadió un comando privado que reaudita el perfil combinado y compara un archivo entrante mediante las puntuaciones de referencia DATA-195. No asigna idioma/variante, no calcula probabilidad y no persiste el contenido. **Validado:** [run #47506465378](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506465378) y check de PR [#47506468683](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506468683) success; 5 pruebas de integración, 2 específicas DATA-198, y suite Área 2 1.316/1.316. El entrenamiento combinado también se reconstruyó y auditó correctamente. Véase [DATA-198](DATA_198_COMBINED_PROFILE_REFERENCE_COMPARISON.md).

## Próximos pasos

1. **Completado:** pruebas DATA-197/198 (5/5) y suite Área 2 (1.316/1.316) en run #47506465378.
2. **Completado:** cinco recursos DATA-185 y uno DATA-196 adquiridos y re-auditados en CI.
3. **Completado:** perfil combinado auditado; workspaces efímeros eliminados.
4. Revisar manualmente los diagnósticos de Tomóchic e I Canti antes de decidir cualquier corrección o readmisión.
5. Ampliar el catálogo solo con recursos individualmente revisados, priorizando idiomas sin fuente de desarrollo aprobada.
6. Mantener bloqueada la interpretación COMPRENSIÓN-30 hasta demostrar adquisición de escritos originales en los 30 idiomas y 97 variantes.


## DATA-199 — nueva fuente rumana de una sola obra

Se incorpora un adaptador y un permiso de entrenamiento estrictamente limitado a la obra *Farmazonul din Hârlău* (1840), TEI `ro000021`, RoDraCor. La fuente digital de la Biblioteca Metropolitana de Bucarest se atribuye bajo CC-BY-3.0; el markup TEI RoDraCor se identifica por separado como CC0; la obra/edición original 1840 se revisa como dominio público en Brasil. Véase [DATA-199](DATA_199_RODRACOR_ROMANIAN_FARMAZONUL_1840.md). La adquisición y aptitud para el perfil permanecen pendientes del workflow nuevo, sin atribuir todavía cobertura rumana entrenada.


## DATA-199 — nueva adquisición rumana validada (5 de diciembre de 2026)

Run [#47507857600](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47507857600): **success**. Se añadió a la entrada DATA-197 una obra única de RoDraCor: *Farmazonul din Hârlău* (1840), TEI `ro000021`, Vasile Alecsandri. La revisión mantiene por separado: obra/edición original PD en Brasil, fuente digital de Biblioteca Metropolitană Bucureşti CC-BY-3.0 y markup TEI RoDraCor CC0 1.0, conservando atribución.

La adquisición rumana registró 53.331 bytes, 49.693 puntos de código/unidades, 1 chunk, 1.304 párrafos, 2.608 líneas, 526 líneas con etiquetas de personaje, 4.974 signos de puntuación, 8.669 segmentos de palabra, 2.911 segmentos de oración, 26 warnings, 0 omisiones y ajuste idioma/escritura/dirección `consistent`. Ambos hashes bruto/preparado se verificaron en workspace privado.

### Perfil combinado actualizado

| Indicador | Resultado |
|---|---:|
| Fuentes candidatas | 7 |
| Idiomas base candidatos | 7 |
| Fuentes entrenadas | 5 |
| Idiomas base entrenados | 5 |
| Idiomas | da, en, fr, pt, ro |
| Puntos de código entrenados | 1.011.605 |
| Fuentes excluidas | 2 |
| Perfil | `profile-audit-passed` |

SHA-256 del perfil: `7058e87b25ca6ffea01a8568cc5af1f9add961676116555f6199038e2e7f8dcd`. Se mantuvieron las exclusiones de Tomóchic (language/script/direction no consistentes) e I Canti (language/script no consistentes). No se cambió el texto para forzar su entrada.

La ejecución pasó **1.318/1.318** pruebas de la suite Área 2 y siete regresiones DATA-197/199, re-adquirió siete fuentes, entrenó/auditó el perfil y borró los cuatro workspaces privados. Cobertura externa elegible de desarrollo: cinco idiomas base entrenados; DATA-30 original propio sigue sin recibir crédito de estas fuentes. El nuevo tag acreditable por DATA-199 es solo `ro`, no `ro-RO` ni `ro-MD`.


## DATA-200 — holdout interno 80/20 por estructura

Se añadió un evaluador que, después de reauditar DATA-197, divide cada fuente entrenada por párrafo/línea/oración. Entrena un perfil temporal solo con el prefijo de cada documento, puntúa el sufijo en memoria, y elimina los segmentos temporales y el segundo perfil. Los sufijos largos se procesan en bloques Unicode de hasta 200.000 puntos y sus puntuaciones se agregan ponderando las ventanas n-grama.

**Advertencia metodológica:** este holdout es del mismo documento/autor, no independiente de obra/autor, no gold, no validación nativa y no demuestra generalización. El CI siguiente comprobará que el procedimiento se ejecuta y no filtra texto. Véase [DATA-200](DATA_200_WITHIN_DOCUMENT_HOLDOUT_EVALUATION.md).



## Resultado real DATA-200 (5 de diciembre de 2026)

Run [#47509345265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47509345265): **success**. Build y 9 regresiones específicas DATA-197/199/200 pasaron; la suite completa de Área 2 terminó con **1.320/1.320 pruebas, 0 fallos**. Las adquisiciones de DATA-185 (5 fuentes), DATA-196 (1) y DATA-199 (1) se repitieron; el perfil principal se reconstruyó y volvió a auditar, y DATA-200 se ejecutó antes de eliminar los workspaces temporales.

| Métrica interna | Resultado |
|---|---:|
| Fuentes evaluadas | 5 |
| Idiomas | da, en, fr, pt, ro |
| Puntos de código reservados | 201.936 |
| Fuentes excluidas del holdout | 0 |
| Advertencias agregadas en ambos segmentos | 288 |
| Top-1 esperado | 5/5 |
| Exactitud top-1 interna | 100% |
| Rango esperado medio | 1 |
| MRR | 1 |
| Auditoría del perfil temporal | `profile-audit-passed` |

SHA-256 del perfil temporal: `57804c8aa747c192a716052286cf7f6ccf571b0beca4a060a8f1e8284ea0f249`.

**Interpretación obligatoria:** una muestra por idioma y cada sufijo procede de la misma obra/autor cuyo prefijo entrenó el perfil temporal. El 100% top-1 es solamente una señal de continuidad dentro de los cinco documentos usados; no demuestra generalización a otra obra, autor o variante. El run declara `independentWorkHoldout=false`, `independentAuthorHoldout=false`, `goldEvaluation=false` y `nativeValidation=false`. Ningún sufijo se guardó, imprimió ni devolvió, y el perfil/prefijos temporales se eliminaron.
