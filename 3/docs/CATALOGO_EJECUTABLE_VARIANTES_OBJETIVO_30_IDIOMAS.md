# Catálogo ejecutable de variantes objetivo — 30 idiomas / 97 tags

**Fecha de referencia:** 2026-11-30  
**Fuente:** snapshot reconciliado contra los 30 manifiestos de Área 1, incluida la ampliación noruega vigente.  
**Alcance:** control del evaluador de Área 3; no modifica ni reemplaza los manifiestos propietarios de Área 1.

## Implementación

- src/multilingual-corpus-target-variants.ts mantiene el snapshot tipado e inmutable de las 97 etiquetas.
- createTargetCorpusVariantScope() produce una copia serializable apta para el parámetro targetVariantTagsByLanguage de assessMultilingualCorpusReadiness.
- El evaluador existente conserva su comportamiento: el llamador debe pasar explícitamente el ámbito. Esto evita ocultar una decisión de alcance y mantiene compatibilidad con evaluaciones parciales deliberadas.
- La prueba tests/multilingual-corpus-target-variants.test.mjs verifica 30 claves, 97 tags únicos, correspondencia del idioma base e inmutabilidad.

## Uso

```ts
import { assessMultilingualCorpusReadiness } from "./multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "./multilingual-corpus-target-variants.js";

const report = assessMultilingualCorpusReadiness({
  records: producerEvidence,
  targetVariantTagsByLanguage: createTargetCorpusVariantScope()
});
```

El uso del ámbito completo fuerza a informar las variantes faltantes en cada idioma. No significa que exista material ni que un tag esté cubierto: solo un registro admitido por el evaluador puede aportar cobertura candidata.

## Reconciliación obligatoria

Cuando Área 1 cambie cualquiera de sus manifiestos:

1. volver a leer los 30 targetVariantTags de los manifiestos vigentes;
2. comparar el resultado con este snapshot;
3. actualizar el catálogo, su fecha/fuente y las pruebas en el mismo cambio;
4. documentar tags añadidos/eliminados y la decisión del dueño del catálogo;
5. no inferir tags nuevos ni resolver desde Área 3 los casos zh, ar, fa o no.

## Estado de datos

El catálogo no aporta corpus, no calcula hashes y no acredita autores, permisos ni revisiones. El estado de adquisición permanece en 0/97 tags aceptados y 0/30 paquetes READY_OFFLINE hasta recibir y validar evidencia auténtica mediante el intake privado de Área 1.

## Tratamiento de Bokmål y Nynorsk

El paquete propietario sigue identificado por la clave base `no`, pero su alcance incluye también tags cuyo subtag primario es `nb` (Bokmål) y `nn` (Nynorsk). El evaluador de Área 3 admite expresamente esos dos prefijos solo cuando el idioma del paquete es `no`; no los acepta como aliases de otros idiomas ni mezcla sus documentos. La prueba del catálogo verifica esta excepción. Cada tag `nb`, `nb-NO`, `nn` y `nn-NO` sigue siendo una variante objetivo independiente.
