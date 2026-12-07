// Fal metinleri. Her fal 7 parçadan kurulur (açılış, fincandaki şekil, aşk, para, yol/haber, nazar, kapanış).
// Kadın / erkek / bilinmeyen için ayrı hitap ve aşk cümleleri var. Toplam milyonlarca farklı fal çıkar,
// aynı kişiye arka arkaya aynı cümle gelmez. Ortalama ~30 saniye seslendirme.
// {ad} = kişinin adı, {hitap} = güzelim / aslanım / canım ...

export const HITAP = {
  k: ['güzelim', 'gülüm', 'sultanım', 'kızım', 'bir tanem', 'ay yüzlüm', 'hanımım', 'canım kızım'],
  e: ['aslanım', 'yakışıklım', 'delikanlı', 'beyim', 'paşam', 'koçum', 'oğlum', 'efendim'],
  n: ['canım', 'yavrum', 'tatlım', 'gözümün nuru', 'güzel insan', 'bir tanem'],
};

const ACILIS = [
  'Gel bakalım {ad}, otur şöyle karşıma, fincanını kapatmışsın, soğumuş, bakalım neler çıkacak.',
  'Hoş geldin {ad}, hediyen için sağ ol {hitap}, ver bakayım şu fincanı.',
  '{ad}, {hitap}, fincanın ağır geldi elime, demek ki anlatacak çok şeyi var.',
  'Aman {ad}, ne kalabalık bir fincan bu böyle, kimler kimler girmiş içine.',
  'Bak {ad}, bu fincanı açar açmaz içim ısındı, iyi şeyler görüyorum {hitap}.',
  '{ad}, kapat gözlerini bir dilek tut, ben de bakayım fincanında neler yazıyor.',
  'Gel {hitap}, gel {ad}, telvelerin konuşuyor, kulak ver bakalım.',
  'Ay {ad}, fincanın yolunu gözlüyordum, sonunda geldin {hitap}.',
  '{ad}, hediyen yüreğime dokundu, şimdi ben de senin yüreğine bakacağım.',
  'Oturun bakalım {ad}, kahven köpüklüymüş, köpüklü kahve bereket demektir {hitap}.',
  '{ad}, fincanın sıcacık, soğumadan bakalım, ne çok şey anlatacak bana.',
  'Bismillah diyerek açıyorum fincanını {ad}, hayırlısı olsun {hitap}.',
];

// [cümle, kristal kürede görünecek simge]
const SEKIL = [
  ['Fincanının dibinde kanatlarını açmış bir kuş var, yakında müjdeli bir haber alacaksın.', '🕊️'],
  ['Kenarda bir balık görüyorum, balık kısmettir, kısmetin açılıyor.', '🐟'],
  ['Tam ortada kocaman bir kalp duruyor, hem de kırık değil, sapasağlam.', '❤️'],
  ['Bak şurada bir anahtar var, kapalı duran bir kapı senin için açılacak.', '🗝️'],
  ['Telvenin içinde bir yol uzanıyor, aydınlık bir yol, sonu ferahlık.', '🛤️'],
  ['Bir yıldız parlıyor fincanında, şansın dönüyor, hem de iyi tarafa.', '⭐'],
  ['Fincanın kulpunda bir yüzük şekli var, gönül işlerinde sevinç görünüyor.', '💍'],
  ['Bir ağaç görüyorum, kökleri sağlam, ailenden büyük destek göreceksin.', '🌳'],
  ['Hilal var fincanında, yeni bir başlangıç, temiz bir sayfa açılıyor.', '🌙'],
  ['Bir at koşuyor fincanında, isteğin hızlı gelecek, beklemeyeceksin.', '🐎'],
  ['Kocaman bir göz var, nazar değmiş sana, ama tutmamış, korunmuşsun.', '🧿'],
  ['Bir ev görüyorum, kapısı açık, evine bereket ve huzur giriyor.', '🏠'],
  ['Bir çiçek açmış telvede, gönlünde yeni bir mutluluk filizleniyor.', '🌹'],
  ['Kuş tüyü gibi hafif bir bulut var, dertlerin dağılıyor, ferahlıyorsun.', '☁️'],
  ['Bir mektup zarfı var, uzaklardan bir haber, belki de bir davet geliyor.', '✉️'],
  ['Bir taç görüyorum, başarı senin başının tacı olacak.', '👑'],
];

