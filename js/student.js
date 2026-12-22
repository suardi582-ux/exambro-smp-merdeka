// ==========================================
// LOGIKA PORTAL SISWA & VERIFIKASI TOKEN
// ==========================================
function renderStudentSubjectOptions() {
    const select = document.getElementById('student-subject');
    if (!select) return;
    select.innerHTML = '<option value="">-- Pilih Mata Pelajaran --</option>';
    subjectsData.forEach((subj) => {
        const opt = document.createElement('option');
        opt.value = subj.id;
        opt.textContent = `${subj.name} ${subj.active ? '' : '(Nonaktif)'}`;
        if (!subj.active) opt.disabled = true;
        select.appendChild(opt);
    });
}

function initStudentListeners() {
    const subjSelect = document.getElementById('student-subject');
    if (subjSelect) {
        subjSelect.addEventListener('change', function () {
            const subj = subjectsData.find((s) => s.id === this.value);
            const hint = document.getElementById('subject-status-hint');
            if (subj) {
                hint.innerHTML = `<i class="fa-solid fa-clock text-indigo-600"></i> <span>Durasi: <strong>${subj.duration} Menit</strong> • Batas Pelanggaran: <strong>${subj.maxViolations}x</strong> • Soal terkunci Token.</span>`;
            } else {
                hint.innerHTML = `<i class="fa-solid fa-circle-info text-indigo-500"></i> <span>Pilih mata pelajaran yang sedang diujikan hari ini.</span>`;
            }
        });
    }

    const loginForm = document.getElementById('student-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const name = document.getElementById('student-name').value.trim();
            const sClass = document.getElementById('student-class').value;
            const nisn = document.getElementById('student-nisn').value.trim();
            const subjId = document.getElementById('student-subject').value;
            const tokenInput = document.getElementById('student-token').value.trim().toUpperCase();
            const errorBox = document.getElementById('student-login-error');
            const errorText = document.getElementById('student-login-error-text');

            const subject = subjectsData.find((s) => s.id === subjId);

            if (!subject) {
                errorText.textContent = 'Silakan pilih mata pelajaran terlebih dahulu!';
                errorBox.classList.remove('hidden');
                return;
            }

            if (!subject.active) {
                errorText.textContent = 'Ujian untuk mata pelajaran ini sedang dinonaktifkan oleh guru!';
                errorBox.classList.remove('hidden');
                return;
            }

            // Jika terhubung ke Server MongoDB, verifikasi token langsung di server
            if (isServerDbConnected) {
                try {
                    const res = await fetch('./api/verify-token', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ subjectId: subjId, token: tokenInput })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.ok) {
                        playAlarmBeep(250, 180);
                        errorText.textContent = (data && data.error) || 'Token Ujian salah! Minta token yang benar kepada pengawas/guru.';
                        errorBox.classList.remove('hidden');
                        return;
                    }
                    errorBox.classList.add('hidden');
                    startSecureExam(name, sClass, nisn, data.subject);
                    return;
                } catch (err) {
                    errorText.textContent = 'Gagal terhubung ke server ujian. Periksa koneksi internet Anda.';
                    errorBox.classList.remove('hidden');
                    return;
                }
            }

            // Mode lokal / standalone HTML
            if (tokenInput !== String(subject.token || '').trim().toUpperCase()) {
                playAlarmBeep(250, 180);
                errorText.textContent = 'Token Ujian salah! Minta token yang benar kepada pengawas/guru.';
                errorBox.classList.remove('hidden');
                return;
            }

            errorBox.classList.add('hidden');
            startSecureExam(name, sClass, nisn, subject);
        });
    }

    const formulaTextarea = document.getElementById('formula-textarea');
    if (formulaTextarea) {
        formulaTextarea.addEventListener('input', updateFormulaPreview);
    }
}

