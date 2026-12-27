// Verifies the pure full-spectrum color model behind the theme slider in lib/client.js.
// Run: node scripts/verify-theme-slider.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'

const clientUrl = new URL('../lib/client.js', import.meta.url)
const source = fs.readFileSync(clientUrl, 'utf8')
const begin = source.indexOf('// >>> 自定义主题配色（全色相光谱）纯色计算 >>>')
const end = source.indexOf('// <<< 自定义主题配色（全色相光谱）纯色计算 <<<')
assert.ok(begin >= 0 && end > begin, 'full-spectrum palette block markers must exist')

const model = new Function('DEFAULTS', source.slice(begin, end) + `
  return {
    buildCustomTheme, customThemeForStop, normalizeThemeStop,
    parseThemeHex, rgbBytesToOklab, rgbBytesToOklch,
    themeContrastRatio, themeSpectrumColor, themeHexOklch,
    CUSTOM_THEME_TOKEN_NAMES, CUSTOM_THEME_SPECTRUM,
  }
`)({ paletteStop: 50 })

const azureStart = source.indexOf('var AZURE_ROSE =')
const azureEnd = source.indexOf('var VIOLET_TEAL =', azureStart)
const presetKeys = new Function(source.slice(azureStart, azureEnd) + '; return Object.keys(AZURE_ROSE.light)')()
assert.deepEqual(new Set(model.CUSTOM_THEME_TOKEN_NAMES), new Set(presetKeys), 'custom palette exposes the same 47 alias tokens as fixed presets')
assert.equal(model.CUSTOM_THEME_TOKEN_NAMES.length, 47)

function channels(hex) {
  const c = model.parseThemeHex(hex)
  assert.ok(c, 'valid hex color: ' + hex)
  return c
}
function deltaE(a, b) {
  const A = model.rgbBytesToOklab(channels(a))
  const B = model.rgbBytesToOklab(channels(b))
  return Math.hypot(A.L - B.L, A.A - B.A, A.B - B.B)
}
function lch(hex) {
  return model.rgbBytesToOklch(channels(hex))
}
function circularDistance(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}
function contrast(a, b) {
  return model.themeContrastRatio(a, b)
}

// Named full-spectrum anchors: each required hue is actually present on the selector.
const NAMED_HUES = [
  ['red', 0, '#cc1137'],
  ['orange', 11, '#f27700'],
  ['yellow', 29, '#f2d935'],
  ['green', 41, '#4ab24d'],
  ['cyan', 60, '#41cad1'],
  ['blue', 81, '#2258e5'],
  ['purple', 92, '#8c3fdb'],
  ['magenta', 96, '#c648d9'],
  ['rose', 100, '#ec5db7'],
]
for (const [, stop, expected] of NAMED_HUES) {
  assert.equal(model.themeSpectrumColor(stop), expected, 'named hue anchor @ ' + stop)
  assert.equal(model.customThemeForStop(stop).preview, expected, 'preview equals pure spectrum @ ' + stop)
}
assert.equal(new Set(NAMED_HUES.map(item => item[2])).size, NAMED_HUES.length, 'named hues do not repeat colors')
assert.notEqual(model.customThemeForStop(0).preview, model.customThemeForStop(100).preview, 'spectrum endpoints differ (open path, not a repeated loop)')

for (const bad of [undefined, null, '', 'nope', NaN, Infinity]) {
  assert.equal(model.normalizeThemeStop(bad), 50, 'invalid slider positions fall back to the midpoint')
}
assert.equal(model.normalizeThemeStop(-40), 0)
assert.equal(model.normalizeThemeStop(160), 100)
assert.equal(model.normalizeThemeStop('37.66'), 37.7, 'slider resolution is 0.1')
assert.equal(model.normalizeThemeStop(12.34), 12.3)
assert.deepEqual(model.customThemeForStop(37.66), model.customThemeForStop(37.7))

