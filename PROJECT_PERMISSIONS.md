# Permiso del propietario — entrenamiento privado con literatura CC0/dominio público verificable

**Política vigente:** `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`
**Ámbito:** RUNTIME-30, Área 1.

## 1. Alcance autorizado

El propietario autoriza expresamente adquirir y procesar textos escritos por personas para entrenar perfiles estadísticos privados de RUNTIME-30, con estas restricciones acumulativas:

1. El material debe estar publicado bajo CC0 1.0, o ser una obra cuyo dominio público pueda verificarse en la jurisdicción registrada.
2. Cada origen debe aparecer en `1/data/external-corpus/authorized-literature-sources-v1.json`; la URL, commit/edición, licencia, autor, obra, idioma y prueba de derechos deben comprobarse antes de adquirirlo.
3. No se acepta CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni materiales con licencia dudosa.
4. No se copia código de los proveedores. La autorización se refiere a textos permitidos y al entrenamiento estadístico propio del proyecto.

## 2. Uso permitido

Se permite utilizar esos textos para:
- Adquirir ejemplos auténticos de las 30 lenguas objetivo.
- Probar la ingestión, decodificación UTF-8, normalización Unicode y reconstrucción exacta del runtime.
- Entrenar perfiles privados estadísticos de caracteres Unicode (n-gramas) por idioma.
- Ejecutar una partición holdout del mismo documento, claramente etiquetada como evaluación interna y no gold.
- Detectar errores de cobertura, segmentación, codificación, normalización y rendimiento y generar correcciones propias.

Esta autorización no convierte un perfil estadístico en un LLM ni acredita comprensión semántica, morfológica, sintáctica, idiomática o pragmática completa. Esas propiedades tienen gates y pruebas separados.

## 3. Límites de almacenamiento y privacidad

- El texto bruto debe procesarse en memoria. En el caso del escaneo indonesio, PDF e imágenes OCR solo pueden residir en un directorio temporal privado y deben eliminarse al finalizar.
- No subir ni versionar textos brutos, OCR bruto ni archivos de entrenamiento.
- Se pueden guardar perfiles derivados de n-gramas hasheados, SHA-256, contadores, métricas y metadatos de procedencia.
- No guardar frases completas, cadenas de n-gramas ni transcripciones textuales en el modelo o en los logs.
- Las salidas del entrenamiento deben ubicarse en directorios privados no versionados o en artefactos CI que contengan solo el modelo derivado y el informe.

## 4. Fuentes excluidas

La autorización no abre todas las fuentes externas. Los adaptadores históricos de Tatoeba, Common Voice, UD y demás entrypoints permanecen bloqueados mientras no se revise individualmente su licencia y datos. No usar CC BY 2.0 FR ni ninguna variante CC BY/SA/NC/ND para este alcance.

## 5. Evidencia y aceptación

Por idioma se registra fuente, autor/obra, licencia y prueba, commit o edición, URL, hash SHA-256 del texto adquirido, cantidad de caracteres, perfil entrenado y prueba del runtime. Los textos OCR se marcan como OCR no revisado.

No confundir texto de autor humano, OCR/transcripción, entrenamiento estadístico, prueba funcional del runtime, evaluación independiente gold y revisión humana independiente. El holdout de un mismo documento no es validación independiente.

## 6. Cambio de alcance

Cualquier nueva fuente debe añadirse primero al registro allowlist, con prueba de licencia/dominio público, y quedar cubierta por guard y pruebas antes de su adquisición.
