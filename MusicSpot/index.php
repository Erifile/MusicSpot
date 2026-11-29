<?php
session_start(); 
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MusicSpot</title>
    <link rel="stylesheet" href="css/indexStyle.css">
    <link rel="stylesheet" href="css/colors.css">
    <link rel="stylesheet" href="css/catalog.css">
    <link rel="stylesheet" href="css/settings.css">
    
    <!-- Подключаем скрипты. Обратите внимание на spa.js в конце -->
    <script src="js/player-core.js" defer></script>
    <script src="js/catalog.js" defer></script>
    <script src="js/search_tracks.js" defer></script>
    <script src="js/theme-switcher.js" defer></script>
    <script src="js/visualizer.js" defer></script>
    <script src="js/panels.js" defer></script>
    <script src="js/lyrics.js" defer></script>
    <script src="js/spa.js" defer></script>
    
</head>
<body>

        <div class="player-controls">
            <div class="now-playing" id="current-title">. . .</div>
            <!-- crossorigin нужен, чтобы визуализатор имел право читать частоты трека -->
            <audio id="audio-player" controls crossorigin="anonymous"></audio>
        </div>

    <!-- СТРАНИЦА 1: ГЛАВНАЯ -->
    <div id="main-page" class="spa-page">
        <header>
            <div class="links">
                <button id="settingsBtn">🡪 Настройки</button>
                <button id="catalogBtn">🡪 Каталог</button>
            </div>

             <!-- Кнопки переключения панелей поверх визуализатора -->
            <button class="panel-toggle-btn" data-panel="info-panel">ℹ️ О треке</button>
            <button class="panel-toggle-btn" data-panel="lyrics-panel">📝 Текст</button>

            <div class="search-wrapper">
                <input type="text" id="search-input" class="search-box" placeholder="Поиск треков...">
                <div id="tracks-list" class="dropdown-list"></div>
            </div>
        </header>

        <div class="player-container">
            <!-- Блок визуализатора (94vh) -->
            <div class="visualizer-container">
                <video id="bg-video" autoplay loop muted></video>
                <img id="bg-image" src="" alt="">
                <canvas id="visualizer" width="1920" height="700" style="background: #fc000000">   
                </canvas>

            <!-- ПАНЕЛЬ 1: Обложка и данные трека -->
            <div id="info-panel" class="overlay-panel">
                <div class="track-info-content">
                    <div class="cover-wrapper">
                        <img id="trackCover" src="" alt="Обложка трека">
                    </div>

                    <div class="vertical-divider"></div>

                    <div class="track-details">
                        <div class="track-info-row">
                            <span class="info-label">Название трека</span>
                            <h2 id="trackTitle" class="info-value title-highlight">Выберите трек</h2>
                        </div>
                        <div class="track-info-row">
                            <span class="info-label">Исполнитель</span>
                            <p id="trackArtist" class="info-value">—</p>
                        </div>
                        <div class="track-info-row">
                            <span class="info-label">Альбом</span>
                            <p id="trackAlbum" class="info-value">—</p>
                        </div>
                        <div class="track-info-row">
                            <span class="info-label">Жанр</span>
                            <p id="trackGenre" class="info-value genre-highlight">—</p>
                        </div>
                    </div>
                </div>
            </div>

                <!-- ПАНЕЛЬ 2: Текст песни -->
                <div id="lyrics-panel" class="overlay-panel">
                    <div class="lyrics-content">
                        <h3 id="lyricsTitle">Текст песни</h3>
                        <div id="trackLyrics" class="lyrics-text">Текст для этого трека не найден...</div>
                    </div>
                </div>
            </div>
        </div>

            
    </div>

    <!-- СТРАНИЦА 2: КАТАЛОГ -->
    <div id="catalog-page" class="spa-page" style="display: none;">
        <header>
            <button id="toMainFromCatalogBtn" class="nav-link">🡨 Главная</button>
            <div class="logo"><h1>Каталог</h1></div>
            
        </header>

        <!-- Здесь плеер УДАЛЕН. Скрипт каталога (catalog.js) теперь должен просто  -->
        <!-- отправлять треки в глобальный плеер 'audio-player', который закреплен сверху -->
        <div id="catalog-list">Загрузка всей медиатеки...</div>
    </div>
    
    <!-- СТРАНИЦА 3: Настройки -->
    <div id="settings-page" class="spa-page" style="display: none;">
        <div class="errors"></div>
        <header>
            <button id="toMainFromSettings">🡨 Главная</button>
            <div class="logo"><h1>Настройки</h1></div>
        </header>

        <main>
            <button id="sync-btn">Синхронизировать медиатеку</button>
            <div id="status-output"></div>

            <script>
                // Скрипт синхронизации оставляем без изменений
                const syncBtn = document.getElementById('sync-btn');
                const output = document.getElementById('status-output');

                syncBtn.addEventListener('click', async () => {
                    syncBtn.disabled = true;
                    syncBtn.innerText = 'Идет сканирование...';
                    output.style.display = 'block';
                    output.innerHTML = '<em>Пожалуйста, подождите, отправка запроса...</em><br>';

                    try {
                        const response = await fetch('php/sync.php');
                        if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);
                        const resultText = await response.text();
                        output.innerHTML = resultText;
                    } catch (error) {
                        output.innerHTML += `<span style="color: #f75a68;">Произошла ошибка: ${error.message}</span>`;
                    } finally {
                        syncBtn.disabled = false;
                        syncBtn.innerText = 'Синхронизировать медиатеку';
                    }
                });
            </script>
        </main>
    </div>

</body>
</html>
