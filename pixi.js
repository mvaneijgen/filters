import {gsapURL, timing} from './motion.js'

// Each program receives a premultiplied-alpha texture from a Pixi sprite.
// The offset and pattern controls use CSS pixels, independent of screen DPR.
const shaders = {
  Halftone: `
    vec2 shift = uStyle.w > 0.5 ? vec2(0.) : uOffset;
    float angle = radians(uStyle.z);
    vec2 q = pixel - shift;
    q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * q;
    float d = length(mod(q, uStyle.y) - uStyle.y * 0.5);
    float radius = 0.5 * uStyle.x * uPhase;
    float dots = 1. - smoothstep(max(0.,radius - .55), radius + .55, d);
    float a = sampleAt(-shift).a * dots * uColor.a;
    vec4 ink = vec4(uColor.rgb * a, a);
    finalColor = uStyle.w > 0.5 ? ink : src + ink * (1.-src.a);`,
  'RGB Split': `
    float a = sampleAt(uOffset * uPhase).a * uColor.a;
    float b = sampleAt(-uOffset * uPhase).a * uColor.a;
    vec4 split = vec4(uColor.rgb * a * (1.-b) + uAlt * b, a * (1.-b) + b);
    finalColor = src + split * (1.-src.a);`,
  Grain: `
    vec2 cell = floor(pixel / uStyle.x);
    float n = fract(sin(dot(cell, vec2(12.9898,78.233)) + uStyle.z) * 43758.5453);
    finalColor = vec4(mix(src.rgb, uColor.rgb * src.a, n * uColor.a * uPhase), src.a);`,
  Ripple: `
    vec2 p = pixel * uStyle.y * 0.005 + uStyle.z;
    vec2 wave = vec2(sin(p.y + 0.7*cos(p.x)), cos(p.x + sin(p.y)));
    finalColor = sampleAt(wave * uStyle.x * uPhase * .5);`,
  Outline: `
    float inner = src.a;
    float outer = src.a;
    for (int i = 0; i < 16; ++i) {
      float angle = float(i) * .39269908;
      vec2 dir = vec2(cos(angle),sin(angle));
      inner = max(inner, sampleAt(dir * uStyle.y).a);
      outer = max(outer, sampleAt(dir * (uStyle.y + uStyle.x * uPhase)).a);
    }
    float a = max(outer-inner,0.) * uColor.a;
    finalColor = src + vec4(uColor.rgb * a, a) * (1.-src.a);`,
  Glow: `
    float total = 0.;
    for (int i = 0; i < 32; ++i) {
      float angle = float(i) * 2.399963;
      float radius = sqrt((float(i) + .5)/32.) * (uStyle.x * uPhase * 2. + uStyle.y);
      total += sampleAt(vec2(cos(angle),sin(angle)) * radius - uOffset).a;
    }
    float a = min(1., total * .07) * uColor.a;
    finalColor = src + vec4(uColor.rgb * a, a) * (1.-src.a);`
}

export function pixiSettings(name, p) {
  const values = {
    Halftone:[p.size,p.gap,p.angle,Number(p.layer === 'Element')],
    'RGB Split':[0,0,0,0], Grain:[p.size,0,p.seed,0],
    Ripple:[p.amount,p.frequency,p.seed,0], Outline:[p.width,p.padding,0,0],
    Glow:[p.blur,p.spread,0,0]
  }
  return {
    effect:name, shader:shaders[name], style:values[name],
    offset:[p.x || 0, p.y || 0], color:p.color || p.left || '#ffffff',
    secondary:p.right || '#ffffff', opacity:(p.opacity ?? 100) / 100,
    motion:p.animate ? {...timing(p), from:p.mode === 'Grow' ? 1-p.depth/100 : 1,
      to:p.mode === 'Grow' ? 1 : 1-p.depth/100} : null
  }
}

