# Auditoría offline del snapshot completo IANA — LNG-001F

**Área:** 1 — Ingesta y comprensión estructural  
**Snapshot:** 2026-11-18  
**Estado inicial:** implementación incorporada; validación CI pendiente.  
**Runtime:** ninguna solicitud de red. El snapshot solo se carga como fixture de test.

## Objetivo y aceptación

La prueba de conformidad debe ejecutar la misma ruta de la herramienta de release sobre un snapshot completo, en lugar de extrapolar resultados de fixtures pequeños. La aceptación exige: File-Date exacta, SHA-256 de bytes UTF-8, longitud binaria, 9.298 registros, distribución por los siete tipos conocidos, recuentos Scope, parser estructural aceptado, validador semántico sin incidencias y salida CLI `matched`.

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
