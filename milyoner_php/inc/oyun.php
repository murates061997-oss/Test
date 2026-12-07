<?php
// Bilgi Milyoneri — oyun kuralları ve seslendirme metinleri (sunucu tarafı)
// Oyunun durumu PHP oturumunda (session) tutulur: sayfa yenilense de oyun kaldığı yerden devam eder,
// doğru cevap da sayfanın kaynağında görünmez.

const ODULLER = [500, 1000, 2000, 3000, 5000, 7500, 15000, 30000, 60000, 125000, 250000, 400000, 600000, 800000, 1000000];
const BARAJ = [4, 9]; // 5. ve 10. soru
const HARF = ['A', 'B', 'C', 'D'];
const SIRA = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu', 'Onuncu', 'On birinci', 'On ikinci', 'On üçüncü', 'On dördüncü', 'On beşinci'];

function sorular(): array {
    static $s = null;
    if ($s === null) $s = json_decode(file_get_contents(__DIR__ . '/../data/sorular.json'), true);
    return $s;
}
function sesListesi(): array {
    static $l = null;
    if ($l === null) {
        $f = __DIR__ . '/../ses/liste.json';
        $l = is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : [];
    }
    return $l;
}
function tl(int $n): string { return number_format($n, 0, ',', '.') . ' ₺'; }
function tlSoz(int $n): string { return $n === 1000000 ? 'bir milyon lira' : number_format($n, 0, ',', '.') . ' lira'; }
function okunus(string $m): string {
    $m = preg_replace('/\bHz\./u', 'Hazreti', $m);
    return trim(str_replace(['₺', '"'], ['lira', ''], $m));
}
function nokta(string $m): string { $m = trim($m); return preg_match('/[.?!…]$/u', $m) ? $m : $m . '.'; }

// Okunacak parçalar -> [{url, metin}] (ses/ klasöründe hazır mp3 yoksa tarayıcı sesi okur)
function oku(array $parcalar): array {
    $l = sesListesi(); $r = [];
    foreach ($parcalar as $p) {
        $t = okunus($p);
        if ($t === '') continue;
        $r[] = ['url' => isset($l[$t]) ? 'ses/' . $l[$t] : null, 'metin' => $t];
    }
    return $r;
}
function M_soru(int $sev, string $soru, array $siklar): array {
    $p = [SIRA[$sev] . ' soru, ' . tlSoz(ODULLER[$sev]) . ' değerinde.', $soru];
    foreach ($siklar as $i => $s) { $p[] = HARF[$i] . ':'; $p[] = nokta($s); }
    return $p;
}
function M_sec(int $i): array { return [HARF[$i] . ' diyorsunuz. Son kararınız mı?']; }
function M_dogru(int $sev): array {
    return [in_array($sev, BARAJ)
        ? 'Doğru cevap! Tebrikler, barajı geçtiniz. ' . tlSoz(ODULLER[$sev]) . ' artık garanti.'
        : 'Doğru cevap! Tebrikler, ' . tlSoz(ODULLER[$sev]) . ' kazandınız.'];
}

// ------------------------------------------------------------------ oyun durumu
function &oyun(): array {
    if (!isset($_SESSION['oyun'])) $_SESSION['oyun'] = ['hal' => 'giris'];
    return $_SESSION['oyun'];
}
function zorluk(int $sev): int { return $sev < 5 ? 1 : ($sev < 10 ? 2 : 3); }
function soruCek(int $z, array $haric): int {
    $S = sorular();
    $kul = $_SESSION['kullanilan'] ?? [];
    $aday = [];
    foreach ($S as $i => $q) if ($q['z'] === $z && !in_array($i, $kul) && !in_array($i, $haric)) $aday[] = $i;
    if (!$aday) { // bu zorlukta soru kalmadı: o zorluğu sıfırla
        $kul = array_values(array_filter($kul, fn($i) => $S[$i]['z'] !== $z));
        foreach ($S as $i => $q) if ($q['z'] === $z && !in_array($i, $haric)) $aday[] = $i;
    }
    $i = $aday[random_int(0, count($aday) - 1)];
    $kul[] = $i; $_SESSION['kullanilan'] = $kul;
    return $i;
}
function soruBaslat(array &$o): array {
    $no = soruCek(zorluk($o['seviye']), $o['buOyun']);
    $o['buOyun'][] = $no;
    $sira = [0, 1, 2, 3]; shuffle($sira);
    $q = sorular()[$no];
    $o['no'] = $no;
    $o['siklar'] = array_map(fn($k) => $q['c'][$k], $sira);
    $o['dogru'] = array_search(0, $sira);
    $o['secim'] = -1; $o['silinen'] = []; $o['elenen'] = []; $o['cift'] = false;
    $o['hal'] = 'soru'; $o['sonuc'] = null;
    return oku(M_soru($o['seviye'], $q['s'], $o['siklar']));
}
function baraj(int $sev): int { $k = 0; foreach (BARAJ as $b) if ($b < $sev) $k = ODULLER[$b]; return $k; }

// İstemciye gönderilen durum (doğru cevap yalnızca açıklandıktan sonra gider)
function genelDurum(array $o): array {
    $d = ['hal' => $o['hal'], 'oduller' => ODULLER, 'baraj' => BARAJ];
    if ($o['hal'] === 'giris') return $d;
    $d += [
        'seviye' => $o['seviye'], 'odul' => tl(ODULLER[$o['seviye']]),
        'soru' => sorular()[$o['no']]['s'], 'siklar' => $o['siklar'],
        'secim' => $o['secim'], 'silinen' => $o['silinen'], 'elenen' => $o['elenen'],
        'joker' => $o['joker'], 'cift' => $o['cift'], 'sonuc' => $o['sonuc'],
        'cekilebilir' => $o['seviye'] > 0, 'kazanc' => tl(baraj($o['seviye'])),
    ];
    if (in_array($o['hal'], ['dogru', 'bitti'])) $d['dogru'] = $o['dogru'];
    return $d;
}

