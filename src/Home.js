import React from 'react'
import './Home.css'
import Product from './Product';

function Home() {
  return (
    <div className="home">
        <img className="hero_banner"
        src="hero_banner.jpg"
        alt="banner"/>
        <div className="home_row">
            {/* Making a product where each one has an id, title, price, rating and image */}
            {/* Product */}
            <Product
                id='001'
                title="15in Ceramic Christmas Tree"
                price={39.99}
                rating={4}
                image="15in_Ceramic_Christmas_Tree.jpg"
            />
        </div>
    </div>
  )
}

export default Home
