import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import API from '../services/api';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// "Continue with Google" (login) or "Sign up with Google" (register).
// Both do the same thing: the backend logs the person in, or creates the account if it is new.
function GoogleButton({ mode = 'login', onError }) {
  const navigate = useNavigate();
  const boxRef = useRef(null);
  const [width, setWidth] = useState(320);

  // Google's button needs a width in pixels, so match the box it sits in (max 400)
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;

    const update = () => setWidth(Math.min(400, Math.max(200, Math.floor(el.offsetWidth))));
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!CLIENT_ID) {
    return (
      <p className="rounded-2xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-800 ring-1 ring-amber-100">
        Google sign-in is not set up yet (missing VITE_GOOGLE_CLIENT_ID).
      </p>
    );
  }

  const handleSuccess = async (response) => {
    try {
      const res = await API.post('/auth/google', { credential: response.credential });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate(res.data.user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      if (onError) onError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
    }
  };

  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <div ref={boxRef} className="flex w-full justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => onError && onError('Google sign-in was cancelled or failed.')}
          text={mode === 'register' ? 'signup_with' : 'continue_with'}
          shape="pill"
          theme="outline"
          size="large"
          width={width}
        />
      </div>
    </GoogleOAuthProvider>
  );
}

export default GoogleButton;