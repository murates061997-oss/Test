#!/usr/bin/env python3
"""Esra Erol shorts videosu: gerçek (Wikimedia Commons) fotoğraflar + renkli, kelime kelime altyazı.

    python3 build.py              # esra_erol_short.mp4 üretir
    python3 build.py --preview 3,20,45   # sadece bu saniyelerin PNG önizlemesi

Girdi: audio/voice_raw.mp3, audio/words_raw.json (faster-whisper kelime zamanları), img/*.jpg
"""
import argparse, json, math, os, re, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS, SR = 1080, 1920, 30, 44100

IMG_Y, IMG_H = 250, 1000          # fotoğraf alanı
SUB_CY = 1400                     # altyazı merkezi (~%73: altta ama en dipte değil)

WHITE, BLACK = (255, 255, 255), (0, 0, 0)
RED, YEL, LIME, CYAN, PINK, ORANGE = (235, 20, 45), (255, 221, 0), (120, 255, 60), (0, 225, 255), (255, 70, 170), (255, 150, 0)
PALETTE = [YEL, LIME, CYAN, PINK, ORANGE]

# Altyazı metni (kullanıcının metni), konuşmadaki kelime sırasıyla. Whisper'ın ayırdığı ekler birleştirildi.
TEXT = ("Esra Erol yine inanılmaz bir olayla gündem oldu. 35 yaşındaki 4 çocuklu kadın 19 yaşındaki Enes'e kaçtı. "
        "Esra Erol'un programına katılan Gülten Hanım, 6 aydır haber alamadığı 35 yaşındaki kızını arıyordu. "
        "Otogarda birlikte çalışırken tanışan Enes ve Gülşah'ın 6 aydır sevgili oldukları ortaya çıktı. "
        "Canlı yayına katılan 19 yaşındaki Enes, Gülşah'ı çok sevdiğini ve eşinden boşandıktan sonra onunla evleneceğini açıkladı. "
        "Enes'in ailesi bu ilişkiye karşı çıkarken, Gülşah'ın annesi de 19 yaşındaki bir gencin 4 çocuğa nasıl bakacağını sorguladı. "
        "Stüdyoda tansiyon bir an olsun düşmedi. "
        "Peki sizce 19 yaşındaki Enes'in, 35 yaşındaki 4 çocuk annesi Gülşah ile evlenmek istemesi doğru bir karar mı? "
        "Siz olsaydınız bu evliliğe izin verir miydiniz? Yorumlara yazın!")
HOT = {"ESRA", "EROL", "EROL'UN", "35", "19", "4", "6", "ENES'E", "ENES", "ENES,", "ENES'İN", "ENES'İN,", "GÜLŞAH'IN",
       "GÜLŞAH'I", "GÜLŞAH", "GÜLTEN", "OTOGARDA", "KAÇTI.", "CANLI", "EVLENECEĞİNİ", "KARŞI", "TANSİYON", "YORUMLARA"}

# (ham saniye, görsel, temsili mi)
# (ham saniye, görsel, temsili mi, yerleşim) yerleşim: cover = alanı doldur, fit = genişliğe sığdır, card = çerçeveli dikey kart
SCENES = [(0.0, "tv_kolaj", False, "fit"), (4.0, "tv_odatv_cift", False, "wide"), (8.8, "tv_esra", False, "card"),
          (10.6, "tv_gulten", False, "card"), (16.3, "otogar", False, "cover"), (19.5, "tv_atv_cift", False, "wide"),
          (22.5, "tv_enes", False, "cover"), (26.9, "rings", True, "cover"), (28.2, "tv_cift_el", False, "cover"),
          (31.0, "tv_gulten", False, "card"), (33.4, "kids", True, "cover"), (37.6, "tv_atv_cift", False, "wide"),
          (41.0, "tv_odatv_cift", False, "wide"), (44.0, "tv_cift_el", False, "cover")]

CREDITS = "Görüntüler: ATV / Esra Erol'da, OdaTV · Temsili görseller: Wikimedia Commons"

_f = {}
def font(w, s):
    if (w, s) not in _f:
        _f[(w, s)] = ImageFont.truetype(os.path.join(HERE, "fonts", f"Inter-{w}.otf"), s)
    return _f[(w, s)]

def up(s): return s.replace("i", "İ").replace("ı", "I").upper()
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def ease(x): x = clamp(x); return 1 - (1 - x) ** 3
def back(x):
    x = clamp(x); c = 1.7
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def tw(f, s): b = f.getbbox(s); return b[2] - b[0]


