import React from 'react'
import "./Header.css"
import {Link} from "react-router-dom"
import SearchIcon from "@mui/icons-material/Search"
import ShoppingBasketIcon from '@mui/icons-material/ShoppingBasket';

function Header() {
  return (
    <nav className="header">
        {/*Logo on the left so image */}
        <Link to="/">
        <img className="header_logo"
        src="/amazon_logo.jpg"
        alt="Amazon Logo"
        />
        </Link>
        
        <div className="header_search">
        {/*then the search box*/}
        <input type="text" className="header_searchInput"/>
        <SearchIcon className = "header_searchIcon"/>
        </div>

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

            {/*4th link*/}
            <Link to="/checkout" className="header_link">
            <div className="header_optionBasket">
                {/*Shopping basket icon*/}
                <ShoppingBasketIcon className="header_basketIcon"/>
                {/*Number of items in the basket*/}
                <span className="header_basketAmount">0</span>

            </div>
            </Link>
        </div>
        {/*then the basket icon with number*/}
    </nav>
  )
}

export default Header