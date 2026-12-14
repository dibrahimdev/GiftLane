import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function Account() {
    const { currentUser } = useAuth();
    return (
        <main className="shop_page">
            <section className="panel account_panel">
                <h1>Your account</h1>
                <p>{currentUser.displayName || 'Shopper'}</p>
                <p>{currentUser.email}</p>
                <p>Email verified</p>
                <p><Link to="/orders">View demo orders</Link></p>
                <Link to="/">Continue shopping</Link>
            </section>
        </main>
    );
}
