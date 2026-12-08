// DİNİ MİLYONER soru bankası: 12 aşama × 50 benzersiz soru = 600 soru (kolaydan zora).
// Sorular sorular/ klasöründeki dosyalarda. Her soruda İLK CEVAP DOĞRUDUR; oyun şıkları karıştırır.
// a: aşama (1–12), id: kalıcı kimlik (ör. "3-17"), s: soru, c: şıklar
import a1 from './sorular/asama01-04.js';
import a2 from './sorular/asama05-08.js';
import a3 from './sorular/asama09-12.js';

export const ASAMA_SAYISI = 12;
export const SORULAR = [];
[...a1, ...a2, ...a3].forEach((liste, i) => {
  liste.forEach(([s, ...c], j) => SORULAR.push({ a: i + 1, id: `${i + 1}-${j + 1}`, s, c }));
});
