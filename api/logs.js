const { getDb, verifyTeacherRequest, handleApiError } = require('../lib/mongodb');

module.exports = async function handler(req, res) {
    try {
        const db = await getDb();
        const col = db.collection('exam_logs');

        if (req.method === 'POST') {
            const { id, time, name, sClass, nisn, subject, subjectId, violations, status, score, answers } = req.body || {};
            if (!name || !sClass || !subject || !status) {
                return res.status(400).json({ ok: false, error: 'Data log tidak lengkap.' });
            }

            let finalScore = String(score || '-').slice(0, 60);

            // Jika siswa mengirim jawaban Bank Soal Internal, hitung nilai di server: setiap soal benar x 2
            if (subjectId && answers && typeof answers === 'object') {
                const subjDoc = await db.collection('subjects').findOne({ id: String(subjectId) });
                if (subjDoc && Array.isArray(subjDoc.questions) && subjDoc.questions.length > 0) {
                    let correct = 0;
                    const total = subjDoc.questions.length;
                    subjDoc.questions.forEach((q, idx) => {
                        const chosen = answers[idx];
                        if (chosen !== undefined && chosen !== null && parseInt(chosen, 10) === parseInt(q.answer, 10)) {
                            correct++;
                        }
                    });
                    const points = correct * 2;
                    finalScore = `${points} (${correct}/${total} benar)`;
                }
            }

            // Jika soal dari Google Form, cek apakah nilai sudah dikirim duluan oleh Apps Script
            if (finalScore === 'Tersubmit di Google Form') {
                const normName = String(name).trim().toLowerCase().replace(/\s+/g, ' ');
                const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
                const pending = await db.collection('pending_scores').findOne(
                    { normName, createdAt: { $gte: thirtyMinsAgo } },
                    { sort: { createdAt: -1 } }
                );
                if (pending && pending.score) {
                    finalScore = String(pending.score).slice(0, 60);
                }
            }

            const entry = {
                id: String(id || `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`).slice(0, 60),
                time: String(time || ''),
                name: String(name).slice(0, 120),
                sClass: String(sClass).slice(0, 30),
                nisn: String(nisn || '').slice(0, 40),
                subject: String(subject).slice(0, 120),
                violations: String(violations || '0/3').slice(0, 20),
                status: String(status).slice(0, 60),
                score: finalScore,
                createdAt: new Date()
            };

            await col.insertOne(entry);
            return res.status(201).json({ ok: true, score: finalScore });
        }

        if (req.method === 'GET') {
            const authorized = await verifyTeacherRequest(req, db);
            if (!authorized) {
                return res.status(401).json({ ok: false, error: 'PIN guru tidak valid.' });
            }

            const logs = await col
                .find({}, { projection: { _id: 0 } })
                .sort({ createdAt: -1 })
                .limit(300)
                .toArray();

            return res.status(200).json({ ok: true, logs });
        }

        if (req.method === 'PUT') {
            const authorized = await verifyTeacherRequest(req, db);
            if (!authorized) {
                return res.status(401).json({ ok: false, error: 'PIN guru tidak valid.' });
            }

            const { id, score } = req.body || {};
            if (!id) {
                return res.status(400).json({ ok: false, error: 'ID log wajib diisi.' });
            }

            await col.updateOne(
                { id: String(id) },
                { $set: { score: String(score || '-').slice(0, 60), updatedAt: new Date() } }
            );
            return res.status(200).json({ ok: true });
        }

        if (req.method === 'DELETE') {
            const authorized = await verifyTeacherRequest(req, db);
            if (!authorized) {
                return res.status(401).json({ ok: false, error: 'PIN guru tidak valid.' });
            }

            await col.deleteMany({});
            return res.status(200).json({ ok: true });
        }

        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    } catch (err) {
        return handleApiError(res, err);
    }
};
