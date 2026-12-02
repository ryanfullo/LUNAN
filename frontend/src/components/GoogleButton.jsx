import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';
import API from '../services/api';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Google "G" logo (official colors)
function GoogleLogo({ size = 22 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function Button({ mode, onError }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const login = useGoogleLogin({
    // Always show the account chooser, never a pre-filled email
    prompt: 'select_account',
    onSuccess: async (tokenResponse) => {
      try {
        const res = await API.post('/auth/google', { accessToken: tokenResponse.access_token });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate(res.data.user.role === 'admin' ? '/admin' : '/');
      } catch (err) {
        if (onError) onError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
      } finally {
        setBusy(false);
      }
    },
    onError: () => {
      setBusy(false);
      if (onError) onError('Google sign-in failed. Please try again.');
    },
    onNonOAuthError: (e) => {
      setBusy(false);
      if (e?.type === 'popup_failed_to_open' && onError) {
        onError('The Google window was blocked. Please allow pop-ups for this site and try again.');
      }
    },
  });

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        login();
      }}
      className="flex w-full items-center justify-center gap-3.5 rounded-full bg-white py-4 text-base font-medium text-espresso ring-1 ring-sand transition hover:bg-white/70 disabled:opacity-60"
    >
      <GoogleLogo size={22} />
      {mode === 'register' ? 'Sign up with Google' : 'Continue with Google'}
    </button>
  );
}

// "Continue with Google" (login) or "Sign up with Google" (register).
// Both do the same thing: the backend logs the person in, or creates the account if it is new.
function GoogleButton({ mode = 'login', onError }) {
  if (!CLIENT_ID) {
    return (
      <p className="rounded-2xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-800 ring-1 ring-amber-100">
        Google sign-in is not set up yet (missing VITE_GOOGLE_CLIENT_ID).
      </p>
    );
  }

  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <Button mode={mode} onError={onError} />
    </GoogleOAuthProvider>
  );
}

export default GoogleButton;