# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration
## Google sign-in setup

1. In Google Cloud Console, create or select a project and configure the OAuth consent screen. Add the account(s) used for testing if the app remains in Testing.
2. Create an OAuth client ID with application type **Web application**.
3. Add each exact site origin under **Authorized JavaScript origins**. For local Vite development, add `http://localhost:5173` and, if used, `http://127.0.0.1:5173`. For deployment, add the production origin such as `https://studio.example.com`. Origins contain scheme, host, and optional port only; do not add a path.
4. Copy `.env.example` to `.env.local` and set `VITE_GOOGLE_CLIENT_ID` to the Web client ID. The client ID is public configuration; never put a client secret in a `VITE_` variable.
5. Restart the Vite server after changing `.env.local`. The Google button appears in the top bar when the variable is configured.

The app uses Google Identity Services to display the signed-in Google profile (name, photo, and email). The profile is kept in the current browser session; Logout clears it. This client-only app does not have a server to validate Google ID tokens, so this UI sign-in must not be used to protect sensitive data or authorize server operations. For that, add Firebase Authentication or a backend that verifies the ID token. Google sign-in requires an internet connection; the local image tools do not.

## Image tools

- **Text / watermark:** add a text mark or local logo and adjust its size, opacity, and corner position.
- **EXIF cleanup:** export through Canvas as PNG, which drops the original file's EXIF metadata; the source file remains unchanged.
- **Blur / Pixelate:** drag over a region in the preview to cover it before exporting.
- **Collage:** combine up to four local images into a 2 × 2 grid.

Run the app with `npm run dev`. Build with `npm run build`.

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