# ------------------------------------------------------------------ ses: boşluk kırpma + zaman eşleme
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

def trim_audio():
    src = os.path.join(HERE, 'audio', 'voice_raw.mp3')
    v = load(src)
    det = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-35dB:d=0.3', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', det)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', det)]
    KEEP = 0.14
    cuts = [(a + KEEP, b - KEEP) for a, b in zip(st, en) if b - a > 0.4]
    keep, prev = [], 0.0
    for a, b in cuts:
        keep.append((prev, a)); prev = b
    keep.append((prev, len(v) / SR))
    keep = [(a, b) for a, b in keep if b - a > 0.01]
    fade = int(0.008 * SR)
    parts, mp, cur = [], [], 0.0
    for a, b in keep:
        c = v[int(a * SR):int(b * SR)].copy()
        c[:fade] *= np.linspace(0, 1, fade); c[-fade:] *= np.linspace(1, 0, fade)
        mp.append((a, b, cur)); parts.append(c); cur += len(c) / SR
    voice = np.concatenate(parts)

    def r2n(t):
        for a, b, c in mp:
            if t < a: return c
            if t <= b: return c + t - a
        return cur
    return voice, r2n


def build_words(r2n):
    raw = json.load(open(os.path.join(HERE, 'audio', 'words_raw.json'), encoding='utf-8'))
    # whisper "Enes" + "'e" gibi ayırır: ekleri öncekiyle birleştir
    merged = []
    for w in raw:
        if w['w'].startswith("'") and merged:
            merged[-1]['e'] = w['e']
        else:
            merged.append(dict(w))
    toks = TEXT.split()
    assert len(toks) == len(merged), (len(toks), len(merged))
    out = []
    for t, w in zip(toks, merged):
        out.append({'w': up(t), 's': r2n(w['s']), 'e': r2n(w['e'])})
    return out


def chunk_words(words):
    """En fazla 3 kelime / ~20 karakter; noktalama ve uzun duraklarda böl."""
    chunks, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        txt = " ".join(x['w'] for x in cur)
        end = (w['w'][-1] in ".,?!" or len(cur) >= 3 or len(txt) > 17 or nxt is None or nxt['s'] - w['e'] > 0.35
               or (nxt and len(txt) + len(nxt['w']) > 20))
        if end:
            chunks.append(cur); cur = []
    for k, c in enumerate(chunks):
        c_end = chunks[k + 1][0]['s'] if k + 1 < len(chunks) else c[-1]['e'] + 1.5
        for w in c: w['chunk_end'] = min(c_end, c[-1]['e'] + 0.6)
    return chunks


