/**
 * KONFIGURASI BAWAAN KURIKULUM MERDEKA SMP (12 MATA PELAJARAN)
 * Jika file diekspor dari Portal Guru, variabel EMBEDDED_CONFIG akan terisi otomatis.
 */
const EMBEDDED_CONFIG = null; // __EMBEDDED_CONFIG_PLACEHOLDER__
const IS_STUDENT_STANDALONE = false; // __STANDALONE_FLAG_PLACEHOLDER__

const DEFAULT_SUBJECTS = [
    { id: 'pai', name: 'Pendidikan Agama & Budi Pekerti', icon: 'fa-mosque', color: 'emerald', title: 'Sumatif Tengah Semester - PAI', gformUrl: '', token: 'PAI2026', duration: 60, maxViolations: 3, active: true },
    { id: 'ppkn', name: 'Pendidikan Pancasila', icon: 'fa-landmark', color: 'red', title: 'Sumatif Tengah Semester - Pend. Pancasila', gformUrl: '', token: 'PPKN26', duration: 60, maxViolations: 3, active: true },
    { id: 'bindo', name: 'Bahasa Indonesia', icon: 'fa-book', color: 'blue', title: 'Sumatif Tengah Semester - B. Indonesia', gformUrl: '', token: 'INDO26', duration: 90, maxViolations: 3, active: true },
    { id: 'mtk', name: 'Matematika', icon: 'fa-square-root-variable', color: 'indigo', title: 'Sumatif Tengah Semester - Matematika', gformUrl: '', token: 'MTK26', duration: 90, maxViolations: 3, active: true },
    { id: 'ipa', name: 'Ilmu Pengetahuan Alam (IPA)', icon: 'fa-atom', color: 'teal', title: 'Sumatif Tengah Semester - IPA', gformUrl: '', token: 'IPA26', duration: 75, maxViolations: 3, active: true },
    { id: 'ips', name: 'Ilmu Pengetahuan Sosial (IPS)', icon: 'fa-earth-asia', color: 'amber', title: 'Sumatif Tengah Semester - IPS', gformUrl: '', token: 'IPS26', duration: 60, maxViolations: 3, active: true },
    { id: 'bing', name: 'Bahasa Inggris', icon: 'fa-language', color: 'sky', title: 'Sumatif Tengah Semester - B. Inggris', gformUrl: '', token: 'ENG26', duration: 75, maxViolations: 3, active: true },
    { id: 'pjok', name: 'PJOK', icon: 'fa-person-running', color: 'orange', title: 'Sumatif Tengah Semester - PJOK', gformUrl: '', token: 'PJOK26', duration: 45, maxViolations: 3, active: true },
    { id: 'inf', name: 'Informatika', icon: 'fa-laptop-code', color: 'violet', title: 'Sumatif Tengah Semester - Informatika', gformUrl: '', token: 'INFO26', duration: 60, maxViolations: 3, active: true },
    { id: 'seni', name: 'Seni Budaya', icon: 'fa-palette', color: 'pink', title: 'Sumatif Tengah Semester - Seni Budaya', gformUrl: '', token: 'SENI26', duration: 45, maxViolations: 3, active: true },
    { id: 'prakarya', name: 'Prakarya', icon: 'fa-compass-drafting', color: 'lime', title: 'Sumatif Tengah Semester - Prakarya', gformUrl: '', token: 'PRA26', duration: 45, maxViolations: 3, active: true },
    { id: 'mulok', name: 'Muatan Lokal / Bahasa Daerah', icon: 'fa-scroll', color: 'cyan', title: 'Sumatif Tengah Semester - Mulok', gformUrl: '', token: 'MULOK26', duration: 45, maxViolations: 3, active: true }
];

