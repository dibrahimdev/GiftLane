import { useSearchParams } from 'react-router-dom';
import { useShop } from './ShopContext';
import './Home.css';
import Product from './Product';

const prices = {
    'Any price': () => true,
    'Under $25': price => price < 25,
    '$25 to $50': price => price >= 25 && price <= 50,
    'Over $50': price => price > 50
};
const sorting = {
    'Featured': () => 0,
    'Price: Low to High': (a, b) => a.price - b.price,
    'Price: High to Low': (a, b) => b.price - a.price,
    'Highest Rated': (a, b) => b.rating - a.rating,
    'Name: A to Z': (a, b) => a.title.localeCompare(b.title)
};

function Home() {
    const { products } = useShop();
    const categories = ['All', ...new Set(products.map(product => product.category))];
    const [params, setParams] = useSearchParams();
    const search = params.get('search')?.trim() || '';
    const category = params.get('category') || 'All';
    const price = params.get('price') || 'Any price';
    const rating = Number(params.get('rating')) || 0;
    const sort = params.get('sort') || 'Featured';

    function update(key, value) {
        const next = new URLSearchParams(params);
        next.set(key, value);
        setParams(next, { replace: true });
    }

    // filter creates a fresh array, so sorting it leaves the original order intact.
    const results = products.filter(product =>
        (product.title + ' ' + product.category).toLowerCase().includes(search.toLowerCase()) &&
        (category === 'All' || product.category === category) &&
        (!Object.hasOwn(prices, price) || prices[price](product.price)) &&
        product.rating >= rating
    );
    if (Object.hasOwn(sorting, sort)) results.sort(sorting[sort]);

    return (
      <main className="home">
        {!search && (<div className="hero">
            <img className="hero_banner" src="hero_banner.jpg" alt="" />
            <div className="hero_content">
                <h1>Christmas Magic Awaits</h1>
                <p>Find the perfect gift for everyone.</p>
                <a href="#products" className="hero_button">Explore Gifts</a>
            </div>
        </div>)}

        <section id="products" className="home_row">
            <div className="filters">
                <h2 aria-live="polite">{search ? 'Results for “' + search + '”' : 'Explore gifts'} ({results.length})</h2>
                <div className="controls">
                    {categories.map(name => (
                        <button key={name} aria-pressed={category === name}
                            onClick={() => update('category', name)}>{name}</button>
                    ))}
                </div>
                <div className="controls">
                    <label>Price <select value={price} onChange={e => update('price', e.target.value)}>
                        {Object.keys(prices).map(name => <option key={name}>{name}</option>)}
                    </select></label>
                    <label>Rating <select value={rating} onChange={e => update('rating', e.target.value)}>
                        <option value="0">Any rating</option>
                        {[3, 4, 5].map(n => <option key={n} value={n}>{n} stars & up</option>)}
                    </select></label>
                    <label>Sort by <select value={sort} onChange={e => update('sort', e.target.value)}>
                        {Object.keys(sorting).map(name => <option key={name}>{name}</option>)}
                    </select></label>
                    <button onClick={() => setParams({})}>Clear all</button>
                </div>
                {!products.length && <p>No products are available yet.</p>}
                {!!products.length && !results.length && <p>No matching products. Try another search or clear all filters.</p>}
            </div>
            <div className="product_grid">
                {/* Making a product where each one has an id, title, price, rating and image */}
                {/* Product */}
                {results.map(product => <Product key={product.id} {...product} />)}
            </div>
        </section>
      </main>
    );
}

export default Home;
