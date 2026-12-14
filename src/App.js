import './App.css';
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './Header';
import Home from './Home';
import { ShopProvider, CatalogPage } from './ShopContext';
import Wishlist from './Wishlist';
import Checkout from './Checkout';
import ProductDetails from './ProductDetails';
import Login from './Login';
import Register from './Register';

import { AuthProvider, useAuth } from './AuthContext';
import ProtectedRoute from './ProtectedRoute';
import VerifyEmail from './VerifyEmail';
import Orders from './Orders';
import Account from './Account';

function Pages() {
    const { currentUser, authLoading } = useAuth();
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);

    if (authLoading) return <p role="status">Checking your session…</p>;
    const owner = currentUser ? 'user_' + currentUser.uid : 'guest';

    return (
        <div className="app">
            <div className="demo_banner">Giftlane · Unofficial educational demo · No payments or delivery</div>
            {/*We need react router to be able to access localhost.com/checkout, etc... */}
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={
                    <ProtectedRoute requireVerified={false}>
                        <VerifyEmail key={owner} />
                    </ProtectedRoute>
                } />
                <Route element={
                    <ShopProvider key={owner}>
                        <Header />
                        <Outlet />
                    </ShopProvider>
                }>
                    <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
                    <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                    <Route path="/checkout" element={<CatalogPage><Checkout /></CatalogPage>} /> {/*Route determines what page loads*/}
                    <Route path="/" element={<CatalogPage><Home /></CatalogPage>} />
                    <Route path="/wishlist" element={<CatalogPage><Wishlist /></CatalogPage>} />
                    <Route path="/product/:id" element={<CatalogPage><ProductDetails /></CatalogPage>} />
                    <Route path="*" element={<h1>404 - Page not found</h1>} /> {/*This is for pages that dont have any routes*/}
                </Route>
            </Routes>
        </div>
    );
}

function App() {
    return <Router><AuthProvider><Pages /></AuthProvider></Router>;
}

export default App;

