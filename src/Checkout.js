import { Link } from 'react-router-dom';
import { useShop } from './ShopContext';
import products, { money } from './products';
import './Checkout.css';

export default function Checkout() {
    const { basket, basketCount, changeQuantity, clearBasket } = useShop();
    const rows = basket.map(({ id, quantity }) => {
        const product = products.find(item => item.id === id);
        // Add whole cents so floating-point rounding cannot affect the subtotal.
        return { ...product, quantity, cents: Math.round(product.price * 100) * quantity };
    });
    const subtotal = rows.reduce((sum, row) => sum + row.cents, 0);

    return (
        <main className="shop_page">
            <Link to="/">Continue shopping</Link>
            <h1>Shopping basket</h1>
            {!rows.length ? <p>Your basket is empty.</p> : (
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
                                        <button aria-label={"Increase " + title} onClick={() => changeQuantity(id, 1)}>+</button>
                                        <button onClick={() => changeQuantity(id, -quantity)}>Remove</button>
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
                        <button className="secondary" onClick={clearBasket}>Clear basket</button>
                    </aside>
                </div>
            )}
        </main>
    );
}
