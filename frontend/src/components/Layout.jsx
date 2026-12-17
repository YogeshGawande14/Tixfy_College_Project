import { useEffect } from 'react';
import { Navbar } from './Navbar';

export function Layout({ bodyClass = '', navRightSlot = null, showNavbar = true, children }) {
  useEffect(() => {
    document.body.className = bodyClass;
    return () => {
      document.body.className = '';
    };
  }, [bodyClass]);

  return (
    <>
      {showNavbar && <Navbar rightSlot={navRightSlot} />}
      {children}
    </>
  );
}
