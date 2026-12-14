const { isDeepStrictEqual } = require('node:util');
const products = require('./products.json');
const { db } = require('../server/admin');

async function seed() {
    const project = process.env.FIREBASE_PROJECT_ID;
    if (!process.env.FIRESTORE_EMULATOR_HOST && process.argv[2] !== '--confirm=' + project) {
        throw new Error('Pass --confirm=<project-id> to write to the selected Firebase project.');
    }
    const refs = products.map(item => db.collection('products').doc(item.id));
    const count = await db.runTransaction(async tx => {
        const docs = await tx.getAll(...refs);
        let created = 0;
        docs.forEach((doc, i) => {
            if (!doc.exists) {
                tx.create(doc.ref, products[i]);
                created++;
            } else if (!isDeepStrictEqual(doc.data(), products[i])) {
                throw new Error('Existing product differs: ' + doc.id + '. No products written.');
            }
        });
        return created;
    });
    console.log('Catalog checked:', products.length, 'created:', count);
}

seed().catch(error => {
    console.error(error.code || 'Seed failed. Check project confirmation, permissions and conflicting IDs.');
    process.exitCode = 1;
});
