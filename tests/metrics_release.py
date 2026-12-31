# /// script
# dependencies = ["playwright"]
# ///
"""Inspect actual browser POSTs, intercepted before leaving Chromium. No analytics writes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,sys,urllib.request
root=Path(sys.argv[1]); live='--live' in sys.argv
base='https://empadronate.com/'
source=base+'_vercel/insights/script.js'
va=base+'_vercel/insights/view'
count='https://counts.empadronate.com/v1/count'
script=urllib.request.urlopen(source if live else 'https://va.vercel-scripts.com/v1/script.js').read()
assert len(script)>800
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'))
 for i,(ref,flag) in enumerate([('https://t.co/',None),('https://example.org/private?test=private',None),('', 'globalPrivacyControl'),('', 'doNotTrack'),('',None)]):
  ctx=b.new_context(viewport={'width':320,'height':640},is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36')
  pg=ctx.new_page();errors=[];sent=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  pg.add_init_script("Object.defineProperty(navigator,'webdriver',{value:false});")
  if flag:pg.add_init_script(f"Object.defineProperty(navigator,'{flag}',{{value:"+('true' if flag=='globalPrivacyControl' else "'1'")+"});")
  def route(rt):
   r=rt.request
   if r.is_navigation_request() and r.url.startswith(base):return rt.fulfill(path=root/'index.html',content_type='text/html')
   if r.url==source:return rt.fulfill(body=script,content_type='text/javascript')
   if r.url.startswith(base+'guide-') and r.url.endswith('.js') and '/' not in r.url[len(base):]:
    return rt.fulfill(path=root/r.url[len(base):],content_type='text/javascript')
   if r.method=='POST' and r.url in (count,va):
    sent.append((r.url,r.post_data,r.headers));return rt.fulfill(status=204,headers={'access-control-allow-origin':base[:-1]})
   if r.url.startswith(base+'favicon.'):
    return rt.fulfill(path=root/r.url.split('/')[-1].split('?')[0])
   if r.url.startswith(base) and r.resource_type in ['image','manifest']:return rt.fulfill(status=204)
   errors.append(r.url);rt.abort()
  pg.route('**/*',route)
  pg.goto(base+'?utm_source=x&test=private#private',referer=ref or None);pg.wait_for_timeout(550)
  assert pg.locator('footer a[href="/privacidad.html"]').is_visible()
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
  assert not errors,errors
  assert 'private' not in str(sent),sent
  if flag:assert not sent,sent
  else:
   import json
   assert sorted(d for u,d,h in sent if u==count)==['e:visit','source:x'],sent
   views=[json.loads(d) for u,d,h in sent if u==va];assert len(views)==int(i!=1),views
   for v in views:assert v['o']==base and v.get('r','')==ref and not set(v).intersection(['userId','groupId','props']),v
   assert all('referer' not in h and 'cookie' not in h for u,d,h in sent)
  print(i,flag or 'enabled',[(u.split('/')[-1],d) for u,d,h in sent]);ctx.close()
 b.close()
