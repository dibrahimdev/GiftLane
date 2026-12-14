export const resetNotice = 'If an account exists for this email, a reset link will be sent.';

export function authError(error, operation) {
    const code = error.code;
    if (code === 'auth/network-request-failed') return 'Check your connection and try again.';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please try again later.';
    if (operation === 'reset') {
        if (code === 'auth/user-not-found' || code === 'auth/user-disabled') return resetNotice;
        return 'Unable to request a reset. Please try again later.';
    }
    if (operation === 'register') {
        if (code === 'auth/weak-password' || code === 'auth/password-does-not-meet-requirements') {
            return 'Please choose a stronger password.';
        }
        return 'Unable to create an account. Check your details or try signing in.';
    }
    if (operation === 'login') {
        if (['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/user-not-found',
            'auth/wrong-password', 'auth/user-disabled'].includes(code)) return 'Incorrect email or password.';
        return 'Unable to sign in. Please try again.';
    }
    return 'Unable to complete this request. Please try again.';
}
