'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { StatusPill } from '@/components/molecules/status-pill';
import { UserNavDropdown } from '@/components/molecules/user-nav-dropdown';
import { WorkspaceSwitcher } from '@/components/molecules/workspace-switcher';
import { LanguageSwitcher } from '@/components/molecules/language-switcher';
import { ThemeToggle } from '@/components/molecules/theme-toggle';
import { YoutenLogo } from '@/components/atoms/youten-logo';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { useTranslation } from '@/locales';
import { BarChart3, Calendar, LayoutDashboard, LogOut, MessageSquarePlus, Settings } from 'lucide-react';

export interface NavLinkItem {
  label: string;
  href: string;
  active?: boolean;
}

export interface NavbarUser {
  name?: string;
  email?: string;
  role_name?: string;
  role_code?: string;
}

export interface NavbarProps {
  brandName?: string;
  brandHref?: string;
  brandTag?: string;
  userTier?: string;
  tierVariant?: 'default' | 'premium';
  links?: NavLinkItem[];
  currentPath?: string;
  showStatus?: boolean;
  statusLabel?: string;
  showCta?: boolean;
  ctaText?: string;
  ctaHref?: string;
  className?: string;
  user?: NavbarUser | null;
  onLogout?: () => void;
}

const defaultLinks: NavLinkItem[] = [];

export const Navbar: React.FC<NavbarProps> = ({
  brandName = 'Youten AI',
  brandHref = '/',
  brandTag,
  links = defaultLinks,
  currentPath = '/',
  showStatus = false,
  statusLabel,
  showCta = true,
  ctaText,
  ctaHref = '/login',
  className = '',
  user: userProp,
  onLogout: onLogoutProp,
}) => {
  const { t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const routerPathname = usePathname();
  const activePath = routerPathname || currentPath;

  const effectiveStatusLabel = statusLabel ?? t('navbar.statusLabel');
  const effectiveCtaText = ctaText !== undefined ? ctaText : t('navbar.ctaText');

  const storeUser = useAuthStore((s) => s.user);
  const storeLogout = useAuthStore((s) => s.logout);

  const activeUser: NavbarUser | null =
    userProp !== undefined
      ? userProp
      : storeUser
        ? {
            name: storeUser.full_name || storeUser.email,
            email: storeUser.email,
            role_name: storeUser.role_name,
            role_code: storeUser.role_code,
          }
        : null;

  const handleLogout = onLogoutProp !== undefined ? onLogoutProp : storeLogout;
  const hasMobileMenu = Boolean(links.length > 0 || activeUser || (showCta && effectiveCtaText));

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const userDisplayName = activeUser?.name?.trim() || t('navbar.userMenu.userFallback');
  const userDisplayEmail = activeUser?.email?.trim() || t('navbar.userMenu.verifiedAccount');
  const userInitials = userDisplayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

  const mobileUserNavItems = [
    { href: '/dashboard', label: t('navbar.userMenu.dashboard'), icon: LayoutDashboard },
    { href: '/dashboard/calendar', label: t('navbar.userMenu.calendar'), icon: Calendar },
    { href: '/dashboard/usage', label: t('navbar.userMenu.aiUsage'), icon: BarChart3 },
    { href: '/settings', label: t('navbar.userMenu.settings'), icon: Settings },
  ];

  return (
    <>
      {mobileMenuOpen && hasMobileMenu && (
        <div
          aria-hidden="true"
          data-testid="navbar-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 top-16 z-30 bg-black/40 backdrop-blur-[1px] md:hidden"
        />
      )}
      <header className={`sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/80 text-foreground transition-colors ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <Link href={brandHref} className="flex items-center gap-2.5 group shrink-0">
          <YoutenLogo size="sm" className="group-hover:scale-105" />
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-base tracking-tight text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
              {brandName}
            </span>
            {brandTag ? (
              <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20 whitespace-nowrap">
                {brandTag}
              </span>
            ) : null}
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {links.map((link) => {
            const isActive = link.active ?? currentPath === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'text-primary bg-primary/10 font-bold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showStatus && (
            <Link href="/health" className="hidden sm:inline-flex">
              <StatusPill label={effectiveStatusLabel} status="online" />
            </Link>
          )}

          <div className={hasMobileMenu ? 'hidden md:flex items-center gap-2 sm:gap-3' : 'flex items-center gap-2 sm:gap-3'}>
            <ThemeToggle />
            <LanguageSwitcher />
          </div>

          {activeUser ? (
            <div className="hidden md:flex items-center gap-2" data-testid="navbar-user-section">
              <WorkspaceSwitcher />
              <UserNavDropdown
                name={activeUser.name}
                email={activeUser.email}
                onLogout={handleLogout}
                showDashboard={true}
              />
            </div>
          ) : showCta && effectiveCtaText ? (
            <Link
              href={ctaHref}
              data-testid="navbar-cta-button"
              className="inline-flex items-center justify-center font-bold text-xs py-2 px-3 sm:px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground shadow-sm shadow-primary/20 transition-all active:scale-95 whitespace-nowrap"
            >
              {effectiveCtaText}
            </Link>
          ) : null}

          {/* Mobile Menu Trigger (combined Avatar + Hamburger when authenticated) */}
          {hasMobileMenu ? (
            <button
              type="button"
              aria-label={t('navbar.mobileMenu.toggle')}
              aria-expanded={mobileMenuOpen}
              aria-controls="navbar-mobile-menu"
              data-testid="navbar-mobile-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center gap-2 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl border border-transparent hover:border-border transition-colors cursor-pointer"
            >
              {activeUser && (
                <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px] font-bold ring-2 ring-border shrink-0">
                  {userInitials}
                </span>
              )}
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && hasMobileMenu && (
        <div
          id="navbar-mobile-menu"
          data-testid="navbar-mobile-menu"
          className="md:hidden absolute top-full left-0 right-0 border-t border-border bg-card text-card-foreground px-4 py-4 space-y-3 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          {activeUser && (
            <div className="space-y-3 pb-3 border-b border-border/70">
              <div className="flex items-center gap-3 px-1">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold ring-2 ring-border shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">{userDisplayName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{userDisplayEmail}</p>
                </div>
              </div>
              <WorkspaceSwitcher className="w-full justify-between" />
            </div>
          )}

          {links.length > 0 && (
            <div className="space-y-1">
              {links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-foreground hover:bg-muted"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}

          {activeUser && (
            <div className="space-y-1">
              {mobileUserNavItems.map(({ href, label, icon: Icon }) => {
                const isActive =
                  href === '/dashboard'
                    ? activePath === '/dashboard'
                    : activePath === href || activePath.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span>{label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                data-testid="mobile-feedback-btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  useUiStore.getState().openModal('feedback');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4 shrink-0 text-muted-foreground" />
                <span>{t('feedback.buttonLabel')}</span>
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-border/70 flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1 py-1">
              <span className="text-xs text-muted-foreground font-medium">{t('common.labels.language')}</span>
              <div className="flex items-center gap-2">
                <ThemeToggle size="sm" />
                <LanguageSwitcher />
              </div>
            </div>
            {showStatus && (
              <Link href="/health" onClick={() => setMobileMenuOpen(false)}>
                <StatusPill label={effectiveStatusLabel} status="online" />
              </Link>
            )}
            {activeUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('navbar.userMenu.logout')}</span>
              </button>
            ) : showCta && effectiveCtaText ? (
              <Link
                href={ctaHref}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm"
              >
                {effectiveCtaText}
              </Link>
            ) : null}
          </div>
        </div>
      )}
    </header>
    </>
  );
};
