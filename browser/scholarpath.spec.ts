
import { test, expect } from '@playwright/test'

test.describe('ScholarPath browser verification', () => {

  test('Overview loads successfully', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/ScholarPath/)
    await expect(page.locator('main')).toBeVisible()

    await expect(
      page.locator('main')
    ).not.toContainText('This view could not load')
  })

  const routes = [
    { name: 'My Profile', hash: 'profile' },
    { name: 'Assessment', hash: 'assessment' },
    { name: 'Eligibility', hash: 'results' },
    { name: 'Time Machine', hash: 'policy' },
    { name: 'Funding', hash: 'funding' },
    { name: 'Roadmap', hash: 'roadmap' },
    { name: 'Methodology', hash: 'methodology' }
  ]

  for (const route of routes) {
    test(`${route.name} page loads`, async ({ page }) => {
      await page.goto(`/#${route.hash}`)

      const main = page.locator('main')

      await expect(main).toBeVisible()

      await expect(
        main.getByRole('heading').first()
      ).toBeVisible()

      await expect(main).not.toContainText(
        'This view could not load'
      )
    })
  }

  test('Fictional demo can be entered and exited', async ({
    page
  }) => {
    await page.goto('/#results')

    await page.getByRole('button', {
      name: 'Explore fictional demo',
      exact: true
    }).click()

    await expect(
      page.locator('.demo-banner')
    ).toBeVisible()

    await expect(
      page.locator('.demo-banner')
    ).toContainText('Fictional')

    await page.getByRole('button', {
      name: /Exit demo/
    }).click()

    await expect(
      page.locator('.demo-banner')
    ).toHaveCount(0)
  })

  test('Main navigation works', async ({ page }) => {
    await page.goto('/')

    const menu = page.getByRole('button', {
      name: 'Open navigation'
    })

    if (await menu.isVisible()) {
      await menu.click()
    }

    await page.getByRole('navigation', {
      name: 'Main navigation'
    }).getByRole('link', {
      name: 'Time Machine',
      exact: true
    }).click()

    await expect(page).toHaveURL(/#policy$/)
    await expect(page.locator('main')).toBeVisible()
  })

  test('Overview has no horizontal overflow', async ({
    page
  }) => {
    await page.goto('/')

    await expect(page.locator('main')).toBeVisible()

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth >
      window.innerWidth + 2
    )

    expect(overflow).toBe(false)
  })

  test('Overview has no uncaught runtime errors', async ({
    page
  }) => {
    const errors: string[] = []

    page.on('pageerror', error => {
      errors.push(error.message)
    })

    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()

    expect(errors).toEqual([])
  })

})
