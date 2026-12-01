# Intake de originales humanos multilingües

**Versión:** 1.0.0  
**Ámbito:** Carpeta 3  
**Política:** `POLITICA_DATOS_ORIGINALES_SIN_TERCEROS.md`

## Propósito

`src/multilingual-source-intake.ts` implementa una puerta previa para clasificar materiales y revisar metadatos de recepción. No descarga, importa ni incorpora corpus. Está destinada exclusivamente a documentos originales encargados directamente al proyecto.

## Clases y resultados

- `synthetic-test` → `excluded-synthetic`: fixtures y pruebas nunca cuentan como evidencia empírica.
- `project-authored-unreviewed` → `excluded-project-authored-unreviewed`: textos del proyecto o asistidos no son fuentes humanas independientes.
- `human-commissioned-original` → `blocked` si falta cualquier referencia/evidencia requerida.
- Un registro completo llega como máximo a `awaiting-independent-verification`. No existe estado de admitido.

## Requisitos comprobados estructuralmente

ID de intake; idioma/variante; referencia privada al artefacto original y custodia; SHA-256 con formato correcto y longitud en bytes; referencias privadas de autoría, concesión directa de derechos y declaración de originalidad; revisión de privacidad aprobada; dos referencias de revisión independientes distintas; fecha UTC; digest declarado verificado; material no procedente de terceros y no traducido desde semilla compartida.

## Límites deliberados

El módulo no abre archivos, no calcula el digest, no autentica personas, no inspecciona contratos, no valida que las referencias existan y no determina la calidad lingüística. Los booleanos y referencias son declaraciones que requieren comprobación externa por el responsable autorizado. La salida nunca equivale a admisión legal ni empírica. No guardar nombres, correos, contratos o datos personales en el manifiesto público; las referencias apuntan a custodia privada.

## Pruebas

`tests/multilingual-source-intake.test.mjs` utiliza fixtures sintéticos exclusivamente para verificar clasificación y bloqueos. Ningún fixture representa un autor, contrato, permiso, revisión o documento real.
