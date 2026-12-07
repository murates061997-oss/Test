<?php
// Oyun API'si: POST api.php  {"islem":"yeni"|"sec"|"kilitle"|..., "i":0}
session_name('milyoner');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'samesite' => 'Lax']);
session_start();
require __DIR__ . '/inc/oyun.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$g = json_decode(file_get_contents('php://input') ?: '[]', true) ?: [];
$ne = preg_replace('/[^a-z0-9]/', '', strtolower((string)($g['islem'] ?? $_GET['islem'] ?? 'durum')));
try {
    echo json_encode(islem($ne, $g), JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['hata' => 'Sunucu hatası'], JSON_UNESCAPED_UNICODE);
}
