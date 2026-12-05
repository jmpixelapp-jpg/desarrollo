# Política operativa de fuentes externas — RUNTIME-30

**Política vigente:** `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`.

La autoridad es `PROJECT_PERMISSIONS.md` junto con `AGENTS.md`. Esta política documenta el alcance estrecho aprobado para RUNTIME-30; no es una autorización general para usar datasets externos.

## Allowlist cerrada

Solo pueden adquirirse las 30 fuentes exactas registradas en `data/external-corpus/authorized-literature-sources-v1.json`:

- 27 archivos de contenido CC0 1.0, con dominio público verificado por obra y evidencia fijada a un commit.
- Dos obras Project Gutenberg con declaración de dominio público en EE. UU. comprobada en la ficha de cada obra.
- Un escaneo original indonesio de 1918 con prueba de dominio público para la jurisdicción indicada.

No se admite CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencia desconocida, permiso insuficiente ni nueva fuente sin revisión y autorización específica. La verificación de dominio público se limita a la obra y jurisdicción documentadas; no se presume mundial.

## Operaciones permitidas y límites

El propietario autoriza adquirir y procesar esas fuentes exclusivamente para pruebas funcionales, evaluación estadística interna y entrenamiento privado de perfiles propios de n-gramas de caracteres. Los perfiles no son un LLM ni prueban comprensión morfológica, sintáctica, semántica, pragmática o cultural.

El ejecutable autorizado es `scripts/acquire-train-approved-literature-runtime30.mjs`. Verifica allowlist, metadatos, fuente, idioma, título y autor, derechos, bytes y SHA-256; separa muestra de entrenamiento y holdout del mismo libro y registra procedencia. Ese holdout solo mide consistencia interna: **no** es validación independiente ni gold.

El texto bruto se mantiene en memoria o temporales privados eliminados al terminar. No subir corpus, extractos, frases u OCR a Git, logs o artefactos CI. Las únicas salidas persistentes permitidas son perfiles privados propios con n-gramas hasheados, hashes, métricas y metadatos de procedencia. No copiar código, modelos, pesos o programas de terceros.

## Fuentes y adaptadores bloqueados

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como fuente de corpus y cualquier adaptador o colección no incluida permanecen bloqueados. El permiso no se extiende por semejanza de idioma, licencia general del repositorio o disponibilidad pública. Los lanzadores genéricos/legacy continúan con hard-stop; no se deben rehabilitar ni llamar desde el flujo autorizado.

Una fuente nueva exige revisión individual de obra, licencia, jurisdicción, derecho de descarga/procesamiento/entrenamiento, privacidad, procedencia y hash; debe añadirse a la autorización antes de cualquier adquisición.

## Separación de contadores y aceptación

Mantener diferenciados: fuente listada, derecho verificado, descarga completada, bytes auditados, perfil estadístico generado, pruebas funcionales, revisión lingüística independiente y aceptación gold. Ninguno sustituye al siguiente.

Los textos sintéticos y borradores asistidos por IA son candidatos del proyecto, no corpus empírico humano. La aceptación por idioma/variante exige dos revisores competentes independientes, revisión específica de variante cuando aplique y adjudicación separada. La aceptación gold permanece 0/30 idiomas y 0/97 variantes hasta que exista evidencia real y aprobación registrada.
