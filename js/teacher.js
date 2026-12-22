// ==========================================
// LOGIKA PORTAL GURU (SERVER + MONGODB API)
// ==========================================
let activeTeacherPin = '';
let editingQuestionsSubjectId = '';
let draftQuestions = [];

function getTeacherPin() {
    return localStorage.getItem('exambro_smp_teacher_pin') || '1234';
}

function updateServerModeBadge() {
    const badge = document.getElementById('server-mode-badge');
    if (!badge) return;
    if (isServerDbConnected) {
        badge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold';
        badge.innerHTML = '<i class="fa-solid fa-database text-[10px] mr-1"></i> MongoDB Terhubung';
    } else {
        badge.className = 'px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold';
        badge.innerHTML = '<i class="fa-solid fa-hard-drive text-[10px] mr-1"></i> Mode Lokal (Belum Terhubung MongoDB)';
    }
}

async function fetchTeacherDataFromServer() {
    if (!isServerDbConnected || !activeTeacherPin) return;
    try {
        const [subjRes, logsRes] = await Promise.all([
            fetch('./api/teacher-subjects', {
                headers: { 'x-teacher-pin': activeTeacherPin },
                cache: 'no-store'
            }),
            fetch('./api/logs', {
                headers: { 'x-teacher-pin': activeTeacherPin },
                cache: 'no-store'
            })
        ]);

        if (subjRes.ok) {
            const subjData = await subjRes.json();
            if (subjData.ok && Array.isArray(subjData.subjects)) {
                subjectsData = subjData.subjects;
                localStorage.setItem('exambro_smp_subjects', JSON.stringify(subjectsData));
            }
        }
        if (logsRes.ok) {
            const logsData = await logsRes.json();
            if (logsData.ok && Array.isArray(logsData.logs)) {
                examLogs = logsData.logs;
                localStorage.setItem('exambro_smp_logs', JSON.stringify(examLogs));
            }
        }
    } catch (e) {
        console.warn('Gagal menyinkronkan data dari server:', e);
    }
}

