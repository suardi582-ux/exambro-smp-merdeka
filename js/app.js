// ==========================================
// NAVIGASI PORTAL, MODAL & INISIALISASI
// ==========================================
function switchPortal(portal) {
    if (activeSession.isRunning) return; // Kunci perpindahan portal saat ujian berlangsung

    const studentSec = document.getElementById('portal-student');
    const teacherSec = document.getElementById('portal-teacher');
    const btnStudent = document.getElementById('btn-tab-student');
    const btnTeacher = document.getElementById('btn-tab-teacher');

    if (portal === 'student') {
        studentSec.classList.remove('hidden');
        if (teacherSec) teacherSec.classList.add('hidden');
        if (btnStudent && btnTeacher) {
            btnStudent.className = 'px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white text-indigo-600 shadow-sm flex items-center gap-2';
            btnTeacher.className = 'px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 hover:text-slate-900 flex items-center gap-2';
        }
        renderStudentSubjectOptions();
    } else {
        if (IS_STUDENT_STANDALONE) return;
        studentSec.classList.add('hidden');
        if (teacherSec) teacherSec.classList.remove('hidden');
        if (btnStudent && btnTeacher) {
            btnTeacher.className = 'px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white text-indigo-600 shadow-sm flex items-center gap-2';
            btnStudent.className = 'px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 hover:text-slate-900 flex items-center gap-2';
        }
    }
}

function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
}

function initApp() {
    loadSubjectsConfig();
    loadExamLogs();
    initStudentListeners();

    if (typeof initTeacherListeners === 'function') {
        initTeacherListeners();
    }

    renderStudentSubjectOptions();
    if (typeof renderTeacherSubjects === 'function') renderTeacherSubjects();
    if (typeof renderExamLogs === 'function') renderExamLogs();
    switchSymbolTab('math');

    // Jika file ini adalah versi standalone siswa yang diunduh guru
    if (IS_STUDENT_STANDALONE) {
        const switcher = document.getElementById('portal-switcher');
        if (switcher) switcher.classList.add('hidden');
        switchPortal('student');
    }

    registerServiceWorker();
}

window.addEventListener('DOMContentLoaded', initApp);