const ASK = {
  k: [
    'Esmer, uzun boylu biri seni gözüne kestirmiş, ama söylemeye çekiniyor.',
    'Bir adam var, seni düşünmekten uykusu kaçıyor, yakında kapını çalacak.',
    'Kalbini kıran biri pişman, ama sen artık daha iyisine layıksın.',
    'Gönlünde biri var, saklama, o da seni seviyor, telve yalan söylemez.',
    'Ela gözlü, güler yüzlü biri hayatına giriyor, çok yakında tanışacaksın.',
    'Bir düğün havası var fincanında, ya seninki ya da çok yakınının.',
    'Seni kıskanan bir kadın var, ama sevdiğinin gözü sende, korkma.',
    'Eski bir sevgili geri dönmek istiyor, kararı sen vereceksin, acele etme.',
    'Kalbin şu an biraz yorgun, ama bahar gibi bir aşk geliyor, hazır ol.',
    'Bir mesaj bekliyorsun değil mi, bekle, o mesaj üç gün içinde gelecek.',
    'Senin gibi bir hanımefendiye birisi çok yakında gönlünü açacak.',
    'Sevdiğin kişi seni ailesine anlatmış, adın orada güzel anılıyor.',
  ],
  e: [
    'Uzun saçlı, güzel gözlü bir hanım sana gönül vermiş, ama belli etmiyor.',
    'Bir kız var, seni görünce yüzü gülüyor, sen de farkındasın aslında.',
    'Kalbini kıran pişman, ama sen daha güzel bir sevgiye yürüyorsun.',
    'Gönlündeki kişi seni düşünüyor, ilk adımı sen atarsan cevap evet.',
    'Ela gözlü, tatlı dilli bir hanım hayatına giriyor, kaçırma.',
    'Fincanında bir yüzük var, evlilik kısmeti yakın görünüyor.',
    'Seni kıskanan bir adam var, ama sevdiğinin kalbi seninle.',
    'Eski bir sevgilin seni hâlâ arıyor, telefon çalınca şaşırma.',
    'Aşk konusunda biraz içine kapanmışsın, aç kalbini, kısmet kapıda.',
    'Bir mesaj gelecek, üç harfli bir isim, kalbin pır pır edecek.',
    'Senin gibi mert birine bir hanım çoktandır sevdalı.',
    'Sevdiğin kişinin ailesi seni çok beğenmiş, yolun açık.',
  ],
  n: [
    'Seni gizliden seven biri var, gözleri hep sende.',
    'Gönül işlerinde bir sürpriz var, hiç beklemediğin biri kapını çalacak.',
    'Kalbini kıran pişman, ama sen daha güzel bir sevgiye yürüyorsun.',
    'Bir mesaj bekliyorsun, o mesaj üç gün içinde gelecek.',
    'Fincanında iki kişi el ele, gönlün huzur bulacak.',
    'Seni kıskanan biri var, ama sevgi senden yana.',
    'Eski biri geri dönmek istiyor, kararı sen vereceksin, acele etme.',
    'Kalbin biraz yorgun, ama bahar gibi bir sevgi geliyor.',
  ],
};

const PARA = [
  'Para tarafına bakıyorum, kesende bereket var, beklemediğin yerden bir para gelecek.',
  'İşinde bir yükselme görüyorum, emeğinin karşılığını alacaksın.',
  'Bir borç kapanıyor, omzundan bir yük kalkıyor, rahatlayacaksın.',
  'Yeni bir iş kapısı açılıyor, çekinme, gir o kapıdan.',
  'Elin bolluk görecek, yalnız gereksiz harcamaya dikkat et.',
  'Üç vakte kadar bir kazanç var, ister gün say ister hafta.',
  'Bir piyango değil ama bir hediye para geliyor, sevineceksin.',
  'İşte seni çekemeyen biri var, ama senin şansın daha güçlü.',
  'Ortaklık teklifi gelebilir, iyice düşün, ama fincan olumlu diyor.',
  'Kazancın artıyor, sofrana bereket giriyor, şükürle karşıla.',
  'Uzun zamandır beklediğin bir ödeme nihayet geliyor.',
  'Altın sarısı bir parıltı var fincanında, maddi ferahlık yakın.',
];