function initTeacherListeners() {
    const loginForm = document.getElementById('teacher-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const pin = document.getElementById('teacher-pin').value.trim();
            const err = document.getElementById('teacher-login-error');

            if (isServerDbConnected) {
                try {
                    const res = await fetch('./api/teacher-auth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'login', pin })
                    });
                    const data = await res.json();
                    if (res.ok && data.ok) {
                        activeTeacherPin = pin;
                        err.classList.add('hidden');
                        document.getElementById('teacher-login-box').classList.add('hidden');
                        document.getElementById('teacher-dashboard').classList.remove('hidden');
                        updateServerModeBadge();
                        await fetchTeacherDataFromServer();
                        renderTeacherSubjects();
                        renderExamLogs();
                        return;
                    }
                    err.textContent = (data && data.error) || 'PIN salah! Silakan periksa kembali PIN Anda.';
                    err.classList.remove('hidden');
                    return;
                } catch (error) {
                    err.textContent = 'Gagal menghubungi server.';
                    err.classList.remove('hidden');
                    return;
                }
            }

            // Fallback Mode Lokal
            if (pin === getTeacherPin()) {
                activeTeacherPin = pin;
                err.classList.add('hidden');
                document.getElementById('teacher-login-box').classList.add('hidden');
                document.getElementById('teacher-dashboard').classList.remove('hidden');
                updateServerModeBadge();
                renderTeacherSubjects();
                renderExamLogs();
            } else {
                err.textContent = 'PIN salah! Silakan periksa kembali PIN Anda.';
                err.classList.remove('hidden');
            }
        });
    }

    const editForm = document.getElementById('edit-subject-form');
    if (editForm) {
        editForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const id = document.getElementById('edit-subject-id').value;
            const idx = subjectsData.findIndex((s) => s.id === id);
            if (idx === -1) return;

            const updatedPayload = {
                id,
                title: document.getElementById('edit-exam-title').value.trim(),
                gformUrl: document.getElementById('edit-gform-url').value.trim(),
                token: document.getElementById('edit-token').value.trim().toUpperCase(),
                duration: parseInt(document.getElementById('edit-duration').value, 10) || 60,
                maxViolations: parseInt(document.getElementById('edit-max-violations').value, 10) || 3,
                active: document.getElementById('edit-is-active').checked
            };

            if (isServerDbConnected) {
                try {
                    const res = await fetch('./api/teacher-subjects', {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-teacher-pin': activeTeacherPin
                        },
                        body: JSON.stringify(updatedPayload)
                    });
                    const data = await res.json();
                    if (!res.ok || !data.ok) {
                        showTeacherToast((data && data.error) || 'Gagal menyimpan ke MongoDB.');
                        return;
                    }
                    subjectsData = data.subjects;
                    saveSubjectsConfig();
                    closeModal('modal-edit-subject');
                    showTeacherToast(`Pengaturan ${subjectsData[idx].name} tersimpan ke MongoDB!`);
                    return;
                } catch (err) {
                    showTeacherToast('Koneksi server bermasalah saat menyimpan.');
                    return;
                }
            }

            subjectsData[idx] = { ...subjectsData[idx], ...updatedPayload };
            saveSubjectsConfig();
            closeModal('modal-edit-subject');
            showTeacherToast(`Pengaturan ${subjectsData[idx].name} berhasil disimpan!`);
        });
    }

    const changePinForm = document.getElementById('change-pin-form');
    if (changePinForm) {
        changePinForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const oldPin = document.getElementById('old-teacher-pin').value.trim();
            const newPin = document.getElementById('new-teacher-pin').value.trim();
            const errEl = document.getElementById('change-pin-error');

            if (newPin.length < 4) {
                errEl.textContent = 'PIN baru minimal 4 karakter.';
                errEl.classList.remove('hidden');
                return;
            }

            if (isServerDbConnected) {
                try {
                    const res = await fetch('./api/teacher-auth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'change-pin', oldPin, newPin })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.ok) {
                        errEl.textContent = (data && data.error) || 'PIN lama tidak sesuai!';
                        errEl.classList.remove('hidden');
                        return;
                    }
                    activeTeacherPin = newPin;
                    errEl.classList.add('hidden');
                    changePinForm.reset();
                    closeModal('modal-change-pin');
                    showTeacherToast('PIN Server Guru berhasil diperbarui di MongoDB!');
                    return;
                } catch (err) {
                    errEl.textContent = 'Gagal menghubungi server.';
                    errEl.classList.remove('hidden');
                    return;
                }
            }

            if (oldPin !== getTeacherPin()) {
                errEl.textContent = 'PIN lama tidak sesuai!';
                errEl.classList.remove('hidden');
                return;
            }

            localStorage.setItem('exambro_smp_teacher_pin', newPin);
            activeTeacherPin = newPin;
            errEl.classList.add('hidden');
            changePinForm.reset();
            closeModal('modal-change-pin');
            showTeacherToast('PIN Server Guru berhasil diperbarui!');
        });
    }

    const addQuestionForm = document.getElementById('add-question-form');
    if (addQuestionForm) {
        addQuestionForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const qText = document.getElementById('q-input-text').value.trim();
            const optA = document.getElementById('q-opt-a').value.trim();
            const optB = document.getElementById('q-opt-b').value.trim();
            const optC = document.getElementById('q-opt-c').value.trim();
            const optD = document.getElementById('q-opt-d').value.trim();
            const answer = parseInt(document.getElementById('q-correct-answer').value, 10) || 0;

            if (!qText || !optA || !optB || !optC || !optD) return;

            draftQuestions.push({
                q: qText,
                options: [optA, optB, optC, optD],
                answer
            });

            addQuestionForm.reset();
            renderDraftQuestionsList();
            showTeacherToast('Soal ditambahkan ke daftar! Jangan lupa klik "Simpan Bank Soal".');
        });
    }
}

function logoutTeacher() {
    activeTeacherPin = '';
    document.getElementById('teacher-pin').value = '';
    document.getElementById('teacher-dashboard').classList.add('hidden');
    document.getElementById('teacher-login-box').classList.remove('hidden');
}

async function switchTeacherTab(tabName) {
    ['subjects', 'logs', 'guide'].forEach((t) => {
        const btn = document.getElementById(`t-tab-${t}`);
        const panel = document.getElementById(`teacher-panel-${t}`);
        if (!btn || !panel) return;
        if (t === tabName) {
            btn.className = 'px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold bg-white text-indigo-600 border border-b-0 border-slate-200 flex items-center gap-2 shrink-0';
            panel.classList.remove('hidden');
        } else {
            btn.className = 'px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 flex items-center gap-2 shrink-0';
            panel.classList.add('hidden');
        }
    });

    if (tabName === 'logs' && isServerDbConnected) {
        await fetchTeacherDataFromServer();
        renderExamLogs();
    }
}

