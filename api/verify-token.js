const { getDb, ensureSeededSubjects, handleApiError } = require('../lib/mongodb');

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    try {
        const { subjectId, token } = req.body || {};
        if (!subjectId || !token) {
            return res.status(400).json({ ok: false, error: 'Mata pelajaran dan token wajib diisi.' });
        }

        const db = await getDb();
        const col = await ensureSeededSubjects(db);
        const subject = await col.findOne({ id: String(subjectId) }, { projection: { _id: 0 } });

        if (!subject) {
            return res.status(404).json({ ok: false, error: 'Mata pelajaran tidak ditemukan.' });
        }
        if (!subject.active) {
            return res.status(403).json({ ok: false, error: 'Ujian untuk mata pelajaran ini sedang dinonaktifkan oleh guru!' });
        }

        const cleanInput = String(token).trim().toUpperCase();
        const cleanExpected = String(subject.token || '').trim().toUpperCase();

        if (cleanInput !== cleanExpected) {
            return res.status(401).json({ ok: false, error: 'Token Ujian salah! Minta token yang benar kepada pengawas/guru.' });
        }

        // Hapus token dan kunci jawaban (answer) sebelum dikirim ke browser siswa
        const safeQuestions = Array.isArray(subject.questions)
            ? subject.questions.map((q) => ({
                  q: q.q,
                  options: Array.isArray(q.options) ? q.options : []
              }))
            : [];

        const { token: _secretToken, questions: _rawQuestions, ...safeSubject } = subject;
        safeSubject.questions = safeQuestions;

        return res.status(200).json({ ok: true, subject: safeSubject });
    } catch (err) {
        return handleApiError(res, err);
    }
};
