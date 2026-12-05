(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = factory(require("./config.js"));
  else root.OficinaAcesso = factory(root.OFICINA_CONFIG);
})(typeof self !== "undefined" ? self : this, function (config) {
  "use strict";
  var CHAVE = "oficina-noel-acesso-v1";
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function r(x, n) { return (x >>> n) | (x << (32 - n)); }
  // SHA-256: palavras de 32 bits, entrada UTF-8, sem APIs criptográficas do navegador.
  function sha256(texto) {
    var bytes = [];
    for (var ch of String(texto)) {
      var c = ch.codePointAt(0);
      if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
      if (c < 128) bytes.push(c);
      else if (c < 2048) bytes.push(192 | (c >> 6), 128 | (c & 63));
      else if (c < 65536) bytes.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
      else bytes.push(240 | (c >> 18), 128 | ((c >> 12) & 63), 128 | ((c >> 6) & 63), 128 | (c & 63));
    }
    var bits = bytes.length * 8;
    bytes.push(128);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
    for (var shift = 24; shift >= 0; shift -= 8) bytes.push((hi >>> shift) & 255);
    for (shift = 24; shift >= 0; shift -= 8) bytes.push((lo >>> shift) & 255);
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    for (var off = 0; off < bytes.length; off += 64) {
      var w = new Array(64);
      for (var i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (bytes[j] << 24) | (bytes[j+1] << 16) | (bytes[j+2] << 8) | bytes[j+3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = r(w[i-15],7) ^ r(w[i-15],18) ^ (w[i-15] >>> 3);
        var s1 = r(w[i-2],17) ^ r(w[i-2],19) ^ (w[i-2] >>> 10);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
      }
      var a=h[0], b=h[1], c0=h[2], d=h[3], e=h[4], f=h[5], g=h[6], hh=h[7];
      for (i = 0; i < 64; i++) {
        var t1 = (hh + (r(e,6)^r(e,11)^r(e,25)) + ((e&f)^(~e&g)) + K[i] + w[i]) | 0;
        var t2 = ((r(a,2)^r(a,13)^r(a,22)) + ((a&b)^(a&c0)^(b&c0))) | 0;
        hh=g; g=f; f=e; e=(d+t1)|0; d=c0; c0=b; b=a; a=(t1+t2)|0;
      }
      [a,b,c0,d,e,f,g,hh].forEach(function (v, n) { h[n] = (h[n] + v) | 0; });
    }
    return h.map(function (v) { return (v >>> 0).toString(16).padStart(8, "0"); }).join("");
  }
  function normalizarCodigo(codigo) { return String(codigo || "").trim().toUpperCase().replace(/\s/g, ""); }
  function conferirCodigo(codigo) {
    var hash = sha256(normalizarCodigo(codigo));
    if (hash === config.HASH_TURMA) return "turma";
    if (hash === config.HASH_FAMILIA) return "familia";
    return null;
  }
  function guardarNivel(nivel) {
    if (nivel !== "familia" && nivel !== "turma") return;
    try { localStorage.setItem(CHAVE, nivel); } catch (_) { /* Modo privado/file: segue nesta sessão. */ }
  }
  function lerNivel() {
    try {
      var nivel = localStorage.getItem(CHAVE);
      return nivel === "familia" || nivel === "turma" ? nivel : null;
    } catch (_) { return null; }
  }
  function codigoDoFragmento(fragmento) {
    try { return new URLSearchParams(String(fragmento || "").replace(/^#/, "")).get("codigo") || ""; }
    catch (_) { return ""; }
  }
  return { sha256: sha256, normalizarCodigo: normalizarCodigo, conferirCodigo: conferirCodigo,
    guardarNivel: guardarNivel, lerNivel: lerNivel, codigoDoFragmento: codigoDoFragmento };
});