const YOL = [
  'Önünde bir yolculuk var, kısa ama hayırlı, dönüşünde yüzün gülecek.',
  'Uzaklardan bir misafir geliyor, evine neşe getirecek.',
  'Su kenarında bir yer görüyorum, orada güzel bir haber alacaksın.',
  'Bir telefon gelecek, sesini duyunca çok sevineceksin.',
  'Kalabalık bir sofra var, ailenle güzel bir gün seni bekliyor.',
  'Resmi bir işin varsa sonuçlanıyor, kâğıtların imzalanıyor.',
  'Bir arkadaşın sana yardım eli uzatacak, hayır deme.',
  'Bir sınav ya da bir karar var önünde, içine doğana güven.',
  'Uzun bir yol görünüyor, belki bir taşınma, belki yeni bir şehir.',
  'Kapında bir müjdeci var, çok yakında güzel bir haber duyacaksın.',
  'Bir dostunla küslüğün bitiyor, barışma görüyorum.',
  'Rüyanda gördüğün bir şey çıkacak, dikkat et rüyalarına.',
];

const NAZAR = [
  'Ama dikkat et, etrafında seni kıskanan iki kişi var, sırrını herkese açma.',
  'Nazarlığını eksik etme, gözü olan biri var üstünde.',
  'Bir dedikodu kulağına gelebilir, takma, rüzgâr gibi geçecek.',
  'Kendini biraz yormuşsun, sağlığına dikkat et, uykunu al.',
  'Kalbin temiz, bu yüzden bazen kırılıyorsun, herkese bu kadar güvenme.',
  'Bir kararsızlık var içinde, üç gün bekle, cevap kendiliğinden gelecek.',
  'Sabırlı ol, acele işe şeytan karışır derler, sen sakin kal.',
  'Geçmişte kalan bir üzüntüyü artık bırak, önün açık.',
  'Biri sana bir söz verecek, tutup tutmayacağını zaman gösterecek.',
  'İçindeki o küçük korkuyu at, fincanın cesur ol diyor.',
];

const KAPANIS = [
  'Dileğin kabul olsun {ad}, fincanın çok güzeldi {hitap}.',
  'Benden bu kadar {ad}, gerisini kader yazsın, hayırlısı olsun.',
  'Fincanın aydınlık {hitap}, gönlün ferah olsun {ad}.',
  'Bak {ad}, bir dilek tutmuştun ya, o dilek yolda, yakında gelecek.',
  'Kısmetin açık olsun {ad}, nazar değmesin sana {hitap}.',
  'Benden söylemesi {ad}, fincan bunu söylüyor, inanmak sana kalmış.',
  'Haydi {ad}, fincanını kaldır, telveni sakla, şansını getirsin.',
  'Yolun açık, bahtın açık olsun {ad}, gene gel {hitap}.',
  'Sevgiyle kal {ad}, fincanında gördüklerim hep gülen yüzler.',
  'Kader senden yana {ad}, gülümse, gerisi kendiliğinden gelir.',
];

// ---------------------------------------------------------------- cinsiyet tahmini (isimden)
const KADIN = `ayşe fatma zeynep elif emine hatice merve büşra esra kübra zehra şeyma rabia sümeyye özge özlem
 gizem derya deniz ceren ceyda damla dilek duygu ebru ece eda ela elçin esin esma feyza gamze gül gülsüm gülşen
 hande hilal irem ipek kader kevser leyla lale melek melike meltem merve meryem nazlı nur nuray nurcan nihal pınar
 rukiye sanem seda sema selin selma serap sevgi sevda sibel simge songül sultan şule tuba tuğba yasemin yağmur
 yeliz zerrin zuhal aylin aynur asya azra beren berfin beyza burcu buse cansu canan dilara didem esengül figen
 funda hacer hale havva hülya ilknur iclal kezban mine müge nalan nermin neslihan nesrin oya perihan reyhan saadet
 seher serpil sevim şerife şükran tülay ümran ümmü yıldız zübeyde betül bahar aleyna eylül ecrin defne nehir
 elanur zümra miray mira lina ayla aysel aysun arzu aslı ayten birsen cemile dudu emel feride fadime gönül güler
 güzide habibe hanife hayriye kadriye kamile kıymet makbule meral muazzez münevver naciye nazmiye necla nevin
 nilüfer nurten safiye saliha semra sevil süheyla şenay türkan ülkü ümit yeter zahide zekiye hazal nisa ezgi gözde
 tuana ilayda melisa rümeysa zeliha cennet esmanur şevval hira sude ada ela`.split(/\s+/);
