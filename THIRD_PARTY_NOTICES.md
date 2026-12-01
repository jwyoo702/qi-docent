# Third-party notices

This is a non-commercial exhibition **demo / practice service** for the QI docent. It is not a production service.

## Supertonic 3 (on-device English voice)
- Model: **Supertonic 3** © Supertone Inc. — https://huggingface.co/Supertone/supertonic-3
- License: **BigScience Open RAIL-M** (full text: `licenses/supertonic-3-LICENSE.txt`). Weights are **not stored in this repository**: each visitor's browser downloads them directly from Hugging Face (pinned commit `3cadd1ee6394adea1bd021217a0e650ede09a323`, see `supertonic.js`) and caches them locally.
- Use-based restrictions (Attachment A) apply to every user of the demo. The app only reads fixed museum-script text; it does not clone voices or impersonate people.
- All synthesized speech is **AI-generated**; Settings → voice check says so.
- Inference code in `supertonic.js` is adapted from the MIT-licensed Supertonic web example (https://github.com/supertone-oss-archive/supertonic). No endorsement by Supertone Inc. is implied.

## onnxruntime-web 1.22.0 (`vendor/ort/`)
- © Microsoft Corporation, MIT License (declared in the npm package metadata; license text: https://github.com/microsoft/onnxruntime/blob/main/LICENSE).
