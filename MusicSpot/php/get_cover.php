<?php
require_once('../getID3-master/getid3/getid3.php');

// 1. Получаем ID трека из ссылки, передаваемой из player-core.js (например, get_cover.php?id=5)
$trackId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($trackId <= 0) {
    exit;
}

// 2. Ищем путь к этому файлу в нашей базе SQLite
$dbFile = __DIR__ . '/media_library.sqlite';
$db = new PDO("sqlite:" . $dbFile);

$stmt = $db->prepare("SELECT file_path FROM tracks WHERE id = :id");
$stmt->execute([':id' => $trackId]);
$track = $stmt->fetch(PDO::FETCH_ASSOC);

// 3. Если трек найден на диске — читаем его обложку через getID3
if ($track && file_exists($track['file_path'])) {
    $getID3 = new getID3;
    $fileInfo = $getID3->analyze($track['file_path']);
    getid3_lib::CopyTagsToComments($fileInfo);

    // Ищем картинку либо в comments, либо напрямую в тегах ID3v2 (APIC)
$picture = $fileInfo['comments']['picture'][0] 
        ?? $fileInfo['id3v2']['APIC'][0] 
        ?? null;

if (!empty($picture['data'])) {
    $mime = $picture['image_mime'] ?? $picture['mime'] ?? 'image/jpeg';
    header("Content-Type: " . $mime);
    echo $picture['data'];
    exit;
}
}

// 4. Если обложки в файле нет — перенаправляем на стандартную заглушку
// (укажи свой путь к картинке по умолчанию, если она есть)
header("Location: ../img/default-cover.png");
exit;