const ERKEK = `mehmet mustafa ahmet ali hüseyin hasan ibrahim ismail osman yusuf murat ömer ramazan halil süleyman
 abdullah mahmut recep salih fatih kadir emre hakan kemal orhan yasin yunus metin serkan burak onur volkan tolga
 tuncay uğur ümit yılmaz zafer cem can cengiz cihan deniz doğan engin erdem erhan erkan ersin ertuğrul eyüp ferhat
 furkan gökhan güven hamza harun hayati ilker irfan kaan kenan koray levent mert mesut muhammed musa necati nihat
 oğuz okan özgür rıza sadık selim sinan şahin tarık taner tayfun turgut ufuk umut vedat veli yakup yavuz yiğit
 adem alper arda aras ayhan baran barış batuhan berk berkay bülent burhan caner cemal cevdet çağlar davut emir
 emirhan enes eren ertan faruk fikret gürkan hakkı halit hikmet hilmi ilhan kamil kerem kubilay mehmetcan melih
 nuri nusret oktay ozan rahmi recai rüştü sami sedat semih serdar sezgin şükrü tamer tuna turan yalçın yasir yener
 zeki ziya alperen aybars bora çınar doruk efe ege kuzey poyraz miraç eymen ayaz talha taha yiğitcan berat hüsnü
 cuma bayram bekir kazım lütfi memduh nazım necmi rasim remzi sabri seyfi tahsin tevfik yaşar yücel ercan erol
 ilyas idris abdurrahman abdulkadir enver ekrem esat fevzi`.split(/\s+/);
const kadinSet = new Set(KADIN.filter(Boolean));
const erkekSet = new Set(ERKEK.filter(Boolean));

const TR_KUCUK = (s) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();

// Takma addan okunabilir bir ad çıkar: emojileri/simgeleri at, ilk kelimeyi al
export function adTemizle(takmaAd, kullaniciAdi) {
  const temiz = (s) => String(s || '').normalize('NFC')
    .replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  let ad = temiz(takmaAd).split(' ')[0] || '';
  if (ad.length < 2) ad = temiz(String(kullaniciAdi || '').replace(/[._\d]+/g, ' ')).split(' ')[0] || '';
  if (ad.length < 2) return '';
  ad = ad.slice(0, 14);
  return ad.charAt(0).toLocaleUpperCase('tr') + TR_KUCUK(ad.slice(1));
}

export function cinsiyetTahmin(ad, takmaAd = '') {
  const a = TR_KUCUK(ad || '');
  if (kadinSet.has(a)) return 'k';
  if (erkekSet.has(a)) return 'e';
  // takma adın içinde geçen bir isim var mı
  const kelimeler = TR_KUCUK(String(takmaAd)).replace(/[^\p{L}]+/gu, ' ').split(' ');
  for (const k of kelimeler) { if (kadinSet.has(k)) return 'k'; if (erkekSet.has(k)) return 'e'; }
  if (/(kız|girl|queen|prenses|hanım|bayan|lady)/i.test(takmaAd)) return 'k';
  if (/(bey|boy|king|kral|adam|reis|abi)/i.test(takmaAd)) return 'e';
  return 'n';
}

// Son kullanılan cümleleri hatırla ki art arda aynısı gelmesin
const sonKullanilan = new Map();
function sec(liste, anahtar) {
  const son = sonKullanilan.get(anahtar) || [];
  const uygun = liste.map((_, i) => i).filter((i) => !son.includes(i));
  const i = uygun[Math.floor(Math.random() * uygun.length)];
  son.push(i); if (son.length > Math.floor(liste.length / 2)) son.shift();
  sonKullanilan.set(anahtar, son);
  return liste[i];
}

