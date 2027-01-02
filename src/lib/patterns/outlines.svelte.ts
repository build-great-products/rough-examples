// Whether the outlines around Rough Surfaces and Features show. On by
// default; the visitor's choice is kept in localStorage and shared by every
// example app. The app root sets data-outlines from `on`, and SurfaceFrame
// and FeatureFrame hide their outlines under data-outlines="off".

const OUTLINES_KEY = 'rough-examples:surface-outlines'

class Outlines {
  on = $state(true)

  // Reads the saved choice. Call from an effect: storage is browser only.
  load = () => {
    try {
      this.on = localStorage.getItem(OUTLINES_KEY) !== 'off'
    } catch {
      // Storage can be blocked; keep the default.
    }
  }

  toggle = () => {
    this.on = !this.on
    try {
      localStorage.setItem(OUTLINES_KEY, this.on ? 'on' : 'off')
    } catch {
      // Storage can be blocked; the choice lasts until the page reloads.
    }
  }
}

export { Outlines }
