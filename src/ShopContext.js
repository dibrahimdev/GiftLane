import { createContext, useContext, useEffect, useState } from 'react';
import products from './products';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);
const validId = id => products.some(product => product.id === id);

function useSavedList(key, valid) {
    const [list, setList] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(key) || '[]').filter(valid);
        } catch {
            return [];
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch {
            // Shopping still works in memory if the browser blocks storage.
        }
    }, [key, list]);
    return [list, setList];
}

export function ShopProvider({ children }) {
    const [wishlist, setWishlist] = useSavedList('amazon_wishlist', validId);
    const [basket, setBasket] = useSavedList('amazon_basket', item =>
        validId(item?.id) && Number.isSafeInteger(item.quantity) && item.quantity > 0
    );

    function toggleWishlist(id) {
        setWishlist(previous => previous.includes(id)
            ? previous.filter(saved => saved !== id)
            : [...previous, id]);
    }

    function changeQuantity(id, amount) {
        setBasket(previous => {
            if (!previous.some(item => item.id === id)) {
                return amount > 0 ? [...previous, { id, quantity: amount }] : previous;
            }
            return previous.map(item => item.id === id
                ? { id, quantity: item.quantity + amount }
                : item
            ).filter(item => item.quantity > 0);
        });
    }

    const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);
    const clearBasket = () => setBasket([]);
    return (
        <ShopContext.Provider value={{ wishlist, toggleWishlist, basket, basketCount, changeQuantity, clearBasket }}>
            {children}
        </ShopContext.Provider>
    );
}
