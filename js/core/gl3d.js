/* DOGANA RUSH — DR3D, motore 3D in WebGL 1 (v3, "HD-2D").
   Nessuna dipendenza: scatole e quad texturizzati, billboard (gli sprite 96×96 del
   gioco diventano cartonati in scena), nebbia lineare, modalità additiva per luci e
   particelle. Pensato per minigiochi e sequenze a tutto schermo.

     const r = DR3D.create(document.getElementById('stage'));   // null se niente WebGL
     r.begin({ eye, target, fov, fogColor, fogNear, fogFar,
               lights: [{ p: [x,y,z], color: '#ffd9a0', intensity: 1.4, radius: 9 }],   // fino a 8
               sky: '#9aa3c0', ground: '#3a3046', sun: { dir: [.3,.8,.4], color: '#fff2dc' },
               post: { bloom: .8, threshold: .62, vignette: .4, saturation: 1.1, contrast: 1.06, aberration: .6, grain: .04 } });
     r.box([x,y,z], [sx,sy,sz], '#ffcc00', { rotY, emissive, tex, tile: [u, v] });
     r.billboard(canvas, [x,y,z], w, h, { flipX, tint, alpha, additive, lit });
     r.quad(canvas, [x,y,z], w, h, { rotX, rotY, rotZ, additive, alpha, tile });
     r.shadow([x,y,z], radius, alpha);   // ombra morbida a terra
     r.end();  r.destroy();

   Luce per pixel: ambiente emisferico (cielo/terra), un sole direzionale e fino a 8 luci
   puntiformi colorate. Senza opzioni la resa è quella della prima versione (ambiente .55
   + sole .45), così le cinematiche non cambiano. I billboard con { lit: true } ricevono
   le luci puntiformi per distanza (niente normale: sono cartonati).
   Post-processing facoltativo (begin({ post })): scena in un framebuffer, bloom a 1/4 di
   risoluzione, vignettatura, saturazione/contrasto, aberrazione cromatica e grana.
   Le texture da canvas sono in cache (WeakMap) con filtro NEAREST; per un canvas che
   cambia contenuto si passa { dynamic: true }. { tile: [u, v] } ripete la texture
   (canvas con lati potenza di 2). */