const requiredHueTargets = { red: 20, orange: 52, yellow: 100, green: 144, cyan: 200, blue: 264, purple: 302, magenta: 322 }
const hueCoverage = {
  light: Object.fromEntries(Object.keys(requiredHueTargets).map(key => [key, 999])),
  dark: Object.fromEntries(Object.keys(requiredHueTargets).map(key => [key, 999])),
}
const maxStep = { light: {}, dark: {} }
const range = { preview: { L: [9, 0], C: [9, 0] }, light: { L: [9, 0], C: [9, 0] }, dark: { L: [9, 0], C: [9, 0] } }
const previewColors = new Set()
let worstPrimary = 0
let worstLink = 0
let minHueSeparation = 180
let maxHueSeparation = 0
let previous = null
let minButtonContrast = Infinity
let minLinkContrast = Infinity
let minFileLinkContrast = Infinity
let minBrightContrast = Infinity
let maxPreviewChroma = 0

for (let index = 0; index <= 1000; index++) {
  const stop = index / 10
  const theme = model.buildCustomTheme(stop)
  assert.equal(theme.preview, model.themeSpectrumColor(stop))
  previewColors.add(theme.preview)
  const preview = lch(theme.preview)
  range.preview.L[0] = Math.min(range.preview.L[0], preview.L)
  range.preview.L[1] = Math.max(range.preview.L[1], preview.L)
  range.preview.C[0] = Math.min(range.preview.C[0], preview.C)
  range.preview.C[1] = Math.max(range.preview.C[1], preview.C)
  maxPreviewChroma = Math.max(maxPreviewChroma, preview.C)

  for (const mode of ['light', 'dark']) {
    const light = mode === 'light'
    const values = theme.modes[mode]
    const base = light ? '#ffffff' : '#151517'
    assert.deepEqual(Object.keys(theme.tokens[mode]).sort(), [...presetKeys].sort())
    for (const [name, value] of Object.entries(theme.tokens[mode])) {
      if (value.startsWith('var(')) {
        assert.match(name, /^--dsw-alias-scrollbar-(bg|hover)-l[12]$/, 'only scrollbar aliases use var() tokens')
        assert.equal(value, 'var(--wbg-azure)', 'scrollbar aliases must resolve to the solid primary color')
        continue
      }
      assert.match(value, /^#[0-9a-f]{6}([0-9a-f]{2})?$/, name + ' @ ' + stop + ' is a valid hex color')
      if (previous) {
        const step = deltaE(previous.tokens[mode][name], value)
        maxStep[mode][name] = Math.max(maxStep[mode][name] || 0, step)
      }
    }

    // File indexes / links follow the chosen primary; the complementary accent still needs readable text on it.
    assert.equal(theme.tokens[mode]['--dsw-alias-link'], values.primary, 'custom file-index / link token follows the chosen primary @ ' + stop + ' ' + mode)
    const fileLinkContrast = contrast(theme.tokens[mode]['--dsw-alias-link'], base)
    assert.ok(fileLinkContrast >= 4.5, mode + ' file-index / link on page base @ ' + stop + ': ' + fileLinkContrast)
    minFileLinkContrast = Math.min(minFileLinkContrast, fileLinkContrast)

    // Primary fills, bright primary and the complementary accent stay readable.
    const buttonContrast = contrast(values.primary, values.onAccent)
    const brightContrast = contrast(values.primaryBright, values.onAccent)
    const linkContrast = contrast(values.link, values.onRose)
    assert.ok(buttonContrast >= 4.5, mode + ' primary button contrast @ ' + stop + ': ' + buttonContrast)
    assert.ok(brightContrast >= 4.5, mode + ' bright primary contrast @ ' + stop + ': ' + brightContrast)
    assert.ok(linkContrast >= 4.5, mode + ' complementary accent contrast @ ' + stop + ': ' + linkContrast)
    assert.ok(contrast(values.primary, base) >= 4.5, mode + ' primary on page base @ ' + stop)
    assert.ok(contrast(values.link, base) >= 4.5, mode + ' link on page base @ ' + stop)
    minButtonContrast = Math.min(minButtonContrast, buttonContrast)
    minBrightContrast = Math.min(minBrightContrast, brightContrast)
    minLinkContrast = Math.min(minLinkContrast, linkContrast)

    assert.equal(Object.prototype.hasOwnProperty.call(values, 'ramp'), false, 'custom themes no longer generate gradient ramps')
    assert.ok(values.surfaces.layer1.startsWith('rgba('))
    assert.match(values.dialogRgb, /^\d+,\d+,\d+$/)

    const primary = lch(values.primary)
    const link = lch(values.link)
    const separation = circularDistance(primary.h, link.h)
    assert.ok(separation >= 140 && separation <= 160, 'primary / link separation ~150° @ ' + stop + ': ' + separation)
    minHueSeparation = Math.min(minHueSeparation, separation)
    maxHueSeparation = Math.max(maxHueSeparation, separation)
    range[mode].L[0] = Math.min(range[mode].L[0], primary.L)
    range[mode].L[1] = Math.max(range[mode].L[1], primary.L)
    range[mode].C[0] = Math.min(range[mode].C[0], primary.C)
    range[mode].C[1] = Math.max(range[mode].C[1], primary.C)
    for (const [key, target] of Object.entries(requiredHueTargets)) {
      hueCoverage[mode][key] = Math.min(hueCoverage[mode][key], circularDistance(primary.h, target), circularDistance(link.h, target))
    }

    if (previous) {
      worstPrimary = Math.max(worstPrimary, deltaE(previous.modes[mode].primary, values.primary))
      worstLink = Math.max(worstLink, deltaE(previous.modes[mode].link, values.link))
    }
  }
  previous = theme
}

// Every named hue is reached by the applied primary or complementary accent in both light and dark modes.
for (const mode of ['light', 'dark']) {
  for (const [key, distance] of Object.entries(hueCoverage[mode])) {
    assert.ok(distance <= 15, mode + ' applied accent reaches ' + key + ' hue (nearest distance ' + distance + ')')
  }
}

// The selector itself varies both lightness and chroma substantially.
assert.ok(range.preview.L[1] - range.preview.L[0] >= 0.3, 'preview lightness span: ' + JSON.stringify(range.preview.L))
assert.ok(range.preview.C[1] - range.preview.C[0] >= 0.08, 'preview chroma span: ' + JSON.stringify(range.preview.C))
assert.ok(maxPreviewChroma >= 0.2, 'at least some spectrum anchors are vivid: ' + maxPreviewChroma)
assert.ok(range.light.L[1] - range.light.L[0] >= 0.07, 'light applied accent lightness varies: ' + JSON.stringify(range.light.L))
assert.ok(range.dark.L[1] - range.dark.L[0] >= 0.15, 'dark applied accent lightness varies: ' + JSON.stringify(range.dark.L))
assert.ok(previewColors.size >= 800, 'most of the 1001 slider positions show distinct sRGB colors: ' + previewColors.size)

// One 0.1 slider increment must be a small, smooth change — no jumps.
assert.ok(worstPrimary < 0.008, 'largest primary step per 0.1% is smooth: ' + worstPrimary)
assert.ok(worstLink < 0.008, 'largest link step per 0.1% is smooth: ' + worstLink)
const worstToken = ['light', 'dark'].map(mode => {
  const [name, value] = Object.entries(maxStep[mode]).sort((a, b) => b[1] - a[1])[0]
  return { mode, name, value }
})
for (const item of worstToken) assert.ok(item.value < 0.012, 'largest token step: ' + JSON.stringify(item))
const worstTokenOverall = worstToken[0].value >= worstToken[1].value ? worstToken[0] : worstToken[1]

const gradientParts = model.CUSTOM_THEME_SPECTRUM.split(',')
assert.equal(gradientParts.length - 1, 41, 'track gradient samples 41 colors')
assert.equal(gradientParts[0], 'linear-gradient(90deg')
assert.ok(gradientParts[1].startsWith('#CC1137 0%'))
assert.ok(gradientParts[gradientParts.length - 1].includes('#EC5DB7 100%'))

// The three fixed presets keep their original gradient feedback. Classic folds those same gradients
// down to one DSH brand color, while the full-spectrum custom palette opts out through
// body[data-dshw-palette="custom"] and uses one solid primary color. The chooser track and the four
// preset illustrations are separate gradients (color-choice hints).
for (const grad of [
  '--wbg-brand-1:#2f5ce0',
  '--wbg-ramp-90:linear-gradient(90deg,var(--wbg-brand-1)',
  '--wbg-ramp-135:linear-gradient(135deg,var(--wbg-brand-1)',
  '--wbg-scrollbar:linear-gradient(180deg,var(--wbg-azure)',
]) assert.ok(source.includes(grad), 'preset gradient variable restored: ' + grad)
assert.equal((source.match(/'--dsw-alias-scrollbar-(?:bg|hover)-l[12]': 'var\(--wbg-scrollbar\)'/g) || []).length, 24, 'fixed presets keep gradient scrollbar tokens')
for (const alias of ['bg-l1', 'bg-l2', 'hover-l1', 'hover-l2']) {
  assert.ok(source.includes("put('--dsw-alias-scrollbar-" + alias + "', 'var(--wbg-azure)')"), 'custom scrollbar token uses solid primary: ' + alias)
}

assert.ok(source.includes('.wbg-brand-grad-mark path[fill="currentColor"]{fill:url(#wbg-brand-grad-mark);}'), 'fixed preset logo mark keeps SVG gradient fill')
assert.ok(source.includes('.wbg-brand-grad-name path[fill="currentColor"]{fill:url(#wbg-brand-grad-name);}'), 'fixed preset logo wordmark keeps SVG gradient fill')
for (let n = 1; n <= 6; n++) assert.ok(source.includes('.wbg-brand-stop-' + n + '{stop-color:var(--wbg-brand-' + n + ');}'), 'logo gradient stop ' + n + ' preserved')
for (const api of ["createElementNS", "'linearGradient'", 'wbg-brand-grad-mark', 'wbg-brand-grad-name', 'ensureBrandGradient', 'brandObserver']) assert.ok(source.includes(api), 'SVG logo gradient injector preserved: ' + api)

assert.ok(source.includes('.wbg-seg-btn.wbg-active{background:var(--wbg-ramp-135);'), 'fixed preset active segment uses original gradient')
assert.ok(source.includes('.wbg-icon-btn.wbg-active{background:var(--wbg-ramp-135);'), 'fixed preset active icon button uses original gradient')
assert.ok(source.includes('.wbg-toggle[aria-checked="true"]{background:var(--wbg-ramp-90);}'), 'fixed preset checked toggle uses original gradient')
assert.ok(source.includes('.wbg-toggle[aria-checked="true"] .wbg-toggle-thumb{transform:translateX(20px);}'), 'fixed preset checked thumb keeps original white fill')
assert.ok(/\.wbg-range-fill\{[^}]*background:linear-gradient\(90deg,var\(--wbg-azure\),var\(--wbg-rose\)\)/.test(source), 'fixed preset numeric slider fill uses original blue-to-rose gradient')
assert.ok(source.includes('::-webkit-scrollbar-thumb{background-image:var(--wbg-scrollbar)!important;'), 'fixed preset scrollbar paints the original gradient as background-image for DSH 0.4')
assert.ok(source.includes('var PRESET_GRADIENT_SCOPE = \'body:is([data-dshw-palette="azureRose"],[data-dshw-palette="violetTeal"],[data-dshw-palette="amberRose"])\''), 'gradient scrollbar scope names only the three gradient presets')
assert.ok(source.includes("'html:has(' + PRESET_GRADIENT_SCOPE + ') ::-webkit-scrollbar-thumb,html:has(' + PRESET_GRADIENT_SCOPE + ')::-webkit-scrollbar-thumb,' + PRESET_GRADIENT_SCOPE + ' ::-webkit-scrollbar-thumb{background-image:var(--wbg-scrollbar)!important;"), 'gradient scrollbar painting uses the three-preset scope')

assert.ok(source.includes('body[data-dshw-palette="custom"] span[class*="brandMark"] svg path[fill="currentColor"],body[data-dshw-palette="custom"] span[class*="brandName"] svg path[fill="currentColor"]{fill:var(--wbg-azure);}'), 'custom-only logo override uses a single solid primary color')
assert.ok(source.includes('body[data-dshw-palette="custom"] .wbg-seg-btn.wbg-active,body[data-dshw-palette="custom"] .wbg-icon-btn.wbg-active{background:var(--wbg-azure);}'), 'custom-only active controls override to solid primary')
assert.ok(source.includes('body[data-dshw-palette="custom"] .wbg-toggle[aria-checked="true"]{background:var(--wbg-azure);}'), 'custom-only toggle track override uses solid primary')
assert.ok(source.includes('body[data-dshw-palette="custom"] .wbg-toggle[aria-checked="true"] .wbg-toggle-thumb,body[data-dshw-palette="custom"][data-ds-dark-theme] .wbg-toggle[aria-checked="true"] .wbg-toggle-thumb{background:var(--wbg-on-accent);'), 'custom-only toggle thumb override uses the readable on-accent color, including dark mode')
assert.ok(source.includes('body[data-dshw-palette="custom"] .wbg-range-fill{background:var(--wbg-azure);}'), 'custom-only numeric slider fill override uses solid primary')
assert.ok(source.includes('body[data-dshw-palette="custom"] .wbg-row input[type=range]::-webkit-slider-thumb{border-color:#fff;background:var(--wbg-azure);}'), 'custom-only numeric slider thumb override uses solid primary')
assert.ok(/body\[data-dshw-palette="custom"\]\{[^}]*--wbg-azure:var\(--wbg-cp-azure\)/.test(source), 'custom palette still resolves its primary from the spectrum variables')
assert.equal(/body\[data-dshw-palette="custom"\]\{[^}]*--wbg-brand-/.test(source), false, 'custom palette does not install gradient brand stops')
assert.ok(source.includes("tokens[mode]['--dsw-alias-link'] = primary"), 'custom file-index / link token is overridden to the chosen primary')
assert.ok(source.includes('--dsw-alias-link:var(--wbg-azure)!important;--dsw-alias-state-business-primary:var(--wbg-azure)!important;'), 'custom links and focus rings are pinned against later theme-plugin overrides')
assert.ok(source.includes('body[data-dshw-palette="custom"] [data-presented-file]{--dsw-alias-link:var(--wbg-azure)!important;}'), 'presented-file icon scope is pinned against later theme-plugin overrides')
assert.ok(source.includes('.wbg-theme-spectrum::-webkit-slider-runnable-track{height:10px;border-radius:999px;background:var(--wbg-theme-spectrum);'), 'the full-spectrum chooser keeps its spectrum track')
for (const swatch of ['azure', 'violet', 'amber', 'classic']) assert.ok(source.includes('.wbg-theme-swatch-' + swatch + '{background:linear-gradient('), 'preset swatch ' + swatch + ' keeps its gradient preview')

console.log('full-spectrum theme slider + dual feedback model OK')
console.log('  slider: 0–100 in 0.1 steps (1001 positions), 47 aliases × 2 modes')
console.log('  named anchors:', NAMED_HUES.map(([name, stop]) => name + '@' + stop).join(', '))
console.log('  preview L/C ranges:', range.preview.L.map(v => v.toFixed(3)).join('–'), '/', range.preview.C.map(v => v.toFixed(3)).join('–'), '; distinct preview colors:', previewColors.size)
console.log('  applied primary L/C:', 'light', range.light.L.map(v => v.toFixed(3)).join('–'), '/', range.light.C.map(v => v.toFixed(3)).join('–'), '; dark', range.dark.L.map(v => v.toFixed(3)).join('–'), '/', range.dark.C.map(v => v.toFixed(3)).join('–'))
console.log('  primary ↔ complementary accent:', minHueSeparation.toFixed(1) + '°–' + maxHueSeparation.toFixed(1) + '°')
console.log('  max delta/0.1 step: primary', worstPrimary.toFixed(4), 'link', worstLink.toFixed(4), 'worst token', worstTokenOverall.mode, worstTokenOverall.name, worstTokenOverall.value.toFixed(4))
console.log('  min contrast: button', minButtonContrast.toFixed(2), 'bright', minBrightContrast.toFixed(2), 'link', minLinkContrast.toFixed(2))
console.log('  feedback: fixed presets keep gradients; custom logo / active buttons / toggle / range fill / scrollbars use solid --wbg-azure')
console.log('  custom file indexes / links: --dsw-alias-link follows the chosen primary; min contrast on page base', minFileLinkContrast.toFixed(2))
console.log('  per-application hue reach (degrees):', JSON.stringify(hueCoverage))
