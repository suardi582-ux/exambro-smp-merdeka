const { getDb, getStoredTeacherPin, handleApiError } = require('../lib/mongodb');

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    try {
        const db = await getDb();
        const { action, pin, oldPin, newPin } = req.body || {};

        if (action === 'change-pin') {
            const currentPin = await getStoredTeacherPin(db);
            if (String(oldPin || '').trim() !== currentPin) {
                return res.status(401).json({ ok: false, error: 'PIN lama tidak sesuai!' });
            }
            const cleanNew = String(newPin || '').trim();
            if (cleanNew.length < 4) {
                return res.status(400).json({ ok: false, error: 'PIN baru minimal 4 karakter.' });
            }

            await db.collection('settings').updateOne(
                { _id: 'teacher_config' },
                { $set: { pin: cleanNew, updatedAt: new Date() } },
                { upsert: true }
            );
            return res.status(200).json({ ok: true });
        }

        // Default action: login
        const storedPin = await getStoredTeacherPin(db);
        if (String(pin || '').trim() !== storedPin) {
            return res.status(401).json({ ok: false, error: 'PIN salah! Silakan periksa kembali PIN Anda.' });
        }

        return res.status(200).json({ ok: true });
    } catch (err) {
        return handleApiError(res, err);
    }
};
