import { test, expect } from '@playwright/test';

/**
 * Smoke tests — verify core pages load without errors.
 */
test.describe('Smoke Tests', () => {
    test('homepage loads with hero section', async ({ page }) => {
        await page.goto('/');
        await expect(page).toHaveTitle(/HopeDAO/);
        await expect(page.getByRole('heading', { level: 1 })).toContainText('Transparent Crowdfunding');
        await expect(page.getByText('Explore Campaigns')).toBeVisible();
    });

    test('explore page loads', async ({ page }) => {
        await page.goto('/explore');
        await expect(page.getByRole('heading', { level: 1 })).toContainText('Explore');
        await expect(page.getByPlaceholder('Search campaigns...')).toBeVisible();
    });

    test('about page loads', async ({ page }) => {
        await page.goto('/about');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });

    test('navigation links are present', async ({ page }) => {
        await page.goto('/');
        const nav = page.getByRole('navigation', { name: 'Main navigation' });
        await expect(nav.getByText('Explore')).toBeVisible();
        await expect(nav.getByText('Governance')).toBeVisible();
        await expect(nav.getByText('Analytics')).toBeVisible();
    });

    test('skip to content link works', async ({ page }) => {
        await page.goto('/');
        await page.keyboard.press('Tab');
        const skipLink = page.getByText('Skip to content');
        await expect(skipLink).toBeFocused();
    });
});
