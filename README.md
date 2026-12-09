# The Melody I Found in You

An interactive React Three Fiber story with four piano memories, a magical keepsake, and a proposal.

## Soundtrack

The interactive Web Audio controller uses nine edited Moonlight Sonata clips. The full Bernd Krueger source recording is included. See the [soundtrack asset guide](public/audio/moonlight/README.md) for the filenames, musical handoffs and attribution.

When an edited clip is missing, the controller uses the included full recording for the rest of the run. It plays continuously through the memories and proposal and fades out after either answer. The custom cues and endings require the edited clips.

## Development

```sh
npm install
npm run dev
npm run lint
npm run build
```

## GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The deployment workflow builds the project and publishes `dist` on pushes to `main`. Vite sets the `/3DWebsite/` base for the build, including the piano model and soundtrack URLs.

After a local build, run `npm run preview` and open the `/3DWebsite/` URL printed by Vite.

## Vite notes

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
