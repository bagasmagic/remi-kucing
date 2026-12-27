// Interception is scoped to this test page and disappears when Chrome closes.
export async function openShops(page){
 await page.route('**/stories.js',async route=>{
  const response=await route.fetch()
  const code=await response.text()
  const body=code.replace('const h=shopHours[siteIdx]','const h=null')
  if(body===code)throw Error('Shop fixture no longer matches stories.js')
  await route.fulfill({response,body})
 })
}
