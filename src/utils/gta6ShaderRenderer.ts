import { mediaUrl } from './mediaUrl';
import { LOADING_CHARACTERS } from '../data/loadingCharacters';

export const LEONIDA_MAP_IMG_W = 3328;
export const LEONIDA_MAP_IMG_H = 4608;
export const LEONIDA_MAP_ASPECT = LEONIDA_MAP_IMG_W / LEONIDA_MAP_IMG_H;
export const LEONIDA_BASE_W = 1000;
export const LEONIDA_BASE_H = (LEONIDA_BASE_W * LEONIDA_MAP_IMG_H) / LEONIDA_MAP_IMG_W;

export interface SatelliteFrameParams {
  /** Center of camera in normalized [0..1] map coordinates */
  centerU: number;
  centerV: number;
  /** Fraction of map width visible across the viewport width */
  uvSpanX: number;
  /** Directional motion-blur vector in map UV space */
  velX: number;
  velY: number;
  /** Camera bank roll in radians */
  rollRad: number;
  /** Subtle perspective pitch tilt (0 = 90deg top-down) */
  tilt: number;
  /** RGB chromatic aberration split intensity (0..1+) */
  aberration: number;
  /** Radial zoom blur intensity during rocket ascent & dive (0..1) */
  radialBlur: number;
  /** Warm peach/golden atmospheric dive tint (0..1) */
  warmTint: number;
  /** Sunlit highlight bloom / exposure boost at peak whip-pan (0..1) */
  exposureBoost: number;
  /** Dark corner vignette strength (0..1) */
  vignette: number;
  /** Contrast-adaptive sharpening strength (0..1, defaults to 0.55) */
  sharpen?: number;
}

let mapImagePromise: Promise<HTMLImageElement> | null = null;
let portraitsPreloaded = false;

/**
 * Decode and cache the high-resolution Leonida satellite map once for instant 0ms switch starts.
 */
export function preloadLeonidaMapTexture(): Promise<HTMLImageElement> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window environment'));
  }
  if (!mapImagePromise) {
    mapImagePromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => resolve(img)).catch(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = (err) => {
        mapImagePromise = null;
        reject(err);
      };
      img.src = mediaUrl('media/leonida-map.webp');
    });
  }
  return mapImagePromise;
}

/**
 * Warm up crew character portrait foreground/background plates used in GTA 6 Quick-Switch HUD.
 */
export function preloadCharacterPortraits(): void {
  if (typeof window === 'undefined' || portraitsPreloaded) return;
  portraitsPreloaded = true;
  for (const char of LOADING_CHARACTERS) {
    const fg = new Image();
    fg.decoding = 'async';
    fg.src = char.fgSrc;

    const bg = new Image();
    bg.decoding = 'async';
    bg.src = char.bgSrc;
  }
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;

void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_map;
uniform vec2 u_resolution;
uniform float u_mapAspect;
uniform vec2 u_center;
uniform float u_uvSpanX;
uniform vec2 u_vel;
uniform float u_roll;
uniform float u_tilt;
uniform float u_aberration;
uniform float u_radialBlur;
uniform float u_warmTint;
uniform float u_exposure;
uniform float u_vignette;
uniform float u_sharpen;

vec3 sampleMapRaw(vec2 muv) {
  return texture(u_map, clamp(muv, vec2(0.002), vec2(0.998))).rgb;
}

vec3 applyOceanEdge(vec2 muv, vec3 tex) {
  // Seamless ocean extension matched exactly to leonida-map.webp perimeter (#2f90af)
  // Feather starts slightly inside the pure-ocean outer border so zero box seam is visible.
  vec2 outside = max(abs(muv - 0.5) - vec2(0.486, 0.496), vec2(0.0));
  float edgeDist = length(outside);
  if (edgeDist > 0.0) {
    vec3 oceanEdge = vec3(0.1843, 0.5647, 0.6863); // #2f90af
    vec3 oceanDeep = vec3(0.168, 0.525, 0.643);    // gentle deep water only far outside map
    vec3 ocean = mix(oceanEdge, oceanDeep, smoothstep(0.28, 0.95, edgeDist));
    tex = mix(tex, ocean, smoothstep(0.0, 0.016, edgeDist));
  }
  return tex;
}

vec3 sampleLeonida(vec2 muv) {
  return applyOceanEdge(muv, sampleMapRaw(muv));
}

// 5-tap hardware-bilinear Catmull-Rom bicubic sampling for crisp zoomed-in roads & coastlines
vec3 sampleLeonidaBicubic(vec2 muv, vec2 texSize) {
  vec2 samplePos = muv * texSize;
  vec2 texPos1 = floor(samplePos - 0.5) + 0.5;
  vec2 f = samplePos - texPos1;

  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);

  vec2 w12 = w1 + w2;
  vec2 offset12 = w2 / max(w12, vec2(0.0001));
  vec2 invTexSize = 1.0 / texSize;

  vec2 texPos0 = (texPos1 - 1.0) * invTexSize;
  vec2 texPos3 = (texPos1 + 2.0) * invTexSize;
  vec2 texPos12 = (texPos1 + offset12) * invTexSize;

  float c0 = w12.x * w12.y;
  float cL = w0.x * w12.y;
  float cR = w3.x * w12.y;
  float cT = w12.x * w0.y;
  float cB = w12.x * w3.y;
  float wSum = c0 + cL + cR + cT + cB;

  vec3 tex = (
    sampleMapRaw(vec2(texPos12.x, texPos12.y)) * c0 +
    sampleMapRaw(vec2(texPos0.x, texPos12.y)) * cL +
    sampleMapRaw(vec2(texPos3.x, texPos12.y)) * cR +
    sampleMapRaw(vec2(texPos12.x, texPos0.y)) * cT +
    sampleMapRaw(vec2(texPos12.x, texPos3.y)) * cB
  ) / max(0.0001, wSum);

  return applyOceanEdge(muv, clamp(tex, 0.0, 1.0));
}

