import { Link } from 'react-router-dom';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo">
      <svg className="logo-mark" viewBox="0 0 34 34" aria-hidden="true">
        <defs>
          <linearGradient id="tixify-logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1d4ed8" />
            <stop offset="1" stopColor="#0284c7" />
          </linearGradient>
          <mask id="tixify-ticket-mask">
            <rect width="34" height="34" fill="white" />
            <circle cx="1" cy="17" r="3" fill="black" />
            <circle cx="33" cy="17" r="3" fill="black" />
          </mask>
        </defs>
        <rect x="1" y="1" width="32" height="32" rx="9" fill="url(#tixify-logo-gradient)" />
        <path d="M8 8.5h18v17H8z" fill="white" mask="url(#tixify-ticket-mask)" />
        <path d="m15 12.5 7 4.5-7 4.5z" fill="#1d4ed8" />
      </svg>
      <span className="logo-wordmark">
        <span className="logo-tix">Tix</span>
        <span className="logo-ify">ify</span>
      </span>
    </Link>
  );
}