(function () {
  'use strict';

  /* ---------------------------------------------------------- matrici 4×4 */
  const M = {
    ident() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    persp(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    },
    lookAt(e, t, u) {
      let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
      let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
      l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    },
    // traslazione · rotazioni (Y, X, Z) · scala
    model(p, s, rx = 0, ry = 0, rz = 0) {
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
      // R = Ry * Rx * Rz
      const r00 = cy * cz + sy * sx * sz, r01 = -cy * sz + sy * sx * cz, r02 = sy * cx;
      const r10 = cx * sz, r11 = cx * cz, r12 = -sx;
      const r20 = -sy * cz + cy * sx * sz, r21 = sy * sz + cy * sx * cz, r22 = cy * cx;
      return new Float32Array([
        r00 * s[0], r10 * s[0], r20 * s[0], 0,
        r01 * s[1], r11 * s[1], r21 * s[1], 0,
        r02 * s[2], r12 * s[2], r22 * s[2], 0,
        p[0], p[1], p[2], 1
      ]);
    }
  };

  function hex(c, a = 1) {
    if (Array.isArray(c)) return [c[0], c[1], c[2], c[3] == null ? a : c[3]];
    const n = parseInt(String(c).replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
  }

  const MAX_LIGHTS = 8;
  const VS = `
    attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
    uniform mat4 uProj, uView, uModel; uniform vec4 uUvRect;
    varying vec2 vUv; varying vec3 vWorld; varying vec3 vNor; varying float vDepth;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vec4 vp = uView * wp;
      vDepth = -vp.z;
      vWorld = wp.xyz;
      vNor = mat3(uModel) * aNor;
      vUv = uUvRect.xy + aUv * uUvRect.zw;
      gl_Position = uProj * vp;
    }`;
  const FS = `
    precision mediump float;
    uniform sampler2D uTex; uniform vec4 uColor;
    uniform float uUseTex, uLit, uEmissive, uFogNear, uFogFar, uAlphaCut;
    uniform vec3 uFog, uSky, uGround, uSunDir, uSunCol;
    uniform int uNumLights;
    uniform vec3 uLightPos[${MAX_LIGHTS}]; uniform vec3 uLightCol[${MAX_LIGHTS}]; uniform float uLightRad[${MAX_LIGHTS}];
    varying vec2 vUv; varying vec3 vWorld; varying vec3 vNor; varying float vDepth;
    void main() {
      vec4 c = uColor;
      if (uUseTex > 0.5) c *= texture2D(uTex, vUv);
      if (c.a < uAlphaCut) discard;
      vec3 light = vec3(1.0);
      if (uLit > 0.5) {
        // 1 = superficie con normale, 2 = cartonato (luci solo per distanza)
        bool sprite = uLit > 1.5;
        vec3 n = normalize(vNor);
        vec3 amb = sprite ? mix(uGround, uSky, 0.65) : mix(uGround, uSky, n.y * 0.5 + 0.5);
        vec3 sun = sprite ? uSunCol * 0.55 : uSunCol * max(dot(n, normalize(uSunDir)), 0.0);
        light = amb + sun;
        for (int i = 0; i < ${MAX_LIGHTS}; i++) {
          if (i >= uNumLights) break;
          vec3 d = uLightPos[i] - vWorld;
          float dist = length(d);
          float att = clamp(1.0 - dist / uLightRad[i], 0.0, 1.0);
          att *= att;
          float lam = sprite ? 0.85 : max(dot(n, d / max(dist, 0.001)), 0.0) * 0.85 + 0.15;
          light += uLightCol[i] * att * lam;
        }
      }
      vec3 rgb = c.rgb * light + c.rgb * uEmissive;
      float f = clamp((vDepth - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
      gl_FragColor = vec4(mix(rgb, uFog, f), c.a);
    }`;

  // post-processing: triangolo a schermo intero
  const PVS = `
    attribute vec2 aPos; varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
  const BRIGHT = `
    precision mediump float; uniform sampler2D uTex; uniform float uThreshold; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(uTex, vUv).rgb;
      float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.25, l), 1.0);
    }`;
  const BLUR = `
    precision mediump float; uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vUv;
    void main() {
      vec3 s = texture2D(uTex, vUv).rgb * 0.227;
      s += (texture2D(uTex, vUv + uStep * 1.38).rgb + texture2D(uTex, vUv - uStep * 1.38).rgb) * 0.316;
      s += (texture2D(uTex, vUv + uStep * 3.23).rgb + texture2D(uTex, vUv - uStep * 3.23).rgb) * 0.070;
      gl_FragColor = vec4(s, 1.0);
    }`;
  const COMPOSE = `
    precision mediump float;
    uniform sampler2D uTex, uBloom; uniform float uBloomK, uVignette, uSat, uContrast, uAberr, uGrain, uTime;
    uniform vec3 uTint; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      vec2 off = d * uAberr / uRes;
      vec3 c = vec3(texture2D(uTex, vUv + off).r, texture2D(uTex, vUv).g, texture2D(uTex, vUv - off).b);
      c += texture2D(uBloom, vUv).rgb * uBloomK;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      c *= uTint;
      c *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(d * vec2(1.25, 1.0)));
      c += (hash(vUv * uRes) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`;

  function create(container, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = opts.width || 960;
    canvas.height = opts.height || 540;
    canvas.className = 'dr3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: String(opts.z || 30),
      imageRendering: 'pixelated', pointerEvents: 'none', display: 'block'
    });
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: !!opts.transparent, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.preserve })
        || canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) return null;
    container.appendChild(canvas);

    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = (vs, fs, names) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (const n of names) u[n] = gl.getUniformLocation(p, n);
      return { p, u };
    };
    const main = program(VS, FS, ['uProj', 'uView', 'uModel', 'uUvRect', 'uTex', 'uColor', 'uUseTex', 'uLit', 'uEmissive',
      'uFogNear', 'uFogFar', 'uFog', 'uAlphaCut', 'uSky', 'uGround', 'uSunDir', 'uSunCol', 'uNumLights', 'uLightPos', 'uLightCol', 'uLightRad']);
    const prog = main.p, U = main.u;
    gl.useProgram(prog);
    const A = { pos: gl.getAttribLocation(prog, 'aPos'), nor: gl.getAttribLocation(prog, 'aNor'), uv: gl.getAttribLocation(prog, 'aUv') };

    // mesh: [x,y,z, nx,ny,nz, u,v] interlacciati
    function mesh(verts) {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      return { buf: b, count: verts.length / 8 };
    }
    const quadMesh = mesh([
      -.5, -.5, 0, 0, 0, 1, 0, 1, .5, -.5, 0, 0, 0, 1, 1, 1, .5, .5, 0, 0, 0, 1, 1, 0,
      -.5, -.5, 0, 0, 0, 1, 0, 1, .5, .5, 0, 0, 0, 1, 1, 0, -.5, .5, 0, 0, 0, 1, 0, 0
    ]);
    const boxVerts = [];
    const faces = [
      [[0, 0, 1], [-1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
      [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, -1], [0, 1, 0]],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
    ];
    for (const [n, u, v] of faces) {
      const corner = (su, sv) => [n[0] * .5 + u[0] * su * .5 + v[0] * sv * .5, n[1] * .5 + u[1] * su * .5 + v[1] * sv * .5, n[2] * .5 + u[2] * su * .5 + v[2] * sv * .5];
      const q = [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, -1, 0, 1], [1, 1, 1, 0], [-1, 1, 0, 0]];
      for (const [su, sv, tu, tv] of q) { const p = corner(su, sv); boxVerts.push(p[0], p[1], p[2], n[0], n[1], n[2], tu, tv); }
    }
    const boxMesh = mesh(boxVerts);

    const white = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    let texCache = new WeakMap();
    const owned = [];
    const pot = (n) => n > 0 && (n & (n - 1)) === 0;
    function texture(src, dynamic) {
      if (!src) return white;
      let t = texCache.get(src);
      if (t && !dynamic) return t;
      if (!t) { t = gl.createTexture(); texCache.set(src, t); owned.push(t); t._pot = pot(src.width) && pot(src.height); }
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
      catch (e) { return white; }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    // ombra morbida: disco radiale scuro
    const shadowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.55, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      return c;
    })();

    let view = M.ident(), proj = M.ident(), camRight = [1, 0, 0], camUp = [0, 1, 0];
    const stats = { draws: 0, lights: 0 };

    function draw(m, model, o) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
      gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(A.nor); gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(A.uv); gl.vertexAttribPointer(A.uv, 2, gl.FLOAT, false, 32, 24);
      gl.uniformMatrix4fv(U.uModel, false, model);
      const c = hex(o.color || '#ffffff', o.alpha == null ? 1 : o.alpha);
      if (o.tint) { const t = hex(o.tint); c[0] *= t[0]; c[1] *= t[1]; c[2] *= t[2]; }
      gl.uniform4fv(U.uColor, c);
      let uv = o.uv || [0, 0, 1, 1];
      if (o.tile) uv = [uv[0], uv[1], uv[2] * o.tile[0], uv[3] * o.tile[1]];
      gl.uniform4fv(U.uUvRect, o.flipX ? [uv[0] + uv[2], uv[1], -uv[2], uv[3]] : uv);
      gl.activeTexture(gl.TEXTURE0);
      const t = o.tex ? texture(o.tex, o.dynamic) : white;
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (o.tex) {
        const wrap = o.tile && t._pot ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      }
      gl.uniform1f(U.uUseTex, o.tex ? 1 : 0);
      gl.uniform1f(U.uLit, o.lit === 'sprite' ? 2 : o.lit ? 1 : 0);
      gl.uniform1f(U.uEmissive, o.emissive || 0);
      gl.uniform1f(U.uAlphaCut, o.additive ? 0.01 : (o.alphaCut == null ? 0.5 : o.alphaCut));
      if (o.additive) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); }
      else if (o.alpha != null && o.alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      else { gl.disable(gl.BLEND); gl.depthMask(true); }
      if (o.noDepth) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
      stats.draws++;
    }

    /* ---------------------------------------------------------- post-processing */
    let post = null, postOpts = null, frameNo = 0;
    function target(w, h, depth) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let rb = null;
      if (depth) {
        rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      }
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return ok ? { tex, fb, rb, w, h } : null;
    }
    function setupPost() {
      if (post !== null) return post;
      try {
        const W = canvas.width, H = canvas.height;
        const scene = target(W, H, true);
        const a = target(W >> 2, H >> 2, false), b = target(W >> 2, H >> 2, false);
        if (!scene || !a || !b) { post = false; return post; }
        // la scena resta pixel-art: campionamento NEAREST
        gl.bindTexture(gl.TEXTURE_2D, scene.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        const tri = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, tri);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        post = {
          scene, a, b, tri,
          bright: program(PVS, BRIGHT, ['uTex', 'uThreshold']),
          blur: program(PVS, BLUR, ['uTex', 'uStep']),
          compose: program(PVS, COMPOSE, ['uTex', 'uBloom', 'uBloomK', 'uVignette', 'uSat', 'uContrast', 'uAberr', 'uGrain', 'uTime', 'uTint', 'uRes'])
        };
      } catch (e) { post = false; }
      return post;
    }
    function pass(pr, out, tex, setU) {
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
      gl.viewport(0, 0, out ? out.w : canvas.width, out ? out.h : canvas.height);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER, post.tri);
      const loc = gl.getAttribLocation(pr.p, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 8, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(pr.u.uTex, 0);
      if (setU) setU(pr.u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function finishPost() {
      const o = postOpts, P = post;
      pass(P.bright, P.a, P.scene.tex, (u) => gl.uniform1f(u.uThreshold, o.threshold == null ? .62 : o.threshold));
      for (let i = 0; i < 2; i++) {
        pass(P.blur, P.b, P.a.tex, (u) => gl.uniform2f(u.uStep, 1 / P.a.w, 0));
        pass(P.blur, P.a, P.b.tex, (u) => gl.uniform2f(u.uStep, 0, 1 / P.a.h));
      }
      pass(P.compose, null, P.scene.tex, (u) => {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, P.a.tex); gl.uniform1i(u.uBloom, 1);
        gl.uniform1f(u.uBloomK, o.bloom == null ? .8 : o.bloom);
        gl.uniform1f(u.uVignette, o.vignette == null ? .35 : o.vignette);
        gl.uniform1f(u.uSat, o.saturation == null ? 1.08 : o.saturation);
        gl.uniform1f(u.uContrast, o.contrast == null ? 1.05 : o.contrast);
        gl.uniform1f(u.uAberr, o.aberration == null ? .5 : o.aberration);
        gl.uniform1f(u.uGrain, o.grain == null ? .035 : o.grain);
        gl.uniform1f(u.uTime, (frameNo++ % 1000) * .37);
        gl.uniform3fv(u.uTint, hex(o.tint || '#ffffff').slice(0, 3));
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE0);
      });
      gl.useProgram(prog);
    }

    const api = {
      canvas, gl, M, stats,
      get width() { return canvas.width; },
      get height() { return canvas.height; },
      get postActive() { return !!(postOpts && post); },
      begin(o = {}) {
        stats.draws = 0;
        postOpts = o.post ? o.post : null;
        const usePost = postOpts && setupPost();
        gl.useProgram(prog);
        gl.bindFramebuffer(gl.FRAMEBUFFER, usePost ? post.scene.fb : null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const fog = hex(o.fogColor || '#0b0d18');
        gl.clearColor(fog[0], fog[1], fog[2], o.clearAlpha == null ? 1 : o.clearAlpha);
        // con depthMask spento (ultimo disegno additivo del fotogramma prima) il clear non
        // azzererebbe la profondità e la scena successiva sparirebbe dietro quella vecchia
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        proj = M.persp(o.fov || 1.05, canvas.width / canvas.height, o.near || .1, o.far || 200);
        view = M.lookAt(o.eye || [0, 2, 6], o.target || [0, 1, 0], o.up || [0, 1, 0]);
        camRight = [view[0], view[4], view[8]];
        camUp = [view[1], view[5], view[9]];
        gl.uniformMatrix4fv(U.uProj, false, proj);
        gl.uniformMatrix4fv(U.uView, false, view);
        gl.uniform3fv(U.uFog, fog.slice(0, 3));
        gl.uniform1f(U.uFogNear, o.fogNear == null ? 20 : o.fogNear);
        gl.uniform1f(U.uFogFar, o.fogFar == null ? 80 : o.fogFar);
        // luce: di serie come la prima versione (ambiente .55 + sole .45)
        const sky = o.sky ? hex(o.sky) : [.55, .55, .55], ground = o.ground ? hex(o.ground) : sky;
        const sun = o.sun || {};
        const sunCol = sun.color ? hex(sun.color) : [.45, .45, .45];
        const k = sun.intensity == null ? 1 : sun.intensity;
        gl.uniform3fv(U.uSky, sky.slice(0, 3));
        gl.uniform3fv(U.uGround, ground.slice(0, 3));
        gl.uniform3fv(U.uSunDir, sun.dir || [.35, .8, .45]);
        gl.uniform3fv(U.uSunCol, [sunCol[0] * k, sunCol[1] * k, sunCol[2] * k]);
        const lights = (o.lights || []).slice(0, MAX_LIGHTS);
        const pos = new Float32Array(MAX_LIGHTS * 3), col = new Float32Array(MAX_LIGHTS * 3), rad = new Float32Array(MAX_LIGHTS);
        lights.forEach((l, i) => {
          const c = hex(l.color || '#ffffff'), it = l.intensity == null ? 1 : l.intensity;
          pos.set(l.p, i * 3); col.set([c[0] * it, c[1] * it, c[2] * it], i * 3); rad[i] = l.radius || 8;
        });
        gl.uniform1i(U.uNumLights, lights.length);
        gl.uniform3fv(U.uLightPos, pos);
        gl.uniform3fv(U.uLightCol, col);
        gl.uniform1fv(U.uLightRad, rad);
        gl.uniform1i(U.uTex, 0);
        stats.lights = lights.length;
      },
      box(p, s, color, o = {}) {
        draw(boxMesh, M.model(p, s, o.rotX || 0, o.rotY || 0, o.rotZ || 0), Object.assign({ color, lit: o.lit !== false }, o));
      },
      quad(tex, p, w, h, o = {}) {
        draw(quadMesh, M.model(p, [w, h, 1], o.rotX || 0, o.rotY || 0, o.rotZ || 0), Object.assign({ tex }, o));
      },
      // cartonato sempre rivolto alla camera (asse verticale fisso: niente ribaltamenti)
      billboard(tex, p, w, h, o = {}) {
        const ry = Math.atan2(camRight[2], camRight[0]) * -1;
        const opt = Object.assign({ tex }, o);
        if (o.lit === true) opt.lit = 'sprite';
        draw(quadMesh, M.model([p[0], p[1] + h / 2, p[2]], [w, h, 1], 0, ry, o.rotZ || 0), opt);
      },
      shadow(p, r = .5, alpha = .45) {
        draw(quadMesh, M.model([p[0], (p[1] || 0) + .012, p[2]], [r * 2, r * 2, 1], -Math.PI / 2, 0, 0), { tex: shadowTex, color: '#000000', alpha, alphaCut: 0.01 });
      },
      // proiezione mondo → pixel del canvas 3D (per etichette 2D sovrapposte)
      project(p) {
        const v = M.mul(proj, view);
        const x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12];
        const y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13];
        const w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15];
        if (w <= 0) return null;
        return { x: (x / w * .5 + .5) * canvas.width, y: (1 - (y / w * .5 + .5)) * canvas.height, depth: w };
      },
      end() {
        if (postOpts && post) finishPost();
        gl.flush();
      },
      invalidate(src) { texCache.delete(src); },
      destroy() {
        for (const t of owned) gl.deleteTexture(t);
        texCache = new WeakMap();
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        canvas.remove();
      }
    };
    return api;
  }

  /* Testo pixel su canvas, da usare come texture (insegne, etichette 3D). */
  function textCanvas(text, o = {}) {
    const size = o.size || 16;
    const font = `${o.weight || ''} ${size}px ${o.font || '"Press Start 2P", monospace'}`;
    const m = document.createElement('canvas').getContext('2d');
    m.font = font;
    const pad = o.pad == null ? 6 : o.pad;
    const w = Math.ceil(m.measureText(text).width) + pad * 2;
    const h = Math.ceil(size * 1.5) + pad * 2;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); }
    g.font = font;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    if (o.shadow !== false) { g.fillStyle = o.shadow || 'rgba(0,0,0,.6)'; g.fillText(text, w / 2 + 2, h / 2 + 2); }
    g.fillStyle = o.color || '#fff8e7';
    g.fillText(text, w / 2, h / 2);
    return c;
  }

  /* Texture procedurali per gli ambienti (lati potenza di 2, ripetibili con { tile }). */
  function patternCanvas(size, paint) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    paint(g, size);
    return c;
  }

  window.DR3D = { create, textCanvas, patternCanvas, M, hex };
})();
