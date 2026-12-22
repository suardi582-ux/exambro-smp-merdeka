const crypto = require('crypto');
const { getDb, verifyTeacherRequest, handleApiError } = require('../lib/mongodb');

async function getOrCreateSyncKey(db) {
    const settings = db.collection('settings');
    const doc = await settings.findOne({ _id: 'gform_sync' });
    if (doc && doc.syncKey) {
        return doc.syncKey;
    }
    const syncKey = 'exambro_' + crypto.randomBytes(12).toString('hex');
    await settings.updateOne(
        { _id: 'gform_sync' },
        { $set: { syncKey, updatedAt: new Date() } },
        { upsert: true }
    );
    return syncKey;
}

function normalizeName(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

module.exports = async function handler(req, res) {
    try {
        const db = await getDb();

        if (req.method === 'GET') {
            const authorized = await verifyTeacherRequest(req, db);
            if (!authorized) {
                return res.status(401).json({ ok: false, error: 'PIN guru tidak valid.' });
            }
            const syncKey = await getOrCreateSyncKey(db);
            return res.status(200).json({ ok: true, syncKey });
        }

        if (req.method === 'POST') {
            const body = req.body || {};
            const providedKey = String(req.headers['x-sync-key'] || body.syncKey || '').trim();
            const expectedKey = await getOrCreateSyncKey(db);

            if (!providedKey || providedKey !== expectedKey) {
                return res.status(401).json({ ok: false, error: 'Sync Key tidak valid.' });
            }

            const rawName = String(body.name || '').trim();
            const rawScore = String(body.score ?? '').trim();
            const rawClass = String(body.sClass || '').trim();
            const rawSubject = String(body.subject || '').trim();

            if (!rawName || !rawScore) {
                return res.status(400).json({ ok: false, error: 'Nama siswa dan nilai wajib diisi.' });
            }

            const normName = normalizeName(rawName);
            const logsCol = db.collection('exam_logs');
            const pendingCol = db.collection('pending_scores');

            // Simpan ke pending_scores (berlaku 30 menit jika log Exambro baru masuk setelah Form disubmit)
            await pendingCol.insertOne({
                normName,
                name: rawName,
                sClass: rawClass,
                subject: rawSubject,
                score: rawScore,
                createdAt: new Date()
            });

            // Cari log terbaru siswa di exam_logs dan langsung perbarui nilainya
            const recentLogs = await logsCol
                .find({})
                .sort({ createdAt: -1 })
                .limit(100)
                .toArray();

            const match = recentLogs.find((item) => {
                const sameName = normalizeName(item.name) === normName;
                const sameSubject = !rawSubject || normalizeName(item.subject).includes(normalizeName(rawSubject)) || normalizeName(rawSubject).includes(normalizeName(item.subject));
                return sameName && sameSubject;
            });

            if (match) {
                await logsCol.updateOne(
                    { _id: match._id },
                    { $set: { score: rawScore, updatedAt: new Date() } }
                );
            }

            return res.status(200).json({ ok: true, updatedExistingLog: Boolean(match) });
        }

        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    } catch (err) {
        return handleApiError(res, err);
    }
};
