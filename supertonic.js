/* Local (on-device) English TTS for the QI demo — Supertonic 3.
   Model:  Supertone Inc. "Supertonic 3" (https://huggingface.co/Supertone/supertonic-3), BigScience OpenRAIL-M License.
           Weights are downloaded by the visitor's browser straight from Hugging Face (pinned commit below); they are not stored in this repo.
   Code:   inference pipeline adapted from the MIT-licensed Supertonic web example (github.com/supertone-oss-archive/supertonic).
   The voice is AI-generated speech; the app shows that notice in Settings. See licenses/supertonic-3-LICENSE.txt and THIRD_PARTY_NOTICES.md.
   `ort` (onnxruntime-web, or onnxruntime-node for tests) is injected so this file stays dependency-free. */

export const MODEL_REV = '3cadd1ee6394adea1bd021217a0e650ede09a323';
export const MODEL_BASE = 'https://huggingface.co/Supertone/supertonic-3/resolve/' + MODEL_REV + '/';
export const ONNX_FILES = ['duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx'];

const SYMBOLS = { '–': '-', '‑': '-', '—': '-', '_': ' ', '“': '"', '”': '"', '‘': "'", '’': "'", '´': "'", '`': "'", '[': ' ', ']': ' ', '|': ' ', '/': ' ', '#': ' ', '→': ' ', '←': ' ' };
const EMOJI = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu;

export function preprocess(text, lang) {
  text = text.normalize('NFKD').replace(EMOJI, '');
  for (const [k, v] of Object.entries(SYMBOLS)) text = text.replaceAll(k, v);
  text = text.replace(/[♥☆♡©\\]/g, '').replaceAll('@', ' at ').replaceAll('e.g.,', 'for example, ').replaceAll('i.e.,', 'that is, ');
  text = text.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?').replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
  text = text.replace(/"{2,}/g, '"').replace(/'{2,}/g, "'").replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(text)) text += '.';
  return `<${lang}>${text}</${lang}>`;
}

export function chunkText(text, maxLen = 300) {
  const out = [];
  for (let para of text.trim().split(/\n\s*\n+/)) {
    para = para.trim(); if (!para) continue;
    const sentences = para.split(/(?<!Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|Sr\.|Jr\.|etc\.|e\.g\.|i\.e\.|vs\.|Inc\.|Ltd\.|Co\.|St\.)(?<!\b[A-Z]\.)(?<=[.!?])\s+/);
    let cur = '';
    for (const s of sentences) {
      if (cur.length + s.length + 1 <= maxLen) cur += (cur ? ' ' : '') + s;
      else { if (cur) out.push(cur.trim()); cur = s; }
    }
    if (cur) out.push(cur.trim());
  }
  return out;
}

export function floatToWav(samples, sampleRate) {   // Float32Array -> 16-bit mono WAV (ArrayBuffer)
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return buf;
}

function gaussian() { const u1 = Math.max(1e-4, Math.random()), u2 = Math.random(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); }

export class LocalTTS {
  constructor(ort, cfg, indexer, sessions) { this.ort = ort; this.cfg = cfg; this.indexer = indexer; this.s = sessions; this.sampleRate = cfg.ae.sample_rate; this.styles = {}; }

  /* getModel(name) -> Promise<Uint8Array | path>; called one model at a time so only one model's bytes are in memory at once */
  static async create(ort, { cfg, indexer, getModel, sessionOptions = {}, onStage }) {
    const names = ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder'], s = {};
    for (let i = 0; i < names.length; i++) {
      onStage && onStage(names[i], i + 1, names.length);
      let src = await getModel(names[i]);
      s[names[i]] = await ort.InferenceSession.create(src, sessionOptions);
      src = null;
    }
    return new LocalTTS(ort, cfg, indexer, s);
  }

  setVoice(id, json) {
    const t = (o) => new this.ort.Tensor('float32', Float32Array.from(o.data.flat(Infinity)), o.dims);
    this.styles[id] = { ttl: t(json.style_ttl), dp: t(json.style_dp) };
  }

  _ids(text, lang) {
    const cps = Array.from(preprocess(text, lang)), ids = new BigInt64Array(cps.length);
    for (let i = 0; i < cps.length; i++) { const c = cps[i].codePointAt(0); ids[i] = BigInt(c < this.indexer.length ? this.indexer[c] : -1); }
    return ids;
  }

  async _chunk(text, lang, style, steps, speed) {
    const { Tensor } = this.ort, sr = this.sampleRate;
    const ids = this._ids(text, lang), T = ids.length;
    const idT = new Tensor('int64', ids, [1, T]), maskT = new Tensor('float32', new Float32Array(T).fill(1), [1, 1, T]);
    const dp = await this.s.duration_predictor.run({ text_ids: idT, style_dp: style.dp, text_mask: maskT });
    const dur = dp.duration.data[0] / speed;
    const { text_emb } = await this.s.text_encoder.run({ text_ids: idT, style_ttl: style.ttl, text_mask: maskT });
    const chunk = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor, C = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
    const wavLen = Math.floor(dur * sr), L = Math.max(1, Math.ceil(wavLen / chunk));
    let xt = new Float32Array(C * L); for (let i = 0; i < xt.length; i++) xt[i] = gaussian();   // every frame in [0, L) is valid for a single item
    const lmT = new Tensor('float32', new Float32Array(L).fill(1), [1, 1, L]), totT = new Tensor('float32', new Float32Array([steps]), [1]);
    for (let k = 0; k < steps; k++) {
      const out = await this.s.vector_estimator.run({ noisy_latent: new Tensor('float32', xt, [1, C, L]), text_emb, style_ttl: style.ttl, latent_mask: lmT, text_mask: maskT, current_step: new Tensor('float32', new Float32Array([k]), [1]), total_step: totT });
      xt = Float32Array.from(out.denoised_latent.data);
    }
    const { wav_tts } = await this.s.vocoder.run({ latent: new Tensor('float32', xt, [1, C, L]) });
    return wav_tts.data.slice(0, Math.min(wav_tts.data.length, wavLen));
  }

  /* async generator: yields { samples: Float32Array, sampleRate } one sentence-chunk at a time, so playback can start after the first one. */
  async *stream(text, { voice = 'M1', lang = 'en', steps = 5, speed = 1.05 } = {}) {
    const style = this.styles[voice]; if (!style) throw new Error('voice not loaded: ' + voice);
    const stepsNow = () => (typeof steps === 'function' ? steps() : steps);   // steps may be a function so the caller can adapt per sentence
    for (const c of chunkText(text, lang === 'ko' || lang === 'ja' ? 120 : 300)) yield { samples: await this._chunk(c, lang, style, stepsNow(), speed), sampleRate: this.sampleRate, text: c };
  }
}
