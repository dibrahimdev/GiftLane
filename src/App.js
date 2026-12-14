import './App.css';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './Header';
import Home from './Home';
import { ShopProvider } from './ShopContext';
import Wishlist from './Wishlist';
import Checkout from './Checkout';
import ProductDetails from './ProductDetails';
import Login from './Login';
import Register from './Register';

function Pages() {
    const { pathname } = useLocation();
    const isAuthPage = /^\/(login|register)\/*$/i.test(pathname);
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);

    

    return (
        <div className="app">
            {!isAuthPage && <Header />}
            {/*We need react router to be able to access localhost.com/checkout, etc... */}
            <Routes>
                <Route path="/checkout" element={<Checkout />} /> {/*Route determines what page loads*/}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/" element={<Home />} />
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/product/:id" element={<ProductDetails />} />
                <Route path="*" element={<h1>404 - Page not found</h1>} /> {/*This is for pages that dont have any routes*/}
            </Routes>
        </div>
    );
}

function App() {
    return <Router><ShopProvider><Pages /></ShopProvider></Router>;
}

export default App;