// Self-contained for export. Keep the original element in the document for
// layout and accessibility. Only hide it after the first successful render.
export async function mountPixi(element, options, PIXI, capture, gsap) {
  const app = new PIXI.Application()
  await app.init({preference:['webgl'], backgroundAlpha:0, autoStart:false, width:1, height:1,
    resolution:Math.min(devicePixelRatio, 2), preserveDrawingBuffer:true})
  const canvas = app.canvas
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'fl-pixi'
  canvas.style.cssText = 'position:absolute;pointer-events:none;max-width:none;max-height:none;'
  const original = element.style.opacity
  const pad = 120
  let sprite, filter, tween, disposed = false, ticket = 0, program
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16) / 255)
  function render() { if (sprite && !disposed) app.render() }

  function update(next) {
    options = next
    if (!sprite || disposed) return
    tween?.kill()
    if (program !== next.shader) {
      filter?.destroy()
      program = next.shader
      const vertex = `
        in vec2 aPosition;
        out vec2 vTextureCoord;
        uniform vec4 uInputSize;
        uniform vec4 uOutputFrame;
        uniform vec4 uOutputTexture;
        void main() {
          vec2 pos = aPosition * uOutputFrame.zw + uOutputFrame.xy;
          gl_Position = vec4(pos.x * 2. / uOutputTexture.x - 1.,
            (pos.y * 2. / uOutputTexture.y - 1.) * uOutputTexture.z, 0., 1.);
          vTextureCoord = aPosition * uOutputFrame.zw * uInputSize.zw;
        }`
      const fragment = `
        in vec2 vTextureCoord;
        out vec4 finalColor;
        uniform sampler2D uTexture;
        uniform vec4 uInputSize;
        uniform vec4 uInputClamp;
        uniform vec4 uStyle;
        uniform vec4 uColor;
        uniform vec3 uAlt;
        uniform vec2 uOffset;
        uniform float uPhase;
        vec4 sampleAt(vec2 offset) {
          return texture(uTexture,clamp(vTextureCoord + offset * uInputSize.zw,
            uInputClamp.xy,uInputClamp.zw));
        }
        void main() {
          vec2 pixel = vTextureCoord * uInputSize.xy;
          vec4 src = sampleAt(vec2(0.));
          ${program}
        }`
      const params = new PIXI.UniformGroup({
        uStyle:{type:'vec4<f32>',value:new Float32Array(4)},
        uColor:{type:'vec4<f32>',value:new Float32Array(4)},
        uAlt:{type:'vec3<f32>',value:new Float32Array(3)},
        uOffset:{type:'vec2<f32>',value:new Float32Array(2)},
        uPhase:{type:'f32',value:1}
      })
      filter = new PIXI.Filter({glProgram:PIXI.GlProgram.from({vertex,fragment,preferredFragmentPrecision:"highp"}), resources:{params}, resolution:'inherit'})
      sprite.filters = [filter]
    }
    const u = filter.resources.params.uniforms
    u.uStyle.set(next.style)
    u.uOffset.set(next.offset)
    u.uColor.set([...rgb(next.color),next.opacity])
    u.uAlt.set(rgb(next.secondary))
    u.uPhase = next.motion?.from ?? 1
    render()
    if (next.motion) {
      const {from, to, ...timing} = next.motion
      tween = gsap.fromTo(u, {uPhase:from}, {uPhase:to, ...timing, onUpdate:render})
    }
  }

  // Drawing a decoded image directly avoids WebKit's intermittent empty
  // foreignObject when an SVG snapshot contains an embedded photo.
  function imageCanvas(img, w, h) {
    const bitmap = document.createElement('canvas')
    const ratio = app.renderer.resolution
    bitmap.width = Math.ceil(w * ratio)
    bitmap.height = Math.ceil(h * ratio)
    const ctx = bitmap.getContext('2d')
    ctx.scale(ratio, ratio)
    const style = getComputedStyle(img)
    const width = img.offsetWidth, height = img.offsetHeight
    const sx = width / img.naturalWidth, sy = height / img.naturalHeight
    const fit = style.objectFit
    const scale = fit === 'cover' ? Math.max(sx,sy) : fit === 'none' ? 1 :
      Math.min(sx,sy,fit === 'scale-down' ? 1 : Infinity)
    const dw = fit === 'fill' ? width : img.naturalWidth * scale
    const dh = fit === 'fill' ? height : img.naturalHeight * scale
    ctx.roundRect(pad, pad, width, height, parseFloat(style.borderRadius) || 0)
    ctx.clip()
    ctx.drawImage(img,pad+(width-dw)/2,pad+(height-dh)/2,dw,dh)
    // Fail before hiding the original if a cross-origin texture is unreadable.
    ctx.getImageData(0,0,1,1)
    return bitmap
  }
  async function refresh() {
    const current = ++ticket
    await document.fonts.ready
    await Promise.all([element, ...element.querySelectorAll('img')].filter(el => el.tagName === 'IMG').map(el => el.decode()))
    if (disposed || current !== ticket) return
    const width = element.offsetWidth, height = element.offsetHeight
    if (!width || !height) return
    const w = width + pad*2, h = height + pad*2
    const img = element.tagName === 'IMG' ? element :
      element.dataset.sample === 'image' ? element.querySelector('img') : null
    const bitmap = img ? imageCanvas(img,w,h) : await capture.toCanvas(element, {
      width:w, height:h, pixelRatio:app.renderer.resolution,
      style:{width:width+'px',height:height+'px',boxSizing:'border-box',margin:'0',
        display:getComputedStyle(element).display === 'inline' ? 'inline-block' : getComputedStyle(element).display,
        position:'static',opacity:'1',transform:'translate('+pad+'px,'+pad+'px)'}
    })
    if (disposed || current !== ticket) return
    const texture = PIXI.Texture.from(bitmap)
    if (!sprite) {
      sprite = new PIXI.Sprite(texture)
      app.stage.addChild(sprite)
    } else {
      const old = sprite.texture
      sprite.texture = texture
      old.destroy(true)
    }
    app.renderer.resize(w,h)
    sprite.width = w
    sprite.height = h
    canvas.style.width = w+'px'
    canvas.style.height = h+'px'
    canvas.style.top = (element.offsetTop-pad)+'px'
    canvas.style.left = (element.offsetLeft-pad)+'px'
    update(options)
    element.after(canvas)
    element.style.opacity = '0'
  }
  function destroy() {
    if (disposed) return
    disposed = true
    observer.disconnect()
    window.removeEventListener('resize', position)
    tween?.kill()
    element.style.opacity = original
    canvas.remove()
    filter?.destroy()
    app.destroy(false, {children:true,texture:true,textureSource:true})
  }
  function position() {
    canvas.style.top = (element.offsetTop-pad)+'px'
    canvas.style.left = (element.offsetLeft-pad)+'px'
  }
  let size
  const observer = new ResizeObserver(() => {
    const key = element.offsetWidth + 'x' + element.offsetHeight
    if (size && key !== size) refresh().catch(destroy)
    size = key
  })
  try { await refresh() }
  catch (error) { destroy(); throw error }
  observer.observe(element)
  window.addEventListener('resize', position)
  return {update,refresh,destroy,canvas}
}

export function pixiSnippet(name, p, selector, libraries = true) {
  const options = pixiSettings(name, p)
  const safe = value => JSON.stringify(value, null, 2).replaceAll('<', '\\u003c')
  const scripts = `<script src="https://cdn.jsdelivr.net/npm/pixi.js@8.24.0/dist/pixi.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js"></script>
${p.animate ? '<script src="' + gsapURL + '"></script>\n' : ''}`
  return `${libraries ? scripts : ''}<script type="module">
const settings = ${safe(options)};
if (matchMedia('(prefers-reduced-motion: reduce)').matches) settings.motion = null;
${mountPixi}
for (const el of document.querySelectorAll(${safe(selector)})) {
  mountPixi(el, settings, PIXI, htmlToImage, window.gsap).catch(console.error);
}
</script>`
}
