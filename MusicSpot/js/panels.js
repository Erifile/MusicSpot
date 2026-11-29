const toggleButtons = document.querySelectorAll('.panel-toggle-btn');
const overlayPanels = document.querySelectorAll('.overlay-panel');

toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.dataset.panel;
        const targetPanel = document.getElementById(targetId);
        const isAlreadyOpen = targetPanel.classList.contains('active');

        // Сначала закрываем все панели и снимаем подсветку со всех кнопок
        overlayPanels.forEach(panel => panel.classList.remove('active'));
        toggleButtons.forEach(b => b.classList.remove('active'));

        // Если панель была закрыта — открываем её
        if (!isAlreadyOpen && targetPanel) {
            targetPanel.classList.add('active');
            btn.classList.add('active');
        }
    });
});

// Бонус: закрытие любой открытой панели по клавише Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        overlayPanels.forEach(panel => panel.classList.remove('active'));
        toggleButtons.forEach(b => b.classList.remove('active'));
    }
});