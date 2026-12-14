import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { db } from './firebase';
import { useAuth } from './AuthContext';
import { money } from './products';
import './Checkout.css';

export default function Orders() {
    const { currentUser } = useAuth();
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        const history = query(collection(db, 'users', currentUser.uid, 'orders'), orderBy('createdAt', 'desc'));
        return onSnapshot(history, snapshot => {
            setOrders(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
        }, () => setError(true));
    }, [currentUser.uid]);

    return (
        <main className="shop_page">
            <Link to="/">Continue shopping</Link>
            <h1>Your demo orders</h1>
            <p>Practice orders only. No payment or delivery.</p>
            {error ? <p role="alert">Could not load orders. Please refresh to retry.</p> :
                !orders ? <p role="status">Loading orders…</p> :
                !orders.length ? <p>No demo orders yet.</p> : orders.map(order => (
                    <article className="panel order" key={order.id}>
                        <h2>{order.status} · {money(order.totalCents / 100)}</h2>
                        <p>{order.createdAt?.toDate().toLocaleString()} · #{order.id.slice(0, 8)}</p>
                        {order.items.map(item => (
                            <div key={item.id} className="order_line">
                                <img src={item.image} alt="" />
                                <Link to={'/product/' + item.id}>{item.title}</Link>
                                <span>{item.quantity} × {money(item.unitCents / 100)}</span>
                            </div>
                        ))}
                    </article>
                ))}
        </main>
    );
}
