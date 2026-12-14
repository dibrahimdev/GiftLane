import { createContext, useContext, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, runTransaction, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { useAuth } from './AuthContext';
import { useProducts } from './products';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

// The provider is keyed by owner in App.js. New accounts always start with fresh state.
function useList(uid, name, attempt) {
    const key = 'amazon_' + name + '_guest';
    const [list, setList] = useState(() => {
        if (uid) return null;
        try {
            const saved = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    });
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!uid) return;
        setFailed(false);
        return onSnapshot(collection(db, 'users', uid, name), snapshot => {
            setList(snapshot.docs.map(item => name === 'basket'
                ? { id: item.id, quantity: item.data().quantity }
                : item.id));
        }, () => setFailed(true));
    }, [uid, name, attempt]);

    useEffect(() => {
        if (uid) return;
        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch {
            // Shopping still works in memory if the browser blocks storage.
        }
    }, [key, uid, list]);
    return [list, setList, failed];
}

export function ShopProvider({ children }) {
    const { currentUser } = useAuth();
    const uid = currentUser?.uid;
    const catalog = useProducts();
    const [attempt, setAttempt] = useState(0);
    const [saved, setSaved, wishlistError] = useList(uid, 'wishlist', attempt);
    const [items, setItems, basketError] = useList(uid, 'basket', attempt);
    const [message, setMessage] = useState('');
    const [pending, setPending] = useState(0);
    const validId = id => catalog.products.some(product => product.id === id);
    const wishlist = (saved || []).filter(validId);
    const basket = (items || []).filter(item => validId(item?.id) &&
        Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99);
    const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);
    const failed = wishlistError || basketError;

    async function save(operation) {
        setMessage('');
        setPending(n => n + 1);
        try {
            await operation();
        } catch {
            setMessage('Could not save this change. Check your connection and retry.');
        } finally {
            setPending(n => n - 1);
        }
    }

    function toggleWishlist(id) {
        if (!uid) {
            setSaved(previous => previous.includes(id)
                ? previous.filter(saved => saved !== id)
                : [...previous, id]);
            return;
        }
        const ref = doc(db, 'users', uid, 'wishlist', id);
        save(() => runTransaction(db, async tx => {
            const item = await tx.get(ref);
            if (item.exists()) tx.delete(ref);
            else tx.set(ref, { productId: id });
        }));
    }

    function changeQuantity(id, amount) {
        const next = value => Math.min(99, Math.max(0, value + amount));
        if (!uid) {
            setItems(previous => {
                const quantity = next(previous.find(item => item?.id === id)?.quantity || 0);
                const other = previous.filter(item => item?.id !== id);
                return quantity ? [...other, { id, quantity }] : other;
            });
            return;
        }
        const ref = doc(db, 'users', uid, 'basket', id);
        save(() => runTransaction(db, async tx => {
            const item = await tx.get(ref);
            const quantity = next(item.exists() ? item.data().quantity : 0);
            if (quantity) tx.set(ref, { productId: id, quantity });
            else tx.delete(ref);
        }));
    }

    function clearBasket() {
        if (!uid) return setItems([]);
        save(() => {
            const batch = writeBatch(db);
            items.forEach(item => batch.delete(doc(db, 'users', uid, 'basket', item.id)));
            return batch.commit();
        });
    }

    return (
        <ShopContext.Provider value={{
            products: catalog.products, wishlist, toggleWishlist, basket, basketCount,
            changeQuantity, clearBasket, saving: pending > 0,
            loading: catalog.loading || (!failed && (!items || !saved)),
            catalogError: catalog.error, retry: catalog.retry, failed
        }}>
            {failed && <div className="shop_notice" role="alert">Shopping sync unavailable.{' '}
                <button onClick={() => setAttempt(n => n + 1)}>Retry sync</button>
            </div>}
            {message && <div className="shop_notice" role="alert">{message}</div>}
            {children}
        </ShopContext.Provider>
    );
}

export function CatalogPage({ children }) {
    const { loading, catalogError, retry } = useShop();
    if (catalogError) return <main className="shop_page" role="alert">
        Couldn't load the catalog. <button className="secondary" onClick={retry}>Try again</button>
    </main>;
    if (loading) return <main className="shop_page" role="status">Loading products…</main>;
    return children;
}