function renderTeacherSubjects() {
    const container = document.getElementById('teacher-panel-subjects');
    if (!container) return;
    container.innerHTML = subjectsData.map((subj) => {
        const hasLink = subj.gformUrl && subj.gformUrl.trim() !== '';
        return `
        <div class="bg-white rounded-2xl p-5 border ${subj.active ? 'border-slate-200' : 'border-slate-200 opacity-75'} shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
                <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <i class="fa-solid ${escapeHtml(subj.icon)}"></i>
                        </div>
                        <div>
                            <h3 class="font-bold text-slate-900 text-sm leading-snug">${escapeHtml(subj.name)}</h3>
                            <p class="text-[11px] text-slate-500 truncate max-w-[180px]">${escapeHtml(subj.title)}</p>
                        </div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${subj.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}">
                        ${subj.active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="text-slate-500">Token Ujian:</span>
                        <span class="font-mono font-extrabold px-2 py-0.5 bg-amber-100 text-amber-900 rounded">${escapeHtml(subj.token || '-')}</span>
                    </div>
                    <div class="flex items-center justify-between">
                        <span class="text-slate-500">Durasi & Batas:</span>
                        <span class="font-semibold text-slate-700">${subj.duration} Menit • Maks ${subj.maxViolations}x</span>
                    </div>
                    <div class="flex items-center justify-between">
                        <span class="text-slate-500">Sumber Soal:</span>
                        ${hasLink
                            ? `<span class="text-emerald-600 font-bold"><i class="fa-solid fa-link mr-1"></i>Google Form</span>`
                            : `<span class="text-indigo-600 font-bold"><i class="fa-solid fa-list-ol mr-1"></i>Bank Soal (${Array.isArray(subj.questions) ? subj.questions.length : 0})</span>`
                        }
                    </div>
                </div>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button onclick="openEditSubjectModal('${escapeHtml(subj.id)}')" class="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-sliders"></i>
                    <span>Pengaturan</span>
                </button>
                <button onclick="openManageQuestionsModal('${escapeHtml(subj.id)}')" class="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-file-circle-question"></i>
                    <span>Soal (${Array.isArray(subj.questions) ? subj.questions.length : 0})</span>
                </button>
                ${hasLink ? `
                    <a href="${escapeHtml(subj.gformUrl)}" target="_blank" rel="noopener noreferrer" title="Cek Link Google Form" class="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs transition">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                ` : ''}
            </div>
        </div>
        `;
    }).join('');
}

function openEditSubjectModal(id) {
    const subj = subjectsData.find((s) => s.id === id);
    if (!subj) return;

    document.getElementById('edit-subject-id').value = subj.id;
    document.getElementById('edit-modal-subject-name').textContent = subj.name;
    document.getElementById('edit-exam-title').value = subj.title || '';
    document.getElementById('edit-gform-url').value = subj.gformUrl || '';
    document.getElementById('edit-token').value = subj.token || '';
    document.getElementById('edit-duration').value = subj.duration || 60;
    document.getElementById('edit-max-violations').value = subj.maxViolations || 3;
    document.getElementById('edit-is-active').checked = subj.active;

    openModal('modal-edit-subject');
}

// ==========================================
// MANAJEMEN BANK SOAL INTERNAL (PORTAL GURU)
// ==========================================
function openManageQuestionsModal(id) {
    const subj = subjectsData.find((s) => s.id === id);
    if (!subj) return;

    editingQuestionsSubjectId = id;
    draftQuestions = Array.isArray(subj.questions) ? JSON.parse(JSON.stringify(subj.questions)) : [];
    document.getElementById('q-modal-subject-name').textContent = subj.name;
    renderDraftQuestionsList();
    openModal('modal-manage-questions');
}

