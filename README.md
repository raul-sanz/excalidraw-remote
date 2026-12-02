# draw-central

Excalidraw self-hosted con persistencia central. Un solo proyecto Next.js
(front + API), login simple y SQLite en un volumen. Un solo contenedor Docker.

## Uso local (sin docker)

```bash
cd ~/code/draw-central
cp .env.example .env.local   # ajusta SCENES_USER / SCENES_PASS / AUTH_SECRET
npm install
npm run dev
# abre http://localhost:3000/b/mi-tablero
```

- `/login` → usuario y contraseña del `.env.local`.
- `/` → lista de tableros + crear nuevos.
- `/b/:id` → editor. Guarda solo (debounce ~1s) vía `PUT /api/scenes/:id`.

## Deploy (un solo docker)

```bash
cp .env.example .env   # SCENES_PASS y AUTH_SECRET obligatorios
docker compose up -d --build
# http://tu-server:3000
```

La DB vive en `./data/draw.db` (volumen). Caddy por delante solo como
reverse proxy si lo quieres en un subdominio.

## Notas

- Auth: un solo usuario (`SCENES_USER`/`SCENES_PASS`), sesión en cookie
  `httpOnly` firmada con `AUTH_SECRET` (7 días). Sin registro.
- SQLite vía `node:sqlite` (Node 24, sin nativos que compilar).
- Fonts de Excalidraw copiadas a `public/fonts` (`EXCALIDRAW_ASSET_PATH="/"`),
  sin depender del CDN.
- Última escritura gana; sin colaboración realtime en v1.
