import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

export const money = value => "$" + value.toFixed(2);

export function useProducts() {
    const [catalog, setCatalog] = useState({ products: [], loading: true });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const fail = () => setCatalog({ products: [], error: true });
        return onSnapshot(collection(db, 'products'), snapshot => {
            const products = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            const valid = products.every(item =>
                typeof item.title === 'string' && typeof item.category === 'string' &&
                typeof item.description === 'string' && typeof item.image === 'string' &&
                Number.isFinite(item.price) && item.price >= 0 &&
                Number.isInteger(item.rating) && item.rating >= 0 && item.rating <= 5
            );
            if (valid) setCatalog({ products });
            else fail();
        }, fail);
    }, [attempt]);

    function retry() {
        setCatalog({ products: [], loading: true });
        setAttempt(value => value + 1);
    }
    return { ...catalog, retry };
}
