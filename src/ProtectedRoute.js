import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Only return to known private destinations, never an arbitrary URL.
export function destination(state) {
    return ['/account', '/orders', '/checkout'].includes(state?.from) ? state.from : '/';
}

export default function ProtectedRoute({ children, requireVerified = true }) {
    const { currentUser, authLoading, leaving } = useAuth();
    const { pathname, state } = useLocation();
    if (authLoading) return <p role="status">Checking your session…</p>;
    const from = requireVerified ? destination({ from: pathname }) : destination(state);
    if (!currentUser && leaving) return <Navigate to="/" replace />;
    if (!currentUser) return <Navigate to="/login" replace state={{ from }} />;
    if (requireVerified && !currentUser.emailVerified) {
        return <Navigate to="/verify-email" replace state={{ from }} />;
    }
    return children;
}
