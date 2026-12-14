import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { auth } from './firebase';
import { useAuth, sendVerification, resendDeadline } from './AuthContext';
import { destination } from './ProtectedRoute';
import { authError } from './authErrors';
import './Auth.css';

export default function VerifyEmail() {
    const { currentUser, refreshVerification, logout } = useAuth();
    const { state } = useLocation();
    const navigate = useNavigate();
    const [message, setMessage] = useState(state?.notice || '');
    const [busy, setBusy] = useState('');
    const [until, setUntil] = useState(() => resendDeadline(currentUser.uid));
    const [now, setNow] = useState(Date.now);
    const seconds = Math.max(0, Math.ceil((until - now) / 1000));

    useEffect(() => {
        if (!until) return;
        const timer = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= until) clearInterval(timer);
        }, 1000);
        return () => clearInterval(timer);
    }, [until]);

    if (currentUser.emailVerified) return <Navigate to={destination(state)} replace />;

    async function handle(action) {
        if (busy) return;
        setBusy(action);
        setMessage('');
        try {
            if (action === 'logout') {
                await logout();
                navigate('/', { replace: true });
            } else if (action === 'refresh') {
                if (!await refreshVerification()) setMessage('Email still unverified. Open the link in your inbox first.');
            } else {
                await sendVerification(auth.currentUser);
                setNow(Date.now());
                setUntil(resendDeadline(currentUser.uid));
                setMessage('Check your inbox for the verification link.');
            }
        } catch (error) {
            setMessage(authError(error));
        } finally {
            setBusy('');
        }
    }

    return (
        <main className="auth">
            <div className="auth_container">
                <Link to="/" className="auth_logo"><img src="/giftlane.svg" alt="Giftlane home" /></Link>
                <section className="auth_card verification">
                    <h1>Verify your email</h1>
                    <p>Your email is unverified. Open the link sent to {currentUser.email}, then check your status here.</p>
                    {message && <div className="auth_message" role="status">{message}</div>}
                    <button className="auth_primary" disabled={!!busy} onClick={() => handle('refresh')}>
                        {busy === 'refresh' ? 'Checking…' : "I've verified my email"}
                    </button>
                    <button className="auth_secondary" disabled={!!busy || seconds > 0} onClick={() => handle('resend')}>
                        {seconds ? 'Resend email in ' + seconds + 's' : 'Resend verification email'}
                    </button>
                    <Link to="/">Continue shopping</Link>
                    <button className="auth_secondary" disabled={!!busy} onClick={() => handle('logout')}>Sign out</button>
                </section>
            </div>
        </main>
    );
}
