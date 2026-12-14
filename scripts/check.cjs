const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, connectFirestoreEmulator, doc, setDoc, getDocFromServer, deleteDoc,
    onSnapshot, collection, getDocsFromServer, setLogLevel } = require('firebase/firestore');
const products = require('./products.json');

process.env.FIREBASE_PROJECT_ID = 'demo-giftlane';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('../server/admin');
setLogLevel('silent');

function client(name) {
    const app = initializeApp({ projectId: 'demo-giftlane', apiKey: 'demo-key' }, name);
    const auth = getAuth(app);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    return { db, auth };
}

const denied = task => assert.rejects(task, { code: 'permission-denied' });

async function check() {
    const a = client('a'), b = client('b'), otherDevice = client('device');
    const catalog = await getDocsFromServer(collection(a.db, 'products'));
    assert.deepEqual(catalog.docs.map(d => d.data()), products);
    await denied(setDoc(doc(a.db, 'products/001'), { price: 1 }));
    const email = randomUUID() + '@example.com';
    const password = randomUUID();
    const { user } = await createUserWithEmailAndPassword(a.auth, email, password);
    const path = 'users/' + user.uid;
    const basket = path + '/basket/001', wishlist = path + '/wishlist/001';
    const order = path + '/orders/test';
    const item = doc(a.db, basket);
    const data = { productId: '001', quantity: 2 };
    await denied(getDocFromServer(doc(b.db, basket)));
    await createUserWithEmailAndPassword(b.auth, randomUUID() + '@example.com', randomUUID());
    await signInWithEmailAndPassword(otherDevice.auth, email, password);
    const sync = new Promise((resolve, reject) => {
        const stop = onSnapshot(doc(otherDevice.db, basket), snapshot => {
            if (snapshot.data()?.quantity === 2) { stop(); resolve(); }
        }, reject);
    });
    await setDoc(item, data);
    await sync;
    await setDoc(doc(a.db, wishlist), { productId: '001' });
    assert.equal((await getDocFromServer(doc(otherDevice.db, wishlist))).exists(), true);
    for (const ref of [basket, wishlist, order]) {
        await denied(getDocFromServer(doc(b.db, ref)));
        await denied(deleteDoc(doc(b.db, ref)));
    }
    for (const quantity of [0, -1, 1.5, 100, '1']) await denied(setDoc(item, { ...data, quantity }));
    await denied(setDoc(item, { ...data, price: 0 }));
    await denied(setDoc(item, { ...data, productId: '002' }));
    await denied(setDoc(doc(a.db, path + '/basket/999'), { productId: '999', quantity: 1 }));
    await denied(setDoc(doc(a.db, wishlist), data));
    await denied(setDoc(doc(a.db, 'products/001'), { price: 1 }));
    await denied(getDocFromServer(doc(a.db, order)));
    await denied(setDoc(doc(a.db, order), { total: 1 }));
    await deleteDoc(doc(a.db, wishlist));
    await deleteDoc(item);
    await setDoc(item, data);
    await admin.auth.updateUser(user.uid, { emailVerified: true });
    await user.getIdToken(true);
    await getDocFromServer(doc(a.db, order));
    await denied(setDoc(doc(a.db, order), { total: 1 }));
    const orders = require('../api/orders');
    const requestId = randomUUID();
    async function call(person, price = 3999) {
        const headers = person ? { authorization: 'Bearer ' + await person.getIdToken() } : {};
        const body = { requestId, totalCents: 1, items: [{ id: '001', quantity: 2, unitCents: price }] };
        return orders({ method: 'POST', headers, body }, {
            setHeader() {}, status(code) { return { end: () => code, json: () => code }; }
        });
    }
    assert.equal(await call(null), 401);
    assert.equal(await call(b.auth.currentUser), 403);
    assert.equal(await call(user, 1), 409);
    assert.equal((await getDocFromServer(item)).data().quantity, 2);
    assert.deepEqual(await Promise.all([call(user), call(user)]), [200, 200]);
    assert.equal((await getDocFromServer(item)).exists(), false);
    const history = await getDocsFromServer(collection(a.db, path + '/orders'));
    assert.equal(history.size, 1);
    assert.equal(history.docs[0].data().totalCents, 7998);
    assert.equal(history.docs[0].data().items[0].title, products[0].title);
    await denied(getDocFromServer(doc(b.db, path + '/orders/' + requestId)));
    console.log('PASS: authenticated server, price integrity, concurrent replay, atomic basket and order history');
    console.log('PASS: catalog equality, realtime cross-device sync, owner reads/writes, invalid fields, quantity bounds, isolation, order rules');
}

setTimeout(() => { console.error('Emulator check timed out'); process.exit(1); }, 50000).unref();
check().then(() => process.exit(0)).catch(error => {
    console.error(error.code || error.name, error.stack?.split('\n').filter(line => line.includes('check.cjs')));
    process.exit(1);
});
