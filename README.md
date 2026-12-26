# Insite

Insite is a browser app for exploring Atlanta-area neighborhoods, property data, transit, and nearby amenities. The pages are in `App/`; shared browser code is in `Scripts/` and `src/`.

## Run locally

1. Copy `.env.example` to `.env` and add your own Google Maps browser key. Add the Stripe publishable key if you use checkout. The words **you cant see this** in examples mean a redacted value, not a working key. Keep `.env` out of Git.
2. Run `node Scripts/server.js` from the repository root. `Dev/start-local-dev.sh` runs the same server on Unix-like shells.
3. Open `http://localhost:3000/App/index.html`.

The local server reads `.env`, serves the static pages, and returns only the allowlisted browser keys from `/access_api_keys.php`. Production still uses the existing endpoint at `https://mapsinsite.com/Map/access_api_keys.php`. Browser keys are visible to users of the app; restrict them by site and API in the provider console. Server secrets should never be returned by that endpoint.

`Scripts/enrich_demographics.js` also reads `.env` for optional `CENSUS_API_KEY` and `FBI_API_KEY` values. Run it from the repository root if you have its input GeoJSON file. It keeps existing crime and vacancy values when no new source data is available. `Scripts/firebase-config.js` contains public Firebase web configuration placeholders that need your project's values before authentication can work.

For the Android shell, install the dependencies with `npm install` and use the scripts in `package.json`. The browser app can be served without installing Node packages.