void main() {
  float viewAspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 p = v_uv - 0.5;

  // Aspect-accurate camera rotation & aerial perspective rake
  vec2 pScreen = vec2(p.x * viewAspect, p.y);
  float c = cos(u_roll);
  float s = sin(u_roll);
  vec2 pRot = vec2(pScreen.x * c - pScreen.y * s, pScreen.x * s + pScreen.y * c);
  float persp = 1.0 / max(0.55, 1.0 - pRot.y * u_tilt);
  vec2 pBack = vec2((pRot.x * persp) / viewAspect, pRot.y * persp);

  vec2 mapScale = vec2(u_uvSpanX, u_uvSpanX * (u_mapAspect / viewAspect));
  vec2 baseMapUV = u_center + pBack * mapScale;

  vec2 texSize = vec2(textureSize(u_map, 0));
  vec2 texel = 1.0 / max(texSize, vec2(1.0));
  vec2 pixelUV = mapScale / max(u_resolution, vec2(1.0));
  bool isMagnifying = pixelUV.x < texel.x * 1.15;

  // Directional velocity blur + outward radial dive blur (keeps center sharper)
  vec2 dirBlurVec = u_vel;
  vec2 radBlurVec = (pBack * mapScale) * (u_radialBlur * 0.24);

  // Per-pixel RGB chromatic aberration along motion vector and radial fringes
  float radLen = length(pScreen);
  vec2 radialDir = radLen > 0.001 ? normalize(pScreen) : vec2(0.0);
  vec2 abSplit =
    dirBlurVec * (0.12 * u_aberration) +
    vec2(radialDir.x / viewAspect, radialDir.y) * mapScale * (0.011 * radLen * u_aberration);
  float abMag = length(abSplit);

  bool isCrispPass =
    length(dirBlurVec) < 0.00025 &&
    u_radialBlur < 0.002 &&
    u_aberration < 0.002;

  vec3 col;
  if (isCrispPass) {
    col = isMagnifying ? sampleLeonidaBicubic(baseMapUV, texSize) : sampleLeonida(baseMapUV);
  } else {
    vec3 accum = vec3(0.0);
    float weightSum = 0.0;

    // 9-tap IGN jittered directional + radial motion blur (fast & smooth with zero banding)
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    const int SAMPLES = 9;
    bool useRgbSplit = abMag > 0.00045;
    for (int i = 0; i < SAMPLES; i++) {
      float norm = (float(i) + 0.5 + ign * 0.9) / float(SAMPLES); // 0..1 jittered
      float tDir = norm - 0.5;                                   // -0.5..+0.5
      float w = exp(-(tDir * tDir) * 4.8);

      vec2 tapUV = baseMapUV + dirBlurVec * tDir - radBlurVec * norm;
      vec3 tapCol;
      if (useRgbSplit) {
        tapCol = vec3(
          sampleLeonida(tapUV + abSplit).r,
          sampleLeonida(tapUV).g,
          sampleLeonida(tapUV - abSplit).b
        );
      } else {
        tapCol = sampleLeonida(tapUV);
      }

      accum += tapCol * w;
      weightSum += w;
    }

    col = accum / max(0.0001, weightSum);
  }

  float edgeMask = smoothstep(0.14, 0.68, radLen);

  // Contrast-Adaptive Sharpening (CAS) kept active at center target even during zoom-in dive
  float motionAtten = 1.0 - clamp(length(dirBlurVec) * 14.0 + u_radialBlur * edgeMask * 1.35, 0.0, 1.0);
  float sharpStrength = clamp(u_sharpen, 0.0, 1.2) * motionAtten;
  if (sharpStrength > 0.01) {
    vec2 stepUV = max(texel, mix(texel, pixelUV, 0.45));

    vec3 n = sampleLeonida(baseMapUV + vec2(0.0, -stepUV.y));
    vec3 sNbr = sampleLeonida(baseMapUV + vec2(0.0, stepUV.y));
    vec3 e = sampleLeonida(baseMapUV + vec2(stepUV.x, 0.0));
    vec3 wNbr = sampleLeonida(baseMapUV + vec2(-stepUV.x, 0.0));

    vec3 avg4 = (n + sNbr + e + wNbr) * 0.25;
    vec3 detail = col - avg4;
    vec3 minNbr = min(col, min(min(n, sNbr), min(e, wNbr)));
    vec3 maxNbr = max(col, max(max(n, sNbr), max(e, wNbr)));
    col = clamp(col + detail * sharpStrength, minNbr * 0.94, maxNbr * 1.06);
  }

  // Authentic GTA golden sunlit bloom strongest toward edges, keeping target center crisp & legible
  float dirSpeed = clamp(length(dirBlurVec) * 7.5, 0.0, 1.0);
  float centerPreservation = mix(0.26, 1.0, max(edgeMask, dirSpeed));
  float blurIntensity = clamp(dirSpeed + u_radialBlur * 0.85 * edgeMask, 0.0, 1.15);
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  float highlightMask = smoothstep(0.40, 0.96, luma);

  vec3 goldSun = vec3(1.0, 0.86, 0.48);
  vec3 goldCream = vec3(1.0, 0.94, 0.74);
  float goldMix = clamp((u_warmTint * 0.68 + blurIntensity * 0.30) * centerPreservation, 0.0, 0.78);

  col += goldCream * highlightMask * (u_exposure * 0.55 + blurIntensity * 0.15) * centerPreservation;
  col *= 1.0 + u_exposure * 0.20 * centerPreservation;
  col = mix(col, col * goldSun * 1.14 + vec3(0.18, 0.12, 0.02), goldMix);

  // Crisp lens corner vignette
  float vig = smoothstep(0.46, 1.24, radLen);
  col *= 1.0 - vig * clamp(u_vignette, 0.0, 1.0) * 0.68;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Resize the texture safely if a low-end GPU reports MAX_TEXTURE_SIZE < 4608.
 */
function prepareTextureSource(
  img: HTMLImageElement,
  maxSize: number,
): HTMLImageElement | HTMLCanvasElement {
  if (img.naturalWidth <= maxSize && img.naturalHeight <= maxSize) {
    return img;
  }
  const ratio = Math.min(maxSize / img.naturalWidth, maxSize / img.naturalHeight);
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, Math.floor(img.naturalWidth * ratio));
  offscreen.height = Math.max(1, Math.floor(img.naturalHeight * ratio));
  const ctx = offscreen.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0, offscreen.width, offscreen.height);
  }
  return offscreen;
}