function renderDraftQuestionsList() {
    const container = document.getElementById('questions-list-container');
    const countEl = document.getElementById('q-count-label');
    const maxScoreEl = document.getElementById('q-max-score-label');
    if (!container) return;

    countEl.textContent = draftQuestions.length;
    if (maxScoreEl) maxScoreEl.textContent = draftQuestions.length * 2;

    if (draftQuestions.length === 0) {
        container.innerHTML = '<p class="text-center text-xs text-slate-400 py-4 border border-dashed border-slate-200 rounded-xl">Belum ada soal. Tambahkan soal di atas atau gunakan Impor Cepat.</p>';
        return;
    }

    const letters = ['A', 'B', 'C', 'D', 'E'];
    container.innerHTML = draftQuestions.map((item, idx) => `
        <div class="p-3 bg-white border border-slate-200 rounded-xl text-xs space-y-1.5">
            <div class="flex items-start justify-between gap-2">
                <p class="font-bold text-slate-900">${idx + 1}. ${escapeHtml(item.q)}</p>
                <button type="button" onclick="deleteDraftQuestion(${idx})" class="text-red-500 hover:text-red-700 px-1.5 py-0.5 rounded hover:bg-red-50 shrink-0">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 pl-3">
                ${(item.options || []).map((opt, oIdx) => `
                    <div class="${oIdx === item.answer ? 'font-bold text-emerald-700' : ''}">
                        ${letters[oIdx] || oIdx}. ${escapeHtml(opt)} ${oIdx === item.answer ? '✓' : ''}
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function deleteDraftQuestion(idx) {
    draftQuestions.splice(idx, 1);
    renderDraftQuestionsList();
}

function clearAllDraftQuestions() {
    draftQuestions = [];
    renderDraftQuestionsList();
}

function importBulkQuestions() {
    const raw = document.getElementById('q-bulk-import').value.trim();
    if (!raw) return;

    const keyMap = { A: 0, B: 1, C: 2, D: 3 };
    let added = 0;

    raw.split(/\r?\n/).forEach((line) => {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length >= 6 && parts[0]) {
            const ansKey = parts[5].toUpperCase();
            const ansIdx = keyMap[ansKey] !== undefined ? keyMap[ansKey] : 0;
            draftQuestions.push({
                q: parts[0],
                options: [parts[1], parts[2], parts[3], parts[4]],
                answer: ansIdx
            });
            added++;
        }
    });

    if (added > 0) {
        document.getElementById('q-bulk-import').value = '';
        renderDraftQuestionsList();
        showTeacherToast(`${added} soal berhasil ditambahkan ke daftar!`);
    } else {
        showTeacherToast('Format tidak dikenali. Gunakan pemisah | sebanyak 6 kolom.');
    }
}

function parseAnswerKeyMap(text) {
    const map = {};
    const letterToIdx = { A: 0, B: 1, C: 2, D: 3 };
    if (!text) return map;

    const lines = text.split(/\r?\n/);
    lines.forEach((line) => {
        // Cocokkan pola seperti: "1. A", "1) B", "1: C", "1 - D", "1 A"
        const matches = line.matchAll(/\b(\d{1,3})\s*[.):\-–]?\s*([A-Da-d])\b/g);
        for (const m of matches) {
            const num = parseInt(m[1], 10);
            const letter = m[2].toUpperCase();
            if (letterToIdx[letter] !== undefined) {
                map[num] = letterToIdx[letter];
            }
        }
    });
    return map;
}

function parseWordQuestionsText(rawText, externalKeyText = '') {
    const letterToIdx = { A: 0, B: 1, C: 2, D: 3 };
    let questionSection = rawText || '';
    let trailingKeySection = '';

    // Pisahkan bagian Kunci Jawaban di akhir dokumen jika ada heading "KUNCI JAWABAN"
    const keyHeadingMatch = questionSection.match(/\n\s*(?:KUNCI\s*JAWABAN|KUNCI\s*SOAL|JAWABAN\s*BENAR)\s*[:\-]?\s*\n/i);
    if (keyHeadingMatch && keyHeadingMatch.index !== undefined) {
        trailingKeySection = questionSection.slice(keyHeadingMatch.index);
        questionSection = questionSection.slice(0, keyHeadingMatch.index);
    }

    const externalKeyMap = parseAnswerKeyMap(externalKeyText || trailingKeySection);
    const lines = questionSection.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    const parsed = [];
    let current = null;
    let currentNum = 0;

    function pushCurrent() {
        if (!current) return;
        const opts = [current.opts.A || '', current.opts.B || '', current.opts.C || '', current.opts.D || ''];
        const hasEnoughOpts = opts.filter(Boolean).length >= 2;
        if (current.q && hasEnoughOpts) {
            let finalAns = current.answer;
            if (finalAns === null && externalKeyMap[currentNum] !== undefined) {
                finalAns = externalKeyMap[currentNum];
            }
            parsed.push({
                q: current.q,
                options: opts,
                answer: finalAns !== null ? finalAns : 0
            });
        }
    }

    for (const line of lines) {
        // Deteksi awal soal bernomor: "1. ..." atau "1) ..."
        const qMatch = line.match(/^(\d{1,3})\s*[.)]\s+(.+)$/);
        if (qMatch && !/^[A-Da-d]\s*[.)]/.test(line)) {
            pushCurrent();
            currentNum = parseInt(qMatch[1], 10);
            current = { q: qMatch[2].trim(), opts: {}, answer: null };
            continue;
        }

        if (!current) continue;

        // Deteksi Kunci Jawaban di bawah soal: "Kunci: B", "Jawaban: C", "Kunci Jawaban = A"
        const kMatch = line.match(/^(?:kunci(?:\s*jawaban)?|jawaban)\s*[:=\-]\s*([A-Da-d])\b/i);
        if (kMatch) {
            current.answer = letterToIdx[kMatch[1].toUpperCase()];
            continue;
        }

        // Deteksi Pilihan Ganda (bisa 1 baris per opsi atau beberapa opsi dalam 1 baris)
        const optMatches = [...line.matchAll(/(?:^|\s)([A-Da-d])\s*[.)]\s*(.+?)(?=(?:\s+[A-Da-d]\s*[.)]\s)|$)/g)];
        if (optMatches.length > 0 && /^[A-Da-d]\s*[.)]/.test(line)) {
            optMatches.forEach((m) => {
                const letter = m[1].toUpperCase();
                current.opts[letter] = m[2].trim();
            });
            continue;
        }

        // Lanjutan teks pertanyaan jika soal multi-baris (sebelum opsi A muncul)
        if (Object.keys(current.opts).length === 0) {
            current.q += ' ' + line;
        }
    }

    pushCurrent();
    return parsed;
}