# ------------------------------------------------------------------ müzik (kodla üretildi, telifsiz)
def make_music(total, cut_times):
    n = int((total + 0.5) * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(11)
    out = np.zeros(n, np.float32)
    # Gerilimli pad: Am - F - Dm - E
    prog = [(57, 60, 64), (53, 57, 60), (50, 53, 57), (52, 56, 59)]
    bar = 60 / 96 * 4
    for i in range(int(total / bar) + 1):
        s, e = int(i * bar * SR), min(n, int((i + 1) * bar * SR))
        tt = t[s:e] - i * bar
        env = np.minimum(1, tt / 0.4) * np.minimum(1, (bar - tt) / 0.3)
        for m in prog[i % 4]:
            f = 440 * 2 ** ((m - 69) / 12)
            out[s:e] += 0.035 * env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3))
        f = 440 * 2 ** ((prog[i % 4][0] - 24 - 69) / 12)
        out[s:e] += 0.08 * env * np.sin(2 * np.pi * f * tt)
    beat = 60 / 96
    for k in range(int(total / beat)):
        s = int(k * beat * SR); m = min(n - s, int(0.3 * SR)); tt = np.arange(m) / SR
        out[s:s + m] += 0.22 * np.sin(2 * np.pi * (45 + 70 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 10)
        for off in (0.5, 0.75) if k % 2 else (0.5,):
            hs = int((k + off) * beat * SR); hm = min(n - hs, int(0.035 * SR))
            if hm > 0: out[hs:hs + hm] += 0.025 * rng.standard_normal(hm) * np.exp(-np.arange(hm) / SR * 130)
    for at in cut_times:  # geçiş whoosh
        s = int(max(0, at - 0.25) * SR); m = min(n - s, int(0.5 * SR))
        if m <= 0: continue
        nz = np.convolve(rng.standard_normal(m), np.ones(30) / 30, 'same')
        out[s:s + m] += 0.9 * nz * np.sin(np.linspace(0, np.pi, m)) ** 2
    m = int(0.8 * SR); tt = np.arange(m) / SR   # açılış vuruşu
    out[:m] += 0.5 * np.sin(2 * np.pi * (38 + 90 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 4)
    f = int(1.2 * SR); out[-f:] *= np.linspace(1, 0, f)
    return out


def save_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


# ------------------------------------------------------------------ görseller
class Shot:
    def __init__(self, key, mode):
        self.mode = mode
        src = Image.open(os.path.join(HERE, 'img', key + '.jpg')).convert('RGB')
        s = max(W / src.width, H / src.height)
        bg = src.resize((int(src.width * s) + 2, int(src.height * s) + 2), Image.BILINEAR)
        bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
        bg = bg.filter(ImageFilter.GaussianBlur(40))
        self.bg = Image.blend(bg, Image.new('RGB', (W, H), (8, 8, 16)), 0.55)
        # alan içi arka plan (fit/card için): bulanık, hafif karartılmış
        ab = bg.crop((0, (H - IMG_H) // 2, W, (H - IMG_H) // 2 + IMG_H))
        self.area = Image.blend(ab, Image.new('RGB', (W, IMG_H), (8, 8, 16)), 0.35)
        if mode == 'cover':
            s = max(W / src.width, IMG_H / src.height) * 1.12
        elif mode == 'fit':
            s = W / src.width * 1.08
        elif mode == 'wide':  # 16:9 kareler: yüksekliği büyüt, kenarlardan kırp
            s = 880 / src.height * 1.08
        else:  # card
            s = 820 / src.height
        self.fg = src.resize((int(src.width * s), int(src.height * s)), Image.LANCZOS)

    def frame(self, p, seed):
        """p: sahne içi ilerleme 0..1"""
        if self.mode == 'cover':
            z = 1.12 - 0.10 * p if seed % 2 else 1.0 + 0.10 * p
            boxw, boxh = min(W * 1.12 / z, self.fg.width), min(IMG_H * 1.12 / z, self.fg.height)
            dx = (self.fg.width - boxw) * (0.3 + 0.4 * p if seed % 3 else 0.7 - 0.4 * p)
            dy = (self.fg.height - boxh) * 0.5
            return self.fg.crop((int(dx), int(dy), int(dx + boxw), int(dy + boxh))).resize((W, IMG_H), Image.BILINEAR)
        out = self.area.copy()
        z = 1.0 + 0.06 * p if seed % 2 else 1.06 - 0.06 * p
        if self.mode in ('fit', 'wide'):
            # genişlik W*1.08 -> yavaş zoom, ortadan kırp
            fw = int(self.fg.width / 1.08 * z); fh = int(self.fg.height / 1.08 * z)
            im = self.fg.resize((fw, fh), Image.BILINEAR)
            im = im.crop(((fw - W) // 2, 0, (fw - W) // 2 + W, fh))
            out.paste(im, (0, (IMG_H - fh) // 2))
        else:
            fw, fh = int(self.fg.width * z), int(self.fg.height * z)
            im = self.fg.resize((fw, fh), Image.BILINEAR)
            d = ImageDraw.Draw(out)
            x, y = (W - fw) // 2, (IMG_H - fh) // 2
            d.rounded_rectangle((x - 12, y - 12, x + fw + 12, y + fh + 12), 22, fill=WHITE)
            out.paste(im, (x, y))
        return out


def rr(d, box, r, fill, outline=None, width=0):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def stroked(d, xy, s, f, fill, sw=8, anchor='la'):
    d.text(xy, s, font=f, fill=fill, stroke_width=sw, stroke_fill=BLACK, anchor=anchor)


def pop_layer(img, layer, cx, cy, k):
    """layer'ı (RGBA) cx,cy merkezli, k ölçeği ve opaklığıyla yapıştır"""
    if k <= 0.01: return
    sc = max(0.05, k)
    l = layer.resize((max(1, int(layer.width * sc)), max(1, int(layer.height * sc))), Image.BILINEAR) if abs(sc - 1) > 0.01 else layer
    img.alpha_composite(l, (int(cx - l.width / 2), int(cy - l.height / 2)))


def tag(text, bg, fg=WHITE, size=46, pad=(26, 14), dot=False):
    f = font('Black', size)
    w = tw(f, text) + pad[0] * 2 + (34 if dot else 0)
    h = size + pad[1] * 2
    L = Image.new('RGBA', (w + 12, h + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    rr(d, (8, 8, w + 8, h + 8), 16, (0, 0, 0, 120))
    rr(d, (0, 0, w, h), 16, bg)
    x = pad[0]
    if dot:
        d.ellipse((x, h / 2 - 11, x + 22, h / 2 + 11), fill=WHITE); x += 34
    d.text((x, h / 2), text, font=f, fill=fg, anchor='lm')
    return L


def age_card(num, label, col):
    L = Image.new('RGBA', (330, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    rr(d, (10, 10, 330, 300), 34, (0, 0, 0, 130))
    rr(d, (0, 0, 320, 290), 34, (15, 15, 25, 235), outline=col, width=8)
    d.text((160, 120), num, font=font('Black', 150), fill=col, anchor='mm')
    d.text((160, 235), label, font=font('Black', 31 if len(label) > 10 else 40), fill=WHITE, anchor='mm')
    return L


def build_layers():
    T = {}
    T['live'] = tag('CANLI YAYIN', RED, dot=True)
    T['otogar'] = tag('OTOGARDA TANIŞTILAR', (20, 110, 255))
    T['6ay'] = tag('6 AYDIR HABER YOK', ORANGE, BLACK, size=54)
    T['6ay2'] = tag('6 AYLIK AŞK', PINK, size=54)
    T['evlilik'] = tag('"BOŞANINCA EVLENECEĞİZ"', LIME, BLACK, size=44)
    T['karsi'] = tag('AİLESİ KARŞI', RED, size=54)
    T['4cocuk'] = tag('4 ÇOCUĞA KİM BAKACAK?', YEL, BLACK, size=50)
    T['esrad'] = tag("ESRA EROL'DA", PINK, size=50)
    T['anne'] = tag('GÜLŞAH\'IN ANNESİ GÜLTEN HANIM', (130, 60, 230), size=40)
    T['tansiyon'] = tag('STÜDYODA TANSİYON', RED, size=60)
    T['gulten'] = tag('GÜLTEN HANIM KIZINI ARIYOR', (130, 60, 230), size=42)
    T['c35'] = age_card('35', '4 ÇOCUK ANNESİ', PINK)
    T['c19'] = age_card('19', 'YAŞINDA', CYAN)
    T['temsili'] = tag('Temsili görsel', (0, 0, 0, 150), (230, 230, 230), size=26, pad=(14, 7))
    # anket
    P = Image.new('RGBA', (900, 230), (0, 0, 0, 0)); d = ImageDraw.Draw(P)
    rr(d, (10, 10, 900, 230), 30, (0, 0, 0, 140)); rr(d, (0, 0, 890, 220), 30, (15, 15, 25, 240))
    d.text((445, 52), 'SİZ OLSAYDINIZ İZİN VERİR MİYDİNİZ?', font=font('Black', 38), fill=WHITE, anchor='mm')
    rr(d, (30, 100, 430, 195), 22, (30, 185, 80)); d.text((230, 148), 'EVET', font=font('Black', 56), fill=WHITE, anchor='mm')
    rr(d, (460, 100, 860, 195), 22, RED); d.text((660, 148), 'HAYIR', font=font('Black', 56), fill=WHITE, anchor='mm')
    T['anket'] = P
    T['yorum'] = tag('YORUMLARA YAZ ↓', YEL, BLACK, size=60)
    return T


# ------------------------------------------------------------------ çizim
def draw_header(img, t, total):
    d = ImageDraw.Draw(img)
    # ilerleme çubuğu
    d.rectangle((0, 0, W, 10), fill=(40, 40, 40))
    d.rectangle((0, 0, int(W * t / total), 10), fill=YEL)
    # başlık
    k = ease(t / 0.5)
    y0 = int(60 - 200 * (1 - k))
    rr(d, (40, y0, 300, y0 + 76), 18, RED)
    d.text((170, y0 + 38), 'GÜNDEM', font=font('Black', 46), fill=WHITE, anchor='mm')
    blink = (int(t * 2) % 2 == 0)
    d.ellipse((316, y0 + 26, 340, y0 + 50), fill=RED if blink else (120, 0, 0))
    stroked(d, (358, y0 + 38), "ESRA EROL'DA ŞOK OLAY!", font('Black', 52), WHITE, 6, 'lm')
    stroked(d, (W // 2, y0 + 128), '35 YAŞINDAKİ ANNE, 19 YAŞINDAKİ ENES', font('ExtraBold', 40), YEL, 5, 'mm')


def draw_subs(img, t, chunks):
    cur = None
    for c in chunks:
        if c[0]['s'] - 0.05 <= t < c[0]['chunk_end']:
            cur = c
    if not cur: return
    f = font('Black', 92)
    words = [w['w'] for w in cur]
    space = 26
    widths = [tw(f, w) for w in words]
    total = sum(widths) + space * (len(words) - 1)
    lines = [list(range(len(words)))]
    if total > W - 100:  # iki satıra böl
        lines = [list(range(len(words) - 1)), [len(words) - 1]] if len(words) > 1 else lines
    k = back((t - cur[0]['s'] + 0.05) / 0.18)
    L = Image.new('RGBA', (W, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    lh = 112
    y = 150 - lh * (len(lines) - 1) / 2
    ci = chunks.index(cur)
    for line in lines:
        lw = sum(widths[i] for i in line) + space * (len(line) - 1)
        x = (W - lw) / 2
        for i in line:
            w = cur[i]
            active = w['s'] - 0.03 <= t < (cur[i + 1]['s'] if i + 1 < len(cur) else w['chunk_end'])
            col = WHITE
            if w['w'].strip('.,?!') in {h.strip('.,?!') for h in HOT}: col = PALETTE[(ci + 2) % 5]
            if active:
                col = PALETTE[ci % 5] if col == WHITE else col
                # aktif kelime arkasına renkli kutu
                hb = PALETTE[ci % 5] if col != PALETTE[ci % 5] else None
                if hb is None:
                    pass
            if active:
                rr(d, (x - 14, y - 58, x + widths[i] + 14, y + 58), 18, (0, 0, 0, 150))
            d.text((x, y), w['w'], font=f, fill=col, stroke_width=10, stroke_fill=BLACK, anchor='lm')
            x += widths[i] + space
        y += lh
    pop_layer(img, L, W / 2, SUB_CY, 0.85 + 0.15 * k)


def overlays(img, t, R, T):
    """R: ham->yeni zaman fonksiyonu; zamanlar ham ses saniyesi olarak yazıldı"""
    def k_in(a, b=None, dur=0.3):
        a = R(a); b = R(b) if b is not None else 1e9
        if t < a or t > b + 0.25: return 0
        if t > b: return 1 - ease((t - b) / 0.25)
        return back((t - a) / dur)
    pop_layer(img, T['c35'], 270, IMG_Y + 700, k_in(4.1, 8.7))
    pop_layer(img, T['c19'], W - 270, IMG_Y + 700, k_in(6.3, 8.7))
    kv = k_in(6.5, 8.7)
    if kv:
        L = Image.new('RGBA', (180, 180), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        d.ellipse((0, 0, 170, 170), fill=YEL, outline=BLACK, width=8)
        d.text((85, 88), 'VS', font=font('Black', 76), fill=BLACK, anchor='mm')
        pop_layer(img, L, W / 2, IMG_Y + 700, kv)
    pop_layer(img, T['esrad'], W / 2, IMG_Y + 930, k_in(8.8, 10.5))
    pop_layer(img, T['gulten'], W / 2, IMG_Y + 70, k_in(10.6, 16.0))
    pop_layer(img, T['anne'], W / 2, IMG_Y + 930, k_in(31.0, 33.3))
    pop_layer(img, T['6ay'], W / 2, IMG_Y + 935, k_in(12.1, 16.0))
    pop_layer(img, T['otogar'], W / 2, IMG_Y + 90, k_in(16.5, 22.2))
    pop_layer(img, T['6ay2'], W / 2, IMG_Y + 860, k_in(19.6, 22.2))
    pop_layer(img, T['live'], 230, IMG_Y + 90, k_in(22.7, 29.3))
    pop_layer(img, T['evlilik'], W / 2, IMG_Y + 860, k_in(28.0, 29.6))
    pop_layer(img, T['karsi'], W / 2, IMG_Y + 70, k_in(30.4, 30.9))
    pop_layer(img, T['4cocuk'], W / 2, IMG_Y + 860, k_in(35.2, 37.3))
    pop_layer(img, T['tansiyon'], W / 2, IMG_Y + 500, k_in(37.8, 40.6))
    pop_layer(img, T['anket'], W / 2, IMG_Y + 830, k_in(48.5))
    ky = k_in(51.1)
    if ky:
        pop_layer(img, T['yorum'], W / 2, IMG_Y + 90 + 10 * math.sin(t * 9), ky)


def render(args):
    voice, R = trim_audio()
    words = build_words(R)
    chunks = chunk_words(words)
    total = len(voice) / SR + 1.4
    scenes = [(R(a), k, tm) for a, k, tm, _ in SCENES]
    shots = {k: Shot(k, m) for _, k, _, m in SCENES}
    T = build_layers()
    os.makedirs(os.path.join(HERE, 'audio'), exist_ok=True)
    save_wav(os.path.join(HERE, 'audio', 'voice_trim.wav'), voice)
    music = make_music(total, [s for s, _, _ in scenes[1:]])
    json.dump({'duration': round(total, 2), 'words': [{k: (round(v, 2) if isinstance(v, float) else v) for k, v in w.items()} for w in words]},
              open(os.path.join(HERE, 'audio', 'timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

    def frame(t):
        i = max(j for j, s in enumerate(scenes) if s[0] <= t)
        st, key, tem = scenes[i]
        en = scenes[i + 1][0] if i + 1 < len(scenes) else total
        sh = shots[key]
        p = (t - st) / max(0.1, en - st)
        img = sh.bg.copy().convert('RGBA')
        fg = sh.frame(p, i)
        # geçiş: beyaz flaş + hafif zoom-in
        img.paste(fg, (0, IMG_Y))
        d = ImageDraw.Draw(img)
        # sahne geçişi flaşı
        ft = t - st
        if i > 0 and ft < 0.15:
            a = int(200 * (1 - ft / 0.15))
            img.alpha_composite(Image.new('RGBA', (W, IMG_H), (255, 255, 255, a)), (0, IMG_Y))
        # tansiyon: kırmızı nabız
        if R(37.7) <= t < R(41.0):
            a = int(70 + 60 * math.sin(t * 12))
            img.alpha_composite(Image.new('RGBA', (W, IMG_H), (255, 0, 0, max(0, a))), (0, IMG_Y))
        # foto alanı alt/üst kenar çizgileri
        d.rectangle((0, IMG_Y - 6, W, IMG_Y), fill=YEL)
        d.rectangle((0, IMG_Y + IMG_H, W, IMG_Y + IMG_H + 6), fill=YEL)
        if tem:
            img.alpha_composite(T['temsili'], (W - T['temsili'].width - 14, IMG_Y + IMG_H - T['temsili'].height - 10))
        draw_header(img, t, total)
        overlays(img, t, R, T)
        draw_subs(img, t, chunks)
        d = ImageDraw.Draw(img)
        d.text((W // 2, H - 40), CREDITS, font=font('ExtraBold', 22), fill=(170, 170, 170), anchor='mm')
        # tansiyonda hafif sarsıntı
        if R(37.8) <= t < R(39.0):
            dx = int(10 * math.sin(t * 70)); dy = int(8 * math.cos(t * 53))
            img = img.transform(img.size, Image.AFFINE, (1, 0, dx, 0, 1, dy), fillcolor=(0, 0, 0, 255))
        return img.convert('RGB')

    if args.preview:
        os.makedirs(os.path.join(HERE, 'onizleme'), exist_ok=True)
        for s in args.preview.split(','):
            frame(float(s)).save(os.path.join(HERE, 'onizleme', f'kare_{float(s):05.1f}.png'))
        print('önizleme kaydedildi'); return

    mix = np.zeros(len(music), np.float32)
    mix[:len(voice)] += voice * 1.0
    mix += music * 0.33
    mix *= 0.95 / max(1e-6, np.abs(mix).max())
    mixp = os.path.join(HERE, 'audio', 'mix.wav')
    save_wav(mixp, mix)
    out = os.path.join(HERE, 'esra_erol_short.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                          '-i', '-', '-i', mixp, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
                          '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    nf = int(total * FPS)
    for n in range(nf):
        p.stdin.write(frame(n / FPS).tobytes())
        if n % 150 == 0: print(f'{n}/{nf}', flush=True)
    p.stdin.close(); p.wait()
    os.remove(mixp)
    print('bitti:', out, f'{total:.2f} sn')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview')
    render(ap.parse_args())
