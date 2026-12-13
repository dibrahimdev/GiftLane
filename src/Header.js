import React from 'react'
import "./Header.css"
import {Link} from "react-router-dom"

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
        {/*then the search box*/}
        <input type="text" className="header_searchInput"/>

        {/*then 3 links*/}
        {/*then the basket icon with number*/}
    </nav>
  )
}

export default Header