function islem(string $ne, array $g): array {
    $o = &oyun();
    $oku = []; $efekt = null;
    $acik = ($o['hal'] ?? '') === 'soru';
    switch ($ne) {
        case 'yeni':
            $o = ['hal' => 'soru', 'seviye' => 0, 'buOyun' => [], 'joker' => ['j50' => false, 'jcift' => false, 'jdegis' => false]];
            $oku = soruBaslat($o);
            break;
        case 'tekrar':
            if ($acik) $oku = $o['secim'] >= 0 ? oku(M_sec($o['secim'])) : oku(M_soru($o['seviye'], sorular()[$o['no']]['s'], $o['siklar']));
            break;
        case 'sec':
            $i = (int)($g['i'] ?? -1);
            if ($acik && $i >= 0 && $i < 4 && !in_array($i, $o['silinen']) && !in_array($i, $o['elenen'])) {
                $o['secim'] = $i; $oku = oku(M_sec($i)); $efekt = 'sec';
            }
            break;
        case 'vazgec':
            if ($acik) $o['secim'] = -1;
            break;
        case 'kilitle':
            if (!$acik || $o['secim'] < 0) break;
            if ($o['secim'] === $o['dogru']) {
                if ($o['seviye'] === count(ODULLER) - 1) {
                    $o['hal'] = 'bitti'; $efekt = 'zafer';
                    $o['sonuc'] = ['baslik' => '🏆 BİR MİLYON! 🏆', 'metin' => 'Tüm soruları doğru bildiniz!', 'tutar' => tl(1000000)];
                    $oku = oku(['İnanılmaz! On beş sorunun hepsini doğru bildiniz ve bir milyon lirayı kazandınız! Yorumlarda yardım eden herkese teşekkürler!']);
                } else {
                    $o['hal'] = 'dogru'; $efekt = in_array($o['seviye'], BARAJ) ? 'baraj' : 'dogru';
                    $oku = oku(M_dogru($o['seviye']));
                }
            } elseif ($o['cift']) {
                $o['elenen'][] = $o['secim']; $o['secim'] = -1; $o['cift'] = false; $efekt = 'ciftYanlis';
                $oku = oku(['Bu cevap yanlış. Ama çift cevap hakkınız var, bir şık daha seçebilirsiniz.']);
            } else {
                $o['hal'] = 'bitti'; $efekt = 'yanlis';
                $d = $o['dogru'];
                $o['sonuc'] = ['baslik' => 'YARIŞMA BİTTİ', 'metin' => 'Doğru cevap: ' . HARF[$d] . ') ' . $o['siklar'][$d], 'tutar' => tl(baraj($o['seviye']))];
                $oku = oku(['Maalesef yanlış. Doğru cevap ' . HARF[$d] . ' şıkkı:', nokta($o['siklar'][$d])]);
            }
            break;
        case 'sonraki':
            if ($o['hal'] === 'dogru') { $o['seviye']++; $oku = soruBaslat($o); }
            break;
        case 'cekil':
            if (!$acik || $o['seviye'] === 0) break;
            $k = ODULLER[$o['seviye'] - 1]; $d = $o['dogru'];
            $o['hal'] = 'bitti'; $o['secim'] = -1; $efekt = 'cekil';
            $o['sonuc'] = ['baslik' => 'ÇEKİLDİNİZ', 'metin' => 'Doğru cevap: ' . HARF[$d] . ') ' . $o['siklar'][$d], 'tutar' => tl($k)];
            $oku = oku(['Yarışmadan çekildiniz. Bu arada doğru cevap ' . HARF[$d] . ' şıkkıydı.', tlSoz($k) . ' kazandınız, tebrikler.']);
            break;
        case 'j50':
            if (!$acik || $o['joker']['j50']) break;
            $o['joker']['j50'] = true; $efekt = 'joker';
            $y = array_values(array_filter([0, 1, 2, 3], fn($i) => $i !== $o['dogru'] && !in_array($i, $o['elenen'])));
            shuffle($y); $o['silinen'] = array_slice($y, 0, 2);
            if (in_array($o['secim'], $o['silinen'])) $o['secim'] = -1;
            $kalan = array_values(array_filter([0, 1, 2, 3], fn($i) => !in_array($i, $o['silinen'])));
            $oku = oku(['Yarı yarıya jokeri. İki yanlış şık silindi.', 'Geriye ' . HARF[$kalan[0]] . ' ve ' . HARF[$kalan[1]] . ' kaldı.']);
            break;
        case 'jcift':
            if (!$acik || $o['joker']['jcift']) break;
            $o['joker']['jcift'] = true; $o['cift'] = true; $efekt = 'joker';
            $oku = oku(['Çift cevap jokeri. İlk cevabınız yanlış olursa bir hakkınız daha olacak.']);
            break;
        case 'jdegis':
            if (!$acik || $o['joker']['jdegis']) break;
            $o['joker']['jdegis'] = true; $efekt = 'joker';
            $oku = soruBaslat($o);
            break;
        case 'durum':
        default:
            break;
    }
    return ['durum' => genelDurum($o), 'oku' => $oku, 'efekt' => $efekt];
}
