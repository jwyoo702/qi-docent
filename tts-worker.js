/* Web Worker for the on-device English voice (Supertonic 3). Keeps inference off the main thread so the 3D / WebXR frame loop never stalls.
   Protocol — main → worker: {type:'init', backend, noCache} · {type:'speak', id, text, voice, lang, steps} · {type:'cancel'}
              worker → main: {type:'progress', stage, done, total} · {type:'ready', backend, warmMs} · {type:'chunk', id, wav:ArrayBuffer, audioSec, ms} · {type:'done', id} · {type:'error', id?, message} */
import * as ort from './vendor/ort/ort.all.min.mjs';
import { LocalTTS, MODEL_BASE, floatToWav } from './supertonic.js';

const CACHE = 'qi-supertonic-v1', VOICES = ['M1', 'M2', 'M3', 'F1', 'F2'];
let tts = null, backend = '', want = 0, chain = Promise.resolve();
const post = (m, t) => self.postMessage(m, t || []);

async function getBytes(url, stage, noCache) {   // Cache Storage first (needs https / localhost), then network with progress
  const cache = !noCache && typeof caches !== 'undefined' ? await caches.open(CACHE).catch(() => null) : null;
  let res = cache && await cache.match(url);
  if (!res) {
    res = await fetch(url);
    if (!res.ok) throw new Error('download ' + res.status + ' ' + url.split('/').pop());
    if (cache) cache.put(url, res.clone()).catch(() => {});
  }
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const out = new Uint8Array(total), rd = res.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; out.set(value, n); n += value.length; post({ type: 'progress', stage, done: n, total }); }
  return n === total ? out : out.slice(0, n);
}

async function init({ backend: want_, noCache }) {
  ort.env.wasm.wasmPaths = new URL('./vendor/ort/', self.location.href).href;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, self.navigator.hardwareConcurrency || 2) : 1;   // threads need cross-origin isolation
  let eps = ['wasm'];
  if (want_ !== 'wasm' && self.navigator.gpu) { try { if (await self.navigator.gpu.requestAdapter()) eps = ['webgpu', 'wasm']; } catch (e) { /* no WebGPU */ } }
  const json = async (f) => (await fetch(MODEL_BASE + f)).json();
  const cfg = await json('onnx/tts.json'), indexer = await json('onnx/unicode_indexer.json');
  const getModel = (name) => getBytes(MODEL_BASE + 'onnx/' + name + '.onnx', name, noCache);
  const make = (e) => LocalTTS.create(ort, { cfg, indexer, getModel, sessionOptions: { executionProviders: e, graphOptimizationLevel: 'all' } });
  try { tts = await make(eps); backend = eps[0]; }
  catch (e) { if (eps[0] === 'wasm') throw e; tts = await make(['wasm']); backend = 'wasm'; }
  for (const v of VOICES) tts.setVoice(v, await json('voice_styles/' + v + '.json'));
  const t0 = performance.now(); for await (const c of tts.stream('Hello.', { voice: 'M1', steps: 2 })) void c;   // warm-up: compiles kernels
  post({ type: 'ready', backend, warmMs: Math.round(performance.now() - t0) });
}

async function speak({ id, text, voice, lang, steps }) {
  if (want !== id) return;   // superseded while queued
  const t0 = performance.now(); let cur = steps || (backend === 'webgpu' ? 5 : 3), last = t0;   // fewer denoising steps on the slower CPU path
  for await (const c of tts.stream(text, { voice, lang: lang || 'en', steps: () => cur })) {
    if (want !== id) return;   // cancelled or superseded
    const now = performance.now(), audioSec = c.samples.length / c.sampleRate;
    if ((now - last) / 1000 > audioSec * 1.2 && cur > 2) cur--;   // generating slower than playback → trade a little quality for speed
    last = now;
    const wav = floatToWav(c.samples, c.sampleRate);
    post({ type: 'chunk', id, wav, audioSec: c.samples.length / c.sampleRate, ms: Math.round(performance.now() - t0) }, [wav]);
  }
  if (want === id) post({ type: 'done', id });
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'cancel') { want = 0; return; }
  if (m.type === 'speak') want = m.id;   // supersede immediately, before the queue reaches it
  chain = chain.then(() => (m.type === 'init' ? init(m) : m.type === 'speak' ? speak(m) : null)).catch((err) => post({ type: 'error', id: m.id, message: String((err && err.message) || err) }));
};
