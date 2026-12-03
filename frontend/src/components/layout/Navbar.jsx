import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import LanguageSelector from '../ui/LanguageSelector';
import CartIndicator from './CartIndicator';
import mainLogo from '../../assets/main-logo.svg';
import logoAm from '../../assets/logo-am.svg';

export default function Navbar() {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  const headerRef = useRef(null);
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const location = useLocation();

  // Calculate dynamic bottom position of header for mobile drawer
  const updateMenuPosition = useCallback(() => {
    if (headerRef.current) {
      const rect = headerRef.current.getBoundingClientRect();
      setMenuTop(rect.bottom);
    }
  }, []);

  // Update position on mount and whenever menu opens
  useLayoutEffect(() => {
    updateMenuPosition();
  }, [updateMenuPosition]);

  // Recalculate position on window resize and scroll when menu is active
  useEffect(() => {
    if (mobileMenuOpen) {
      updateMenuPosition();
      window.addEventListener('resize', updateMenuPosition);
      window.addEventListener('scroll', updateMenuPosition, { passive: true });
    }

    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition);
    };
  }, [mobileMenuOpen, updateMenuPosition]);

  // Close mobile menu when navigating
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling when mobile menu is open & reset drawer scroll
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      if (drawerRef.current) {
        drawerRef.current.scrollTop = 0;
      }
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  // Close mobile menu on Escape key and restore focus to hamburger button
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Close mobile menu on desktop resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleMobileMenu = () => {
    if (!mobileMenuOpen) {
      updateMenuPosition();
      if (drawerRef.current) {
        drawerRef.current.scrollTop = 0;
      }
    }
    setMobileMenuOpen((prev) => !prev);
  };

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/nosotros', label: t('nav.about') },
    { to: '/catalogo', label: t('nav.catalog') },
    { to: '/contacto', label: t('nav.contact') },
  ];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-[rgba(230,216,195,0.7)]"
    >
      <div
        className={`relative z-10 transition-colors duration-200 ${
          mobileMenuOpen
            ? 'bg-[#F8F2E4]'
            : 'bg-canvas/95 backdrop-blur-sm'
        }`}
      >
        <div className="max-w-layout mx-auto px-4 sm:px-8 lg:px-16">
          <div className="flex items-center justify-between h-20 md:h-24">
            
            {/* Logo */}
            <Link
              to="/"
              className="flex items-center focus:outline-none"
              aria-label="Andean Morphia Jewelry - Inicio"
            >
              {/* Desktop Logo */}
              <img
                src={mainLogo}
                alt="Andean Morphia Jewelry"
                className="hidden sm:block h-10 lg:h-12 w-auto object-contain text-text-primary"
              />
              {/* Mobile Logo */}
              <img
                src={logoAm}
                alt="Andean Morphia Jewelry"
                className="block sm:hidden h-10 w-auto object-contain text-text-primary"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-8 lg:space-x-12" aria-label="Navegación principal">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `font-sans text-[13px] uppercase tracking-[0.08em] transition-colors duration-200 relative py-1 ${
                      isActive
                        ? 'text-text-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-text-primary'
                        : 'text-text-secondary hover:text-text-primary'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            {/* Right Tools: Cart, Language Selector & Mobile Hamburger */}
            <div className="flex items-center space-x-2 sm:space-x-4">
              <CartIndicator />

              <div className="hidden sm:block">
                <LanguageSelector />
              </div>

              {/* Mobile Hamburger Button */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={toggleMobileMenu}
                className="md:hidden w-10 h-10 flex items-center justify-center text-text-primary focus:outline-none focus-visible:ring-1 focus-visible:ring-text-primary/40 rounded-sm"
                aria-controls="mobile-navigation-drawer"
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              >
                <span className="relative w-5 h-5 flex items-center justify-center" aria-hidden="true">
                  <span
                    className={`hamburger-bar absolute w-5 h-[1.5px] bg-current rounded-full transition-all duration-300 ease-out origin-center ${
                      mobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-[5px] rotate-0'
                    }`}
                  />
                  <span
                    className={`hamburger-bar absolute w-5 h-[1.5px] bg-current rounded-full transition-all duration-300 ease-out origin-center ${
                      mobileMenuOpen ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                    }`}
                  />
                  <span
                    className={`hamburger-bar absolute w-5 h-[1.5px] bg-current rounded-full transition-all duration-300 ease-out origin-center ${
                      mobileMenuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[5px] rotate-0'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer / Overlay (mounted continuously for smooth editorial curtain unfold & collapse) */}
      <div
        ref={drawerRef}
        id="mobile-navigation-drawer"
        data-open={mobileMenuOpen ? 'true' : 'false'}
        aria-hidden={!mobileMenuOpen}
        style={{
          top: menuTop > 0 ? `${menuTop}px` : '5rem',
          WebkitOverflowScrolling: 'touch',
        }}
        className="mobile-drawer md:hidden fixed inset-x-0 bottom-0 bg-[#F8F2E4] z-50 shadow-drawer overflow-y-auto overscroll-contain border-t border-[rgba(230,216,195,0.7)]"
      >
        <div
          className="min-h-full flex flex-col justify-between px-8 pt-6 pb-12 sm:pb-8"
          style={{ paddingBottom: 'max(2.5rem, calc(env(safe-area-inset-bottom, 0px) + 1.5rem))' }}
        >
          <nav className="flex flex-col space-y-6 pt-2" aria-label="Navegación móvil">
            {navLinks.map((link, index) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                style={{ transitionDelay: mobileMenuOpen ? `${50 + index * 40}ms` : '0ms' }}
                className={({ isActive }) =>
                  `mobile-drawer-stagger font-serif text-2xl tracking-wide transition-all duration-300 ease-out ${
                    mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
                  } ${
                    isActive
                      ? 'text-text-primary font-medium pl-3 border-l-2 border-text-primary'
                      : 'text-text-secondary hover:text-text-primary pl-3'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            {/* Mobile Cart Entry */}
            <div
              style={{ transitionDelay: mobileMenuOpen ? '210ms' : '0ms' }}
              className={`mobile-drawer-stagger pl-3 pt-2 select-none transition-all duration-300 ease-out ${
                mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
              }`}
            >
              <div className="flex items-center justify-between text-text-secondary/70 py-1">
                <div className="flex items-center space-x-3">
                  <svg
                    className="w-5 h-5 stroke-current opacity-70"
                    viewBox="0 0 24 24"
                    fill="none"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                  <span className="font-serif text-2xl tracking-wide">
                    {t('nav.cart')}
                  </span>
                </div>
                <span className="label-caps text-[10px] px-2 py-0.5 rounded-sm bg-[#E6D8C3]/70 text-text-secondary tracking-widest">
                  {t('nav.coming_soon')}
                </span>
              </div>
              <p className="body-sm text-xs text-text-secondary/60 mt-1 pl-8">
                {t('nav.cart_coming_soon_desc')}
              </p>
            </div>
          </nav>

          <div
            style={{ transitionDelay: mobileMenuOpen ? '250ms' : '0ms' }}
            className={`mobile-drawer-stagger pt-8 mt-8 border-t border-[rgba(230,216,195,0.5)] flex items-center justify-between transition-all duration-300 ease-out ${
              mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
            }`}
          >
            <span className="label-caps text-text-secondary">Idioma / Language</span>
            <LanguageSelector />
          </div>
        </div>
      </div>
    </header>
  );
}
