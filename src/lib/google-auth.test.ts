import { describe, it, expect } from 'vitest';
import { getSafeRedirectUrl } from './google-auth';

describe('getSafeRedirectUrl', () => {
  it('allows relative same-origin paths with query and hash', () => {
    expect(getSafeRedirectUrl('/dashboard/calendar?view=week#top')).toBe(
      '/dashboard/calendar?view=week#top'
    );
  });

  it('blocks protocol-relative, backslash, external, and javascript URLs', () => {
    expect(getSafeRedirectUrl('//evil.com/phish')).toBe('/dashboard');
    expect(getSafeRedirectUrl('/\\evil.com/phish')).toBe('/dashboard');
    expect(getSafeRedirectUrl('https://evil.com')).toBe('/dashboard');
    expect(getSafeRedirectUrl('javascript:alert(1)')).toBe('/dashboard');
    expect(getSafeRedirectUrl('')).toBe('/dashboard');
    expect(getSafeRedirectUrl(null)).toBe('/dashboard');
  });
});

