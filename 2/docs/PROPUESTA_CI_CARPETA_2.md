# Propuesta de validación CI para la carpeta 2

**Área propietaria:** `2/ — narrative-intelligence`  
**Contrato:** 1.0.0  
**Estado:** propuesta; requiere modificación por el mantenedor del workflow raíz.

## Problema observado

El workflow existente `.github/workflows/motor-literario-typescript.yml` filtra cambios de `base de datos/Motor-Literario/**`, documentación del motor principal y el propio workflow. No incluye `2/**`. Por ello, publicar cambios en el paquete autónomo de inteligencia narrativa no activa automáticamente typecheck ni tests de esta carpeta.

El equipo de Área 2 no puede corregirlo directamente: las instrucciones de propiedad restringen todas las modificaciones de esta área a rutas dentro de `2/`.

## Cambio solicitado al mantenedor

Añadir `2/**` a los filtros `push.paths` y `pull_request.paths`, y un job independiente que ejecute el paquete con Node.js 22. El job debe ejecutarse en el directorio `2`; no debe reutilizar el `working-directory` del motor anfitrión.

Ejemplo de job:

```yaml
  narrative-intelligence:
    name: Narrative Intelligence typecheck and tests
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ./2
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Install dependencies
        run: npm install --no-audit --no-fund
      - name: Type-check
        run: npm run typecheck
      - name: Build and run tests
        run: npm test
```

El paquete actualmente no contiene `package-lock.json`; por eso el ejemplo usa `npm install` y no `npm ci`. Cuando se incorpore un lockfile versionado, el job debe migrar a `npm ci`.

## Criterio de aceptación

1. Un push o pull request que cambie únicamente `2/**` inicia este job.
2. El job instala las dependencias dentro de `2/`, sin instalar dependencias del motor anfitrión.
3. Se ejecutan `npm run typecheck` y `npm test` sobre el mismo commit.
4. El estado y los logs del job quedan visibles en GitHub Actions.
5. Un fallo del paquete de Área 2 no se registra como prueba aprobada por el workflow de otra carpeta.

## Restricciones

Esta propuesta no modifica `.github/workflows`, no crea un workflow duplicado dentro de `2/` (GitHub Actions solo carga workflows desde el directorio raíz correspondiente) y no declara que la validación ya esté habilitada. Hasta que el mantenedor aplique el cambio, las pruebas de Área 2 deben marcarse como no ejecutadas salvo evidencia de una ejecución real del paquete.
