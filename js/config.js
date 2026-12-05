(function (root) {
  "use strict";
  var config = {
    CHECKOUT_FAMILIA: "#precos",
    CHECKOUT_TURMA: "#precos",
    EMAIL_SUPORTE: "",
    HASH_FAMILIA: "067579a63638acf7a1248bc191f0d13c3f83f8aef2a6d6ab5ba6ef7d8bf91c3c",
    HASH_TURMA: "72be93868b393934a979bf7edde8585d1dcb306ba0a1aeb7fb42270f5a2514e7",
    LIMITE_FAMILIA: 6,
    LIMITE_TURMA: 40
  };
  if (typeof module === "object" && module.exports) module.exports = config;
  else root.OFICINA_CONFIG = config;
})(typeof self !== "undefined" ? self : this);
