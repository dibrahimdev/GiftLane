import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { auth } from './firebase';
import {
    onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail,
    createUserWithEmailAndPassword, updateProfile, sendEmailVerification, signOut
} from 'firebase/auth';

// Supply deterministic Firestore snapshots. The emulator suite exercises real writes and rules.
jest.mock('firebase/firestore', () => ({
    collection: (_, ...parts) => parts.join('/'),
    onSnapshot: (path, next) => {
        const items = path === 'products' ? require('../scripts/products.json') :
            path.startsWith('users/one/') ? [{ id: '001', quantity: 1 }] : [];
        next({ docs: items.map(item => ({ id: item.id, data: () => item })) });
        return () => {};
    }
}), { virtual: true });
jest.mock('./firebase', () => ({ auth: { currentUser: null } }));
jest.mock('firebase/auth', () => ({
    onAuthStateChanged: jest.fn(), signInWithEmailAndPassword: jest.fn(),
    sendPasswordResetEmail: jest.fn(), createUserWithEmailAndPassword: jest.fn(),
    updateProfile: jest.fn(), sendEmailVerification: jest.fn(), signOut: jest.fn()
}), { virtual: true });

// CRA's Jest resolver cannot resolve the v7 react-router/dom subpath.
jest.mock('react-router-dom', () => jest.requireActual('react-router'));
global.TextEncoder = require('util').TextEncoder;
const App = require('./App').default;

const user = { uid: 'one', email: 'test@example.com', displayName: 'Alex', emailVerified: true };
const unsubscribe = jest.fn();
let notify;
function session(person) {
    auth.currentUser = person;
    notify(person);
}

function openPage(path, person = null) {
    window.history.replaceState(null, '', path);
    const view = render(<App />);
    act(() => session(person));
    return view;
}

function fill(label, value) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function credentials() {
    fill('Email address', user.email);
    fill('Password', 'example123');
}

beforeEach(() => {
    jest.resetAllMocks();
    window.scrollTo = jest.fn();
    localStorage.clear();
    onAuthStateChanged.mockImplementation((_, callback) => {
        notify = callback;
        return unsubscribe;
    });
});

test('waits for restored session and unsubscribes', () => {
    window.history.replaceState(null, '', '/account');
    const view = render(<App />);
    expect(screen.queryByText('Hello, Guest')).toBeNull();
    expect(screen.getByRole('status')).toBeTruthy();
    act(() => session(user));
    expect(screen.getByText('Email verified')).toBeTruthy();
    view.unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
});

test('protected destination survives failed and successful login', async () => {
    openPage('/account');
    credentials();
    signInWithEmailAndPassword.mockRejectedValueOnce({ code: 'auth/user-not-found' });
    fireEvent.click(screen.getByText('Sign in'));
    expect(await screen.findByText('Incorrect email or password.')).toBeTruthy();
    signInWithEmailAndPassword.mockImplementationOnce(async () => session(user));
    fireEvent.click(screen.getByText('Sign in'));
    expect(await screen.findByText('Email verified')).toBeTruthy();
    expect(window.location.pathname).toBe('/account');
});

test('reset needs only a valid email and does not disclose unknown accounts', async () => {
    openPage('/login');
    const reset = screen.getByText('Forgot password?');
    fireEvent.click(reset);
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
    fill('Email address', user.email);
    sendPasswordResetEmail.mockRejectedValueOnce({ code: 'auth/user-not-found' });
    fireEvent.click(reset);
    const notice = (await screen.findByText(/If an account exists/)).textContent;
    fireEvent.click(reset);
    await waitFor(() => expect(reset.disabled).toBe(false));
    expect(screen.getByRole('status').textContent).toBe(notice);
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(2);
});

test('registration retains profile and email failure feedback, resend is limited', async () => {
    openPage('/register');
    const person = { ...user, uid: 'new', emailVerified: false };
    createUserWithEmailAndPassword.mockImplementation(async () => {
        session(person);
        return { user: person };
    });
    updateProfile.mockRejectedValueOnce(new Error());
    sendEmailVerification.mockRejectedValueOnce(new Error());
    credentials();
    fill('Full name', 'Alex');
    fill('Confirm password', 'example123');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/name could not be saved/)).toBeTruthy();
    expect(screen.getByText(/email could not be sent/)).toBeTruthy();
    expect(updateProfile).toHaveBeenCalledWith(person, { displayName: 'Alex' });
    fireEvent.click(screen.getByText('Resend verification email'));
    expect((await screen.findByText(/Resend email in/)).disabled).toBe(true);
    expect(sendEmailVerification).toHaveBeenCalledTimes(2);
});

test('verification reloads user and token before admitting account access', async () => {
    const person = { ...user, emailVerified: false, reload: jest.fn(), getIdToken: jest.fn() };
    openPage('/account', person);
    expect(screen.queryByText('Your account')).toBeNull();
    fireEvent.click(screen.getByText("I've verified my email"));
    expect(await screen.findByText(/still unverified/)).toBeTruthy();
    person.reload.mockImplementation(() => { person.emailVerified = true; });
    fireEvent.click(screen.getByText("I've verified my email"));
    expect(await screen.findByText('Your account')).toBeTruthy();
    expect(person.getIdToken).toHaveBeenCalledWith(true);
});

test('sign out separates guest and account baskets and wishlists', async () => {
    openPage('/', user);
    expect(screen.getByLabelText('Basket, 1 items')).toBeTruthy();
    expect(screen.getByText('Wishlist (1)')).toBeTruthy();
    signOut.mockImplementation(async () => session(null));
    fireEvent.click(screen.getByText('Sign out'));
    expect(await screen.findByText('Hello, Guest')).toBeTruthy();
    expect(screen.getByLabelText('Basket, 0 items')).toBeTruthy();
    act(() => session({ ...user, uid: 'two' }));
    expect(screen.getByText('Wishlist (0)')).toBeTruthy();
    expect(screen.getByLabelText('Basket, 0 items')).toBeTruthy();
    act(() => session(user));
    expect(screen.getByLabelText('Basket, 1 items')).toBeTruthy();
    expect(screen.getByText('Wishlist (1)')).toBeTruthy();
});

test('normal login waits for Firebase and opens the homepage', async () => {
    openPage('/login');
    credentials();
    let finish;
    signInWithEmailAndPassword.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    fireEvent.click(screen.getByText('Sign in'));
    expect(screen.getByText(/Please wait/).disabled).toBe(true);
    await act(async () => {
        session(user);
        finish();
    });
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText('Hello, Alex')).toBeTruthy();
});

test('registration sends verification and displays updated name when browsing', async () => {
    openPage('/register');
    const person = { ...user, uid: 'fresh', displayName: null, emailVerified: false };
    createUserWithEmailAndPassword.mockImplementation(async () => {
        session(person);
        return { user: person };
    });
    updateProfile.mockImplementation(async (profile, changes) => Object.assign(profile, changes));
    credentials();
    fill('Full name', 'Alex');
    fill('Confirm password', 'example123');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/Verification email sent/)).toBeTruthy();
    expect(sendEmailVerification).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Continue shopping'));
    expect(screen.getByText('Hello, Alex')).toBeTruthy();
    expect(screen.getByText('Verify email')).toBeTruthy();
});

test('signing out of a protected page returns home', async () => {
    openPage('/account', user);
    signOut.mockImplementation(async () => session(null));
    fireEvent.click(screen.getByText('Sign out'));
    expect(await screen.findByText('Hello, Guest')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
});