async function importQuestionsFromWord() {
    const fileInput = document.getElementById('q-word-file');
    const keyFileInput = document.getElementById('q-word-key-file');
    const statusEl = document.getElementById('q-word-status');

    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
        statusEl.textContent = 'Pilih file Word (.docx) soal terlebih dahulu!';
        statusEl.className = 'text-[11px] text-red-600 font-bold';
        return;
    }

    if (typeof mammoth === 'undefined') {
        statusEl.textContent = 'Library pembaca Word gagal dimuat. Periksa koneksi internet Anda.';
        statusEl.className = 'text-[11px] text-red-600 font-bold';
        return;
    }

    try {
        statusEl.textContent = 'Membaca file Word...';
        statusEl.className = 'text-[11px] text-blue-700 font-semibold';

        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        let keyText = '';

        const keyFile = keyFileInput && keyFileInput.files && keyFileInput.files[0];
        if (keyFile) {
            const keyBuf = await keyFile.arrayBuffer();
            const keyRes = await mammoth.extractRawText({ arrayBuffer: keyBuf });
            keyText = keyRes.value || '';
        }

        const imported = parseWordQuestionsText(result.value || '', keyText);
        if (imported.length === 0) {
            statusEl.textContent = 'Tidak ditemukan soal valid. Pastikan formatnya 1. Pertanyaan, A.-D. Pilihan, dan Kunci: A/B/C/D.';
            statusEl.className = 'text-[11px] text-red-600 font-bold';
            return;
        }

        draftQuestions.push(...imported);
        renderDraftQuestionsList();
        fileInput.value = '';
        if (keyFileInput) keyFileInput.value = '';

        statusEl.textContent = `Berhasil mengimpor ${imported.length} soal dari Word! Klik "Simpan Bank Soal" untuk menyimpan.`;
        statusEl.className = 'text-[11px] text-emerald-700 font-bold';
        showTeacherToast(`${imported.length} soal berhasil diimpor dari file Word!`);
    } catch (err) {
        console.error(err);
        statusEl.textContent = 'Gagal membaca file Word (.docx). Pastikan file tidak rusak atau berformat .doc lama.';
        statusEl.className = 'text-[11px] text-red-600 font-bold';
    }
}

async function saveQuestionsToServer() {
    if (!editingQuestionsSubjectId) return;
    const idx = subjectsData.findIndex((s) => s.id === editingQuestionsSubjectId);
    if (idx === -1) return;

    if (isServerDbConnected) {
        try {
            const res = await fetch('./api/teacher-subjects', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-teacher-pin': activeTeacherPin
                },
                body: JSON.stringify({ id: editingQuestionsSubjectId, questions: draftQuestions })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                showTeacherToast((data && data.error) || 'Gagal menyimpan Bank Soal ke MongoDB.');
                return;
            }
            subjectsData = data.subjects;
            saveSubjectsConfig();
            closeModal('modal-manage-questions');
            showTeacherToast(`Bank Soal ${subjectsData[idx].name} (${draftQuestions.length} soal) tersimpan ke MongoDB!`);
            return;
        } catch (err) {
            showTeacherToast('Koneksi server bermasalah saat menyimpan soal.');
            return;
        }
    }

    subjectsData[idx].questions = draftQuestions;
    saveSubjectsConfig();
    closeModal('modal-manage-questions');
    showTeacherToast(`Bank Soal ${subjectsData[idx].name} (${draftQuestions.length} soal) berhasil disimpan!`);
}

