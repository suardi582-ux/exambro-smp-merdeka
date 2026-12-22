const { getDb, ensureSeededSubjects, handleApiError } = require('../lib/mongodb');

module.exports = async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    try {
        const db = await getDb();
        const col = await ensureSeededSubjects(db);
        const docs = await col
            .find(
                {},
                {
                    projection: {
                        _id: 0,
                        id: 1,
                        name: 1,
                        icon: 1,
                        color: 1,
                        title: 1,
                        duration: 1,
                        maxViolations: 1,
                        active: 1,
                        order: 1
                    }
                }
            )
            .sort({ order: 1, name: 1 })
            .toArray();

        return res.status(200).json({ ok: true, subjects: docs });
    } catch (err) {
        return handleApiError(res, err);
    }
};
