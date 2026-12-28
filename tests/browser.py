# /// script
# dependencies = ["playwright"]
# ///
"""Run the real offline guide. No personal data, government requests or submissions."""
from pathlib import Path
import shutil, sys, tempfile
from playwright.sync_api import sync_playwright, expect

target = sys.argv[1] if len(sys.argv)>1 else 'dist/index.html'
url = target if target.startswith('https://') else Path(target).resolve().as_uri()
out = Path(tempfile.mkdtemp(prefix='empadronate-'))
print(out,flush=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'))
    for w,h in [(390,844),(320,640),(1280,800)]:
        touch = w < 600
        ctx = browser.new_context(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,reduced_motion='reduce' if w==320 else 'no-preference')
        blocked, errors = [], []
        ctx.route('https://**/*', lambda route: route.continue_() if route.request.url.startswith('https://empadronate.com/') else blocked.append(route.request.url) or route.abort())
        # Production smoke checks must not add counts or open third-party services.
        if url.startswith('https://empadronate.com/'):
            ctx.add_init_script("Object.defineProperty(navigator, 'doNotTrack', {value:'1'})")
        page = ctx.new_page()
        page.on('pageerror',errors.append)
        page.set_default_timeout(3500)
        page.clock.set_fixed_time('2026-12-25T16:00:00Z')
        page.goto(url)
        assert 'ya pasó' in page.evaluate("postalGuide(new Date('2027-06-27T15:00Z'))[1]")
        assert 'Verificá' in page.evaluate("postalGuide(new Date('2027-05-27T16:00Z'))[1]")
        chat,thread,dock = [page.locator('#'+s) for s in ('chat','thread','dock')]
        def activate(el):
            expect(dock).to_have_js_property('inert',False)
            el.tap() if touch else el.press('Enter')
        def choose(label):
            activate(dock.get_by_role('button',name=label,exact=True))
        def step(k):
            expect(chat).to_have_attribute('data-step', k)
        def shot(label):
            page.wait_for_timeout(750 if w!=320 else 40)
            assert page.evaluate('chat.scrollWidth<=chat.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=out/f'{label}-{w}.png')
        def city(q):
            page.fill('#town',q)
            activate(page.locator('#results button').first)
            step('typing')
        def back(): activate(page.locator('#back'))
        explainer = thread.locator('details').filter(has_text='¿Qué implica cambiar mi domicilio al exterior?')
        def check_explainer():
            expect(explainer).to_have_count(1)
            summary = explainer.locator('summary')
            expect(explainer).to_have_js_property('open',False)
            activate(summary)
            expect(explainer).to_have_js_property('open',True)
            # On phones the summary may start near the bottom of the scrollable chat.
            expect(explainer.locator('p').first).to_be_in_viewport()
            if explainer.bounding_box()['height'] + 24 <= chat.evaluate('el=>el.clientHeight'):
                expect(explainer.locator('a').last).to_be_in_viewport()
            expect(summary).to_be_in_viewport()
            copy = explainer.inner_text().lower()
            assert all(word in copy for word in ('nacionales','padrón','residencia fiscal','30 días'))
            for source in ('electoral.gob.ar/votoexterior','arca.gob.ar/ganancias','ley-17671-28130/actualizacion'):
                expect(explainer.locator(f'a[href*="{source}"][target="_blank"]')).to_be_visible()
            assert page.evaluate('chat.scrollWidth<=chat.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth')
            activate(summary)
            expect(explainer).to_have_js_property('open',False)
        page.evaluate("""()=>{window.deadLinks=[]; new MutationObserver(()=>{if(document.querySelector('a[href*=\"padron.gob.ar\"],a[href*=\"www.padron.gov.ar\"]'))deadLinks.push(chat.dataset.step)}).observe(document.body,{childList:true,subtree:true})}""")
        activate(page.locator('#start'))
        if w==320:
            choose('No sé');choose('Sí, coincide')
        else: choose('Sí')
        step('advice')
        expect(dock.get_by_role('button',name='¿Dónde voto?',exact=True)).to_be_visible(timeout=1600)
        assert not dock.locator('a').count()
        choose('Estado del padrón');step('instructions')
        expect(thread).to_contain_text('Argentinos en el exterior')
        expect(thread).not_to_contain_text('CLANG')
        back();choose('¿Dónde voto?');step('place')
        expect(explainer).to_have_count(0)
        page.fill('#town','1234');expect(page.locator('#town')).to_have_value('')
        city('Seattle');step('voting');shot('Seattle')
        expect(thread).to_contain_text('Los Ángeles');expect(thread).to_contain_text('CLANG')
        assert not chat.locator('a[href*="turnos"],input,textarea').count()
        choose('Votar por correo');step('postal');expect(thread).to_contain_text('inscri')
        expect(thread).to_contain_text('27 de mayo de 2027');expect(thread).to_contain_text('26 de junio de 2027')
        expect(thread).to_contain_text('no podés votar en persona');shot('correo')
        assert 'votoexterior' in dock.locator('a[href^="https:"]').first.get_attribute('href')
        with page.expect_download() as dl:activate(dock.locator('[download]'))
        data=dl.value.path().read_bytes();assert b'DTSTART;VALUE=DATE:20270527' in data and b'END:VCALENDAR' in data
        choose('¿Cómo envío mi voto?');step('packet');expect(thread).to_contain_text('último día hábil');shot('envio')
        back();back();choose('Estado del padrón');step('instructions');shot('padron')
        assert 'CLANG' in thread.locator('.msg').nth(-2).inner_text()
        assert dock.locator('a').last.get_attribute('href')=='https://x.com/gminoprio/status/2136577036072501479'
        expect(thread).to_contain_text('Si querés, reposteá')
        back();step('voting');back();step('place');expect(page.locator('#town')).to_have_value('Seattle')
        city('Luxemburgo');step('voting');expect(thread).to_contain_text('Bruselas');expect(thread).not_to_contain_text('CLANG')
        back();city('Washington');step('voting');expect(thread).to_contain_text('Embajada');expect(thread).not_to_contain_text('CLANG')
        back();city('Juba');step('voting');expect(thread).to_contain_text('No pude confirmar');expect(thread).not_to_contain_text('CLANG')
        back();city('Buenos Aires');step('voting');expect(thread).not_to_contain_text('CLANG');expect(dock).not_to_contain_text('Votar por correo')
        activate(page.locator('#brand'));activate(page.locator('#start'));choose('No');step('place')
        check_explainer()
        expect(page.locator('#town')).to_be_editable()
        city('San Francisco');step('local')
        check_explainer()
        assert '/2809/' in dock.locator('a').first.get_attribute('href')
        expect(thread).to_contain_text('Paso 1 de 2')
        back();step('place');expect(page.locator('#town')).to_have_value('San Francisco')
        expect(explainer).to_have_count(1)
        city('Natal');step('foreign');expect(thread).to_contain_text('Recife')
        check_explainer()
        assert dock.locator('a.gold').get_attribute('href').startswith('mailto:');shot('email')
        choose('Ver texto para copiar');step('draft');expect(thread).to_contain_text('Asunto:')
        assert page.evaluate('!localStorage.length && !sessionStorage.length')
        assert not blocked and not errors,(blocked,errors)
        print(w,'Seattle, postal, offline roll guidance + X, mailto, city change, domestic, DNI OK',flush=True)
        assert not page.evaluate('window.deadLinks')
        ctx.close()
    browser.close()