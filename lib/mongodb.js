const { MongoClient } = require('mongodb');

const DEFAULT_SUBJECTS = [
    { id: 'pai', name: 'Pendidikan Agama & Budi Pekerti', icon: 'fa-mosque', color: 'emerald', title: 'Sumatif Tengah Semester - PAI', gformUrl: '', token: 'PAI2026', duration: 60, maxViolations: 3, active: true, order: 1 },
    { id: 'ppkn', name: 'Pendidikan Pancasila', icon: 'fa-landmark', color: 'red', title: 'Sumatif Tengah Semester - Pend. Pancasila', gformUrl: '', token: 'PPKN26', duration: 60, maxViolations: 3, active: true, order: 2 },
    { id: 'bindo', name: 'Bahasa Indonesia', icon: 'fa-book', color: 'blue', title: 'Sumatif Tengah Semester - B. Indonesia', gformUrl: '', token: 'INDO26', duration: 90, maxViolations: 3, active: true, order: 3 },
    { id: 'mtk', name: 'Matematika', icon: 'fa-square-root-variable', color: 'indigo', title: 'Sumatif Tengah Semester - Matematika', gformUrl: '', token: 'MTK26', duration: 90, maxViolations: 3, active: true, order: 4 },
    { id: 'ipa', name: 'Ilmu Pengetahuan Alam (IPA)', icon: 'fa-atom', color: 'teal', title: 'Sumatif Tengah Semester - IPA', gformUrl: '', token: 'IPA26', duration: 75, maxViolations: 3, active: true, order: 5 },
    { id: 'ips', name: 'Ilmu Pengetahuan Sosial (IPS)', icon: 'fa-earth-asia', color: 'amber', title: 'Sumatif Tengah Semester - IPS', gformUrl: '', token: 'IPS26', duration: 60, maxViolations: 3, active: true, order: 6 },
    { id: 'bing', name: 'Bahasa Inggris', icon: 'fa-language', color: 'sky', title: 'Sumatif Tengah Semester - B. Inggris', gformUrl: '', token: 'ENG26', duration: 75, maxViolations: 3, active: true, order: 7 },
    { id: 'pjok', name: 'PJOK', icon: 'fa-person-running', color: 'orange', title: 'Sumatif Tengah Semester - PJOK', gformUrl: '', token: 'PJOK26', duration: 45, maxViolations: 3, active: true, order: 8 },
    { id: 'inf', name: 'Informatika', icon: 'fa-laptop-code', color: 'violet', title: 'Sumatif Tengah Semester - Informatika', gformUrl: '', token: 'INFO26', duration: 60, maxViolations: 3, active: true, order: 9 },
    { id: 'seni', name: 'Seni Budaya', icon: 'fa-palette', color: 'pink', title: 'Sumatif Tengah Semester - Seni Budaya', gformUrl: '', token: 'SENI26', duration: 45, maxViolations: 3, active: true, order: 10 },
    { id: 'prakarya', name: 'Prakarya', icon: 'fa-compass-drafting', color: 'lime', title: 'Sumatif Tengah Semester - Prakarya', gformUrl: '', token: 'PRA26', duration: 45, maxViolations: 3, active: true, order: 11 },
    { id: 'mulok', name: 'Muatan Lokal / Bahasa Daerah', icon: 'fa-scroll', color: 'cyan', title: 'Sumatif Tengah Semester - Mulok', gformUrl: '', token: 'MULOK26', duration: 45, maxViolations: 3, active: true, order: 12 }
];

let cached = globalThis.__mongoCache;
if (!cached) {
    cached = globalThis.__mongoCache = { client: null, promise: null };
}

async function getDb() {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        const err = new Error('MONGODB_URI belum dikonfigurasi.');
        err.code = 'NO_DB';
        throw err;
    }

    if (!cached.client) {
        if (!cached.promise) {
            const client = new MongoClient(uri, {
                maxPoolSize: 5,
                serverSelectionTimeoutMS: 5000
            });
            cached.promise = client.connect().then((connected) => {
                cached.client = connected;
                return connected;
            });
        }
        try {
            await cached.promise;
        } catch (err) {
            cached.promise = null;
            throw err;
        }
    }

    const dbName = process.env.MONGODB_DB || 'exambro_smp';
    return cached.client.db(dbName);
}

async function ensureSeededSubjects(db) {
    const col = db.collection('subjects');
    const count = await col.countDocuments();
    if (count === 0) {
        await col.insertMany(DEFAULT_SUBJECTS);
    }
    return col;
}

async function getStoredTeacherPin(db) {
    const settings = db.collection('settings');
    const doc = await settings.findOne({ _id: 'teacher_config' });
    if (!doc || !doc.pin) {
        await settings.updateOne(
            { _id: 'teacher_config' },
            { $setOnInsert: { pin: '1234', updatedAt: new Date() } },
            { upsert: true }
        );
        return '1234';
    }
    return String(doc.pin);
}

async function verifyTeacherRequest(req, db) {
    const pin = String(req.headers['x-teacher-pin'] || '').trim();
    if (!pin) return false;
    const storedPin = await getStoredTeacherPin(db);
    return pin === storedPin;
}

function handleApiError(res, err) {
    if (err && err.code === 'NO_DB') {
        return res.status(503).json({ ok: false, code: 'NO_DB', error: 'Database MongoDB belum terhubung.' });
    }
    console.error('API Error:', err);
    return res.status(500).json({ ok: false, error: 'Terjadi kesalahan pada server.' });
}

module.exports = {
    DEFAULT_SUBJECTS,
    getDb,
    ensureSeededSubjects,
    getStoredTeacherPin,
    verifyTeacherRequest,
    handleApiError
};
