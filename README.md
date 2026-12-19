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
- Run `npm test` to check the server and contact form.