// ==========================================
// MEMULAI MODE UJIAN AMAN (SECURE EXAM MODE)
// ==========================================
function startSecureExam(name, sClass, nisn, subject) {
    activeSession = {
        isRunning: true,
        studentName: name,
        studentClass: sClass,
        studentNisn: nisn,
        subject: subject,
        remainingSeconds: subject.duration * 60,
        violations: 0,
        maxViolations: subject.maxViolations || 3,
        timerInterval: null,
        violationCooldown: false
    };

    // Update Header Ruang Ujian
    document.getElementById('exam-header-subject').textContent = subject.name;
    document.getElementById('exam-header-class').textContent = sClass;
    document.getElementById('exam-header-student').textContent = `Siswa: ${name}${nisn ? ' (' + nisn + ')' : ''}`;
    document.getElementById('exam-title-display').textContent = subject.title || subject.name;
    updateViolationUI();

    // Muat Google Form atau Simulasi Soal Bawaan
    const gformContainer = document.getElementById('gform-container');
    const builtinContainer = document.getElementById('builtin-exam-container');
    const iframe = document.getElementById('exam-iframe');

    if (subject.gformUrl && subject.gformUrl.trim() !== '') {
        let embedUrl = subject.gformUrl.trim();
        if (embedUrl.includes('docs.google.com/forms') && !embedUrl.includes('embedded=true')) {
            embedUrl += (embedUrl.includes('?') ? '&' : '?') + 'embedded=true';
        }
        iframe.src = embedUrl;
        gformContainer.classList.remove('hidden');
        builtinContainer.classList.add('hidden');
    } else {
        iframe.src = '';
        gformContainer.classList.add('hidden');
        builtinContainer.classList.remove('hidden');
        renderBuiltinQuestions();
    }

    // Tampilkan layar ujian & sembunyikan modal lain
    document.getElementById('student-exam-room').classList.remove('hidden');
    document.getElementById('exam-locked-screen').classList.add('hidden');
    document.getElementById('violation-modal').classList.add('hidden');

    // Masuk ke mode Fullscreen
    requestFullscreenSafe();

    // Mulai Timer Hitung Mundur
    updateTimerDisplay();
    activeSession.timerInterval = setInterval(() => {
        if (!activeSession.isRunning) return;
        activeSession.remainingSeconds--;
        updateTimerDisplay();

        if (activeSession.remainingSeconds <= 0) {
            terminateAndLockExam('TIME_UP');
        }
    }, 1000);
}

function getActiveBuiltinQuestions() {
    const subjQuestions = activeSession.subject && Array.isArray(activeSession.subject.questions)
        ? activeSession.subject.questions
        : [];
    return subjQuestions.length > 0 ? subjQuestions : SAMPLE_QUESTIONS;
}

function collectBuiltinAnswers(questionsList) {
    const answers = {};
    questionsList.forEach((_, idx) => {
        const checked = document.querySelector(`input[name="sample_q_${idx}"]:checked`);
        if (checked) {
            answers[idx] = parseInt(checked.value, 10);
        }
    });
    return answers;
}

function calculateBuiltinExamScore(questionsList, answers) {
    let correct = 0;
    const total = questionsList.length;
    questionsList.forEach((item, idx) => {
        if (
            item.answer !== undefined &&
            answers[idx] !== undefined &&
            parseInt(answers[idx], 10) === parseInt(item.answer, 10)
        ) {
            correct++;
        }
    });
    const points = correct * 2;
    return `${points} (${correct}/${total} benar)`;
}

function renderBuiltinQuestions() {
    const list = document.getElementById('builtin-questions-list');
    const questionsList = getActiveBuiltinQuestions();
    const isCustomBank = activeSession.subject && Array.isArray(activeSession.subject.questions) && activeSession.subject.questions.length > 0;
    const banner = document.getElementById('builtin-mode-banner');
    if (banner) {
        if (isCustomBank) {
            banner.className = 'bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-xs text-indigo-900 flex items-start gap-3';
            banner.innerHTML = `
                <i class="fa-solid fa-file-circle-check text-indigo-600 text-base mt-0.5"></i>
                <div>
                    <p class="font-bold">Lembar Soal Resmi (${questionsList.length} Soal • Nilai Benar × 2)</p>
                    <p class="mt-0.5">Pilih jawaban yang paling tepat. Setelah selesai, klik tombol <strong>Selesai</strong> di kanan atas agar nilai otomatis tercatat ke Portal Guru.</p>
                </div>
            `;
        } else {
            banner.className = 'bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 flex items-start gap-3';
            banner.innerHTML = `
                <i class="fa-solid fa-flask text-amber-600 text-base mt-0.5"></i>
                <div>
                    <p class="font-bold">Mode Lembar Soal Terpadu (Simulasi / Belum Ada Bank Soal)</p>
                    <p class="mt-0.5">Guru belum mengisi Bank Soal atau tautan Google Form pada mapel ini, sehingga sistem menampilkan soal simulasi interaktif. Anda tetap dapat menggunakan fitur <strong>Rumus & Coretan</strong>.</p>
                </div>
            `;
        }
    }

    list.innerHTML = questionsList.map((item, idx) => `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <p class="font-bold text-slate-900 text-sm leading-relaxed">${idx + 1}. ${escapeHtml(item.q.replace(/^\d+\.\s*/, ''))}</p>
            <div class="space-y-2">
                ${(item.options || []).map((opt, oIdx) => `
                    <label class="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-indigo-50/50 cursor-pointer transition">
                        <input type="radio" name="sample_q_${idx}" value="${oIdx}" class="w-4 h-4 text-indigo-600">
                        <span class="text-xs sm:text-sm font-medium text-slate-700">${String.fromCharCode(65 + oIdx)}. ${escapeHtml(opt)}</span>
                    </label>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function updateTimerDisplay() {
    const mins = Math.floor(activeSession.remainingSeconds / 60);
    const secs = activeSession.remainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const timerEl = document.getElementById('exam-timer');
    const timerBox = document.getElementById('timer-box');
    timerEl.textContent = formatted;

    if (activeSession.remainingSeconds <= 300) {
        timerBox.className = 'px-3 py-1.5 rounded-lg bg-red-600 border border-red-400 flex items-center gap-1.5 text-xs sm:text-sm font-mono font-extrabold text-white animate-pulse';
    } else {
        timerBox.className = 'px-3 py-1.5 rounded-lg bg-indigo-600/30 border border-indigo-500/50 flex items-center gap-1.5 text-xs sm:text-sm font-mono font-extrabold text-white';
    }
}

function requestFullscreenSafe() {
    const elem = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(() => {});
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        }
    }
}

