# LNG-003A — preclasificación conservadora de evidencia lingüística

**Módulo:** `src/language-evidence-candidates.ts`  
**API:** `collectLanguageEvidenceCandidates(input)`  
**Versión:** 1.0.0  
**Estado:** evidencia candidata parcial; no detector calibrado.

## Objetivo y frontera

Recoger señales reproducibles para orientar una futura detección de idioma: compatibilidad de escritura con el catálogo LNG-001 y coincidencias exactas con una lista inicial de marcadores léxicos curados por el proyecto. La salida conserva offsets UTF-16 absolutos y fragmentos literales por bloque.

La operación **nunca asigna un idioma**: `language.tag` permanece en `und`, incluso cuando la escritura o los marcadores parecen distintivos. Los conteos de marcadores no son probabilidades ni confianza. Esta capa prepara candidatos para evaluación y calibración; no cumple por sí sola LNG-003 completo.

## Señales

1. **Compatibilidad de escritura:** compara los scripts observados del bloque con las escrituras declaradas en LNG-001. Una escritura compartida genera varios candidatos: Hani puede ser chino/japonés/coreano; Arab puede ser árabe/urdu/persa; Cyrl puede ser ruso/ucraniano; Latn es compartido por numerosas lenguas.
2. **Marcadores léxicos:** busca palabras completas de una lista curada y versionada internamente. No hace stemming, lematización ni normalización del manuscrito. Los tokens solo se normalizan en una clave temporal NFC + minúsculas para comparar.
3. **Procedencia:** cada coincidencia guarda el texto literal y sus offsets UTF-16 absolutos. Se conserva proyecto, documento, revisión y bloque.
4. **Orden de candidatos:** número de marcadores distintos, ocurrencias, compatibilidad de escritura y etiqueta base en orden determinista. No representa una estimación probabilística.

## Estados y abstención

- `complete`: se examinó el bloque dentro del presupuesto.
- `partial`: se alcanzó un límite de tokens, spans o candidatos; la salida declara las omisiones.
- `rejected`: identidad, límites, offsets o UTF-16 inválidos.
- El campo de idioma permanece `und/undetermined`; la variante queda `not-evaluated`.

## Cobertura y límites

La lista de marcadores es una primera semilla manual para las 30 lenguas; no se incorporan diccionarios, corpus ni dependencias de terceros. Las escrituras sin segmentación por espacios (chino, japonés y tailandés, entre otras) solo aportan compatibilidad de escritura en esta fase. Los idiomas con escrituras compartidas permanecen como candidatos simultáneos. La puntuación no ha sido calibrada con corpus representativos ni revisión humana.

No se detecta todavía cambio de idioma dentro de un bloque, idioma de citas, nombres propios, transliteración ni variantes regionales. No se calcula una probabilidad. La próxima fase debe añadir corpus de evaluación legales, matriz de precisión/recall por idioma y longitud, umbrales por lengua y una política de abstención que preserve falsos positivos bajos.

## Presupuestos y pruebas

- Texto: máximo 256 Ki UTF-16.
- Tokens examinados: 16.384 por defecto, máximo 32.768.
- Evidencia retenida: 16 spans distintos por candidato por defecto, máximo 64.
- Candidatos retenidos: 30 como máximo.
- Pruebas: entradas positivas, negativas, ambiguas, offsets absolutos, escrituras del catálogo, presupuestos, serialización e inmutabilidad.


### Ajuste del fixture léxico tras CI

La primera CI encontró que el fixture español contenía cuatro marcadores distintos de la lista curada, mientras el test esperaba cinco. Se corrigió la expectativa a cuatro, manteniendo el texto y las señales. Este ajuste no convierte el conteo en confianza ni promueve una decisión de idioma. La revalidación debe aprobar el paquete completo.


### Validación CI — 2026-11-30

CI [#46361396493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46361396493): typecheck/build de las tres áreas; Área 1 **477/477**, Área 2 **473/473**, Área 3 **841/841** e integración cruzada **18/18**. LNG-003A queda validada como capa de evidencia candidata, no como detección de idioma. El resultado permanece und; las variantes continúan no evaluadas.
