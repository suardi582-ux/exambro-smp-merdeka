// ==========================================
// MODAL & INISIALISASI APLIKASI
// ==========================================
function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
}

function registerServiceWorker() {
    if (
        'serviceWorker' in navigator &&
        (window.location.protocol === 'https:' ||
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1')
    ) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
}

async function initApp() {
    await loadSubjectsConfig();
    loadExamLogs();

    if (typeof initStudentListeners === 'function') {
        initStudentListeners();
        renderStudentSubjectOptions();
        switchSymbolTab('math');
        registerServiceWorker();
    }

    if (typeof initTeacherListeners === 'function') {
        initTeacherListeners();
        renderTeacherSubjects();
        renderExamLogs();
    }
}

window.addEventListener('DOMContentLoaded', initApp);
