const { auth, db } = require('../server/admin');
const { FieldValue } = require('firebase-admin/firestore');

function conflict() {
    throw Object.assign(new Error('Review the current basket.'), { status: 409 });
}

module.exports = async function orders(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).end();
    const bearer = req.headers.authorization?.match(/^Bearer (\S+)$/);
    if (!bearer) return res.status(401).end();
    let user;
    try {
        user = await auth.verifyIdToken(bearer[1], true);
    } catch {
        return res.status(401).end();
    }
    if (user.email_verified !== true) return res.status(403).end();
    const { requestId, items } = req.body || {};
    if (typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(requestId) ||
        !Array.isArray(items) || !items.length || items.length > 100) return res.status(400).end();

    const owner = db.collection('users').doc(user.uid);
    const order = owner.collection('orders').doc(requestId);
    try {
        await db.runTransaction(async tx => {
            // Retrying a completed request must leave any later basket untouched.
            if ((await tx.get(order)).exists) return;
            const basket = await tx.get(owner.collection('basket').limit(101));
            if (basket.size !== items.length) conflict();
            const products = await tx.getAll(...basket.docs.map(row => db.collection('products').doc(row.id)));
            const lines = basket.docs.map((row, index) => {
                const product = products[index].data();
                const quantity = row.get('quantity');
                const expected = items.find(item => item?.id === row.id);
                if (!product || !expected || quantity !== expected.quantity ||
                    !Number.isInteger(quantity) || quantity < 1 || quantity > 99 ||
                    !Number.isFinite(product.price) || product.price < 0) conflict();
                // Client values are only a stale-check. The catalog sets the unit price.
                const unitCents = Math.round(product.price * 100);
                if (expected.unitCents !== unitCents) conflict();
                return { id: row.id, title: product.title, image: product.image, unitCents, quantity };
            });
            const totalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0);
            if (!Number.isSafeInteger(totalCents)) conflict();
            tx.create(order, {
                items: lines, totalCents, currency: 'USD', status: 'Demo placed',
                createdAt: FieldValue.serverTimestamp()
            });
            basket.docs.forEach(row => tx.delete(row.ref));
        });
        return res.status(200).json({ orderId: order.id });
    } catch (error) {
        return res.status(error.status === 409 ? 409 : 503).end();
    }
};
