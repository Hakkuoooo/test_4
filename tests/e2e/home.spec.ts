import { test, expect } from '@playwright/test';

test('home lists demo workspaces', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Collab SaaS' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Acme Co/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Globex/ })).toBeVisible();
});

test('login page renders form', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
