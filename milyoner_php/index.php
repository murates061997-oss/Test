<?php
session_name('milyoner');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'samesite' => 'Lax']);
session_start();
require __DIR__ . '/inc/oyun.php';
$devam = (oyun()['hal'] ?? 'giris') !== 'giris';
$v = '4'; // önbellek sürümü
?><!doctype html>
<html lang="tr" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#060b3a">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="assets/ikon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Milyoner">
<title>Bilgi Milyoneri — Dini Bilgiler Yarışması</title>
<link rel="stylesheet" href="assets/bootstrap.min.css">
<link rel="stylesheet" href="assets/stil.css?v=<?= $v ?>">
</head>
<body>
<main id="uygulama" class="container-fluid d-flex flex-column px-3">

  <!-- üst bilgi -->
  <header class="d-flex align-items-center justify-content-between pt-2">
    <div class="logo">
      <div class="logo-ust">💰 BİLGİ MİLYONERİ</div>
      <div class="logo-alt">DİNİ BİLGİLER YARIŞMASI</div>
    </div>
    <div class="d-flex gap-2">
      <button id="bTamEkran" class="btn btn-sm btn-outline-warning rounded-pill" title="Tam ekran">⛶</button>
      <button id="bMuzik" class="btn btn-sm btn-outline-warning rounded-pill" title="Müzik">🎵</button>
      <button class="btn btn-sm btn-outline-warning rounded-pill" data-bs-toggle="modal" data-bs-target="#mMerdiven" title="Ödül merdiveni">🏆</button>
    </div>
  </header>

  <!-- ilerleme -->
  <section class="d-flex align-items-center justify-content-between mt-2 gap-2">
    <span id="soruNo" class="badge rounded-pill text-bg-primary fs-6">1. Soru</span>
    <span id="odul" class="odul flex-grow-1 text-center">500 ₺</span>
    <span id="garanti" class="small text-secondary text-end">Garanti: 0 ₺</span>
  </section>
  <div class="merdiven-serit mt-2" id="serit"></div>

  <!-- soru -->
  <section class="soru-kutu mt-3 d-flex align-items-center justify-content-center text-center">
    <p id="soru" class="m-0">Hazır mısınız?</p>
  </section>

  <!-- şıklar -->
  <section id="siklar" class="d-grid gap-2 mt-3"></section>

  <!-- bilgi bandı -->
  <div id="bant" class="bant text-center mt-2"></div>

  <!-- jokerler -->
  <section class="d-flex gap-2 mt-2 justify-content-center">
    <button id="j50" class="btn joker" data-joker="j50">%50</button>
    <button id="jcift" class="btn joker" data-joker="jcift">x2 <small>Çift</small></button>
    <button id="jdegis" class="btn joker" data-joker="jdegis">↻ <small>Değiştir</small></button>
  </section>

  <!-- yorum çağrısı -->
  <section class="cagri mt-2 text-center">
    💬 Cevabını yorumlara yaz: <b>A</b> <b>B</b> <b>C</b> <b>D</b>
    <div id="oyToplam" class="small text-secondary"></div>
  </section>

  <!-- kontrol -->
  <section id="kontrol" class="d-flex gap-2 mt-auto pt-2 pb-3">
    <button id="bTekrar" class="btn btn-outline-light flex-fill">🔊 Tekrar</button>
    <button id="bCekil" class="btn btn-outline-warning flex-fill">🏳 Çekil</button>
    <button id="bVazgec" class="btn btn-outline-light flex-fill d-none">✖ Vazgeç</button>
    <button id="bKilitle" class="btn btn-warning fw-bold flex-fill d-none">🔒 KİLİTLE</button>
    <button id="bSonraki" class="btn btn-success fw-bold flex-fill d-none">SONRAKİ SORU ➜</button>
  </section>
</main>

