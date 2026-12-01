# Auditoría offline del snapshot completo IANA — LNG-001F

**Área:** 1 — Ingesta y comprensión estructural  
**Snapshot:** 2026-11-18  
**Estado inicial:** implementación incorporada; validación CI pendiente.  
**Runtime:** ninguna solicitud de red. El snapshot solo se carga como fixture de test.

## Objetivo y aceptación

La prueba de conformidad debe ejecutar la misma ruta de la herramienta de release sobre un snapshot completo, en lugar de extrapolar resultados de fixtures pequeños. La aceptación exige: File-Date exacta, SHA-256 de bytes UTF-8, longitud binaria, 9.298 registros, distribución por los siete tipos conocidos, recuentos Scope, parser estructural aceptado, validador semántico con cero errores (y advertencias históricas clasificadas) y salida CLI `matched`.

## Pin de conformidad

```json
{
  "fileDate": "2026-11-18",
  "sha256": "8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b",
  "utf8Bytes": 732254,
  "recordCount": 9298
}
```

El archivo de ancla real en `fixtures/iana/2026-11-18/trust-anchor.json` añade la URL canónica IANA. El informe CLI también entrega `recordTypeCounts`:

| Tipo | Registros |
|---|---:|
| language | 8.276 |
| extlang | 258 |
| script | 225 |
| region | 305 |
| variant | 141 |
| grandfathered | 26 |
| redundant | 67 |
| **Total** | **9.298** |

Conteos de `Scope` para language/extlang: individual 8.349; macrolanguage 63; collection 117; special 4; private-use 1.

## Ejecución

Desde `1/`:

```bash
npm run build
node --test tests/language-subtag-registry-official-snapshot.test.mjs
npm run audit:iana -- fixtures/iana/2026-11-18/language-subtag-registry.txt fixtures/iana/2026-11-18/trust-anchor.json
```

La prueba ejecuta la CLI con informe temporal y afirma todos los recuentos; no crea artefactos dentro del repositorio ni modifica el fixture. La suite general `npm test` la incluye por el patrón `tests/*.test.mjs`.

## Procedencia y licencia

La fuente normativa es el endpoint oficial [IANA Language Subtag Registry](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry). IANA muestra `File-Date: 2026-11-18`. La copia que materializa el fixture procede de un mirror inmutable que declara el texto IANA sin modificaciones; se contrastaron la cabecera, registros iniciales y cola `zh-yue` con el endpoint oficial en vivo, y se recalculó la huella SHA-256 sobre los bytes de la copia. La procedencia se detalla y se limita de forma explícita en `fixtures/iana/2026-11-18/SOURCE.md`.

Los datos de Protocol Registries están dedicados a CC0 1.0 por la declaración conjunta IANA/IETF del 10-11-2021: https://www.iana.org/help/licensing-terms. El repositorio solo incorpora datos de registro, no código ni dependencias del mirror.

## Límite de confianza

El hash confirma igualdad con el pin de prueba, no autentica la conexión ni el origen del archivo. Aunque las marcas se contrastaron con el endpoint oficial, esta adquisición a partir de un mirror no equivale a una firma digital o a una descarga TLS verificada del snapshot. El pin del fixture **no** se debe usar como manifiesto de producción. El host debe obtener el snapshot por HTTPS con validación TLS y proteger el trust anchor por firma, configuración de build confiable o proceso de release independiente.

Superar esta prueba valida el parsing y las reglas de metadatos implementadas sobre esta edición completa del registro. No valida detector de idioma, variantes detectadas desde manuscritos, segmentación de los 30 idiomas, recursos lingüísticos ni ninguno de los 870 pares de traducción.


## LNG-001F — clasificación explícita de advertencias del snapshot oficial

La primera auditoría completa permitió parsear los 9.298 registros, pero el validador detectó colisiones históricas de `Description`. La revisión de RFC 5646 §§3.1.5–3.1.6 distingue las colisiones de alias con sustitución de los registros deprecated que declaran expresamente que no tienen `Preferred-Value`: estos últimos no tienen mapeo de reemplazo y el motor no debe inventarlo. Además, las designaciones `AA`, `ZZ`, `QM..QZ` y `XA..XZ` comparten intencionalmente la descripción `Private use`, al estar reservadas para uso privado como regiones.

La API separa ahora:
- `valid`: cero errores y cero advertencias.
- `valid-with-warnings`: cero errores; todas las excepciones permanecen listadas y tipificadas.
- `invalid`: al menos un error estructural o de metadatos.

El informe conserva `issueCount` e incorpora `errorCount` y `warningCount`. El verificador de snapshot puede devolver `matched` si la huella/fecha/recuento coinciden y el validador queda en `valid` o `valid-with-warnings`; nunca acepta `invalid`.

**Advertencias conocidas en File-Date 2026-11-18:** 23 registros de idioma deprecated sin `Preferred-Value` que comparten descripción con el código vigente (agp, baz, bjq, daf, djl, duj, gji, kpp, kxu, lno, nbf, nlr, rmr, sap, sdm, sul, wgw, wiw, wit, wya, yen, yiy, zua); y cuatro designaciones regionales de uso privado (AA, ZZ, QM..QZ, XA..XZ). Total esperado: 27 advertencias, cero errores. No se generan sustituciones automáticas para los 23 idiomas sin Preferred-Value. Las colisiones con dos códigos activos o con Preferred-Value incompatibles siguen siendo errores.

**Pruebas:** se incorporan escenarios sintéticos para la advertencia por ausencia explícita de reemplazo, las cuatro regiones privadas y una colisión real de Preferred-Value que continúa siendo error. La prueba del snapshot completo exige 9.298 registros, las siete categorías, conteos Scope, 23+4 advertencias y cero errores. Typecheck/build y CI integrada del snapshot actualizado: pendientes hasta el resultado del commit más reciente.

**Interpretación:** `valid-with-warnings` no equivale a afirmar conformidad normativa perfecta de cada dato editorial del registro. Significa que la estructura y las reglas bloqueantes implementadas pasan, mientras las excepciones del origen permanecen visibles, reproducibles y sin canonización inventada.
