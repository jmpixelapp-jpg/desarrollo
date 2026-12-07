# COMPRENSIÓN-30 — diagnóstico explícito de rechazo CC0/dominio público

**Fecha:** 7 de diciembre de 2026  
**Cambio:** solo mensaje de error; no modifica la política ni la lógica de admisión.  
**Rama:** `area3/cc0-license-diagnostic-20261207`, dependiente de la rama activa de PR #421.

## Motivo

El workflow `COMPRENSIÓN-30 neural multitask training` del commit previo de PR #421 falló en la prueba `strict training admission accepts only PD/CC0 rights for every applicable layer and ordered continuity`. La prueba inyectó una licencia CC-BY-4.0 y comprobó que la admisión se rechazara con una explicación que contuviera «CC0 o dominio público».

La implementación sí rechazaba la licencia no admitida, pero emitía un mensaje genérico que no explicaba el criterio. El fallo fue de diagnóstico/contrato de error; no fue una aceptación incorrecta de CC-BY.

## Corrección

El mensaje ahora dice explícitamente:

> Corpus externo bloqueado: licencia no admitida; para entrenamiento solo se permiten CC0 o dominio público verificable. Common Voice/Mozilla quedan excluidos.

No cambian:
- allowlist: solo `CC0-1.0` o `public-domain` verificado;
- verificación separada de las capas de obra, edición, traducción, transcripción, dataset, compilación, metadatos y anotaciones aplicables;
- exclusión explícita de Common Voice/Mozilla en este flujo;
- requisitos de procedencia, checksum, privacidad, variante y continuidad narrativa;
- política del propietario ni los manifiestos de derechos.

Las pruebas existentes conservan dos contratos: el rechazo genérico debe contener «licencia no admitida» y la admisión estricta debe explicar «CC0 o dominio público». El nuevo mensaje satisface ambos sin cambiar el comportamiento. No se añadieron fixtures ni se incorporó texto a ningún corpus.

## Alcance y validación

Este commit cambia una cadena de diagnóstico en `3/src/narrative-neural-external-package.ts`. No adquiere datos, no modifica pesos, no inicia ni declara entrenamiento y no altera la cobertura lingüística aceptada.

La primera ejecución de la PR dependiente detectó que el mensaje inicial había perdido el literal «licencia no admitida» requerido por otras pruebas. Se preservó ese literal junto con la explicación CC0/PD. La validación de la revisión corregida queda **pendiente de CI**; solo se marcará PASS al completar la prueba focal y los workflows aplicables en el HEAD exacto.
