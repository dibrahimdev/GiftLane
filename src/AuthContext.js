import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { onAuthStateChanged, signOut, sendEmailVerification } from 'firebase/auth';
import { useLocation } from 'react-router-dom';
import { auth } from './firebase';

const AuthContext = createContext(null);

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth requires AuthProvider');
    return context;
}

// Firebase mutates its User instance. Copy the display fields so React sees updates.
function snapshot(user) {
    if (!user) return null;
    const { uid, displayName, email, emailVerified } = user;
    return { uid, displayName, email, emailVerified };
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const location = useLocation();
    const logoutPage = useRef(null);
    async function logout() {
        // The auth listener can fire before signOut resolves and navigation completes.
        logoutPage.current = location.key;
        try {
            await signOut(auth);
        } catch (error) {
            logoutPage.current = null;
            throw error;
        }
    }
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        // getAuth uses Firebase's default persistent browser session when supported.
        return onAuthStateChanged(auth, user => {
            if (user) logoutPage.current = null;
            setCurrentUser(snapshot(user));
            setAuthLoading(false);
        }, () => setFailed(true));
    }, []);

    function syncUser(user) {
        if (user === auth.currentUser) setCurrentUser(snapshot(user));
    }

    async function refreshVerification() {
        const user = auth.currentUser;
        if (!user || user.uid !== currentUser?.uid) return false;
        await user.reload();
        if (user.emailVerified) await user.getIdToken(true);
        syncUser(user);
        return user === auth.currentUser && user.emailVerified;
    }

    if (failed) return <p role="alert">Unable to check your session. Please reload the page.</p>;

    return (
        <AuthContext.Provider value={{
            currentUser, authLoading, syncUser, refreshVerification,
            logout, leaving: logoutPage.current === location.key
        }}>
            {children}
        </AuthContext.Provider>
    );
}

// Keep the resend deadline across reloads, with an in-memory fallback.
const deadlines = new Map();
export function resendDeadline(uid) {
    try {
        const stored = Number(localStorage.getItem('verification:' + uid));
        if (stored > Date.now() && stored <= Date.now() + 60000) return stored;
    } catch {
        // Browser storage may be unavailable.
    }
    return deadlines.get(uid) || 0;
}

export async function sendVerification(user) {
    if (!user || user !== auth.currentUser) throw new Error('Session changed');
    if (resendDeadline(user.uid) > Date.now()) return;
    await sendEmailVerification(user);
    const until = Date.now() + 60000;
    deadlines.set(user.uid, until);
    try {
        localStorage.setItem('verification:' + user.uid, String(until));
    } catch {
        // The in-memory deadline remains active.
    }
}
