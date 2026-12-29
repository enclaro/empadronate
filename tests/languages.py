# /// script
# dependencies = ["playwright"]
# ///
"""Exercise the built bilingual guide and privacy notice without going online."""
from pathlib import Path
import shutil
import sys
from urllib.parse import unquote

from playwright.sync_api import expect, sync_playwright

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
url = (root / 'index.html').as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'))
    for width, height in [(320, 640), (1280, 800)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce')
        failures = []
        page.on('pageerror', lambda error: failures.append(str(error)))
        page.route('https://**/*', lambda r: failures.append(r.request.url) or r.abort())
        page.set_default_timeout(3000)
        page.clock.set_fixed_time('2026-12-25T16:00:00Z')
        page.goto(url + '?lang=fr')
        expect(page.locator('html')).to_have_attribute('lang', 'es-AR')
        page.goto(url + '?utm_source=x&lang=en#guide')
        thread, dock = page.locator('#thread'), page.locator('#dock')
        town, note = page.locator('#town'), page.locator('#note')

        def check_layout():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && chat.scrollWidth<=chat.clientWidth+1')
            assert 'undefined' not in page.locator('body').inner_text()
            assert '[object Object]' not in page.locator('body').inner_text()

        def switch(lang):
            button = page.locator(f'.languages [lang={lang}]')
            button.press('Enter')
            expect(button).to_have_attribute('aria-pressed', 'true')
            expect(page.locator('html')).to_have_attribute('lang', 'en' if lang == 'en' else 'es-AR')
            assert f'lang={lang}' in page.url

        def choose(name):
            dock.get_by_role('button', name=name, exact=True).press('Enter')
            check_layout()

        def select(city, stage):
            town.fill(city)
            page.locator('#results button').first.press('Enter')
            expect(page.locator('#chat')).to_have_attribute('data-step', stage)
            check_layout()

        def back():
            page.locator('#back').press('Enter')

        def restart():
            page.locator('#brand').press('Enter')
            page.locator('#start').press('Enter')

        # No office-specific instruction may silently fall back to generic English.
        assert page.evaluate("""() => Object.entries(routes).every(([id, route]) =>
            !(route.kind === 'email' ? mailRequirements[id] : route.note) || !!instructionsEn[id])""")
        assert 'deadline has passed' in page.evaluate("postalGuide(new Date('2027-06-27T15:00Z'))[1]")
        assert 'Check whether' in page.evaluate("postalGuide(new Date('2027-05-27T16:00Z'))[1]")
        expect(page.locator('h1')).to_have_text('Vote from abroad')
        expect(page.locator('#privacy')).to_have_attribute('href', '/privacidad.html?lang=en')
        def check_switch():
            control = page.locator('.languages')
            expect(control).to_have_css('background-color', 'rgba(0, 0, 0, 0)')
            for btn in control.locator('button').all():
                box = btn.bounding_box()
                assert box['height'] >= 44 and box['width'] >= 44
                assert box['x'] >= 0 and box['x'] + box['width'] <= width
                expected = 'underline' if btn.get_attribute('aria-pressed') == 'true' else 'none'
                expect(btn).to_have_css('text-decoration-line', expected)
        check_switch()
        restart()
        choose('I’m travelling')
        expect(thread).to_contain_text('just visiting')
        back()
        choose('I’m not sure')
        expect(thread.locator('[data-dni-card]')).to_have_accessible_name('On the back, DOMICILIO (address) is above LUGAR DE NACIMIENTO (place of birth).')
        choose('I don’t have my DNI handy')
        expect(thread).to_contain_text('Come back')
        back()
        choose('Yes, it matches')
        choose('Where do I vote?')
        expect(dock).not_to_contain_text('GeoNames')
        town.fill('1234')
        expect(note).to_contain_text('Don’t enter personal details')
        switch('es')
        expect(dock).not_to_contain_text('GeoNames')
        check_switch()
        expect(note).to_contain_text('No ingreses datos personales')
        town.fill('Seattle')
        switch('en')
        assert page.url.endswith('?utm_source=x&lang=en#guide')
        expect(town).to_have_value('Seattle')
        expect(thread).to_contain_text('Does it match')
        select('Seattle', 'voting')
        expect(thread).to_contain_text('Los Angeles (CLANG)')
        choose('Electoral roll status')
        expect(thread).to_contain_text('Argentinos en el exterior')
        expect(thread).to_contain_text('Compare the office listed with Los Angeles')
        back()
        choose('Vote by mail')
        expect(thread).to_contain_text('May 27, 2027 to June 26, 2027')
        assert 'Check postal voting' in unquote(dock.locator('[download]').get_attribute('href'))
        choose('How do I mail my ballot?')
        expect(thread).to_contain_text('last local business day')
        switch('es')
        expect(thread).to_contain_text('último día hábil')
        switch('en')
        back(); back(); back()
        select('Juba', 'voting')
        expect(thread).to_contain_text('couldn’t confirm')
        back()
        select('Buenos Aires', 'voting')
        expect(thread).to_contain_text('An address in Argentina')
        restart()
        choose('No')
        explanation = thread.locator('[data-domicilio]')
        explanation.locator('summary').click()
        expect(explanation).to_contain_text('tax residence')
        switch('es')
        expect(explanation).to_have_js_property('open', True)
        expect(explanation).to_contain_text('residencia fiscal')
        switch('en')
        town.fill('United Kingdom')
        expect(page.locator('#results button').first).to_contain_text('Country or territory')
        select('San Francisco', 'local')
        expect(thread).to_contain_text('Step 1 of 2')
        assert '/2809/' in dock.locator('a').first.get_attribute('href')
        choose('Share local guide')
        expect(page.locator('#shareText')).to_contain_text('utm_source=whatsapp&lang=en')
        assert page.locator('#igSave').get_attribute('href').startswith('data:image/jpeg')
        page.locator('#closeShare').click()
        back()
        select('Madrid', 'foreign')
        expect(thread).to_contain_text('municipal registration certificate')
        back()
        select('Natal', 'foreign')
        expect(thread).to_contain_text('at least two visits')
        choose('View text to copy')
        expect(thread).to_contain_text('Subject: Appointment request')
        mail = dock.locator('a[href^="mailto:"]')
        assert 'Appointment request' in unquote(mail.get_attribute('href'))
        switch('es')
        expect(thread).to_contain_text('Asunto: Solicitud de turno')
        assert 'Solicitud de turno' in unquote(mail.get_attribute('href'))
        assert page.evaluate('!localStorage.length && !sessionStorage.length')
        check_layout()
        page.goto((root / 'privacidad.html').as_uri() + '?lang=en')
        expect(page.locator('main:visible h1')).to_have_text('Privacy')
        expect(page.locator('header a')).to_have_attribute('href', '/?lang=en')
        switch('es')
        expect(page.locator('main:visible h1')).to_have_text('Privacidad')
        for lang in ('es', 'en'):
            switch(lang)
            check_switch()
            credits = page.locator('main:visible')
            expect(credits.get_by_text('GeoNames', exact=True)).to_have_attribute('href', 'https://www.geonames.org/')
            expect(credits.get_by_text('CC BY 4.0', exact=True)).to_have_attribute('href', 'https://creativecommons.org/licenses/by/4.0/')
        assert not failures, failures
        print(width, 'bilingual guide, errors, district, roll, postal, sharing, drafts, privacy OK')
        page.close()
    browser.close()