function renderExamLogs() {
    const tbody = document.getElementById('exam-logs-tbody');
    const badge = document.getElementById('log-count-badge');
    const filterEl = document.getElementById('log-class-filter');
    if (!tbody || !badge) return;

    const selectedClass = filterEl ? filterEl.value : 'ALL';
    badge.textContent = examLogs.length;

    const filteredEntries = examLogs
        .map((log, idx) => ({ log, idx }))
        .filter(({ log }) => selectedClass === 'ALL' || String(log.sClass || '').toUpperCase() === selectedClass);

    if (filteredEntries.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="py-8 text-center text-slate-400 text-xs">
                    ${examLogs.length === 0 ? 'Belum ada data sesi ujian siswa yang tercatat.' : `Belum ada data pengumpulan untuk kelas ${escapeHtml(selectedClass)}.`}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filteredEntries.map(({ log, idx }) => {
        const isDanger = log.status.includes('Auto-Stop');
        const logId = log.id || `idx_${idx}`;
        return `
        <tr class="hover:bg-slate-50">
            <td class="py-3 px-4 font-mono text-xs text-slate-500">${escapeHtml(log.time)}</td>
            <td class="py-3 px-4 font-bold text-slate-800">${escapeHtml(log.name)}</td>
            <td class="py-3 px-4 font-semibold text-slate-600">${escapeHtml(log.sClass)}</td>
            <td class="py-3 px-4 text-slate-700">${escapeHtml(log.subject)}</td>
            <td class="py-3 px-4 font-bold ${isDanger ? 'text-red-600' : 'text-slate-700'}">${escapeHtml(log.violations)}</td>
            <td class="py-3 px-4">
                <div class="flex items-center gap-1.5">
                    <span class="font-bold text-indigo-700">${escapeHtml(log.score || '-')}</span>
                    <button onclick="editLogScore('${escapeHtml(logId)}', ${idx})" title="Input / Ubah Nilai" class="p-1 rounded bg-slate-100 hover:bg-indigo-100 text-slate-500 hover:text-indigo-700 text-[11px] transition">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                </div>
            </td>
            <td class="py-3 px-4">
                <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${isDanger ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}">
                    ${escapeHtml(log.status)}
                </span>
            </td>
        </tr>
        `;
    }).join('');
}

async function editLogScore(logId, idx) {
    const target = examLogs[idx];
    if (!target) return;
    const current = target.score && target.score !== '-' ? target.score : '';
    const input = prompt(`Masukkan hasil / nilai ujian untuk ${target.name} (${target.subject}):`, current);
    if (input === null) return;

    const newScore = input.trim() || '-';
    target.score = newScore;
    localStorage.setItem('exambro_smp_logs', JSON.stringify(examLogs));
    renderExamLogs();

    if (isServerDbConnected && target.id) {
        try {
            const res = await fetch('./api/logs', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-teacher-pin': activeTeacherPin
                },
                body: JSON.stringify({ id: target.id, score: newScore })
            });
            if (res.ok) {
                showTeacherToast(`Nilai ${target.name} berhasil disimpan ke MongoDB!`);
                return;
            }
        } catch (e) {}
    }
    showTeacherToast(`Nilai ${target.name} berhasil diperbarui!`);
}

