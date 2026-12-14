import React, { useState } from 'react'
import "./Header.css"
import {Link, useNavigate, useSearchParams} from "react-router-dom"
import SearchIcon from "@mui/icons-material/Search"
import ShoppingBasketIcon from '@mui/icons-material/ShoppingBasket';

import { useShop } from './ShopContext';

function Search({ initial }) {
    const [search, setSearch] = useState(initial);
    const navigate = useNavigate();

    function submit(event) {
        event.preventDefault();
        navigate(search.trim() ? '/?search=' + encodeURIComponent(search.trim()) : '/');
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    return (
        <form className="header_search" role="search" onSubmit={submit}>
            {/*then the search box*/}
            <input type="search" className="header_searchInput" aria-label="Search products"
                placeholder="Search Amazon" value={search} onChange={event => setSearch(event.target.value)} />
            <button aria-label="Search"><SearchIcon className="header_searchIcon" /></button>
        </form>
    );
}

function Header() {
  const { wishlist, basketCount } = useShop();
  const [params] = useSearchParams();
  const query = params.get('search') || '';
  return (
    <nav className="header">
        {/*Logo on the left so image */}
        <Link to="/">
        <img className="header_logo"
        src="/amazon_logo.jpg"
        alt="Amazon Logo"
        />
        </Link>

        <Search key={query} initial={query} />

        {/*then 3 links*/}
        <div className="header_nav">
            {/*1st link*/}
            <Link to="/login" className="header_link"> {/*This is better than href is because href refreshes the page*/}
            <div className="header_option">
                <span className="header_option1">Hello Dami</span>{/*span is used for small texts*/}
                <span className="header_option2">Sign in</span>
            </div>
            </Link>
            {/*2st link*/}
            <Link to="/" className="header_link"> {/*This is better than href is because href refreshes the page*/}
            <div className="header_option">
                <span className="header_option1">Return</span>{/*span is used for small texts*/}
                <span className="header_option2">& Orders</span>
            </div>
            </Link>

            {/*3rd link*/}
            <Link to="/" className="header_link"> {/*This is better than href is because href refreshes the page*/}
            <div className="header_option">
                <span className="header_option1">Your</span>{/*span is used for small texts*/}
                <span className="header_option2">Prime</span>
            </div>
            </Link>

            <Link to="/wishlist" className="header_link saved_link">
                Wishlist ({wishlist.length})
            </Link>
            {/*4th link*/}
            <Link to="/checkout" aria-label={"Basket, " + basketCount + " items"} className="header_link">
            <div className="header_optionBasket">
                {/*Shopping basket icon*/}
                <ShoppingBasketIcon className="header_basketIcon"/>
                {/*Number of items in the basket*/}
                <span className="header_basketAmount" aria-live="polite">{basketCount}</span>

            </div>
            </Link>
        </div>
        {/*then the basket icon with number*/}
    </nav>
  )
}

export default Header
