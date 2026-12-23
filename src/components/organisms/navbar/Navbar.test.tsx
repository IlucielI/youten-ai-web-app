import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Navbar } from './Navbar';

describe('Navbar Component', () => {
  it('renders brand name and navigation links', () => {
    render(
      <Navbar
        brandName="My Awesome App"
        links={[
          { label: 'Home', href: '/' },
          { label: 'About', href: '/about' },
        ]}
      />
    );

    expect(screen.getByText('My Awesome App')).toBeDefined();
    expect(screen.getByText('Home')).toBeDefined();
    expect(screen.getByText('About')).toBeDefined();
  });

  it('does not render any user tier badges in frontend', () => {
    const { rerender } = render(<Navbar brandName="Youten AI" userTier="Free Member" />);
    expect(screen.queryByTestId('navbar-tier-badge')).not.toBeInTheDocument();

    rerender(<Navbar brandName="Youten AI" userTier="Pro Member" tierVariant="premium" />);
    expect(screen.queryByTestId('navbar-tier-badge')).not.toBeInTheDocument();

    rerender(<Navbar brandName="Youten AI" user={{ name: 'Bayu', email: 'bayu@youten.ai' }} />);
    expect(screen.queryByTestId('navbar-tier-badge')).not.toBeInTheDocument();
  });

  it('renders custom brandTag only when explicitly provided', () => {
    render(<Navbar brandName="Youten AI" brandTag="Special" />);
    expect(screen.getByText('Special')).toBeInTheDocument();
  });

  it('renders user dropdown with user name and options when user is authenticated', async () => {
    const handleLogout = vi.fn();
    render(
      <Navbar
        brandName="Youten AI"
        user={{ name: 'Bayu', email: 'bayu@youten.ai', role_code: 'PRO', role_name: 'Pro Member' }}
        onLogout={handleLogout}
      />
    );

    expect(screen.getByTestId('navbar-user-section')).toBeInTheDocument();
    expect(screen.getByText('Bayu')).toBeInTheDocument();
    expect(screen.queryByTestId('navbar-cta-button')).not.toBeInTheDocument();

    const trigger = screen.getByTestId('user-nav-dropdown-trigger');
    fireEvent.pointerDown(trigger, { button: 0 });
    fireEvent.click(trigger);

    expect(await screen.findByTestId('dashboard-nav-item')).toBeInTheDocument();
    expect(await screen.findByTestId('settings-nav-item')).toBeInTheDocument();
    expect(await screen.findByTestId('logout-btn')).toBeInTheDocument();
  });

  it('triggers onLogout callback when logout button is clicked from dropdown', async () => {
    const handleLogout = vi.fn();
    render(
      <Navbar
        brandName="Youten AI"
        user={{ name: 'Bayu', email: 'bayu@youten.ai' }}
        onLogout={handleLogout}
      />
    );

    const trigger = screen.getByTestId('user-nav-dropdown-trigger');
    fireEvent.pointerDown(trigger, { button: 0 });
    fireEvent.click(trigger);

    const logoutBtn = await screen.findByTestId('logout-btn');
    fireEvent.click(logoutBtn);
    expect(handleLogout).toHaveBeenCalledTimes(1);
  });

  it('renders ctaText when user is null', () => {
    render(<Navbar brandName="Youten AI" user={null} ctaText="Masuk" ctaHref="/login" />);
    expect(screen.getByTestId('navbar-cta-button')).toHaveTextContent('Masuk');
    expect(screen.queryByTestId('navbar-user-section')).not.toBeInTheDocument();
  });

  it('does not render cta button when showCta is false', () => {
    render(<Navbar brandName="Youten AI" user={null} showCta={false} />);
    expect(screen.queryByTestId('navbar-cta-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('navbar-mobile-toggle')).not.toBeInTheDocument();
  });

  it('toggles mobile drawer with user info, workspace switcher, calendar, and logout when authenticated', () => {
    const handleLogout = vi.fn();
    render(
      <Navbar
        brandName="Youten AI"
        user={{ name: 'Bayu Anugerah', email: 'bayu@youten.ai' }}
        onLogout={handleLogout}
      />
    );

    const toggle = screen.getByTestId('navbar-mobile-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('navbar-mobile-menu')).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const mobileMenu = screen.getByTestId('navbar-mobile-menu');
    expect(mobileMenu).toBeInTheDocument();
    expect(mobileMenu).toHaveTextContent('Bayu Anugerah');
    expect(mobileMenu).toHaveTextContent('bayu@youten.ai');

    const calendarLink = mobileMenu.querySelector('a[href="/dashboard/calendar"]');
    const dashboardLink = mobileMenu.querySelector('a[href="/dashboard"]');
    const usageLink = mobileMenu.querySelector('a[href="/dashboard/usage"]');
    const settingsLink = mobileMenu.querySelector('a[href="/settings"]');
    const feedbackBtn = screen.getByTestId('mobile-feedback-btn');
    expect(dashboardLink).toBeInTheDocument();
    expect(calendarLink).toBeInTheDocument();
    expect(usageLink).toBeInTheDocument();
    expect(settingsLink).toBeInTheDocument();
    expect(feedbackBtn).toBeInTheDocument();

    // Desktop user section is hidden on mobile (< md) to avoid duplicate menus
    expect(screen.getByTestId('navbar-user-section').className).toContain('hidden md:flex');

    // Clicking backdrop closes mobile drawer
    fireEvent.click(screen.getByTestId('navbar-mobile-backdrop'));
    expect(screen.queryByTestId('navbar-mobile-menu')).not.toBeInTheDocument();

    // Re-open and test Escape key closes drawer
    fireEvent.click(toggle);
    expect(screen.getByTestId('navbar-mobile-menu')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('navbar-mobile-menu')).not.toBeInTheDocument();

    // Re-open and test logout
    fireEvent.click(toggle);
    const mobileLogoutBtn = screen.getByTestId('navbar-mobile-menu').querySelector('button[class*="text-destructive"]');
    expect(mobileLogoutBtn).toBeInTheDocument();
    fireEvent.click(mobileLogoutBtn!);
    expect(handleLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('navbar-mobile-menu')).not.toBeInTheDocument();
  });

  it('toggles mobile drawer with navigation links and CTA for guest users', () => {
    render(
      <Navbar
        brandName="Youten AI"
        user={null}
        links={[{ label: 'Features', href: '#features' }]}
        ctaText="Sign In"
        ctaHref="/login"
      />
    );

    const toggle = screen.getByTestId('navbar-mobile-toggle');
    fireEvent.click(toggle);

    const mobileMenu = screen.getByTestId('navbar-mobile-menu');
    expect(mobileMenu.querySelector('a[href="#features"]')).toBeInTheDocument();
    const mobileCta = mobileMenu.querySelector('a[href="/login"]');
    expect(mobileCta).toHaveTextContent('Sign In');

    fireEvent.click(mobileCta!);
    expect(screen.queryByTestId('navbar-mobile-menu')).not.toBeInTheDocument();
  });
});