async function openGformSyncModal() {
    if (!isServerDbConnected) {
        showTeacherToast('Fitur Auto-Nilai Google Form membutuhkan koneksi MongoDB.');
        return;
    }

    const codeBox = document.getElementById('gform-apps-script-code');
    codeBox.value = 'Memuat Sync Key dari server...';
    openModal('modal-gform-sync');

    try {
        const res = await fetch('./api/sync-gform-score', {
            headers: { 'x-teacher-pin': activeTeacherPin },
            cache: 'no-store'
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
            codeBox.value = '// Gagal memuat Sync Key: ' + ((data && data.error) || 'Error');
            return;
        }

        const apiUrl = new URL('./api/sync-gform-score', window.location.href).href;
        codeBox.value = `function onFormSubmit(e) {
  var named = e.namedValues || {};
  var name = '';
  var score = '';

  for (var key in named) {
    var k = key.toLowerCase();
    var val = named[key] ? named[key][0] : '';
    if (!name && k.indexOf('nama') !== -1) name = val;
    if (!score && (k === 'score' || k === 'skor' || k.indexOf('nilai') !== -1)) score = val;
  }

  if (!name || !score) return;

  UrlFetchApp.fetch('${apiUrl}', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      syncKey: '${data.syncKey}',
      name: name,
      score: score
    }),
    muteHttpExceptions: true
  });
}`;
    } catch (e) {
        codeBox.value = '// Gagal terhubung ke server.';
    }
}

async function copyAppsScriptCode() {
    const codeBox = document.getElementById('gform-apps-script-code');
    if (!codeBox || !codeBox.value.trim()) return;
    try {
        await copyTextToClipboard(codeBox.value);
        showTeacherToast('Kode Google Apps Script berhasil disalin!');
    } catch (e) {
        showTeacherToast('Gagal menyalin kode.');
    }
}

async function refreshExamLogs() {
    if (isServerDbConnected) {
        await fetchTeacherDataFromServer();
    } else {
        loadExamLogs();
    }
    renderExamLogs();
    showTeacherToast('Data log pengumpulan berhasil diperbarui.');
}

function mapLogsToExcelRows(logsList) {
    return logsList.map((log, idx) => ({
        'No': idx + 1,
        'Waktu': log.time || '-',
        'Nama Siswa': log.name || '-',
        'Kelas': log.sClass || '-',
        'No. Absen / NISN': log.nisn || '-',
        'Mata Pelajaran': log.subject || '-',
        'Pelanggaran': log.violations || '0/3',
        'Hasil / Nilai Ujian': log.score || '-',
        'Status Akhir': log.status || '-'
    }));
}

function createStyledWorksheet(rows) {
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
        { wch: 5 },
        { wch: 14 },
        { wch: 26 },
        { wch: 10 },
        { wch: 18 },
        { wch: 28 },
        { wch: 14 },
        { wch: 24 },
        { wch: 26 }
    ];
    return ws;
}

