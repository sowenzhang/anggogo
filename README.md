# angGoGo Studio

A bilingual website for angGoGo Studio's games.

## Run locally

Requires Node.js.

```sh
npm start
```

Build the game in the neighboring `juanzhongke` checkout first with `npm run build`. If its `dist` directory is elsewhere, set `JUANZHONGKE_DIST` to that directory before starting the server.

Open [http://localhost:4173](http://localhost:4173).

## Contributing

- Edit page content in `scripts/build-pages.mjs`, then run `npm run build:pages`.
- Both Juan Zhong Ke pages share the trailer MP4 and WebP poster in `site/media/`. Aim for a 960x540 H.264/AAC MP4 with fast start and under 4 MB.
- Run `npm test` to check the server and contact form.