// ==========================================
// DETEKSI ANTI-KECURANGAN (ANTI-CHEAT)
// ==========================================
function recordViolation(reason) {
    if (!activeSession.isRunning || activeSession.violationCooldown) return;

    activeSession.violationCooldown = true;
    setTimeout(() => { activeSession.violationCooldown = false; }, 1200);

    activeSession.violations++;
    updateViolationUI();
    playAlarmBeep(620, 450);

    if (activeSession.violations >= activeSession.maxViolations) {
        terminateAndLockExam('MAX_VIOLATIONS');
    } else {
        document.getElementById('violation-reason').textContent = reason;
        document.getElementById('violation-modal-count').textContent = `${activeSession.violations} / ${activeSession.maxViolations}`;
        document.getElementById('violation-modal').classList.remove('hidden');
    }
}

function updateViolationUI() {
    const counter = document.getElementById('violation-counter');
    counter.textContent = `${activeSession.violations}/${activeSession.maxViolations}`;
    if (activeSession.violations > 0) {
        counter.classList.remove('text-amber-400');
        counter.classList.add('text-red-400');
    } else {
        counter.classList.add('text-amber-400');
        counter.classList.remove('text-red-400');
    }
}

function dismissViolationModal() {
    document.getElementById('violation-modal').classList.add('hidden');
    requestFullscreenSafe();
}

// Event 1: Siswa berpindah tab / minimize browser / buka aplikasi lain di HP
document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeSession.isRunning) {
        recordViolation('Anda terdeteksi meninggalkan layar Exambro (pindah tab / membuka aplikasi lain)!');
    }
});

// Event 2: Window kehilangan fokus (split-screen / floating app / notifikasi diklik)
window.addEventListener('blur', () => {
    if (activeSession.isRunning) {
        setTimeout(() => {
            if (document.activeElement && document.activeElement.tagName === 'IFRAME') return;
            if (!document.hasFocus() && activeSession.isRunning) {
                recordViolation('Fokus layar teralihkan! Dilarang menggunakan split-screen atau membuka jendela lain.');
            }
        }, 200);
    }
});

// Event 3: Siswa keluar dari mode Fullscreen (tombol Back / Esc)
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && activeSession.isRunning) {
        recordViolation('Anda keluar dari mode Layar Penuh (Fullscreen) saat ujian berlangsung!');
    }
});

// Event 4: Blokir Klik Kanan & Shortcut Keyboard Berbahaya
document.addEventListener('contextmenu', (e) => {
    if (activeSession.isRunning) {
        e.preventDefault();
    }
});

document.addEventListener('keydown', (e) => {
    if (!activeSession.isRunning) return;
    if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U' || e.key === 'p' || e.key === 'P'))
    ) {
        e.preventDefault();
        recordViolation('Tombol pintasan sistem diblokir selama ujian!');
    }
});

// Event 5: Cegah keluar/refresh halaman tidak sengaja saat ujian berlangsung
window.addEventListener('beforeunload', (e) => {
    if (activeSession.isRunning) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// Alarm Audio Generator menggunakan Web Audio API
function playAlarmBeep(freq = 580, durationMs = 400) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + durationMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationMs / 1000);
    } catch (e) {}
}

