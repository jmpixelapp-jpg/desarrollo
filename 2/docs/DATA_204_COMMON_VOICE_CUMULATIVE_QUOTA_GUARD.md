# DATA-204 — protección local acumulativa de cuota Common Voice

**Área:** 2 — DATA-30 / adquisición autorizada  
**Fecha:** 8 de diciembre de 2026  
**Rama:** `fix/area2-common-voice-transient-retries-20261208`  
**Estado:** implementación en PR #516; CI pendiente.

## Problema

El downloader limitaba cada ejecución a siete tags, pero una segunda ejecución en el mismo workspace podía volver a intentar otros siete. El límite por invocación no evita exceder accidentalmente la cuota diaria del proveedor.

## Cambio

- Añade un ledger JSON privado en `.private-downloads/cv27/quota-ledger.json`.
- Reserva una plaza justo antes de solicitar cada ticket de descarga, después de validar la metadata pública.
- Mantiene una ventana móvil conservadora de 24 horas y un máximo local de siete reservas.
- Usa un directorio de bloqueo para serializar procesos concurrentes en el mismo workspace.
- Si el ledger está corrupto o no se puede obtener el bloqueo, falla de forma cerrada y no inicia otra descarga.
- Las reservas se mantienen aunque una petición posterior falle: es deliberadamente conservador porque no siempre puede saberse si el proveedor contabilizó el ticket.

## Límites

Este control local evita repeticiones accidentales desde un mismo workspace; no es un contador global de la organización ni sustituye el control de cuota de Mozilla Data Collective. El proveedor sigue siendo la autoridad y puede aplicar una ventana o política distinta. No se intenta eludir cuotas, usar identidades adicionales ni repartir solicitudes para sortearlas.

El ledger contiene únicamente marcas de tiempo, no credenciales ni texto de corpus, y queda dentro del staging privado.

## Pruebas

- Siete reservas se aceptan; la octava dentro de la ventana móvil se rechaza.
- Reservas de más de 24 horas se descartan.
- Un ledger corrupto bloquea la operación.

Las pruebas usan un ledger temporal sintético; no representan llamadas reales al proveedor ni corpus adquirido.
