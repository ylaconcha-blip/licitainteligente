# LicitaInteligente — beta (Angular)

Reconstrucción de LicitaInteligente v10 en Angular 22 + TypeScript estricto.
**Estado: beta, no publicada.** La versión en uso sigue siendo `main` (v10).

## Ejecutar

```bash
npm ci
npm start          # http://localhost:4200
npm run check      # formato + lint + tests + build (lo mismo que debe pasar antes de cada commit)
```

## Estructura

```
server/         servidor local NestJS + DuckDB (historial de órdenes de compra)
src/app/
  core/          configuración, almacenamiento, cliente IA, prompts, utilidades transversales
  domain/        modelos y reglas de negocio puras (puntaje, riesgo, vigencia, mapeo de la API)
  data-access/   clientes HTTP de Mercado Público, Compra Ágil y OCDS
  state/         stores con signals: estado y casos de uso de cada área
  shared/        componentes y pipes de presentación reutilizables
  features/      una carpeta por sección (rutas con carga diferida)
```

Flujo de dependencias: `features → state → data-access/domain → core`. Nunca al revés.

## Historial de compras (servidor local)

La pestaña **Historial de compras** necesita el servidor de `server/` corriendo en tu computador.
Instrucciones en [`server/README.md`](server/README.md).

## Datos

Usa claves `li2.*` en localStorage. La primera vez copia (sin borrar) los datos de la v10
del mismo navegador: empresas, alertas, participaciones, radar, historiales, ticket y key.