// Simbol Matematika, IPA, dan Yunani untuk Editor Rumus Siswa
const SYMBOL_SETS = {
    math: [
        { label: 'a/b', insert: ' (a/b) ' },
        { label: 'x²', insert: '²' },
        { label: 'x³', insert: '³' },
        { label: 'xⁿ', insert: '^' },
        { label: '√', insert: '√(' },
        { label: '∛', insert: '∛(' },
        { label: '×', insert: ' × ' },
        { label: '÷', insert: ' ÷ ' },
        { label: '±', insert: ' ± ' },
        { label: '≠', insert: ' ≠ ' },
        { label: '≈', insert: ' ≈ ' },
        { label: '≤', insert: ' ≤ ' },
        { label: '≥', insert: ' ≥ ' },
        { label: 'π', insert: 'π' },
        { label: '°', insert: '°' },
        { label: '∠', insert: '∠' },
        { label: '△', insert: '△' },
        { label: '∑', insert: '∑' },
        { label: '∞', insert: '∞' },
        { label: '∈', insert: ' ∈ ' },
        { label: '∪', insert: ' ∪ ' },
        { label: '∩', insert: ' ∩ ' },
        { label: '∅', insert: '∅' },
        { label: '%', insert: '%' }
    ],
    science: [
        { label: '→', insert: ' → ' },
        { label: '⇌', insert: ' ⇌ ' },
        { label: 'H₂O', insert: 'H₂O' },
        { label: 'CO₂', insert: 'CO₂' },
        { label: 'O₂', insert: 'O₂' },
        { label: '₀', insert: '₀' },
        { label: '₁', insert: '₁' },
        { label: '₂', insert: '₂' },
        { label: '₃', insert: '₃' },
        { label: '₄', insert: '₄' },
        { label: '⁺', insert: '⁺' },
        { label: '⁻', insert: '⁻' },
        { label: '°C', insert: '°C' },
        { label: '°F', insert: '°F' },
        { label: 'K', insert: ' K' },
        { label: 'Ω', insert: 'Ω' },
        { label: 'µ', insert: 'µ' },
        { label: 'λ', insert: 'λ' },
        { label: 'Δ', insert: 'Δ' },
        { label: 'm/s²', insert: ' m/s²' },
        { label: 'kg/m³', insert: ' kg/m³' },
        { label: 'N', insert: ' N' },
        { label: 'J', insert: ' J' },
        { label: 'W', insert: ' W' }
    ],
    greek: [
        { label: 'α', insert: 'α' },
        { label: 'β', insert: 'β' },
        { label: 'γ', insert: 'γ' },
        { label: 'δ', insert: 'δ' },
        { label: 'θ', insert: 'θ' },
        { label: 'λ', insert: 'λ' },
        { label: 'μ', insert: 'μ' },
        { label: 'ρ', insert: 'ρ' },
        { label: 'σ', insert: 'σ' },
        { label: 'τ', insert: 'τ' },
        { label: 'φ', insert: 'φ' },
        { label: 'ω', insert: 'ω' }
    ]
};

// Soal Simulasi Bawaan (jika guru belum menautkan URL Google Form)
const SAMPLE_QUESTIONS = [
    {
        q: '1. Perhatikan persamaan kuadrat berikut: x² - 5x + 6 = 0. Tentukan akar-akar penyelesaiannya!',
        options: ['x = 2 atau x = 3', 'x = -2 atau x = -3', 'x = 1 atau x = 6', 'x = -1 atau x = 6'],
        answer: 0
    },
    {
        q: '2. Sebuah lingkaran memiliki jari-jari r = 14 cm (gunakan π = 22/7). Berapakah luas lingkaran tersebut? (Gunakan panel Rumus & Coretan untuk menghitung)',
        options: ['616 cm²', '308 cm²', '154 cm²', '88 cm²'],
        answer: 0
    },
    {
        q: '3. Dalam reaksi fotosintesis tumbuhan hijau: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Zat yang dihasilkan sebagai sumber energi utama adalah...',
        options: ['Glukosa (C₆H₁₂O₆)', 'Karbon dioksida (CO₂)', 'Air (H₂O)', 'Klorofil'],
        answer: 0
    }
];

// State Aplikasi
let subjectsData = [];
let examLogs = [];
let isServerDbConnected = false;
let activeSession = {
    isRunning: false,
    studentName: '',
    studentClass: '',
    studentNisn: '',
    subject: null,
    remainingSeconds: 0,
    violations: 0,
    maxViolations: 3,
    timerInterval: null,
    violationCooldown: false
};

