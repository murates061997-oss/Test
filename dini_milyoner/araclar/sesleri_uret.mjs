// Hosting sürümü için bütün okuma seslerini (yapay zekâ sesi) önceden mp3 olarak üretir.
// Kullanım:  node araclar/sesleri_uret.mjs        (eksik olanları üretir)
//            node araclar/sesleri_uret.mjs --hepsi (sesi değiştirdiysen hepsini yeniden üretir)
// Sonuç: public/ses/*.mp3 ve public/ses/liste.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { SORULAR } from '../public/sorular.js';
import { tumParcalar } from '../public/metinler.js';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(KOK, 'config.json'), 'utf8'));
const SES = config.sesAdi || 'tr-TR-AhmetNeural', HIZ = config.sesHizi || '-2%';
const KLASOR = path.join(KOK, 'public', 'ses');
fs.mkdirSync(KLASOR, { recursive: true });
const hepsi = process.argv.includes('--hepsi');

const parcalar = tumParcalar(SORULAR);
const ad = (t) => crypto.createHash('sha1').update(SES + '|' + HIZ + '|' + t).digest('hex').slice(0, 12) + '.mp3';
const liste = {};
const yapilacak = [];
for (const t of parcalar) { liste[t] = ad(t); if (hepsi || !fs.existsSync(path.join(KLASOR, liste[t]))) yapilacak.push(t); }
console.log(`${parcalar.length} parça, ${yapilacak.length} tanesi üretilecek (ses: ${SES}).`);

const xml = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
async function yeniTts() { const t = new MsEdgeTTS(); await t.setMetadata(SES, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); return t; }
async function uret(tts, metin) {
  const { audioStream } = await tts.toStream(xml(metin), { rate: HIZ });
  return new Promise((ok, hata) => {
    const p = []; audioStream.on('data', (d) => p.push(d));
    audioStream.on('close', () => (p.length ? ok(Buffer.concat(p)) : hata(new Error('boş ses'))));
    audioStream.on('error', hata);
  });
}
let sira = 0, biten = 0, hatali = 0;
async function isci() {
  let tts = await yeniTts();
  while (sira < yapilacak.length) {
    const t = yapilacak[sira++];
    for (let d = 0; ; d++) {
      try { fs.writeFileSync(path.join(KLASOR, liste[t]), await uret(tts, t)); break; }
      catch (e) {
        try { tts.close(); } catch {}
        if (d >= 3) { hatali++; delete liste[t]; console.error('\n⚠', t.slice(0, 50), e?.message || e); break; }
        await new Promise((r) => setTimeout(r, 1500 * (d + 1))); tts = await yeniTts();
      }
    }
    process.stdout.write(`\r${++biten}/${yapilacak.length}`);
  }
  try { tts.close(); } catch {}
}
await Promise.all([isci(), isci(), isci(), isci()]);
// artık kullanılmayan dosyaları sil
const gecerli = new Set(Object.values(liste));
for (const f of fs.readdirSync(KLASOR)) if (f.endsWith('.mp3') && !gecerli.has(f)) fs.unlinkSync(path.join(KLASOR, f));
fs.writeFileSync(path.join(KLASOR, 'liste.json'), JSON.stringify(liste));
console.log(`\nBitti. ${hatali ? hatali + ' parça üretilemedi (tekrar çalıştırın).' : 'Hepsi hazır.'}`);
process.exit(0);
