# LicitaInteligente beta: servidor de prueba remoto

Paquete listo para correr en un servidor con Docker. Trae la app web y el servidor ya compilados;
el servidor solo instala dependencias de producción.

## Qué necesitas

- Un servidor Linux (Ubuntu 24.04 recomendado) con **4 GB de RAM** y **20 GB de disco**.
  Los 12 meses de historial ocupan unos 650 MB en la base y 1,2 GB en zips (los zips se pueden borrar después de cargarlos).
- Un **dominio** (o subdominio) cuyo registro DNS tipo A apunte a la IP del servidor.
  Sin dominio propio: `IP-con-guiones.sslip.io` (por ejemplo `203-0-113-10.sslip.io`).
- Los puertos **80 y 443** abiertos.

## Instalación

```bash
# 1. Docker (una vez)
curl -fsSL https://get.docker.com | sh

# 2. Subir y descomprimir el paquete (desde tu Mac)
scp licitainteligente-produccion.zip usuario@IP:~
ssh usuario@IP
unzip licitainteligente-produccion.zip && cd licitainteligente-produccion

# 3. Configuración
cp .env.example .env
nano .env        # DOMINIO, LI_CLAVE, ANTHROPIC_API_KEY

# 4. Levantar
sudo docker compose up -d --build
sudo docker compose logs -f app     # Ctrl+C para salir de los logs
```

Abre `https://TU-DOMINIO`: el navegador pedirá el usuario y la clave de `.env`.

## Cargar el historial de órdenes de compra

El servidor descarga los meses directo desde Datos Abiertos ChileCompra:

```bash
sudo docker compose exec app npm run descargar -- 12   # últimos 12 meses completos
sudo docker compose exec app npm run cargar             # los pasa a la base (unos minutos)
```

Cada mes nuevo: `npm run descargar -- 1` y `npm run cargar`.

## Actualizar a una versión nueva

```bash
# Descomprime el zip nuevo encima (no toca .env ni los datos, que viven en el volumen "datos")
sudo docker compose up -d --build
```

## Respaldo

Las guardadas y las fichas de bases viven en el volumen `datos`:

```bash
sudo docker compose cp app:/datos/guardadas.json ./respaldo-guardadas.json
sudo docker compose cp app:/datos/expedientes ./respaldo-expedientes
```

## Lo que hay que saber de esta beta

- **Una sola cuenta compartida.** Todos los testers entran con el mismo usuario y clave, y comparten la lista de Guardadas.
- **La clave de Anthropic es tuya.** Cada ficha de bases (Sonnet) y cada sugerencia de keywords se cobran a esa clave.
- **El ticket de Mercado Público va en cada navegador.** Cada tester lo ingresa en la barra de arriba (o usa el modo demo).
- Las empresas y perfiles se guardan en el navegador de cada tester.
- Sin `LI_CLAVE` el servidor se niega a arrancar: así no queda abierto por error.
