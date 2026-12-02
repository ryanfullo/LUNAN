import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Backdrop from './Backdrop';
import Logo from './Logo';

const KEY = 'tuklas-intro-done';
const CUP = 'M100 225 H200 V258 a42 42 0 0 1 -42 42 H142 a42 42 0 0 1 -42 -42 Z';

const css = `
.tk-pot{transform:translateY(40px) rotate(0deg);transform-origin:80px 90px}
.tk-idle .tk-pot{animation:tk-bob 2.2s ease-in-out infinite}
.tk-pour .tk-pot{animation:tk-tilt 4s ease-in-out forwards}
.tk-stream{transform-box:fill-box;transform-origin:top center;transform:scaleY(0)}
.tk-pour .tk-stream{animation:tk-stream 4s linear forwards}
.tk-coffee{transform:translateY(80px)}
.tk-pour .tk-coffee{animation:tk-fill 2.4s ease-out .9s forwards}
.tk-steam{opacity:0}
.tk-pour .tk-steam{animation:tk-steam 2s ease-in-out infinite}
.tk-fade{animation:tk-fade .6s ease-out}
@keyframes tk-bob{0%,100%{transform:translateY(40px) rotate(0deg)}50%{transform:translateY(34px) rotate(-4deg)}}
@keyframes tk-tilt{0%{transform:translateY(40px) rotate(0deg)}18%,82%{transform:translateY(40px) rotate(35deg)}100%{transform:translateY(40px) rotate(0deg)}}
@keyframes tk-stream{0%,12%{transform:scaleY(0)}20%,80%{transform:scaleY(1)}90%,100%{transform:scaleY(0)}}
@keyframes tk-fill{from{transform:translateY(80px)}to{transform:translateY(14px)}}
@keyframes tk-steam{0%{opacity:0;transform:translateY(8px)}40%{opacity:.7}100%{opacity:0;transform:translateY(-16px)}}
@keyframes tk-fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
`;

function AuthLayout({ children }) {
  const [stage, setStage] = useState(() =>
    sessionStorage.getItem(KEY) ? 'form' : 'idle'
  );

  const finish = () => {
    sessionStorage.setItem(KEY, '1');
    setStage('form');
  };

  useEffect(() => {
    if (stage !== 'pouring') return;
    const timer = setTimeout(finish, 4600);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <div className="min-h-screen w-full">
      <style>{css}</style>
      <Backdrop blur />

      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[2rem] bg-[#f1e4cf]/80 p-8 shadow-lg ring-1 ring-sand backdrop-blur-md md:p-10">
          <Link
            to="/"
            className="flex flex-col items-center gap-2 text-center font-display text-3xl font-bold text-moss-dark"
          >
            <Logo size={64} />
            Lunan
          </Link>
          <p className="mt-1 text-center text-sm text-latte">
            Find a place that feels like you
          </p>

          {stage === 'form' ? (
            <div className="tk-fade mt-4">{children}</div>
          ) : (
            <div className="flex min-h-[24rem] flex-col items-center justify-center">
              <button
                type="button"
                onClick={() => stage === 'idle' && setStage('pouring')}
                aria-label="Tap to pour the coffee"
                className={stage === 'idle' ? 'cursor-pointer' : 'cursor-default'}
              >
                <svg
                  viewBox="10 20 220 300"
                  className={`h-72 w-auto ${stage === 'idle' ? 'tk-idle' : 'tk-pour'}`}
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id="tk-cup">
                      <path d={CUP} />
                    </clipPath>
                  </defs>

                  <ellipse cx="150" cy="304" rx="72" ry="8" fill="#e4d9c4" />
                  <path
                    d="M200 238 h10 a16 16 0 0 1 0 32 h-10"
                    fill="none"
                    stroke="#b79d78"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path d={CUP} fill="#fbf7ee" />

                  <g clipPath="url(#tk-cup)">
                    <g className="tk-coffee">
                      <rect x="100" y="225" width="100" height="90" fill="#7b4f31" />
                      <rect x="100" y="225" width="100" height="5" fill="#a0714f" />
                    </g>
                  </g>

                  <rect
                    className="tk-stream"
                    x="147"
                    y="142"
                    width="6"
                    height="122"
                    rx="3"
                    fill="#6f4a2f"
                  />

                  <path
                    d={CUP}
                    fill="none"
                    stroke="#b79d78"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />

                  <g fill="none" stroke="#b79d78" strokeWidth="3" strokeLinecap="round">
                    <path
                      className="tk-steam"
                      style={{ animationDelay: '3s' }}
                      d="M118 212 q-7 -10 0 -20 t0 -20"
                    />
                    <path
                      className="tk-steam"
                      style={{ animationDelay: '3.4s' }}
                      d="M182 212 q-7 -10 0 -20 t0 -20"
                    />
                  </g>

                  <g className="tk-pot">
                    <path
                      d="M40 68 h-8 a16 16 0 0 0 0 32 h8"
                      fill="none"
                      stroke="#3b5242"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path d="M116 70 L142 54 L148 62 L118 90 Z" fill="#4f6b57" />
                    <rect x="40" y="50" width="80" height="80" rx="14" fill="#4f6b57" />
                    <rect x="50" y="60" width="8" height="60" rx="4" fill="#7f9c86" opacity="0.5" />
                    <rect x="48" y="42" width="64" height="10" rx="4" fill="#3b5242" />
                    <circle cx="80" cy="38" r="5" fill="#3b5242" />
                  </g>
                </svg>
              </button>

              <p className={`mt-2 text-sm text-latte ${stage === 'idle' ? 'animate-pulse' : ''}`}>
                {stage === 'idle' ? 'Tap the coffee pot to pour' : 'Pouring your cup...'}
              </p>

              {stage === 'idle' && (
                <button
                  type="button"
                  onClick={finish}
                  className="mt-3 text-xs text-latte/80 underline hover:text-espresso"
                >
                  Skip
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;