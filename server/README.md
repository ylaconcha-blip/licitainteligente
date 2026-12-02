# LicitaInteligente — servidor local

Guarda el historial de órdenes de compra de Mercado Público (Datos Abiertos ChileCompra)
en tu computador y lo consulta con DuckDB. La app web lo usa en la pestaña **Historial de compras**.

- NestJS 12 + TypeScript estricto, DuckDB sobre archivos Parquet.
- Solo escucha en `127.0.0.1`: nadie en tu red puede consultarlo.
- No envía datos a ningún servicio externo.

## Instalación (una vez)

1. Instala **Node.js LTS** desde https://nodejs.org.
2. En la carpeta raíz del proyecto (rama `beta/angular`):

   ```bash
   npm ci && npm run build          # app web
   cd server
   npm ci && npm run build          # servidor
   ```

## Uso

```bash
cd server
npm run start:prod                  # abre http://localhost:3000
```

Con el servidor andando, abre **http://localhost:3000** (la app completa, servida por el propio servidor).

## Cargar meses

1. Descarga los zips mensuales de **órdenes de compra** desde https://datos-abiertos.chilecompra.cl/descargas.
2. Déjalos en `server/datos/zips/` con un nombre que contenga el mes (`2026-10.zip`, `OC_2026_10.zip`…).
3. En la app, pestaña Historial de compras → **Cargar a la base**. O sin abrir la app: `npm run cargar`.

Cada mes queda en `server/datos/parquet/` (un archivo por tabla y mes). Los zips se pueden borrar después.

## Variables de entorno (opcionales)

| Variable | Por defecto | Para qué |
|---|---|---|
| `PORT` | `3000` | Puerto |
| `LI_DATOS` | `./datos` | Carpeta base de zips y Parquet |
| `LI_MEMORIA` | `2GB` | Memoria máxima de DuckDB |
| `LI_ORIGENES` | GitHub Pages + `localhost:4200` | Orígenes web que pueden consultar |

## Desarrollo

```bash
npm run check        # formato + lint + pruebas + e2e + build
```

Estructura: `config/` (configuración), `database/` (DuckDB y vistas), `ingesta/` (zip → Parquet),
`historial/` (consultas: producto, proveedor, organismo). Controladores solo HTTP, servicios con las reglas,
repositorios con el SQL, siempre parametrizado.
