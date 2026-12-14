import { Link } from 'react-router-dom';
import { useShop } from './ShopContext';
import Product from './Product';
import products from './products';

export default function Wishlist() {
    const { wishlist } = useShop();
    return (
        <main className="shop_page">
            <Link to="/">Continue shopping</Link>
            <h1>Your wishlist ({wishlist.length})</h1>
            {!wishlist.length && <p>Tap the heart on a product to save it here.</p>}
            <div className="product_grid">
                {products.filter(product => wishlist.includes(product.id))
                    .map(product => <Product key={product.id} {...product} />)}
            </div>
        </main>
    );
}
