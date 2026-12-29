# What FlowADE is built on

FlowADE's own code is under the [MIT License](LICENSE). These parts keep their own.

## In this repository

| What | Where | License |
| --- | --- | --- |
| three.js | `design/three/three.js` | MIT, in `design/three/three-LICENSE` |
| Fonts: Archivo, Atkinson Hyperlegible, Azeret Mono, Bricolage Grotesque, Geist, Literata, Nunito, Overpass, Saira | `design/fonts/` | SIL Open Font License 1.1, with a `-LICENSE` file beside each |
| Icons from [Lucide](https://lucide.dev) | `design/components/Icon.html` | ISC |

## Fetched when it is built

- The npm packages in `package.json` and `kit/package.json`. Most are MIT, ISC, BSD or Apache 2.0. `@fontsource-variable/geist` is under the SIL Open Font License 1.1, and `@resvg/resvg-js`, which only draws the app's icons, under MPL 2.0.
- `@anthropic-ai/claude-agent-sdk` is not open source. It is under Anthropic's own terms, which its package has.
- The speech engine, [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), is Apache 2.0. Its models, Moonshine (base, English) and Silero VAD, are MIT. `scripts/speech-model.ts` says where they come from.

The agent CLIs aren't part of FlowADE. It runs the ones you installed. Their names, and those of other products, belong to their owners.
