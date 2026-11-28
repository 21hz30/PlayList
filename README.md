# Zimo Sessions

A music project exploring how Zimo's taste can help people find a rhythm for running and strength training. This repository contains the current English-language web preview for Zimo to try and review.

## What works today

- Animated homepage with Zimo’s portrait and a playable mix from each workout collection.
- Guests can build a timed session at `/app` or hear all six full-length mixes at `/mixes`. Run Set 1–3 are for running, and Cardio Set 1–3 are for strength training.
- Admin sign-in with the username `admin`, plus the curation and Style Lab interfaces.
- Admin Studio uploads for Run and Strength: import audio files, preview them, rename them, and remove them locally.

Admin content, preferences, drafts, and uploaded audio are stored in the current browser. They are not shared across devices or published to guests. There is no shared comment system yet. The AI music API is a placeholder; generating new music is not connected.

## Offline design edition

Run `npm run export:design` to generate `../交付/Zimo-Design-Kit/Zimo-Design-Studio.html` and its short usage guide. The HTML bundles the same frontend components and styles into a standalone, offline design workspace.

Use **Save colors** below the palette to download `zimo-colors.json` for sharing, and **Import colors** to restore it without changing text, fonts, or images. The color file includes both the main palette and detailed color overrides. **Reset colors** restores the original palette and clears detailed color changes; **Reset design** at the bottom of the editor restores all design defaults.

Use the Page selector to explore all eight frontend views. Edit colors, fonts, the project name, copy, logo, and portrait, then choose **Download HTML** to save and share the design. **Export settings** and **Import design settings** provide a JSON backup. The separately supplied `logo-mark.svg` and `logo-wordmark.svg` are transparent vector assets.

This design edition previews admin screens without authentication and does not include server credentials or AI provider access. Local music uploads remain on the device and are excluded from exported HTML; send original audio files separately. Design changes do not modify the deployed website.

## Run locally

Use Node.js 22 and npm. The application uses Next.js 16 and React 19.

```sh
npm ci
npm run setup:admin
npm run dev
```

The admin setup command asks for a password without displaying it. It writes the password hash and a generated session secret to two ignored files:

- `.env.local` for local development, with dollar signs escaped for the environment-file parser.
- `.env.vercel` with raw values for copying into Vercel environment variables.

Neither file should be committed or shared. The admin username is `admin`. Without the two admin environment variables, guest access still works but admin sign-in is unavailable.

To check the production build locally:

```sh
npm run build
npm start
```

## Deploy to Vercel

1. Import [`21hz30/PlayList`](https://github.com/21hz30/PlayList) into Vercel.
2. Use the **Next.js** framework preset, root directory **`./`**, and **Node.js 22**. Use `npm ci` for installation and `npm run build` for the build; keep the framework's default output directory.
3. Run `npm run setup:admin` locally if you have not already done so. In the Vercel project's environment variables, add `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` using the raw values from `.env.vercel`. Copy only each value, without its variable name, surrounding quotes, or added backslashes.
4. Deploy. After changing environment variables, redeploy for the changes to take effect.

Open the deployed homepage and guest experience, then verify the admin login. Admin sessions use signed HttpOnly cookies; authentication secrets stay on the server.

## Music storage

The player serves the six full-length AAC mixes from `public/music/workout/`. Each opens with the DJ Zimo tag. The homepage plays its background mix automatically when the browser allows audible autoplay, and the header sound control starts it on demand. The original MP3 files are kept in the workspace outside this checkout. Browser-local Studio uploads are managed separately.

## Environment reference

`.env.example` lists the supported variables with empty values. `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` are server-only secrets.