function exportExamLogsToExcel() {
    if (!examLogs || examLogs.length === 0) {
        showTeacherToast('Belum ada data hasil pengumpulan untuk diunduh.');
        return;
    }

    const filterEl = document.getElementById('log-class-filter');
    const selectedClass = filterEl ? filterEl.value : 'ALL';
    const targetLogs = selectedClass === 'ALL'
        ? [...examLogs].sort((a, b) => String(a.sClass || '').localeCompare(String(b.sClass || '')) || String(a.name || '').localeCompare(String(b.name || '')))
        : examLogs.filter((log) => String(log.sClass || '').toUpperCase() === selectedClass);

    if (targetLogs.length === 0) {
        showTeacherToast(`Belum ada data pengumpulan untuk kelas ${selectedClass}.`);
        return;
    }

    const today = new Date().toISOString().slice(0, 10);

    if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();

        if (selectedClass === 'ALL') {
            XLSX.utils.book_append_sheet(wb, createStyledWorksheet(mapLogsToExcelRows(targetLogs)), 'Rekap Semua');

            // Kelompokkan data per kelas dan buat sheet terpisah untuk masing-masing kelas
            const classGroups = {};
            targetLogs.forEach((log) => {
                const cls = String(log.sClass || 'Lainnya').trim().toUpperCase() || 'Lainnya';
                if (!classGroups[cls]) classGroups[cls] = [];
                classGroups[cls].push(log);
            });

            Object.keys(classGroups).sort().forEach((cls) => {
                const safeSheetName = cls.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Kelas';
                XLSX.utils.book_append_sheet(wb, createStyledWorksheet(mapLogsToExcelRows(classGroups[cls])), safeSheetName);
            });

            XLSX.writeFile(wb, `Rekap-Ujian-Per-Kelas-Exambro-SMP-${today}.xlsx`);
            showTeacherToast('File Excel (.xlsx) terpisah per kelas berhasil diunduh!');
        } else {
            const safeSheetName = `Kelas ${selectedClass}`.replace(/[\\/?*[\]:]/g, '').slice(0, 31);
            XLSX.utils.book_append_sheet(wb, createStyledWorksheet(mapLogsToExcelRows(targetLogs)), safeSheetName);
            XLSX.writeFile(wb, `Rekap-Ujian-Kelas-${selectedClass}-Exambro-SMP-${today}.xlsx`);
            showTeacherToast(`File Excel (.xlsx) kelas ${selectedClass} berhasil diunduh!`);
        }
        return;
    }

    // Fallback ke CSV (UTF-8 BOM) jika library SheetJS tidak termuat
    const rows = mapLogsToExcelRows(targetLogs);
    const headers = Object.keys(rows[0]);
    const csvLines = [
        headers.join(','),
        ...rows.map((row) =>
            headers.map((h) => `"${String(row[h]).replace(/"/g, '""')}"`).join(',')
        )
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedClass === 'ALL'
        ? `Rekap-Ujian-Per-Kelas-Exambro-SMP-${today}.csv`
        : `Rekap-Ujian-Kelas-${selectedClass}-Exambro-SMP-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showTeacherToast('File CSV hasil pengumpulan berhasil diunduh!');
}

async function clearExamLogs() {
    if (isServerDbConnected) {
        try {
            const res = await fetch('./api/logs', {
                method: 'DELETE',
                headers: { 'x-teacher-pin': activeTeacherPin }
            });
            if (!res.ok) {
                showTeacherToast('Gagal menghapus log di MongoDB.');
                return;
            }
        } catch (e) {
            showTeacherToast('Koneksi server bermasalah saat menghapus log.');
            return;
        }
    }

    examLogs = [];
    localStorage.removeItem('exambro_smp_logs');
    renderExamLogs();
    showTeacherToast('Log pemantauan pelanggaran telah dibersihkan.');
}

function showTeacherToast(msg) {
    const toast = document.getElementById('teacher-toast');
    document.getElementById('teacher-toast-text').textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 4000);
}

// ==========================================
// FITUR EKSPOR PAKET SISWA (STANDALONE HTML & LINK)
// ==========================================
async function downloadStudentApp() {
    try {
        const [htmlRes, cssRes, cfgRes, studentRes, appRes] = await Promise.all([
            fetch('./index.html'),
            fetch('./css/style.css'),
            fetch('./js/config.js'),
            fetch('./js/student.js'),
            fetch('./js/app.js')
        ]);

        if (!htmlRes.ok || !cssRes.ok || !cfgRes.ok || !studentRes.ok || !appRes.ok) {
            throw new Error('Gagal memuat berkas aplikasi.');
        }

        let html = await htmlRes.text();
        const css = await cssRes.text();
        let cfgJs = await cfgRes.text();
        const studentJs = await studentRes.text();
        const appJs = await appRes.text();

        const configJson = JSON.stringify(subjectsData);
        cfgJs = cfgJs.replace(
            'const EMBEDDED_CONFIG = null; // __EMBEDDED_CONFIG_PLACEHOLDER__',
            `const EMBEDDED_CONFIG = ${configJson};`
        );
        cfgJs = cfgJs.replace(
            'const IS_STUDENT_STANDALONE = false; // __STANDALONE_FLAG_PLACEHOLDER__',
            'const IS_STUDENT_STANDALONE = true;'
        );

        html = html.replace(
            '<link rel="stylesheet" href="./css/style.css">',
            `<style>\n${css}\n</style>`
        );
        html = html.replace(
            /<script src="\.\/js\/config\.js(?:\?v=\d+)?"><\/script>\s*<script src="\.\/js\/student\.js(?:\?v=\d+)?"><\/script>\s*<script src="\.\/js\/app\.js(?:\?v=\d+)?"><\/script>/,
            `<script>\n${cfgJs}\n\n${studentJs}\n\n${appJs}\n</script>`
        );

        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Exambro-Siswa-SMP-Merdeka.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showTeacherToast('File Exambro-Siswa-SMP-Merdeka.html berhasil diunduh! Siap dibagikan ke HP siswa.');
    } catch (e) {
        showTeacherToast('Ekspor file mandiri memerlukan akses web/server (HTTP/HTTPS). Gunakan tombol "Salin Link Ujian Siswa" jika dibuka offline.');
    }
}

async function copyShareableStudentLink() {
    try {
        const encoded = encodeConfigBase64(subjectsData);
        const studentBaseUrl = new URL('./', window.location.href).href.split('#')[0];
        const shareUrl = `${studentBaseUrl}#cfg=${encoded}`;

        await copyTextToClipboard(shareUrl);
        showTeacherToast('Link Ujian Siswa (tanpa akses Portal Guru) berhasil disalin ke clipboard!');
    } catch (e) {
        showTeacherToast('Gagal membuat tautan konfigurasi.');
    }
}
