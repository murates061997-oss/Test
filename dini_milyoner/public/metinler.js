// Yapay zekâ sesinin okuduğu bütün cümleler burada parça parça kurulur.
// Hosting (statik) sürümünde her parça önceden mp3'e çevrilip ses/ klasörüne konur:
//   node araclar/sesleri_uret.mjs
// Bir cümle parçası değişirse o komutu tekrar çalıştırmak yeterli (yalnızca eksikler üretilir).
export const ODULLER = [500, 1000, 2000, 3000, 5000, 7500, 15000, 30000, 60000, 125000, 250000, 400000, 600000, 800000, 1000000];
export const BARAJ = [4, 9]; // 5. ve 10. soru
export const HARF = ['A', 'B', 'C', 'D'];
export const tlSoz = (n) => n === 1000000 ? 'bir milyon lira' : n.toLocaleString('tr-TR') + ' lira';
const SIRA = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu', 'Onuncu', 'On birinci', 'On ikinci', 'On üçüncü', 'On dördüncü', 'On beşinci'];

// Okunuş düzeltmeleri (yazıda kalır, seste düzgün okunur)
export const okunus = (m) => String(m).replace(/\bHz\./g, 'Hazreti').replace(/₺/g, 'lira').replace(/"/g, '').trim();
const nokta = (m) => /[.?!…]$/.test(m.trim()) ? m.trim() : m.trim() + '.';

export const M = {
  soru: (seviye, soruMetni, siklar) => [
    `${SIRA[seviye]} soru, ${tlSoz(ODULLER[seviye])} değerinde.`,
    soruMetni,
    ...siklar.flatMap((s, i) => [`${HARF[i]}:`, nokta(s)]),
  ],
  sec: (i) => [`${HARF[i]} diyorsunuz. Son kararınız mı?`],
  dogru: (seviye) => [BARAJ.includes(seviye)
    ? `Doğru cevap! Tebrikler, barajı geçtiniz. ${tlSoz(ODULLER[seviye])} artık garanti.`
    : `Doğru cevap! Tebrikler, ${tlSoz(ODULLER[seviye])} kazandınız.`],
  ciftYanlis: () => ['Bu cevap yanlış. Ama çift cevap hakkınız var, bir şık daha seçebilirsiniz.'],
  yanlis: (i, sik) => [`Maalesef yanlış. Doğru cevap ${HARF[i]} şıkkı:`, nokta(sik)],
  cekil: (i, kazanc) => [`Yarışmadan çekildiniz. Bu arada doğru cevap ${HARF[i]} şıkkıydı.`, `${tlSoz(kazanc)} kazandınız, tebrikler.`],
  buyukOdul: () => ['İnanılmaz! On beş sorunun hepsini doğru bildiniz ve bir milyon lirayı kazandınız! Yorumlarda yardım eden herkese teşekkürler!'],
  joker50: (a, b) => ['Yarı yarıya jokeri. İki yanlış şık silindi.', `Geriye ${a} ve ${b} kaldı.`],
  jokerCift: () => ['Çift cevap jokeri. İlk cevabınız yanlış olursa bir hakkınız daha olacak.'],
};

// Önceden üretilmesi gereken bütün parçalar (soru listesi verilince)
export function tumParcalar(SORULAR) {
  const p = new Set();
  const ekle = (a) => a.forEach((x) => p.add(okunus(x)));
  for (let s = 0; s < ODULLER.length; s++) ekle(M.soru(s, '', []).slice(0, 1));
  for (const q of SORULAR) { ekle([q.s]); q.c.forEach((c) => ekle([nokta(c)])); }
  HARF.forEach((h, i) => { ekle([`${h}:`]); ekle(M.sec(i)); ekle(M.yanlis(i, 'x').slice(0, 1)); ekle(M.cekil(i, 0).slice(0, 1)); });
  for (let s = 0; s < ODULLER.length - 1; s++) { ekle(M.dogru(s)); ekle(M.cekil(0, ODULLER[s]).slice(1)); }
  ekle(M.ciftYanlis()); ekle(M.buyukOdul()); ekle(M.jokerCift()); ekle(M.joker50('A', 'B').slice(0, 1));
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) ekle(M.joker50(HARF[a], HARF[b]).slice(1));
  p.delete('');
  return [...p];
}
