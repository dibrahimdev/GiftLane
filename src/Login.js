import { useState } from 'react';
import { useAuth, sendVerification } from './AuthContext';
import { destination } from './ProtectedRoute';
import { authError, resetNotice } from './authErrors';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import './Auth.css';
import { auth } from "./firebase";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword, sendPasswordResetEmail,
    updateProfile
} from "firebase/auth";

function Field({ name, label, type = 'text', autoComplete, placeholder, hint, value, onChange, error }) {
    const [visible, setVisible] = useState(false);
    const password = type === 'password';
    const description = [hint && name + '-hint', error && name + '-error'].filter(Boolean).join(' ');

    return (
        <div className="auth_field">
            <label htmlFor={name}>{label}</label>
            <div className="auth_input">
                <input id={name} name={name} type={visible ? 'text' : type}
                    autoComplete={autoComplete} placeholder={placeholder}
                    value={value} onChange={onChange} required
                    aria-invalid={Boolean(error)} aria-describedby={description || undefined} />
                {password && (
                    <button type="button" className="auth_toggle"
                        aria-label={(visible ? 'Hide ' : 'Show ') + (name === 'confirm' ? 'password confirmation' : 'password')}
                        onClick={() => setVisible(previous => !previous)}>
                        {visible ? <VisibilityOff /> : <Visibility />}
                    </button>
                )}
            </div>
            {hint && <small id={name + '-hint'}>{hint}</small>}
            {error && <span className="auth_error" id={name + '-error'}>{error}</span>}
        </div>
    );
}

function validate(values, registering) {
    const errors = {};
    if (registering && !values.fullName.trim()) errors.fullName = 'Enter your full name.';
    if (!values.email.trim()) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
        errors.email = 'Enter a valid email address.';
    }
    if (!values.password) errors.password = 'Enter a password.';
    else if (registering && values.password.length < 8) {
        errors.password = 'Use at least 8 characters.';
    }
    if (registering) {
        if (!values.confirm) errors.confirm = 'Confirm your password.';
        else if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.';
    }
    return errors;
}

// Both pages share the layout and field behavior. Firebase handles each submit action separately.
export function AuthForm({ registering = false }) {
    const [values, setValues] = useState({ fullName: '', email: '', password: '', confirm: '' });
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [resetAttempted, setResetAttempted] = useState(false);
    const { currentUser, syncUser } = useAuth();
    const { state } = useLocation();
    const from = destination(state);
    const errors = submitted ? validate(values, registering) : {};
    if (!submitted && resetAttempted) errors.email = validate(values, false).email;
    if (currentUser && !loading) {
        return currentUser.emailVerified
            ? <Navigate to={from} replace />
            : <Navigate to="/verify-email" replace state={{ from, notice: registering ? message : '' }} />;
    }
    const action = registering ? 'Create account' : 'Sign in';

    function change(event) {
        const { name, value } = event.target;
        setValues(previous => ({ ...previous, [name]: value }));
        setMessage('');
    }

    function field(name) {
        return { name, value: values[name], onChange: change, error: errors[name] };
    }

    async function resetPassword(event) {
        if (loading || resetting) return;
        setSubmitted(false);
        setResetAttempted(true);
        setMessage('');
        if (validate(values, false).email) {
            event.currentTarget.form.elements.namedItem('email').focus();
            return;
        }
        setResetting(true);
        try {
            await sendPasswordResetEmail(auth, values.email.trim());
            setMessage(resetNotice);
        } catch (error) {
            setMessage(authError(error, 'reset'));
        } finally {
            setResetting(false);
        }
    }

    async function submit(event) {
        event.preventDefault();
        if (loading || resetting) return;
        setSubmitted(true);
        setMessage('');
        const firstError = Object.keys(validate(values, registering))[0];
        if (firstError) {
            event.currentTarget.elements.namedItem(firstError).focus();
            return;
        }

        setLoading(true);
        try {
            // Login is handled separately from account creation.
            if (!registering) {
                await signInWithEmailAndPassword(auth, values.email.trim(), values.password);
                return;
            }

            const { user } = await createUserWithEmailAndPassword(auth, values.email.trim(), values.password);
            // Account creation succeeded
            const notices = [];
            try {
                await updateProfile(user, { displayName: values.fullName.trim() });
                syncUser(user);
            } catch {
                notices.push('Account created, but your name could not be saved.');
            }
            try {
                await sendVerification(user);
                notices.push('Verification email sent. Check your inbox.');
            } catch (error) {
                notices.push('Account created, but the verification email could not be sent. ' + authError(error));
            }
            setMessage(notices.join(' '));
            // Clear passwords after registration
            setValues(previous => ({ ...previous, password: '', confirm: '' }));
            setSubmitted(false);
        } catch (error) {
            setMessage(authError(error, registering ? 'register' : 'login'));
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth">
            <div className="auth_container">
                <Link to="/" className="auth_logo">
                    <img src="/giftlane.svg" alt="Giftlane home" />
                </Link>
                <section className="auth_card">
                    <h1>{registering ? action : 'Welcome back'}</h1>
                    <p className="auth_subtitle">{registering ? 'Enter your details to get started' : 'Sign in to your account'}</p>
                    <form onSubmit={submit} noValidate>
                        {registering && <Field {...field('fullName')} label="Full name" autoComplete="name" placeholder="First and last name" />}
                        <Field {...field('email')} label="Email address" type="email" autoComplete="email" placeholder="name@example.com" />
                        <Field {...field('password')} label="Password" type="password"
                            autoComplete={registering ? 'new-password' : 'current-password'}
                            hint={registering ? 'At least 8 characters' : undefined} />
                        {registering ? (
                            <Field {...field('confirm')} label="Confirm password" type="password" autoComplete="new-password" />
                        ) : (
                            <button type="button" className="auth_forgot" onClick={resetPassword} disabled={loading || resetting}>
                                {resetting ? 'Sending…' : 'Forgot password?'}
                            </button>
                        )}
                        <button type="submit" className="auth_primary" disabled={loading || resetting}>
                            {loading ? "Please wait..." : action}
                        </button>
                        <div className="auth_message" role="status">
                            {message || (
                                registering
                                    ? "Create your account to get started."
                                    : "Enter your email and password to sign in."
                            )}
                        </div>
                    </form>
                    {registering ? (
                        <p className="auth_footer">Already have an account? <Link to="/login" state={{ from }}>Sign in</Link></p>
                    ) : (
                        <>
                            <div className="auth_divider">New here?</div>
                            <Link state={{ from }} className="auth_secondary" to="/register">Create an account</Link>
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}

export default function Login() {
    return <AuthForm />;
}
