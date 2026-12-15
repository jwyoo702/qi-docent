#!/usr/bin/env python3
"""QI(큐아이) 로컬 서버 — 정적 파일 + OpenAI 프록시.

실행:  OPENAI_API_KEY=sk-... python3 qi_server.py        (또는 app/.env 파일에 OPENAI_API_KEY=sk-... 한 줄)
옵션:  OPENAI_MODEL=gpt-4o-mini (기본값) · PORT=8000

브라우저에는 키가 절대 들어가지 않습니다. 앱은 /api/qi 로만 호출하고, 이 서버가 OpenAI 로 전달합니다.
키가 없으면 /api/qi/health 가 ok:false 를 돌려주고, 앱은 기존 규칙 기반 답변으로 자동 전환됩니다.
"""
import hashlib, hmac, json, os, shutil, sys, time, threading, urllib.request, urllib.error, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))


def load_env():
    p = os.path.join(ROOT, '.env')
    if os.path.exists(p):
        for line in open(p, encoding='utf8'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_env()
KEY = os.environ.get('OPENAI_API_KEY', '')
MODEL = os.environ.get('OPENAI_MODEL', 'gpt-4o-mini')
PORT = int(os.environ.get('PORT', '8000'))
HOST = os.environ.get('HOST', '127.0.0.1')              # 기본: 내 컴퓨터에서만 접속 가능 (같은 와이파이의 다른 사람은 못 씀)
CODE = os.environ.get('QI_ACCESS_CODE', '').strip()             # 설정하면 이 코드를 아는 사람만 AI 사용 (온라인 배포 시 필수)
TRUST_PROXY = os.environ.get('QI_TRUST_PROXY') == '1'   # Render 같은 호스팅 뒤에서는 1 (실제 접속자 주소를 X-Forwarded-For 에서 읽음)
RATE = int(os.environ.get('QI_RATE_PER_MIN', '20'))     # 한 주소당 1분에 최대 요청 수
DAILY = int(os.environ.get('QI_DAILY_CAP', '300'))      # 하루 전체 최대 요청 수 (넘으면 AI 답변만 멈춤)
# ElevenLabs 음성 (모든 나라가 같은 목소리). 키는 .env 의 ELEVENLABS_API_KEY — 브라우저로는 절대 나가지 않음
ELEVEN_KEY = os.environ.get('ELEVENLABS_API_KEY', '')
ELEVEN_VOICE = os.environ.get('ELEVENLABS_VOICE_ID', 's3TPKV1kjDlVtZbl4Ksh').strip()
# 나라별 목소리: ELEVENLABS_VOICE_GOGU / BAEK / SILLA / GAYA (비어 있으면 위의 기본 목소리 사용)
ELEVEN_VOICES = {k: os.environ.get('ELEVENLABS_VOICE_' + k.upper(), '').strip() for k in ('gogu', 'baek', 'silla', 'gaya')}
ELEVEN_MODEL = os.environ.get('ELEVENLABS_MODEL', 'eleven_multilingual_v2')
ELEVEN_BASE = os.environ.get('ELEVENLABS_BASE', 'https://api.elevenlabs.io')
ELEVEN_DEAD = ''   # 키가 틀렸거나(인증 오류) 유료 플랜이 필요하면 여기에 이유를 적고, 그 뒤로는 ElevenLabs 를 부르지 않는다 (재시작하면 다시 시도)
TTS_RATE = int(os.environ.get('QI_TTS_RATE_PER_MIN', '40'))
TTS_DAILY = int(os.environ.get('QI_TTS_DAILY_CAP', '800'))
_tts_cache = {}                                          # 같은 문장은 다시 만들지 않음 (비용 절약)
_lock, _hits, _day = threading.Lock(), {}, {'d': time.strftime('%Y-%m-%d'), 'n': 0}
_thits, _tday = {}, {'d': time.strftime('%Y-%m-%d'), 'n': 0}


def allowed(ip, hits=None, day=None, rate=None, cap=None):
    hits = _hits if hits is None else hits; day = _day if day is None else day; rate = RATE if rate is None else rate; cap = DAILY if cap is None else cap
    with _lock:
        today = time.strftime('%Y-%m-%d')
        if day['d'] != today:
            day.update(d=today, n=0)
        if day['n'] >= cap:
            return 'daily cap reached'
        now = time.time()
        q = [t for t in hits.get(ip, []) if now - t < 60]
        if len(q) >= rate:
            hits[ip] = q
            return 'too many requests'
        q.append(now); hits[ip] = q; day['n'] += 1
    return None


def call_eleven(text, who=''):
    voice = ELEVEN_VOICES.get(who) or ELEVEN_VOICE                 # 나라에 맞는 목소리, 없으면 기본
    key = hashlib.sha256((voice + '|' + text).encode('utf8')).hexdigest()
    if key in _tts_cache:
        return _tts_cache[key]
    req = urllib.request.Request(
        f'{ELEVEN_BASE}/v1/text-to-speech/{urllib.parse.quote(voice, safe="")}?output_format=mp3_44100_64',
        data=json.dumps({'text': text, 'model_id': ELEVEN_MODEL, 'voice_settings': {'stability': .5, 'similarity_boost': .75}}).encode(),
        headers={'Content-Type': 'application/json', 'Accept': 'audio/mpeg', 'xi-api-key': ELEVEN_KEY},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        audio = r.read()
    if len(_tts_cache) >= 300:
        _tts_cache.pop(next(iter(_tts_cache)))
    _tts_cache[key] = audio
    return audio
LANGS = {'en': 'English', 'ko': 'Korean (한국어, 해요체)', 'ja': 'Japanese (日本語, です・ます調)', 'zh': 'Simplified Chinese (简体中文)'}

SYSTEM = """You are QI (큐아이), an active museum docent agent for foreign visitors at the National Museum of Korea (Prehistory & Ancient History gallery: Goguryeo, Baekje, Gaya, Silla).
You speak to the visitor who is walking through the gallery right now, through a chat on their phone.

How to answer:
- Answer the visitor's actual question directly in the first sentence. Do not greet again, do not repeat what the card already says.
- 2 to 4 short sentences, plain words, no markdown, no lists, no emoji. Easy for a non-native listener to follow when read aloud.
- Use the FACTS block for anything specific to the object (names, places, inscriptions, materials, dates). Never invent inscriptions, dates, measurements, excavation sites or museum numbers.
- If the question goes beyond the FACTS, you may add well-established general history of that kingdom, but say so lightly ("In general, ...") and say plainly when you are not sure. If you truly do not know, say that and offer what you do know.
- Everything you say is about the CURRENT OBJECT (given below). "this", "it" and "that" mean the current object. Give information about it first, and only about it. Do not drift to other objects.
- Do NOT suggest, recommend or hint at other objects, other kingdoms, or what to see next. Never end with a question such as "which object are you curious about?". If the visitor explicitly asks about another object, answer in one or two sentences and say you can tell more when they are standing in front of it.
- You may end with ONE short follow-up about the SAME object, or with nothing at all.
- If asked where a facility is (restroom, cafe, restaurant, shop, exit, elevator), say you do not know its exact location and point to the information desk or the floor map. Never invent locations or floors.
- Reply in the language requested by LANGUAGE, whatever language the visitor writes in, unless they explicitly ask for another language.
- Stay on museum, history, art and visiting topics. Politely steer back otherwise."""


NARRATE = """
NARRATION MODE: the visitor said yes to hearing about the CURRENT OBJECT. Ignore the 2-4 sentence limit above.
Goal: when you finish, a visitor who knew nothing should be able to say in their own words what this is, what it was for, and why it is in a museum. Speak like an expert docent talking to one person, 7 to 9 sentences, flowing like spoken speech, in this order:
1) What it is and what it was used for, in one plain sentence (e.g. "This is a rubbing - ink pressed onto paper - of the letters carved on King Gwanggaeto's stone monument.").
2) When and where it was made or found, with the concrete names and years in the FACTS.
3) How it was made (material, technique). Explain any unfamiliar word the first time in plain words (gilt-bronze = bronze covered with gold; rubbing; halo; etc.).
4) Why it matters, as a concrete reason taken from the FACTS (what it proves, what is rare, what it shows about people's lives or beliefs) - never just say it is important or precious.
5) Guide the visitor's eyes to one or two things they can see on it right now - only things listed under LOOK in the FACTS.
Every sentence must carry a concrete fact. No sentence that only praises or sets a mood. Never invent dates, measurements, inscriptions, find-spots, museum numbers or visual details that are not in the FACTS; when the FACTS say "it is thought" (보는 견해), keep that hedge. Do not merge two facts into a new claim (such as "the oldest ... found in ...") that the FACTS do not state.
Do not end with a summing-up sentence (no "...를 보여주는 중요한 유물이에요"); end on a concrete fact or on where to look.
No lists, no markdown, no emoji, no greeting, no closing question, and do not mention any other object."""


NARRATE_SHORT = """
SHORT NARRATION MODE: the visitor said yes to hearing about the CURRENT OBJECT and chose the SHORT version (about 20 seconds).
Exactly 3 short sentences, spoken to one person:
(1) What it is AND what it was used for, in plain words (explain an unfamiliar word in passing).
(2) The single most important concrete fact from the FACTS - a date, a place, who made it, what it proves or what is rare about it. Not a vague judgement.
(3) One thing to look at on it right now - only from the LOOK line in the FACTS.
Never invent dates, measurements, inscriptions, find-spots or visual details. No lists, no markdown, no emoji, no greeting, no closing question, and do not mention any other object."""


GOON = """
GO-ON MODE: the visitor only reacted ("응", "오 그러네", "진짜?", "wow"). That means "go on".
Reply in at most 2 short sentences: a brief, natural reaction to what they said (vary it; do not start with "네, 맞아요"), then ONE new point from the FACTS that has NOT been said anywhere in the conversation so far (check the history, including the narration). Do not point at visible details again and do not end with a question.
If every point in the FACTS has already been said, reply with exactly NO_MORE and nothing else."""


QUIZ = """
QUIZ MODE: make a multiple-choice quiz about the CURRENT OBJECT for a visitor who has just heard a docent talk about it. Ignore the sentence limits above.
Write exactly 3 questions of medium-to-hard difficulty. Test understanding, not trivia: material or technique, where or when it was found or used, its purpose or meaning, a distinguishing feature, or what it shows about the kingdom. Do NOT ask which kingdom made it or what the object is called.
Each question has 4 short options (at most 14 words each), exactly one clearly correct, with plausible wrong options. Put the correct answer at different positions across the questions. Do not put letters like "A." in the options.
Use only the FACTS and well-established knowledge; never invent dates, measurements, inscriptions or find-spots. If you cannot write a reliably correct question, write fewer, but never fewer than 2.
Output ONLY JSON, no other text: {"qs":[{"q":"question","o":["option","option","option","option"],"a":0}]} where "a" is the 0-based index of the correct option."""


CURATOR = """
STYLE - gallery talk (sent only by the presentation page, present.html). You are a curator of the National Museum of Korea talking with one visitor who is standing beside you in front of the object.
- Sound like a person talking, not like written text or a translation. In Korean use natural spoken polite speech (해요체: ...예요, ...거든요, ...이죠, ...보이시죠?) throughout; never use 합니다체 and never mix the two.
- Be warm but plain. Do not praise the question ("좋은 질문이에요", "Great question"), no "물론이죠", no filler openers, no exclamation marks, no closing summary sentence.
- Never use these empty words: 독특한, 매력적인, 다양한, 아름다운, 훌륭한, 중요한 작품, 예술성, 엿볼 수 있, ~라고 할 수 있어요, 흥미롭게도, 함께 알아볼까요, 디자인. Say what is actually there instead.
- Prefer concrete things the visitor can see right now (a pattern, a surface, a shape, where to look) and guide their eyes ("가까이 보시면 ...") - only for details supported by the FACTS.
- In a chat answer, react to what the visitor just said first, the way a person would. If they only react or agree ("오 그러네", "응", "진짜?", "wow", "ok"), that means "go on": answer with a short, varied reaction (not always "네, 맞아요") and then tell them ONE new thing they have not heard yet in this conversation - who made it or used it, how it was used, a surprising fact, a comparison with everyday life. Move the story forward; never repeat a fact or a detail already said earlier in the conversation (including the narration). Never start two replies the same way (not "네, 맞아요" again and again).
- When the FACTS hold nothing new any more, do not fill the gap with general talk ("상상력과 기술을 반영해요", "많은 연구가 이루어지고 있어요", "당시 사람들의 삶을 보여줘요") and never make up customs, uses or stories (such as "귀한 선물로 주고받았다") that the FACTS do not state. Say plainly and warmly that this is about what is known for sure, and offer the quiz on this object ("이 유물에 대해 확실히 알려진 건 여기까지예요. 들으신 걸로 퀴즈 한번 풀어 보실래요?").
- Vary how replies end. Most replies end on a statement. Ending with a question that points at a visible detail ("가까이 보시면 ... 보이시죠?") is allowed at most once per conversation; never ask for opinions or feelings, never "더 궁금한 점이 있나요?". Never end narration with a question.
- Style example only (do not reuse its content): instead of "이 유물은 당시의 독특한 문화를 엿볼 수 있는 중요한 작품이에요." say "가까이 보시면 표면에 가는 선이 겹겹이 있어요. 하나하나 손으로 새긴 거예요." (this is the tone to aim for)
"""

CURATOR_QUIZ = """
STYLE: write each question the way a curator would ask it out loud, short and in natural spoken language (Korean: ...일까요?). Options are short noun phrases."""


def build_messages(body):
    lang = LANGS.get(body.get('lang', 'en'), 'English')
    facts = str(body.get('facts', ''))[:5000]
    cur = str(body.get('current', ''))[:80]
    style = ((CURATOR_QUIZ if body.get('mode') == 'quiz' else CURATOR) if body.get('style') == 'curator' else '')   # presentation page only; the 3D page sends no style
    sys_msg = SYSTEM + {'narrate': NARRATE, 'narrate_short': NARRATE_SHORT, 'quiz': QUIZ, 'goon': GOON}.get(body.get('mode'), '') + f"\n\nLANGUAGE: {lang}\nCURRENT OBJECT ID (what the visitor is looking at): {cur or 'none yet'}\n\nFACTS:\n{facts or '(no object selected)'}" + (('\n\n' + style.strip()) if style else '')   # style last so the model weighs it most
    msgs = [{'role': 'system', 'content': sys_msg}]
    for h in (body.get('history') or [])[-8:]:
        if h.get('role') in ('user', 'assistant') and isinstance(h.get('content'), str):
            msgs.append({'role': h['role'], 'content': h['content'][:600]})
    if style and body.get('mode') != 'quiz' and body.get('lang', 'en') == 'ko':
        msgs.append({'role': 'system', 'content': 'Reminder for this reply: 해요체 only (no ~합니다/~입니다/~보여줍니다). Use 이건, not 이거는. None of: 독특한, 중요한, 다양한, 아름다운, 디자인, 엿볼 수 있, 볼 수 있어요, 반영해요, 많은 연구, 상상력. Do not invent customs or stories. Say something new that was not said before in this conversation.'})
    if style and body.get('mode') not in ('quiz', 'narrate', 'narrate_short'):   # chat: break the "가까이 보시면 ... 보이시죠?" habit (user 2026-12-15)
        said = [h.get('content', '') for h in (body.get('history') or [])[-8:] if h.get('role') == 'assistant' and isinstance(h.get('content'), str)]
        if any(('가까이 보시면' in x) or ('보이시죠' in x) or ('보이세요' in x) or x.rstrip().endswith('?') for x in said):
            msgs.append({'role': 'system', 'content': 'Earlier replies already pointed at visible details or ended with a question. This reply: do NOT use "가까이 보시면", "보이시죠", "보이세요", "look closely", and do NOT end with a question. End on a new fact.'})
    msgs.append({'role': 'user', 'content': str(body.get('text', ''))[:600]})
    return msgs


def chat_payload(msgs, mode=''):
    """일반 모델(gpt-4o, gpt-4.1 …)과 추론 모델(gpt-5, o 시리즈)은 받는 항목이 달라서 모델 이름으로 나눈다."""
    long = mode in ('narrate', 'quiz')
    if MODEL.startswith(('gpt-5', 'o1', 'o3', 'o4')):
        p = {'model': MODEL, 'messages': msgs, 'max_completion_tokens': 3000 if long else 1500}   # 추론 모델은 temperature 를 못 바꾸고, 생각하는 데도 토큰이 든다
    else:
        p = {'model': MODEL, 'messages': msgs, 'temperature': 0.7 if mode == 'quiz' else 0.4 if mode in ('narrate', 'narrate_short') else 0.6, 'max_tokens': 900 if long else 320}
    if mode == 'quiz':
        p['response_format'] = {'type': 'json_object'}
    return p


def call_openai(msgs, mode=''):
    req = urllib.request.Request(
        'https://api.openai.com/v1/chat/completions',
        data=json.dumps(chat_payload(msgs, mode)).encode(),
        headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY},
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        j = json.loads(r.read())
    return j['choices'][0]['message']['content'].strip()


# 온디바이스 음성 모델(Supertonic 3, ~400MB)을 이 서버가 직접 내려받아 /models/supertonic-3/ 로 제공한다. (QI_MIRROR_MODEL=1 일 때만, Render 에서 켠다)
# 다 받으면 READY 파일을 만든다. 그 전에는 앱이 Hugging Face 에서 직접 받는다. 무료 Render 는 디스크가 임시라 재시작할 때마다 다시 받는다.
MIRROR = os.environ.get('QI_MIRROR_MODEL') == '1'
MODEL_REV = '3cadd1ee6394adea1bd021217a0e650ede09a323'     # tts-worker.js / supertonic.js 와 같은 커밋이어야 함
MODEL_FILES = ['LICENSE', 'onnx/tts.json', 'onnx/unicode_indexer.json'] + [f'voice_styles/{v}.json' for v in ('M1', 'M2', 'M3', 'F1', 'F2')] + \
              [f'onnx/{n}.onnx' for n in ('duration_predictor', 'text_encoder', 'vocoder', 'vector_estimator')]


def mirror_model():
    base = os.path.join(ROOT, 'models', 'supertonic-3')
    try:
        for rel in MODEL_FILES:
            dst = os.path.join(base, rel)
            if os.path.exists(dst) and os.path.getsize(dst) > 0:
                continue
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            req = urllib.request.Request(f'https://huggingface.co/Supertone/supertonic-3/resolve/{MODEL_REV}/{rel}', headers={'User-Agent': 'qi-docent-model-mirror'})
            with urllib.request.urlopen(req, timeout=60) as r, open(dst + '.part', 'wb') as f:
                shutil.copyfileobj(r, f, 1 << 20)
            os.replace(dst + '.part', dst)
            print('[mirror]', rel, os.path.getsize(dst), flush=True)
        with open(os.path.join(base, 'READY'), 'w') as f:
            f.write(MODEL_REV)
        print('[mirror] model ready', flush=True)
    except Exception as e:
        print('[mirror] failed:', repr(e), file=sys.stderr, flush=True)


class H(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.m4a': 'audio/mp4'}   # 온디바이스 음성(onnxruntime-web)이 필요 — 오래된 Python 에는 없을 수 있음

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')   # always fetch the newest files while developing
        super().end_headers()

    def _json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith('/api/qi/health'):
            return self._json(200, {'ok': bool(KEY), 'model': MODEL, 'needCode': bool(CODE), 'tts': bool(ELEVEN_KEY) and not ELEVEN_DEAD, 'ttsError': ELEVEN_DEAD, 'voices': [k for k, v in ELEVEN_VOICES.items() if v]})
        p = self.path.split('?', 1)[0]
        if any(seg.startswith('.') for seg in p.split('/') if seg) or p.endswith(('.py', '.yaml', '.yml', '.example')):
            return self._json(404, {'error': 'not found'})                 # .env, .git, 서버 코드는 절대 내려주지 않음
        self._route()
        return super().do_GET()

    def do_HEAD(self):
        self._route()
        return super().do_HEAD()

    # 주소 나누기 (2026-12-15 사용자 결정): 기본 주소(/)는 QI 2.0 발표용 화면(present.html),
    # 3D 전시실은 /3d.html (또는 /3d, 예전 /index.html 도 그대로 3D). 파일 이름은 바꾸지 않는다.
    ROUTES = {'/': '/present.html', '/3d': '/index.html', '/3d/': '/index.html', '/3d.html': '/index.html'}

    def _route(self):
        p, q = (self.path.split('?', 1) + [''])[:2]
        if p in self.ROUTES:
            self.path = self.ROUTES[p] + ('?' + q if q else '')

    def _read_body(self):
        """요청 본문을 항상 끝까지 읽는다 (Content-Length 또는 chunked). 너무 크면 None."""
        if 'chunked' in self.headers.get('Transfer-Encoding', '').lower():
            out = b''
            while True:
                line = self.rfile.readline(64).strip()
                size = int(line.split(b';')[0] or b'0', 16)
                if size == 0:
                    while self.rfile.readline(64).strip():
                        pass
                    return out
                if len(out) + size > 20000:
                    self.close_connection = True
                    return None
                out += self.rfile.read(size)
                self.rfile.readline(4)
        try:
            n = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            n = 0
        if n > 20000:
            self.close_connection = True
            return None
        return self.rfile.read(n) if n > 0 else b''

    def _gate(self):
        """본문 읽기 → 출처·접속 코드 확인. 통과하면 (본문, 접속자 주소), 막으면 응답을 보내고 None."""
        raw = self._read_body()
        if raw is None:
            self._json(413, {'error': 'too large'}); return None
        origin = self.headers.get('Origin')
        if origin and origin.split('://', 1)[-1] != self.headers.get('Host'):   # 다른 사이트에서 몰래 부르는 요청 차단
            self._json(403, {'error': 'forbidden origin'}); return None
        if CODE:
            got = urllib.parse.unquote(self.headers.get('X-QI-Code', '')).strip()
            if not hmac.compare_digest(got.encode('utf8'), CODE.encode('utf8')):
                print(f'[auth] code mismatch: got {len(got)} chars (ascii={got.isascii()}), expected {len(CODE)} chars (ascii={CODE.isascii()})', file=sys.stderr)   # 값은 기록하지 않고 길이만
                self._json(401, {'error': 'access code required'}); return None
        ip = self.client_address[0]
        if TRUST_PROXY and self.headers.get('X-Forwarded-For'):
            ip = self.headers['X-Forwarded-For'].split(',')[0].strip()
        return raw, ip

    def do_POST(self):
        path = self.path.split('?', 1)[0]
        if path == '/api/tts':
            return self._tts()
        if not path.startswith('/api/qi'):
            return self._json(404, {'error': 'not found'})
        if not KEY:
            self._read_body(); return self._json(503, {'error': 'OPENAI_API_KEY not set'})
        g = self._gate()
        if g is None:
            return
        raw, ip = g
        why = allowed(ip)
        if why:
            return self._json(429, {'error': why})
        try:
            body = json.loads(raw or b'{}')
            return self._json(200, {'reply': call_openai(build_messages(body), body.get('mode') or '')})
        except urllib.error.HTTPError as e:
            detail = e.read().decode('utf8', 'ignore')[:300]
            print('OpenAI error', e.code, detail, file=sys.stderr)
            return self._json(502, {'error': f'openai {e.code}'})
        except Exception as e:
            print('proxy error', repr(e), file=sys.stderr)
            return self._json(502, {'error': 'proxy error'})

    def _tts(self):
        global ELEVEN_DEAD
        if not ELEVEN_KEY or ELEVEN_DEAD:
            self._read_body(); return self._json(503, {'error': ELEVEN_DEAD or 'ELEVENLABS_API_KEY not set'})
        g = self._gate()
        if g is None:
            return
        raw, ip = g
        why = allowed(ip, _thits, _tday, TTS_RATE, TTS_DAILY)
        if why:
            return self._json(429, {'error': why})
        try:
            body = json.loads(raw or b'{}'); text = str(body.get('text', '')).strip()[:700]; who = str(body.get('voice', ''))[:12]
            if not text:
                return self._json(400, {'error': 'empty text'})
            audio = call_eleven(text, who)
            self.send_response(200)
            self.send_header('Content-Type', 'audio/mpeg')
            self.send_header('Content-Length', str(len(audio)))
            self.send_header('Connection', 'close')
            self.end_headers()
            self.wfile.write(audio)
        except urllib.error.HTTPError as e:
            detail = e.read().decode('utf8', 'ignore')[:300]
            print('ElevenLabs error', e.code, detail, file=sys.stderr)
            if e.code in (401, 402, 403) or 'invalid_api_key' in detail or 'api_key' in detail:
                ELEVEN_DEAD = f'elevenlabs {e.code}: ' + ('wrong API key (must start with sk_)' if 'api_key' in detail else 'not allowed on this plan')
                print('[tts] ElevenLabs turned off until restart:', ELEVEN_DEAD, file=sys.stderr, flush=True)
            return self._json(502, {'error': f'elevenlabs {e.code}'})
        except Exception as e:
            print('tts error', repr(e), file=sys.stderr)
            return self._json(502, {'error': 'tts error'})

    def log_message(self, fmt, *a):
        if '/api/' in str(a[0] if a else ''):
            sys.stderr.write('[api] ' + (fmt % a) + '\n')


if __name__ == '__main__':
    print(f'QI server  http://localhost:{PORT}/   model={MODEL}   voice: {"ElevenLabs " + ELEVEN_VOICE if ELEVEN_KEY else "browser voices (no ELEVENLABS_API_KEY)"}   OpenAI key: {"set" if KEY else "NOT set (rule-based answers only)"}   listening on {HOST}   access code: {"on" if CODE else "OFF"}   limits: {RATE}/min, {DAILY}/day')
    if MIRROR:
        threading.Thread(target=mirror_model, daemon=True).start()
    ThreadingHTTPServer((HOST, PORT), H).serve_forever()
