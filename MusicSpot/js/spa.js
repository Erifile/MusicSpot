document.addEventListener('DOMContentLoaded', () => {
    const pages = document.querySelectorAll('.spa-page');
    
    const btnToSettings = document.getElementById('settingsBtn');
    const btnToCatalog = document.getElementById('catalogBtn');
    const btnToMainFromSettings = document.getElementById('toMainFromSettings');
    const btnToMainFromCatalog = document.getElementById('toMainFromCatalogBtn');

    function showPage(pageId) {
        pages.forEach(page => {
            page.style.display = page.id === pageId ? 'block' : 'none';
        });
    }

    // Навешиваем клики на кнопки вместо старых ссылок <a>
    if(btnToSettings) btnToSettings.addEventListener('click', () => showPage('settings-page'));
    if(btnToCatalog) btnToCatalog.addEventListener('click', () => showPage('catalog-page'));
    if(btnToMainFromSettings) btnToMainFromSettings.addEventListener('click', () => showPage('main-page'));
    if(btnToMainFromCatalog) btnToMainFromCatalog.addEventListener('click', () => showPage('main-page'));
});