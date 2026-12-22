const { getDb, ensureSeededSubjects, verifyTeacherRequest, handleApiError } = require('../lib/mongodb');

module.exports = async function handler(req, res) {
    try {
        const db = await getDb();
        const authorized = await verifyTeacherRequest(req, db);
        if (!authorized) {
            return res.status(401).json({ ok: false, error: 'Akses ditolak. PIN guru tidak valid.' });
        }

        const col = await ensureSeededSubjects(db);

        if (req.method === 'GET') {
            const subjects = await col.find({}, { projection: { _id: 0 } }).sort({ order: 1, name: 1 }).toArray();
            return res.status(200).json({ ok: true, subjects });
        }

        if (req.method === 'PUT') {
            const { id, title, gformUrl, token, duration, maxViolations, active, questions } = req.body || {};
            if (!id) {
                return res.status(400).json({ ok: false, error: 'ID mata pelajaran wajib diisi.' });
            }

            const updateFields = { updatedAt: new Date() };

            // Jika menyimpan Bank Soal saja
            if (Array.isArray(questions)) {
                updateFields.questions = questions.map((item) => ({
                    q: String(item.q || '').trim(),
                    options: Array.isArray(item.options) ? item.options.slice(0, 5).map((o) => String(o || '').trim()) : [],
                    answer: Math.max(0, parseInt(item.answer, 10) || 0)
                })).filter((item) => item.q && item.options.length >= 2);
            }

            // Jika menyimpan pengaturan umum mapel
            if (token !== undefined) {
                const cleanToken = String(token || '').trim().toUpperCase();
                if (!cleanToken) {
                    return res.status(400).json({ ok: false, error: 'Token ujian tidak boleh kosong.' });
                }
                updateFields.title = String(title || '').trim();
                updateFields.gformUrl = String(gformUrl || '').trim();
                updateFields.token = cleanToken;
                updateFields.duration = Math.min(240, Math.max(5, parseInt(duration, 10) || 60));
                updateFields.maxViolations = Math.min(10, Math.max(1, parseInt(maxViolations, 10) || 3));
                updateFields.active = Boolean(active);
            }

            const result = await col.updateOne({ id: String(id) }, { $set: updateFields });
            if (result.matchedCount === 0) {
                return res.status(404).json({ ok: false, error: 'Mata pelajaran tidak ditemukan.' });
            }

            const subjects = await col.find({}, { projection: { _id: 0 } }).sort({ order: 1, name: 1 }).toArray();
            return res.status(200).json({ ok: true, subjects });
        }

        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    } catch (err) {
        return handleApiError(res, err);
    }
};