// ---------------------------------------------------------------- fal türleri
// Hangi hediye hangi falı açar: gönderilen tek hediyenin coin değerine göre (en büyük hediyesi sayılır).
// Sırayı değiştirmek / eşikleri ayarlamak için sadece burayı düzenle.
export const FAL_TURLERI = [
  { id: 'genel', ad: 'Genel Fal', simge: '🔮', minCoin: 1, hediye: 'Gül', hediyeSimge: '🌹' },
  { id: 'ask', ad: 'Aşk Falı', simge: '💘', minCoin: 5, hediye: 'Parmak Kalp', hediyeSimge: '🫰' },
  { id: 'saglik', ad: 'Sağlık Falı', simge: '🌿', minCoin: 10, hediye: '10+ coin', hediyeSimge: '💐' },
  { id: 'para', ad: 'Para Falı', simge: '💰', minCoin: 30, hediye: '30+ coin', hediyeSimge: '🍩' },
];
export function turBul(id) { return FAL_TURLERI.find((t) => t.id === id) || FAL_TURLERI[0]; }
export function hediyedenTur(coin) {
  let t = FAL_TURLERI[0];
  for (const x of FAL_TURLERI) if (coin >= x.minCoin && x.minCoin >= t.minCoin) t = x;
  return t;
}

const TUR_GIRIS = {
  genel: ['Bugün senin genel falına bakıyorum, her şeyi bir bir anlatacağım.', 'Hayatının her köşesine bakacağız bugün, genel falın açılıyor.'],
  ask: ['Bugün senin aşk falına bakıyorum, bakalım kalbin neler diyor.', 'Gönül işlerine bakacağız bugün, aşk falın açılıyor.'],
  para: ['Bugün senin para ve kısmet falına bakıyorum, kesen dolacak mı görelim.', 'İşine, kazancına bakacağız bugün, para falın açılıyor.'],
  saglik: ['Bugün senin sağlık falına bakıyorum, bedenin, ruhun neler diyor görelim.', 'Sağlığına, huzuruna bakacağız bugün, sağlık falın açılıyor.'],
};

const ASK_EK = [
  'Aşk tarafına bakıyorum, fincanında iki kuş yan yana uçuyor.',
  'Kalbinin kapısı kapalı sanıyorsun ama anahtarı birinin elinde.',
  'Bir sohbet uzayıp gidecek, o sohbetin sonunda gönlün kıpır kıpır olacak.',
  'Gözleri seni arayan biri var, bir kalabalıkta göz göze geleceksiniz.',
  'Kırgınlıklar bitiyor, gönül işlerinde barış ve tatlılık görünüyor.',
  'Bir hediye alacaksın, küçük ama anlamı büyük, sevgiden geliyor.',
  'Kader seni birine doğru yürütüyor, üç vakte kadar bir tanışma var.',
  'Fincanının kenarında bir yüzük gölgesi var, ciddi bir adım yakın.',
  'Seni gerçekten seven, sözünü tutan biri var, onu kaçırma.',
  'Aşkta acele etme, olgun meyve kendiliğinden düşer derler.',
  'Gece yattığında aklına gelen o kişi, o da tam o saatte seni düşünüyor.',
  'Telvede bir kalp, yanında küçük bir ok, birinin oku sana değmiş.',
];

const PARA_EK = [
  'Kesene bakıyorum, telvenin içinde tıpkı bir para kesesi şekli var.',
  'Bir alışveriş ya da bir satış var, kârlı çıkacaksın.',
  'Biriktirdiğin parayla bir hayalini gerçekleştireceksin.',
  'Kapına bir iş teklifi geliyor, kazancı da gönlünü hoş edecek.',
  'Bir kira, bir ev, bir arsa meselesi var, sonu hayırlı bağlanıyor.',
  'Elinden çıkan para bereketiyle geri dönecek, eli açık olanın kesesi boş kalmaz.',
  'Büyük bir harcama düşünüyorsan acele etme, ama fincan genel olarak bolluk diyor.',
  'Birinden alacağın var, o para kısa sürede eline geçecek.',
  'Kendi işini kurma hayalin varsa fincanında yeşil ışık yanıyor.',
  'Sıkıntılı günler geride kalıyor, cüzdanın nefes alıyor.',
  'Bir terfi, bir zam kokusu var, emeklerin görülüyor.',
  'Para senin elinde durmuyor diyorlar ya, bu sefer duracak, birikim görünüyor.',
];