// ==========================================
// PENGHENTIAN UJIAN & AUTO-SUBMIT
// ==========================================
function confirmFinishExam() {
    openModal('modal-confirm-finish');
}

function finishExamManually() {
    closeModal('modal-confirm-finish');
    terminateAndLockExam('COMPLETED');
}

function terminateAndLockExam(reasonCode) {
    activeSession.isRunning = false;
    clearInterval(activeSession.timerInterval);

    document.getElementById('exam-iframe').src = 'about:blank';
    document.getElementById('violation-modal').classList.add('hidden');
    document.getElementById('formula-drawer').classList.add('hidden');

    const lockedScreen = document.getElementById('exam-locked-screen');
    const iconBox = document.getElementById('locked-icon-box');
    const badge = document.getElementById('locked-badge');
    const title = document.getElementById('locked-title');
    const desc = document.getElementById('locked-desc');
    const statusText = document.getElementById('summary-status');

    let logStatus = 'Selesai Normal';

    if (reasonCode === 'MAX_VIOLATIONS') {
        iconBox.className = 'w-20 h-20 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4 text-4xl';
        iconBox.innerHTML = '<i class="fa-solid fa-ban"></i>';
        badge.className = 'px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-extrabold uppercase tracking-wider';
        badge.textContent = 'Batas Pelanggaran Terlampaui';
        title.textContent = 'UJIAN DIHENTIKAN OTOMATIS';
        desc.textContent = 'Anda telah melewati batas maksimal pelanggaran. Akses soal dikunci dan status pelanggaran telah dikirim ke Server Guru.';
        statusText.textContent = 'Dihentikan (Pelanggaran Maksimal)';
        statusText.className = 'font-bold text-red-600';
        logStatus = 'Auto-Stop (Pelanggaran)';
    } else if (reasonCode === 'TIME_UP') {
        iconBox.className = 'w-20 h-20 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4 text-4xl';
        iconBox.innerHTML = '<i class="fa-solid fa-hourglass-end"></i>';
        badge.className = 'px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold uppercase tracking-wider';
        badge.textContent = 'Waktu Habis';
        title.textContent = 'WAKTU UJIAN BERAKHIR';
        desc.textContent = 'Durasi pengerjaan telah habis. Lembar ujian otomatis terkunci dan sesi Anda telah dicatat oleh sistem.';
        statusText.textContent = 'Terkumpul Otomatis (Waktu Habis)';
        statusText.className = 'font-bold text-amber-600';
        logStatus = 'Auto-Submit (Waktu Habis)';
    } else {
        iconBox.className = 'w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 text-4xl';
        iconBox.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        badge.className = 'px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold uppercase tracking-wider';
        badge.textContent = 'Ujian Selesai';
        title.textContent = 'JAWABAN BERHASIL DIKUMPULKAN';
        desc.textContent = 'Terima kasih telah mengikuti ujian dengan jujur. Data kehadiran dan sesi Anda telah tercatat.';
        statusText.textContent = 'Selesai & Terkumpul';
        statusText.className = 'font-bold text-emerald-600';
        logStatus = 'Selesai Normal';
    }

    // Hitung hasil/nilai ujian
    const hasGform = activeSession.subject.gformUrl && activeSession.subject.gformUrl.trim() !== '';
    const questionsList = getActiveBuiltinQuestions();
    const answers = hasGform ? null : collectBuiltinAnswers(questionsList);
    const hasCustomDbBank = !hasGform && Array.isArray(activeSession.subject.questions) && activeSession.subject.questions.length > 0;
    const examScore = hasGform
        ? 'Tersubmit di Google Form'
        : (hasCustomDbBank ? 'Menghitung nilai...' : calculateBuiltinExamScore(questionsList, answers));

    // Isi Ringkasan Siswa
    document.getElementById('summary-name').textContent = activeSession.studentName;
    document.getElementById('summary-class').textContent = activeSession.studentClass;
    document.getElementById('summary-subject').textContent = activeSession.subject.name;
    document.getElementById('summary-violations').textContent = `${activeSession.violations} / ${activeSession.maxViolations} kali`;
    const summaryScoreEl = document.getElementById('summary-score');
    if (summaryScoreEl) summaryScoreEl.textContent = examScore;

    // Simpan ke Log Server Guru (dan MongoDB jika terhubung)
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    addExamLog({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        time: timeStr,
        name: activeSession.studentName,
        sClass: activeSession.studentClass,
        nisn: activeSession.studentNisn,
        subject: activeSession.subject.name,
        subjectId: activeSession.subject.id,
        violations: `${activeSession.violations}/${activeSession.maxViolations}`,
        status: logStatus,
        score: examScore,
        answers
    }).then((serverScore) => {
        if (serverScore && summaryScoreEl) {
            summaryScoreEl.textContent = serverScore;
        }
    });

    lockedScreen.classList.remove('hidden');

    if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
}

