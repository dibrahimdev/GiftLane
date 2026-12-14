import { useState } from 'react';
import { Link } from 'react-router-dom';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import './Auth.css';
import { auth } from "./firebase";

import {
    createUserWithEmailAndPassword,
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

// Both pages share the layout and field behavior. Each page supplies its own submit notice.
export function AuthForm({ registering = false, notice }) {
    const [values, setValues] = useState({ fullName: '', email: '', password: '', confirm: '' });
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const errors = submitted ? validate(values, registering) : {};
    const action = registering ? 'Create account' : 'Sign in';

    function change(event) {
        const { name, value } = event.target;
        setValues(previous => ({ ...previous, [name]: value }));
        setMessage('');
    }

    function field(name) {
        return { name, value: values[name], onChange: change, error: errors[name] };
    }

    
async function submit(event) {
    event.preventDefault();

    if (loading) return;

    setSubmitted(true);

    const firstError = Object.keys(
        validate(values, registering)
    )[0];

    if (firstError) {
        event.currentTarget.elements
            .namedItem(firstError).focus();
        return;
    }

    // Login will be implemented separately
    if (!registering) {
        setMessage(notice);
        return;
    }

    setLoading(true);
    setMessage('');

    try {
        const credential =
            await createUserWithEmailAndPassword(
                auth,
                values.email.trim(),
                values.password
            );

        // Account creation succeeded
        try {
            await updateProfile(credential.user, {
                displayName: values.fullName.trim()
            });

            setMessage("Account created successfully!");

        } catch (profileError) {
            setMessage(
                "Account created, but your name could not be saved."
            );
        }

        // Clear passwords after registration
        setValues(previous => ({
            ...previous,
            password: '',
            confirm: ''
        }));

        setSubmitted(false);

    } catch (error) {
        console.error("Firebase error code:", error.code);
    console.error("Firebase error message:", error.message);
        if (error.code === "auth/email-already-in-use")  {
            setMessage("Unable to create an account with this email.");
        } else if (error.code === "auth/weak-password") {
            setMessage("Please choose a stronger password.");
        } else if (error.code === "auth/network-request-failed") {
            setMessage("Network error. Please try again.");
        } else {
            setMessage("Registration failed. Please try again.");
        }

    } finally {
        setLoading(false);
    }
}


    return (
        <main className="auth">
            <div className="auth_container">
                <Link to="/" className="auth_logo">
                    <img src="/amazon_logo.jpg" alt="Amazon home" />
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
                            <button type="button" className="auth_forgot" disabled>Forgot password? Coming soon</button>
                        )}
                        <button type="submit" className="auth_primary" disabled={loading}>
                            {loading ? "Please wait..." : action}
                        </button>
                        <div className="auth_message" role="status">
                            {message || (
                                registering
                                    ? "Create your account to get started."
                                    : "Sign-in is coming soon."
                            )}
                        </div>
                    </form>
                    {registering ? (
                        <p className="auth_footer">Already have an account? <Link to="/login">Sign in</Link></p>
                    ) : (
                        <>
                            <div className="auth_divider">New here?</div>
                            <Link className="auth_secondary" to="/register">Create an account</Link>
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}

export default function Login() {
    return <AuthForm notice="Sign-in is unavailable. Authentication is not connected yet." />;
}
