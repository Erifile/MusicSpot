let currentLyricsData = []; // Здесь хранятся строки с таймкодами

// Вызываем эту функцию внутри playTrack(track)
function loadLyrics(rawLyrics) {
    const container = document.getElementById('trackLyrics');
    currentLyricsData = [];
    container.innerHTML = '';

    if (!rawLyrics || !rawLyrics.trim()) {
        container.innerHTML = '<p class="no-lyrics">Текст для этого трека не найден</p>';
        return;
    }

    const lines = rawLyrics.split('\n');
    // находит строки вида [01:23.45], [01:23.456] или [01:23] 
    // и разбивает их на минуты, секунды и миллисекунды.
    const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/;

    lines.forEach((line, index) => {
        const match = line.match(timeRegex);
        const p = document.createElement('p');
        p.className = 'lyric-line';
        p.id = `lyric-line-${index}`;

        if (match) 
        {
            // Обязательно берем элементы массива, [2] и [3]
            const minutes = parseInt(match[1], 10);
            const seconds = parseInt(match[2], 10);
            const ms = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;
            const totalSeconds = minutes * 60 + seconds + ms / 1000;

            const cleanText = line.replace(timeRegex, '').trim();
            if (!cleanText) return;

            p.innerText = cleanText;
            currentLyricsData.push({ time: totalSeconds, element: p });
        }
        else 
        {
            // Если это обычный текст без таймкодов — просто выводим строчку
            p.innerText = line.trim();
        }
        container.appendChild(p);
    });
}

if (audioPlayer) {
    audioPlayer.addEventListener('timeupdate', () => {
        if (currentLyricsData.length === 0) return;

        const currentTime = audioPlayer.currentTime;
        let activeLine = null;

        // Ищем последнюю строку, время которой уже наступило
        for (let i = 0; i < currentLyricsData.length; i++) {
            if (currentTime >= currentLyricsData[i].time) {
                activeLine = currentLyricsData[i];
            } else {
                break;
            }
        }

        // Подсвечиваем активную строку и плавно центрируем её
        currentLyricsData.forEach(item => item.element.classList.remove('active'));
        if (activeLine) {
            activeLine.element.classList.add('active');
            activeLine.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}