export class GTA6SatelliteRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private texture: WebGLTexture | null = null;
  private mapImage: HTMLImageElement | null = null;
  private disposed = false;

  private uniforms: {
    resolution: WebGLUniformLocation | null;
    mapAspect: WebGLUniformLocation | null;
    center: WebGLUniformLocation | null;
    uvSpanX: WebGLUniformLocation | null;
    vel: WebGLUniformLocation | null;
    roll: WebGLUniformLocation | null;
    tilt: WebGLUniformLocation | null;
    aberration: WebGLUniformLocation | null;
    radialBlur: WebGLUniformLocation | null;
    warmTint: WebGLUniformLocation | null;
    exposure: WebGLUniformLocation | null;
    vignette: WebGLUniformLocation | null;
    sharpen: WebGLUniformLocation | null;
  } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initWebGL();
  }

  private initWebGL(): void {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      this.ctx2d = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.ctx2d = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      this.ctx2d = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.vbo = vbo;
    this.uniforms = {
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      mapAspect: gl.getUniformLocation(program, 'u_mapAspect'),
      center: gl.getUniformLocation(program, 'u_center'),
      uvSpanX: gl.getUniformLocation(program, 'u_uvSpanX'),
      vel: gl.getUniformLocation(program, 'u_vel'),
      roll: gl.getUniformLocation(program, 'u_roll'),
      tilt: gl.getUniformLocation(program, 'u_tilt'),
      aberration: gl.getUniformLocation(program, 'u_aberration'),
      radialBlur: gl.getUniformLocation(program, 'u_radialBlur'),
      warmTint: gl.getUniformLocation(program, 'u_warmTint'),
      exposure: gl.getUniformLocation(program, 'u_exposure'),
      vignette: gl.getUniformLocation(program, 'u_vignette'),
      sharpen: gl.getUniformLocation(program, 'u_sharpen'),
    };
  }

  public setMapImage(img: HTMLImageElement): void {
    if (this.disposed) return;
    this.mapImage = img;

    const gl = this.gl;
    if (!gl) return;

    if (this.texture) {
      gl.deleteTexture(this.texture);
    }
    const maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
    const source = prepareTextureSource(img, maxTex);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const anisoExt =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (anisoExt) {
      const maxAniso = (gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) || 1;
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
    }
    gl.generateMipmap(gl.TEXTURE_2D);

    this.texture = tex;
  }

  public resize(cssWidth: number, cssHeight: number, maxDpr = 2): void {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const targetW = Math.max(2, Math.floor(cssWidth * dpr));
    const targetH = Math.max(2, Math.floor(cssHeight * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  public render(params: SatelliteFrameParams): void {
    if (this.disposed) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w <= 0 || h <= 0) return;

    if (this.gl && this.program && this.vao && this.texture && this.uniforms) {
      const gl = this.gl;
      gl.viewport(0, 0, w, h);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);

      gl.uniform2f(this.uniforms.resolution, w, h);
      gl.uniform1f(this.uniforms.mapAspect, LEONIDA_MAP_ASPECT);
      gl.uniform2f(this.uniforms.center, params.centerU, params.centerV);
      gl.uniform1f(this.uniforms.uvSpanX, params.uvSpanX);
      gl.uniform2f(this.uniforms.vel, params.velX, params.velY);
      gl.uniform1f(this.uniforms.roll, params.rollRad);
      gl.uniform1f(this.uniforms.tilt, params.tilt);
      gl.uniform1f(this.uniforms.aberration, params.aberration);
      gl.uniform1f(this.uniforms.radialBlur, params.radialBlur);
      gl.uniform1f(this.uniforms.warmTint, params.warmTint);
      gl.uniform1f(this.uniforms.exposure, params.exposureBoost);
      gl.uniform1f(this.uniforms.vignette, params.vignette);
      gl.uniform1f(this.uniforms.sharpen, params.sharpen ?? 0.55);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    // Canvas2D fallback when WebGL2 is unavailable
    if (this.ctx2d && this.mapImage) {
      this.renderFallback2D(this.ctx2d, w, h, params);
    }
  }

  private renderFallback2D(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    params: SatelliteFrameParams,
  ): void {
    const img = this.mapImage;
    if (!img) return;

    ctx.save();
    ctx.fillStyle = '#2f90af';
    ctx.fillRect(0, 0, w, h);

    const viewAspect = w / h;
    const uvSpanY = params.uvSpanX * (LEONIDA_MAP_ASPECT / viewAspect);
    const drawW = w / params.uvSpanX;
    const drawH = h / uvSpanY;
    const blurPx = Math.min(18, Math.hypot(params.velX, params.velY) * 140 + params.radialBlur * 8);
    const brightness = 1 + params.exposureBoost * 0.35;

    ctx.translate(w / 2, h / 2);
    ctx.rotate(params.rollRad);
    ctx.filter = `blur(${blurPx.toFixed(1)}px) brightness(${brightness.toFixed(2)})`;
    ctx.drawImage(
      img,
      -params.centerU * drawW,
      -params.centerV * drawH,
      drawW,
      drawH,
    );
    ctx.filter = 'none';

    if (params.warmTint > 0.01 || params.radialBlur > 0.01) {
      const alpha = Math.min(0.48, params.warmTint * 0.3 + params.radialBlur * 0.18);
      ctx.fillStyle = `rgba(255, 208, 96, ${alpha.toFixed(3)})`;
      ctx.fillRect(-w, -h, w * 2, h * 2);
    }
    ctx.restore();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    if (gl) {
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.vbo) gl.deleteBuffer(this.vbo);
      if (this.vao) gl.deleteVertexArray(this.vao);
      if (this.program) gl.deleteProgram(this.program);
    }
    this.texture = null;
    this.vbo = null;
    this.vao = null;
    this.program = null;
    this.gl = null;
    this.ctx2d = null;
    this.mapImage = null;
  }
}
