import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Heart, Rating } from './Product';
import { useShop } from './ShopContext';
import { money } from './products';
import './ProductDetails.css';

export default function ProductDetails() {
    const { id } = useParams();
    const { products, changeQuantity } = useShop();
    const product = products.find(item => item.id === id);
    const [quantity, setQuantity] = useState(1);

    return (
        <main className="shop_page">
            <Link to="/">Continue shopping</Link>
            {!product ? <h1>Product not found</h1> : (
                <article className="panel details">
                    <img src={product.image} alt={product.title} />
                    <div>
                        <small>{product.category}</small>
                        <h1>{product.title}</h1>
                        <Rating rating={product.rating} />
                        <p className="product_price">{money(product.price)}</p>
                        <p>{product.description}</p>
                        <div className="controls">
                            <label>Quantity <select value={quantity} onChange={e => setQuantity(Number(e.target.value))}>
                                {Array.from({ length: 10 }, (_, i) => <option key={i}>{i + 1}</option>)}
                            </select></label>
                            <button className="buy" onClick={() => changeQuantity(id, quantity)}>Add to Basket</button>
                            <Heart {...product} />
                        </div>
                    </div>
                </article>
            )}
        </main>
    );
}
