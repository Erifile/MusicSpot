// js/player-core.js
const audioPlayer = document.getElementById('audio-player');
const currentTitle = document.getElementById('current-title');

// Настройки путей к вашей музыке
const baseMusicPath = 'C:/Users/Админ/Desktop/Music/'; 
const webMusicPath = 'tracks_media/';

// Общая функция для запуска трека
function playTrack(track) {
    // Безопасно вызываем функцию из visualizer.js, если она уже доступна
    if (typeof setTrackMetadata === 'function') {
        setTrackMetadata(track);
    }
    let webUrl = track.file_path.replace(baseMusicPath, webMusicPath);
    audioPlayer.src = webUrl;
    // Обложка
    const coverImg = document.getElementById('trackCover');
    if (coverImg) {
        coverImg.src = `../php/get_cover.php?id=${track.id}`;
    }
    audioPlayer.play();
    currentTitle.innerText = `${track.artist} - ${track.title}`;
    document.getElementById('trackTitle').innerText = track.title || 'Без названия';
    document.getElementById('trackArtist').innerText = track.artist || 'Неизвестный исполнитель';
    
    // Если альбом в тегах пустой — прячем плашку, чтобы не занимала место
    const albumEl = document.getElementById('trackAlbum');
    if (track.album) {
        albumEl.innerText = track.album;
        albumEl.style.display = 'inline-block';
    } else {
        albumEl.innerText = '-';
        albumEl.style.display = 'inline-block';
    }

    document.getElementById('trackGenre').innerText = track.genre || 'Неизвестный жанр';

    loadLyrics(track.lyrics);
}


