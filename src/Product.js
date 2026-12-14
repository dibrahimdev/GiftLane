import React from 'react'
import './Product.css'

function Product({id, title, image, price, rating}){
    return (
        <div className="product">
            <div className="productInfo">
                <p>{title}</p>
                <p className="product_price">
                <small>$</small>
                <strong>{price}</strong>
                </p>
                <div className="product_rating">
                    {
                        Array(rating) // Create an array of size rating
                        .fill() // fill it with empty values
                        .map((_) => ( // map it out to star rating times
                            <p>⭐</p>
                        ))
                    }
                </div>
            </div>
            <img src={image} alt =""/>
            <button>Add to Basket</button>

        </div>
    )
}

export default Product