async function clearStudentExamCacheAndRefresh() {
    try {
        localStorage.removeItem('exambro_smp_subjects');
        localStorage.removeItem('exambro_smp_logs');
        sessionStorage.clear();
    } catch (e) {}

    if ('caches' in window) {
        try {
            const keys = await caches.keys();
            await Promise.all(keys.map((key) => caches.delete(key)));
        } catch (e) {}
    }

    // Reset lembar soal, editor rumus, dan input ujian sebelumnya
    const builtinList = document.getElementById('builtin-questions-list');
    if (builtinList) builtinList.innerHTML = '';

    const formulaInput = document.getElementById('formula-textarea');
    if (formulaInput) formulaInput.value = '';
    if (typeof updateFormulaPreview === 'function') updateFormulaPreview();

    const subjSelect = document.getElementById('student-subject');
    if (subjSelect) subjSelect.value = '';

    const tokenInput = document.getElementById('student-token');
    if (tokenInput) tokenInput.value = '';

    const hint = document.getElementById('subject-status-hint');
    if (hint) {
        hint.innerHTML = '<i class="fa-solid fa-circle-info text-indigo-500"></i> <span>Pilih mata pelajaran yang sedang diujikan hari ini.</span>';
    }

    const errBox = document.getElementById('student-login-error');
    if (errBox) errBox.classList.add('hidden');

    // Muat ulang daftar mapel terbaru dari server MongoDB
    if (typeof loadSubjectsConfig === 'function') {
        await loadSubjectsConfig();
        renderStudentSubjectOptions();
    }
}

async function exitLockedScreen() {
    document.getElementById('exam-locked-screen').classList.add('hidden');
    document.getElementById('student-exam-room').classList.add('hidden');
    await clearStudentExamCacheAndRefresh();
}

// ==========================================
// EDITOR RUMUS & PAPAN CORETAN SISWA
// ==========================================
function toggleFormulaDrawer() {
    const drawer = document.getElementById('formula-drawer');
    drawer.classList.toggle('hidden');
}

function switchSymbolTab(category) {
    ['math', 'science', 'greek'].forEach((tab) => {
        const btn = document.getElementById(`sym-tab-${tab}`);
        if (!btn) return;
        if (tab === category) {
            btn.className = 'flex-1 py-2.5 text-indigo-600 border-b-2 border-indigo-600 bg-white';
        } else {
            btn.className = 'flex-1 py-2.5 text-slate-600 hover:text-slate-900';
        }
    });

    const pad = document.getElementById('symbol-pad');
    if (!pad) return;
    const items = SYMBOL_SETS[category] || [];
    pad.innerHTML = items.map((sym) => `
        <button type="button" onclick="insertSymbol('${sym.insert.replace(/'/g, "\\'")}')"
            class="py-2 px-1 bg-white hover:bg-indigo-50 active:bg-indigo-100 border border-slate-200 rounded-lg text-xs sm:text-sm font-bold text-slate-800 shadow-xs transition">
            ${escapeHtml(sym.label)}
        </button>
    `).join('');
}

function insertSymbol(str) {
    const textarea = document.getElementById('formula-textarea');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    textarea.value = text.substring(0, start) + str + text.substring(end);
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = start + str.length;
    updateFormulaPreview();
}

function updateFormulaPreview() {
    const val = document.getElementById('formula-textarea').value;
    const preview = document.getElementById('formula-preview');
    preview.textContent = val.trim() ? val : 'Belum ada rumus ditulis...';
}

function clearFormulaInput() {
    document.getElementById('formula-textarea').value = '';
    updateFormulaPreview();
}

async function copyFormulaToClipboard() {
    const textarea = document.getElementById('formula-textarea');
    if (!textarea.value.trim()) return;

    try {
        await copyTextToClipboard(textarea.value);
        const fb = document.getElementById('copy-feedback');
        fb.classList.remove('hidden');
        setTimeout(() => fb.classList.add('hidden'), 3000);
    } catch (e) {}
}
