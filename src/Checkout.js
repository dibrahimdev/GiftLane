import { useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { auth } from './firebase';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from './ShopContext';
import { money } from './products';
import './Checkout.css';

export default function Checkout() {
    const { products, saving, failed, basket, basketCount, changeQuantity, clearBasket } = useShop();
    const rows = basket.map(({ id, quantity }) => {
        const product = products.find(item => item.id === id);
        // Add whole cents so floating-point rounding cannot affect the subtotal.
        return { ...product, quantity, cents: Math.round(product.price * 100) * quantity };
    });
    const subtotal = rows.reduce((sum, row) => sum + row.cents, 0);

    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [placing, setPlacing] = useState(false);
    const [error, setError] = useState('');
    const request = useRef(null);

    async function placeOrder() {
        if (saving || failed || placing || !basket.length) return;
        if (!currentUser?.emailVerified) {
            navigate(currentUser ? '/verify-email' : '/login', { state: { from: '/checkout' } });
            return;
        }
        const user = auth.currentUser;
        if (user?.uid !== currentUser.uid) return;
        setPlacing(true);
        setError('');
        try {
            const items = rows.map(({ id, quantity, price }) => ({
                id, quantity, unitCents: Math.round(price * 100)
            }));
            const signature = JSON.stringify(items);
            if (request.current?.signature !== signature) {
                request.current = { signature, id: crypto.randomUUID() };
            }
            const token = await user.getIdToken();
            if (user !== auth.currentUser) return;
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
                body: JSON.stringify({ requestId: request.current.id, items })
            });
            if (response.status === 409) {
                setError('Your basket or prices changed. Review your items and try again.');
                return;
            }
            if (!response.ok || (await response.json()).orderId !== request.current.id) throw new Error();
            if (user === auth.currentUser) navigate('/orders', { replace: true });
        } catch {
            setError('Unable to confirm the order. Check your order history before retrying.');
        } finally {
            setPlacing(false);
        }
    }

    return (
        <main className="shop_page">
            <Link to="/">Continue shopping</Link>
            <h1>Shopping basket</h1>
            {error && <p role="alert">{error}</p>}
            {placing ? <p role="status">Placing demo order…</p> : !rows.length ? <p>Your basket is empty.</p> : (
                <div className="checkout">
                    <section className="panel">
                        {rows.map(({ id, image, title, price, quantity, cents }) => (
                            <article key={id} className="basket_item">
                                <img src={image} alt="" />
                                <div>
                                    <Link to={"/product/" + id}>{title}</Link>
                                    <p>{money(price)} each</p>
                                    <div className="controls">
                                        <button aria-label={"Decrease " + title} onClick={() => changeQuantity(id, -1)}>−</button>
                                        {quantity}
                                        <button disabled={quantity >= 99} aria-label={"Increase " + title} onClick={() => changeQuantity(id, 1)}>+</button>
                                        <button onClick={() => changeQuantity(id, -99)}>Remove</button>
                                    </div>
                                </div>
                                <strong>{money(cents / 100)}</strong>
                            </article>
                        ))}
                    </section>
                    <aside className="panel">
                        <h2>Order summary</h2>
                        <p>Items: {basketCount}</p>
                        <p aria-live="polite">Subtotal: <strong>{money(subtotal / 100)}</strong></p>
                        <p>Educational demo only. No payment or delivery.</p>
                        {!currentUser && <p>Sign in to order. Guest baskets stay on this device and are separate from account baskets.</p>}
                        <button className="buy place_order" disabled={saving || failed} onClick={placeOrder}>
                            Place Demo Order
                        </button>
                        <button className="secondary" onClick={clearBasket}>Clear basket</button>
                    </aside>
                </div>
            )}
        </main>
    );
}