<!-- giriş -->
<div id="giris" class="perde d-flex align-items-center justify-content-center p-3">
  <div class="card giris-kart text-center p-4">
    <div class="display-4">💰</div>
    <h1 class="h3 fw-bold text-warning">BİLGİ MİLYONERİ</h1>
    <p class="text-secondary mb-3">Dini Bilgiler Yarışması</p>
    <ul class="text-start small mb-4">
      <li>15 soru, 1.000.000 ₺ büyük ödül. 5. ve 10. sorular baraj.</li>
      <li>Süre sınırı yok. Sorular yapay zekâ sesiyle okunur.</li>
      <li>İzleyiciler yorumlara <b>A, B, C, D</b> yazar, cevabı sunucu seçer.</li>
      <li>3 joker: %50, Çift Cevap, Soru Değiştir.</li>
    </ul>
    <?php if ($devam): ?>
      <button id="bDevam" class="btn btn-warning btn-lg fw-bold w-100 mb-2">▶ DEVAM ET</button>
      <button id="bBasla" class="btn btn-outline-light w-100">Yeni Yarışma</button>
    <?php else: ?>
      <button id="bBasla" class="btn btn-warning btn-lg fw-bold w-100">▶ BAŞLA</button>
    <?php endif; ?>
  </div>
</div>

<!-- tam ekran yardımı (iPhone) -->
<div class="modal fade" id="mTamEkran" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header py-2"><h2 class="modal-title h6">📱 Tam ekran nasıl yapılır?</h2><button class="btn-close" data-bs-dismiss="modal"></button></div>
      <div class="modal-body">
        <p class="small text-secondary">iPhone Safari sayfaları doğrudan tam ekran yapamaz. Oyunu bir kere ana ekrana eklersen uygulama gibi, adres çubuğu olmadan tam ekran açılır:</p>
        <ol class="mb-2">
          <li>Safari'de alttaki <b>Paylaş</b> düğmesine (kare ve yukarı ok ⬆️) dokun.</li>
          <li>Listeyi aşağı kaydır, <b>Ana Ekrana Ekle</b>'yi seç, sonra <b>Ekle</b>'ye dokun.</li>
          <li>Ana ekrandaki <b>💰 Milyoner</b> simgesinden aç.</li>
        </ol>
        <p class="small text-secondary m-0">Android'de ⛶ düğmesi doğrudan tam ekran yapar. İstersen Chrome menüsünden (⋮) <b>Ana ekrana ekle</b> de diyebilirsin.</p>
      </div>
    </div>
  </div>
</div>

<!-- ödül merdiveni -->
<div class="modal fade" id="mMerdiven" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-sm">
    <div class="modal-content">
      <div class="modal-header py-2"><h2 class="modal-title h6">🏆 Ödül Merdiveni</h2><button class="btn-close" data-bs-dismiss="modal"></button></div>
      <div class="modal-body p-2"><ol id="merdiven" class="list-unstyled m-0"></ol></div>
    </div>
  </div>
</div>

<!-- çekilme onayı -->
<div class="modal fade" id="mCekil" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content text-center">
      <div class="modal-body p-4">
        <h2 class="h5">Yarışmadan çekilmek istiyor musunuz?</h2>
        <p id="cekilMetin" class="text-warning fs-5 fw-bold my-3"></p>
        <div class="d-flex gap-2"><button class="btn btn-outline-light flex-fill" data-bs-dismiss="modal">Hayır</button>
        <button id="bCekilEvet" class="btn btn-warning flex-fill fw-bold">Evet, çekil</button></div>
      </div>
    </div>
  </div>
</div>

<!-- sonuç -->
<div class="modal fade" id="mSonuc" tabindex="-1" data-bs-backdrop="static">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content text-center sonuc-kart">
      <div class="modal-body p-4">
        <h2 id="sonucBaslik" class="h3 fw-bold text-warning"></h2>
        <p id="sonucMetin" class="mb-1"></p>
        <p class="text-secondary small mb-1">Kazandığınız ödül</p>
        <div id="sonucTutar" class="display-6 fw-bold text-warning mb-3"></div>
        <button id="bYeniden" class="btn btn-warning btn-lg fw-bold w-100">↻ YENİ YARIŞMA</button>
      </div>
    </div>
  </div>
</div>

<canvas id="konfeti"></canvas>
<script src="assets/bootstrap.bundle.min.js"></script>
<script src="assets/oyun.js?v=<?= $v ?>"></script>
</body>
</html>
