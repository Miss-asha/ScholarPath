import { test, expect } from '@playwright/test'
test('photographs load, wrap, pause and respond to keyboard',async({page},testInfo)=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  const gallery=page.getByRole('region',{name:'Campus photographs'})
  await expect(gallery.locator('img')).toHaveCount(6)
  await expect(gallery.getByRole('button',{name:'Resume slideshow'})).toBeVisible()
  await gallery.getByRole('button',{name:'Previous photograph'}).click()
  await expect(gallery.locator('img.shown')).toHaveAttribute('src',/student-life.webp/)
  await page.keyboard.press('ArrowRight')
  await expect(gallery.locator('img.shown')).toHaveAttribute('src',/campus.jpeg/)
  await page.screenshot({path:'docs/screenshots/release-'+testInfo.project.name+'.jpg',quality:80})
  for(const img of await gallery.locator('img').all()) {
    expect(await img.evaluate(async el=>{await (el as HTMLImageElement).decode();return (el as HTMLImageElement).naturalWidth})).toBeGreaterThan(600)
  }
})
test('auto advances after five seconds and stops when paused',async({page})=>{
  await page.clock.install()
  await page.goto('/')
  const gallery=page.getByRole('region',{name:'Campus photographs'})
  await expect(gallery.locator('img.shown')).toHaveAttribute('src',/campus.jpeg/)
  await page.clock.runFor(5100)
  await expect(gallery.locator('img.shown')).toHaveAttribute('src',/library.jpeg/)
  await gallery.getByRole('button',{name:'Pause slideshow'}).click()
  await page.clock.runFor(5500)
  await expect(gallery.locator('img.shown')).toHaveAttribute('src',/library.jpeg/)
})

test('all workspaces fit the release widths and load without application errors',async({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  for(const width of info.project.name==='desktop'?[768,1024,1440]:[360,390]){
    await page.setViewportSize({width,height:900})
    for(const route of ['overview','assessment','profile','results','policy','funding','roadmap','methodology']){
      await page.goto('/#'+route)
      await expect(page.locator('main h1').first()).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),route+' at '+width).toBeLessThanOrEqual(width+1)
    }
  }
  expect(errors).toEqual([])
})