// Helper Keamanan & Utilitas
function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function encodeConfigBase64(data) {
    const jsonStr = JSON.stringify(data);
    const bytes = new TextEncoder().encode(jsonStr);
    let binary = '';
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
}

function decodeConfigBase64(encoded) {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonStr = new TextDecoder().decode(bytes);
    return JSON.parse(jsonStr);
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
    }
    const tempInput = document.createElement('textarea');
    tempInput.value = text;
    tempInput.style.position = 'fixed';
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.select();
    tempInput.setSelectionRange(0, 99999);
    const ok = document.execCommand('copy');
    document.body.removeChild(tempInput);
    return ok;
}

// ==========================================
// MANAJEMEN DATA & URL HASH SYNC
// ==========================================
async function loadSubjectsConfig() {
    // 1. Cek apakah ada konfigurasi di URL Hash (#cfg=...)
    try {
        const hash = window.location.hash;
        if (hash && hash.startsWith('#cfg=')) {
            const encoded = hash.substring(5);
            const decoded = decodeConfigBase64(encoded);
            if (Array.isArray(decoded) && decoded.length > 0) {
                subjectsData = decoded;
                localStorage.setItem('exambro_smp_subjects', JSON.stringify(subjectsData));
                return;
            }
        }
    } catch (e) {
        console.warn('Gagal membaca konfigurasi URL hash:', e);
    }

    // 2. Cek apakah ada konfigurasi tertanam (dari file HTML unduhan guru)
    if (EMBEDDED_CONFIG && Array.isArray(EMBEDDED_CONFIG)) {
        subjectsData = EMBEDDED_CONFIG;
        return;
    }

    // 3. Jika berjalan di HTTP/HTTPS (bukan file:// standalone), coba ambil dari Server API (MongoDB)
    if (!IS_STUDENT_STANDALONE && window.location.protocol.startsWith('http')) {
        try {
            const res = await fetch('./api/subjects', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data && data.ok && Array.isArray(data.subjects)) {
                    subjectsData = data.subjects;
                    isServerDbConnected = true;
                    return;
                }
            }
        } catch (e) {
            console.warn('Server API tidak tersedia, beralih ke mode lokal.');
        }
    }

    // 4. Cek localStorage
    const saved = localStorage.getItem('exambro_smp_subjects');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
                subjectsData = parsed;
                return;
            }
        } catch (e) {}
    }

    // 5. Gunakan default
    subjectsData = JSON.parse(JSON.stringify(DEFAULT_SUBJECTS));
    saveSubjectsConfig();
}

function saveSubjectsConfig() {
    localStorage.setItem('exambro_smp_subjects', JSON.stringify(subjectsData));
    if (typeof renderStudentSubjectOptions === 'function') renderStudentSubjectOptions();
    if (typeof renderTeacherSubjects === 'function') renderTeacherSubjects();
}

function loadExamLogs() {
    const saved = localStorage.getItem('exambro_smp_logs');
    if (saved) {
        try {
            examLogs = JSON.parse(saved);
        } catch (e) {
            examLogs = [];
        }
    }
}

async function addExamLog(entry) {
    const localEntry = { ...entry };
    delete localEntry.answers;
    examLogs.unshift(localEntry);
    localStorage.setItem('exambro_smp_logs', JSON.stringify(examLogs));
    if (typeof renderExamLogs === 'function') renderExamLogs();

    if (window.location.protocol.startsWith('http')) {
        try {
            const res = await fetch('./api/logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(entry),
                keepalive: true
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.score) {
                    localEntry.score = data.score;
                    localStorage.setItem('exambro_smp_logs', JSON.stringify(examLogs));
                    if (typeof renderExamLogs === 'function') renderExamLogs();
                    return data.score;
                }
            } else {
                console.warn('Gagal mengirim log ke server:', res.status);
            }
        } catch (e) {
            console.warn('Error mengirim log ke server:', e);
        }
    }
    return null;
}