const SAGLIK = [
  'Sağlık tarafına bakıyorum, telve dibe güzel çökmüş, bu iyiye işaret.',
  'Son zamanlarda biraz yorgun düşmüşsün, ama bu yorgunluk geçici, toparlanıyorsun.',
  'Uykuna dikkat et, geceleri geç yatıyorsun galiba, biraz erken yat, yüzün gülsün.',
  'Bol su iç, biraz da yürü, fincan diyor ki temiz havaya çık.',
  'İçinde biriken stres omzuna oturmuş, dertlerini biraz bırak, hafifleyeceksin.',
  'Fincanında kökleri sağlam bir ağaç var, bedenin güçlü, direncin yüksek.',
  'Ufak bir baş ağrısı, bir halsizlik görünüyor, ama çabucak geçiyor.',
  'Kendine vakit ayırman lazım, hep başkalarını düşünüyorsun, biraz da kendini düşün.',
  'Mideni yorma, sofrada biraz daha hafif ye, gerisi kendiliğinden düzelir.',
  'Bir yakınının sağlığı için kaygılanıyorsun, içini ferah tut, iyiye gidiyor.',
  'Enerjin yükseliyor, önümüzdeki günlerde kendini çok daha zinde hissedeceksin.',
  'Gönlün ferah oldukça bedenin de şifa bulur, üzülme, kendini sık.',
  'Kontrollerini aksatma ama korkacak bir şey görmüyorum, fincanın aydınlık.',
  'Sabahları bir bardak ılık su, biraz da güneş, fincan sana bunu söylüyor.',
  'Uzun zamandır ertelediğin bir dinlenme var, kısa bir tatil sana ilaç gibi gelecek.',
];

// Bir fal üret: { cumleler: [...], simge, cinsiyet, tur }
export function falUret(ad, cinsiyet, turId = 'genel') {
  const c = cinsiyet === 'k' || cinsiyet === 'e' ? cinsiyet : 'n';
  const tur = turBul(turId).id;
  const adGercek = ad || HITAP[c][0];
  const doldur = (s) => s.replace(/\{ad\}/g, adGercek).replace(/\{hitap\}/g, sec(HITAP[c], 'hitap' + c));
  const [sekil, simge] = sec(SEKIL, 'sekil');
  const acilis = doldur(sec(ACILIS, 'acilis')) + ' ' + sec(TUR_GIRIS[tur], 'giris' + tur);
  const kapanis = doldur(sec(KAPANIS, 'kapanis'));
  let orta;
  if (tur === 'ask') orta = [sec(ASK[c], 'ask' + c), sec(ASK_EK, 'askek'), sec(ASK[c], 'ask' + c), sec(ASK_EK, 'askek')];
  else if (tur === 'para') orta = [sec(PARA, 'para'), sec(PARA_EK, 'paraek'), sec(PARA, 'para'), sec(PARA_EK, 'paraek')];
  else if (tur === 'saglik') orta = [sec(SAGLIK, 'saglik'), sec(SAGLIK, 'saglik'), sec(SAGLIK, 'saglik'), sec(SAGLIK, 'saglik')];
  else orta = [sec(ASK[c], 'ask' + c), sec(PARA, 'para'), sec(YOL, 'yol'), sec(NAZAR, 'nazar')];
  return { cumleler: [acilis, sekil, ...orta, kapanis], simge, cinsiyet: c, tur };
}

// Bekleme sırasında falcının ara sıra söylediği kısa sözler
export const BEKLEME_SOZLERI = [
  'Hediye gönderenin falına bakıyorum, kim gelecek bakalım?',
  'Fincanlar hazır, kahveler köpüklü, sıradaki kim?',
  'En çok hediye gönderen ilk sırada, haydi bakalım.',
  'Bir dilek tut, bir hediye gönder, falına bakayım.',
  'Kristal kürem parlıyor, birinin kısmeti açılacak.',
  'Gel otur karşıma, fincanını kapat, ben de bakayım.',
];
