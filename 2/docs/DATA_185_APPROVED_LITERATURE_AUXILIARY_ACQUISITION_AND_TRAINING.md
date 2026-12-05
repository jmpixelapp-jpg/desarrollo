# DATA-185 — adquisición y entrenamiento auxiliar con 30 obras CC0/dominio público

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** código y pruebas añadidos en rama de trabajo; adquisición real y CI pendientes.  
**Política:** OWNER-DATA30-CC0-PD-AUXILIARY-TRAINING-2026-12-05  
**Allowlist fuente:** 1/data/external-corpus/authorized-literature-sources-v1.json

## 1. Autorización y alcance

El propietario amplió expresamente a DATA-30 el uso de las mismas 30 obras incluidas en la allowlist cerrada de RUNTIME-30. La extensión no añade fuentes ni habilita datasets externos genéricos.

Distribución: 27 obras CC0 1.0 cuya obra está verificada como dominio público en EE. UU.; dos obras de Project Gutenberg declaradas de dominio público en EE. UU.; y un escaneo indonesio de 1918 con evidencia de dominio público en Indonesia. El adaptador existente verifica identidad, edición, licencia, jurisdicción y hashes; el escaneo indonesio conserva señalización OCR no revisada.

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, Common Corpus/PleIAs, Wikisource y fuentes no listadas continúan fuera de este permiso DATA-185. Sus scripts históricos siguen bloqueados.

## 2. Implementación

- Script: scripts/train-approved-literature-data30.mjs.
- Comando: npm --prefix 2 run train:approved-literature-data30.
- Adquisición: reutiliza el validador específico de las 30 obras de Área 1; no invoca importadores genéricos.
- Preparación: ejecuta observeNarrativeSourceSurface sobre muestras transitorias, que incluye superficie/categorías/escrituras, grafemas, estructura, párrafos, candidatos de segmento, citas, números, puntuación, RTL e indicadores índicos.
- Entrenamiento: perfil auxiliar propio de n-gramas de caracteres Unicode (órdenes 1, 2 y 3), con separación interna train/holdout por obra e idioma.
- Salidas: perfil privado de hashes/frecuencias y reporte privado de procedencia, licencia, hashes SHA-256, contadores, métricas y advertencias agregadas.
- Workspace: 2/.private-training-corpus/data30-approved-literature/ (ignorado por Git).

La normalización del perfil usa NFC y conversión minúscula dependiente del locale del runtime Node/ICU; no reemplaza ni modifica el texto fuente. El texto bruto se mantiene transitorio en memoria. El escaneo OCR usa temporales privados eliminados por el adaptador autorizado.

## 3. Separación de inventarios

Este material es externo y auxiliar. No entra en original-written-corpus-30 ni en sus suplementos, no alimenta el intake de autoría humana, no es QA original del proyecto ni gold. No incrementa cobertura G-DATA-30/G-EXTRACT-30 ni suma variantes regionales.

Se registra un locale regional solo cuando la propia fuente lo declara. Un libro con tag base no se cuenta como evidencia de todos los tags regionales del idioma. Las 30 obras representan 30 idiomas base; no demuestran cobertura de 97 variantes.

## 4. Calidad y validación

El reporte conserva por idioma:

- Identidad, autor, título, fuente, edición/locale declarado, jurisdicción, licencia y URL de prueba de derechos.
- SHA-256 del recurso, texto normalizado y muestra; byteLength y puntos de código de la muestra.
- Estado de los observadores; cuentas de escritura, dirección, estructura, párrafos, citas, números y puntuación; indicadores de Unicode mal formado, NUL, U+FFFD y controles.
- Detección agregada de muestras duplicadas.
- Holdout interno por obra con ranking top-1/top-3 para diagnóstico provisional.

El holdout procede de la misma obra y no es gold independiente. Un libro por idioma no acredita diversidad de género, época, registro o dialecto. No declarar comprensión, calidad nativa, aceptación lingüística ni aptitud de producto a partir del perfil.

## 5. Privacidad

El reporte y el perfil no contienen texto fuente, extractos, oraciones, OCR, anotaciones ni n-gramas literales. Las claves de n-gramas se almacenan como SHA-256 con frecuencias. Los logs de CLI imprimen solo un resumen agregado y rutas privadas; nunca el texto.

No versionar, imprimir, subir ni publicar los textos fuente. Los outputs privados permanecen fuera del control de versiones.

## 6. Pruebas

tests/approved-literature-data30-training.test.mjs cubre:

1. Restricción de rutas al workspace privado y validación de opciones.
2. Cobertura exacta 30/30 con un doble de adquisición, perfil y señales preparadas.
3. Rechazo de adquisición incompleta.
4. Registro visible de duplicados sin ocultar ni reasignar idioma.
5. Rechazo de una identidad fuente alterada.

Estas pruebas utilizan texto sintético controlado en memoria para verificar el código; no son una adquisición real y no sustituyen la ejecución de CI del flujo con Internet.

## 7. Siguientes pasos

1. Ejecutar npm --prefix 2 test y el build de Áreas 1/2.
2. Ejecutar la adquisición real DATA-185 en GitHub Actions con Node 22, poppler-utils y Tesseract con idioma indonesio; confirmar los 30/30 y revisar el estado OCR.
3. Inspeccionar solo el resumen agregado, hashes, metadatos y perfil hasheado; no publicar archivos de texto.
4. Medir qué señales por idioma necesitan revisión humana y registrar cada limitación sin inferir cobertura regional.
5. Mantener independientes el inventario propio DATA-30, los datos externos auxiliares, QA sintético y gold.
