from ui_harness import bootstrap,ROOT,OUT
from playwright.sync_api import sync_playwright
import shutil,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 bootstrap(page)
 page.evaluate('''()=>{for(const a of animals)appState.discoveries[a.id]={animalId:a.id,timesFound:1,firstDiscoveredAt:'2026-11-01'};}''')
 for name,c in [('size','size-small'),('fish','fish-food'),('mammals','group-mammals'),('birds','group-birds'),('reptiles','group-reptiles')]:
  page.evaluate('id=>startLearning("",id)',c)
  page.wait_for_timeout(200)
  page.screenshot(path=str(OUT/f'v306-{name}.png'),full_page=True)
  print(name,page.locator('[data-v3="check-round"]').bounding_box(), page.evaluate('({height:innerHeight,scroll:document.documentElement.scrollHeight})'),flush=True)
 print('ERRORS',errors)
 b.close()
