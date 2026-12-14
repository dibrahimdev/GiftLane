import { Link } from 'react-router-dom';
import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import { useShop } from './ShopContext';
import { money } from './products';
import './Product.css';

export function Rating({ rating }) {
    return (
        <div className="product_rating" role="img" aria-label={rating + " out of 5 stars"}>
            {Array(rating) // Create an array of size rating
                .fill() // fill it with empty values
                .map((_, index) => ( // map it out to star rating times
                    <span key={index}>★</span>
                ))}
            {"☆".repeat(5 - rating)}
        </div>
    );
}

export function Heart({ id, title }) {
    const { wishlist, toggleWishlist } = useShop();
    const saved = wishlist.includes(id);
    return (
        <button className="heart" onClick={() => toggleWishlist(id)}
            aria-label={"Save " + title + " to wishlist"} aria-pressed={saved}>
            {saved ? <Favorite /> : <FavoriteBorder />}
        </button>
    );
}

function Product({ id, title, image, price, rating, category }) {
    const { changeQuantity } = useShop();
    return (
        <article className="product">
            <Heart id={id} title={title} />
            <Link className="product_info" to={"/product/" + id}>
                <img src={image} alt="" />
                <small>{category}</small>
                <h3>{title}</h3>
            </Link>
            <Rating rating={rating} />
            <strong className="product_price">{money(price)}</strong>
            <button className="buy" onClick={() => changeQuantity(id, 1)}>Add to Basket</button>
        </article>
    );
}

export default Product;
