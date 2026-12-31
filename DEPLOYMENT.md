# Clover deployment guide

All three editions are static, installable web apps. The host serves the application files. The planner saves records in the user's browser. It has no database server, account provider, email login, API keys, analytics, or background data uploads. Hosting providers may still log ordinary visits and requests for app files.

## Choose an edition

| Release | Build command | Output | Storage |
| --- | --- | --- | --- |
| Clover-demo.zip | `npm run build:demo` | `dist/demo` | Sample data and five trial entries in the current tab |
| Clover-buyer.zip | `npm run build:buyer` | `dist/buyer` | Empty Business and Personal workspaces, full features, local storage and no login |
| Clover-online.zip | `npm run build:online` | `dist/online` | Full features and persistent local storage with optional device passphrase |

**Online** means hosted on a website. All edits stay on that device. There is no automatic cross-device synchronization. Each edition has its own storage key. The buyer build retains the original `clover-budget-ops-v1` key. Online uses `clover-online-local-v1` and Demo uses `clover-demo-v1` in session storage.

The demo allows visitors to explore the sample studio and enter up to five income or expense records. Use Free demo to reset. The trial limits are browser controls. A shared buyer URL is accessible to anyone with the link. Distribute the buyer ZIP privately if access must be restricted.

## Run and build

Each edition ZIP can be extracted and served directly. The buyer HTML file also runs offline in compatible desktop browsers. Keep the same browser profile and file location. On a phone or tablet, use a hosted HTTPS copy and open it in a full browser.

For development, extract **Clover-source.zip**. Use Node.js 22 or 24 with npm from the directory containing `package.json`.

```sh
npm ci
npm run build:demo
npm run build:buyer
npm run build:online
npm test
```

`npm run build` produces all three editions. The buyer build also refreshes the original `All-in-One Business Operations Manager` folder. The shared source lives in `src`. Editing generated HTML directly will lose those edits on the next build. The build reads no database credentials. The app uses the browser's built-in storage and cryptography APIs.

## Deploy on Vercel

Choose one of the following methods. Give each edition its own project and stable production domain.

### Deploy prebuilt files

1. Extract each of the three edition ZIPs into a separate folder. Check that each has `index.html`, `sw.js`, `manifest.webmanifest`, the icons and its own `vercel.json`.
2. For each folder, open a terminal in that folder and run `vercel link` with the Vercel CLI. Choose a different project for each site.
3. Run `vercel deploy --prod` in each linked folder. The included static configuration serves those files directly. No environment variables are required.
4. Open each HTTPS production URL. Verify that its manifest identifies the intended edition and that Settings shows the correct version.

### Build from one source repository

Push the shared source to a private repository. Import the same root into three Vercel projects. Select the Other framework preset and leave the build settings under the control of the root `vercel.json`. It runs `npm ci --include=dev`, `npm run build:vercel` and publishes `dist/site` in each isolated build.

Set the single public build variable `CLOVER_EDITION` in each project's Production and Preview environments.

| Suggested project | CLOVER_EDITION |
| --- | --- |
| clover-demo | `demo` |
| clover-buyer | `buyer` |
| clover-online | `online` |

Only the app files belong on the site. Keep user backups out of the project and deployment folders. A deployment does not move a user's browser data. Before changing a domain, provide backup instructions to users. See [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json) and [multiple projects in one repository](https://vercel.com/docs/monorepos).

## Install and reopen offline

Open the production URL in a regular browser and choose Profile → Install app or Settings → Install Clover. If the browser doesn't offer a native prompt, use these steps.

| Device | Installation |
| --- | --- |
| Android | In Chrome, open the browser menu and choose Install app or Add to Home screen. |
| iPhone or iPad | In Safari choose Share → Add to Home Screen. Enable Open as Web App when available and tap Add. |
| Windows | In Chrome or Edge, use the address-bar install icon or the browser's Apps menu. |
| macOS | In a supported version of Safari choose File → Add to Dock, or use the Chrome or Edge install command. |

Launch the installed app once while connected. Reopen with the network off to verify offline access. A service worker caches the app shell and icons. The app creates a new versioned cache after a rebuild. Reopen after an update. Installation requires HTTPS or localhost. Opening an HTML file directly does not register a service worker. Private browsing, embedded file previews and device policies can prevent installation. See [MDN's installation guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [iPhone instructions](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios) and [Mac instructions](https://support.apple.com/en-us/104996).

## Local records and backups

- Export a JSON backup in Settings before moving between devices, browsers, installed apps, file locations or domains. The new browser may have separate storage. Use Restore backup in the destination and check the totals. Restoration replaces both workspaces in that browser. Keep a copy of any records you want to preserve first.
- Demo data lasts for the tab session. Buyer and Online data persist until site data is cleared or evicted. Private browsing may discard it. If storage fails, export before leaving the app.
- To upgrade from an older hosted copy, export a readable JSON backup from that copy first. Restore it in the new edition. This app never requests previous server records or contacts an account service.
- In Online, choose Settings → Local passphrase to enable optional protection for this browser. Use at least 12 characters. Use Lock now or reload to require it again. Close other open copies separately. Only enable the lock after making a backup. There is no passphrase recovery service.
- Online uses Web Crypto with PBKDF2-SHA-256 and AES-GCM for protected copies. The passphrase unlocks local data. It does not control access to the website. Use only trusted devices and trusted hosting. The browser keeps the key in memory while unlocked.
- With the lock enabled, Protected backup creates a file you can restore in Online on another device using the backup passphrase. The destination's local lock setting is unchanged. For Buyer, export Readable JSON instead. Readable JSON and CSV files contain unencrypted records. Store them privately. CSV contains only the current list and cannot restore the planner.

## Release checks

Run `npm test` with Chrome installed, or set `CLOVER_BROWSER=msedge` for Edge. The suite uses temporary localhost servers and browser profiles, checks that only static app requests occur, verifies offline reload and Chrome installability, runs the original workflows, and tests the local passphrase, backups and storage isolation. No external service is required for the tests.

On Windows, `tools/release.ps1` creates the three product ZIPs and a source archive from the current build and verifies their entries. Run after building and testing. Test the actual HTTPS URLs on your intended devices before publishing links.
