/*
 * Oficina do Noel — textos das cartas, certificados e etiquetas.
 * Conteúdo escrito pelo Claude (diretor do projeto). NÃO reescrever as frases:
 * o renderizador só desenha o que estas funções devolvem.
 * Funções puras, sem DOM. Funciona no navegador (window.OficinaTextos) e no Node (require).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OficinaTextos = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var ANO = 2026;
  var PROXIMO_ANO = ANO + 1;

  // ---------- utilidades ----------
  function limpar(s) {
    return (s == null ? "" : String(s)).replace(/\s+/g, " ").trim();
  }

  function semPontoFinal(s) {
    return limpar(s).replace(/[\s.!?…;,:]+$/, "");
  }

  var PARTICULAS = { da: 1, das: 1, de: 1, di: 1, do: 1, dos: 1, du: 1, e: 1 };

  // "joão PEDRO da silva" -> "João Pedro da Silva"
  function normalizarNome(s) {
    s = limpar(s).replace(/[<>{}\[\]]/g, "");
    if (!s) return "";
    var tudoMaiusculo = s === s.toUpperCase();
    return s
      .split(" ")
      .map(function (p, i) {
        if (!p) return p;
        var baixa = p.toLowerCase();
        if (i > 0 && PARTICULAS[baixa]) return baixa;
        // mantém grafias mistas como "McLaren" ou "DiCaprio"; palavra toda em maiúsculas vira "Nome"
        var palavraMaiuscula = p === p.toUpperCase();
        if (!tudoMaiusculo && !palavraMaiuscula && /[A-ZÀ-Ý]/.test(p.slice(1))) {
          return p.charAt(0).toUpperCase() + p.slice(1);
        }
        return baixa.charAt(0).toUpperCase() + baixa.slice(1);
      })
      .join(" ");
  }

  // Frase que vai depois de "você": "Aprendeu a ler." -> "aprendeu a ler"
  function fraseVerbal(s) {
    s = semPontoFinal(s);
    if (!s) return "";
    s = s.replace(/^(ele|ela|você|voce)\s+/i, "");
    if (s.length > 1 && s.charAt(1) === s.charAt(1).toLowerCase()) {
      s = s.charAt(0).toLowerCase() + s.slice(1);
    }
    return s;
  }

  // Trecho livre usado no meio da frase (pedido, família): só limpa e tira a pontuação final
  function trecho(s) {
    return semPontoFinal(s);
  }

  function generoValido(g) {
    return g === "m" || g === "f" ? g : "n";
  }

  function saudacao(nome, g) {
    g = generoValido(g);
    if (g === "m") return "Querido " + nome + ",";
    if (g === "f") return "Querida " + nome + ",";
    return "Olá, " + nome + "!";
  }

  function umaCrianca(g) {
    g = generoValido(g);
    if (g === "m") return "um menino";
    if (g === "f") return "uma menina";
    return "uma criança";
  }

  function idadeValida(v) {
    var n = parseInt(v, 10);
    return isNaN(n) || n < 1 || n > 17 ? null : n;
  }

  function anos(n) {
    return n === 1 ? "1 ano" : n + " anos";
  }

  // FNV-1a: escolhe sempre o mesmo P.S. para o mesmo nome (prévia = arquivo final)
  function hash32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  function escolher(lista, semente) {
    return lista[hash32(semente) % lista.length];
  }

  var PS_GERAIS = [
    "P.S.: A rena Cometa mandou um beijo de focinho gelado!",
    "P.S.: Na noite de Natal, deixe um copo de leite para mim e uma cenoura para as renas.",
    "P.S.: Guarde esta carta num lugar especial. Ela veio de muito longe!",
    "P.S.: Se ouvir um sininho na noite de Natal, pode ser eu passando por aí!",
    "P.S.: O Duende Pipoca pediu para dizer que adora o seu sorriso."
  ];

  // ---------- carta da família ----------
  // dados: { nome, genero: 'm'|'f'|'n', idade, cidade, conquista, gentileza, melhorar, pedido, familia, estilo }
  // estilo: 'classica' | 'oficina' | 'pequenos'
  function montarCarta(dados) {
    dados = dados || {};
    var nome = normalizarNome(dados.nome) || "Criança";
    var g = generoValido(dados.genero);
    var idade = idadeValida(dados.idade);
    var cidade = normalizarNome(dados.cidade);
    var conquista = fraseVerbal(dados.conquista);
    var gentileza = fraseVerbal(dados.gentileza);
    var melhorar = fraseVerbal(dados.melhorar);
    var pedido = trecho(dados.pedido);
    var familia = trecho(dados.familia);
    var estilo = dados.estilo === "oficina" || dados.estilo === "pequenos" ? dados.estilo : "classica";
    var p = [];
    var fechamento;

    if (estilo === "classica") {
      p.push(
        "Aqui do Polo Norte, onde a neve não para de cair, eu acompanhei cada dia do seu ano de " +
          ANO +
          ". E preciso contar uma coisa: estou muito orgulhoso de você!"
      );
      p.push(
        conquista
          ? "Fiquei sabendo que você " + conquista + "! Contei para os duendes, e todo mundo aqui na oficina comemorou."
          : "Este ano você aprendeu muitas coisas novas e cresceu tanto que até as renas repararam!"
      );
      p.push(
        gentileza
          ? "Os duendes também me contaram que você " +
              gentileza +
              ". Atitudes assim deixam o meu coração quentinho, mesmo no frio do Polo Norte."
          : "Os duendes também me contaram que você tem um coração enorme e sabe ser gentil com quem está por perto. Isso vale mais do que qualquer presente."
      );
      p.push(
        (idade ? "Com " + anos(idade) + " você já é " : "Você é ") +
          umaCrianca(g) +
          " muito especial, e eu tenho certeza de que " +
          PROXIMO_ANO +
          " vai ser um ano cheio de alegrias."
      );
      if (melhorar)
        p.push(
          "Para o ano que vem, deixo um desafio só para você: " +
            melhorar +
            ". Eu sei que você consegue, e vou estar torcendo daqui!"
        );
      if (pedido)
        p.push(
          "Recebi o seu pedido e anotei tudo com muito carinho no meu livro: " +
            pedido +
            ". Agora é com os duendes, que já estão trabalhando a todo vapor!"
        );
      if (familia) p.push("Mande um abraço de urso polar para " + familia + "!");
      fechamento = "Continue espalhando alegria por onde passar. Feliz Natal!";
    } else if (estilo === "oficina") {
      p.push(
        "Que alegria escrever para você! Agora mesmo estou na minha oficina, rodeado de duendes, fitas coloridas e cheirinho de biscoito saindo do forno."
      );
      p.push(
        "Todos os anos eu abro o meu grande livro do Polo Norte para ver como foi o ano de cada criança. Quando cheguei na página com o nome " +
          nome +
          ", as renas até pararam para ouvir!"
      );
      p.push(
        conquista
          ? "Lá estava escrito que você " + conquista + ". Que conquista incrível!"
          : "Lá estava escrito que você se esforçou muito e aprendeu coisas novas em " + ANO + ". Que orgulho!"
      );
      p.push(
        gentileza
          ? "E tinha mais: você " +
              gentileza +
              ". O duende-chefe colocou uma estrelinha dourada ao lado do seu nome por causa disso."
          : "E tinha mais: você espalhou gentileza e carinho por onde passou. O duende-chefe colocou uma estrelinha dourada ao lado do seu nome."
      );
      if (melhorar)
        p.push("Tenho uma missão secreta para você em " + PROXIMO_ANO + ": " + melhorar + ". Os duendes vão ficar de olho, viu?");
      if (pedido) p.push("Também li o seu pedido: " + pedido + ". Já passei a sua lista para a equipe da oficina!");
      if (familia) p.push("Mande um abraço bem apertado para " + familia + "!");
      fechamento = "Agora preciso voltar ao trabalho, porque a noite de Natal está chegando. Feliz Natal, " + nome + "!";
    } else {
      // 'pequenos': frases curtas, para ler em voz alta para crianças de 1 a 5 anos
      p.push("Eu sou o Papai Noel e moro lá no Polo Norte, onde tem muita neve, muitas renas e muitos duendes.");
      p.push(
        conquista
          ? "Fiquei tão feliz em saber que você " + conquista + "!"
          : "Este ano você cresceu um montão e aprendeu muitas coisas novas!"
      );
      if (gentileza) p.push("E os duendes me contaram que você " + gentileza + ". Que lindo!");
      p.push("As renas e os duendes mandaram um abraço bem gostoso para você.");
      if (pedido) p.push("Eu vi o seu pedido: " + pedido + ". Vou contar para os duendes!");
      if (familia) p.push("Dê um abraço bem forte em " + familia + " por mim!");
      fechamento = "Continue sendo essa criança alegre e carinhosa. Feliz Natal!";
    }

    p.push(fechamento);

    var ps = cidade
      ? "P.S.: Já marquei " + cidade + " no meu mapa de entregas!"
      : escolher(PS_GERAIS, nome + "|" + estilo);

    return {
      tipo: "carta",
      cabecalho: "Direto do Polo Norte",
      saudacao: saudacao(nome, g),
      paragrafos: p,
      despedida: "Com carinho,",
      assinatura: "Papai Noel",
      ps: ps,
      local: "Polo Norte, dezembro de " + ANO
    };
  }

  // ---------- carta da turma (modo professora) ----------
  // aluno: { nome, genero }
  // turma: { prof, profGenero: 'f'|'m', turma, escola, cidade }
  function artigoProf(turma) {
    return turma && turma.profGenero === "m" ? "O" : "A";
  }

  function montarCartaTurma(aluno, turma) {
    aluno = aluno || {};
    turma = turma || {};
    var nome = normalizarNome(aluno.nome) || "Aluno";
    var g = generoValido(aluno.genero);
    var prof = limpar(turma.prof);
    var nomeTurma = limpar(turma.turma);
    var p = [];

    p.push(
      nomeTurma
        ? "Aqui do Polo Norte eu acompanho de perto todas as turmas, e a turma " + nomeTurma + " é uma das minhas favoritas!"
        : "Aqui do Polo Norte eu acompanho de perto todas as escolas, e a sua turma é uma das minhas favoritas!"
    );
    p.push(
      (prof ? artigoProf(turma) + " " + prof + " me contou" : "Fiquei sabendo") +
        " que você aprendeu muitas coisas novas em " +
        ANO +
        ", fez amizades e se esforçou bastante. Fiquei muito orgulhoso!"
    );
    p.push("Nas férias, aproveite para brincar, descansar e ficar bem pertinho de quem você ama.");
    p.push("Continue sendo essa criança gentil e curiosa. Feliz Natal e um " + PROXIMO_ANO + " cheio de alegria!");

    var ps = prof
      ? "P.S.: " + artigoProf(turma) + " " + prof + " e eu combinamos um segredo: você vai brilhar ainda mais no ano que vem!"
      : escolher(PS_GERAIS, nome + "|turma");

    return {
      tipo: "carta",
      cabecalho: "Direto do Polo Norte",
      saudacao: saudacao(nome, g),
      paragrafos: p,
      despedida: "Com carinho,",
      assinatura: "Papai Noel",
      ps: ps,
      local: "Polo Norte, dezembro de " + ANO
    };
  }

  // ---------- certificados ----------
  function montarCertificado(dados) {
    dados = dados || {};
    var nome = normalizarNome(dados.nome) || "Criança";
    return {
      tipo: "certificado",
      topo: "Certificado Oficial",
      titulo: "Lista do Bom Comportamento",
      subtitulo: "Natal " + ANO,
      abertura: "O Polo Norte certifica que",
      nome: nome,
      texto:
        "foi uma criança gentil, carinhosa e cheia de luz durante todo o ano de " +
        ANO +
        " e está oficialmente na Lista do Bom Comportamento do Papai Noel.",
      extra: "",
      local: "Polo Norte, 24 de dezembro de " + ANO,
      assinaturas: [
        { assinatura: "Papai Noel", cargo: "Polo Norte" },
        { assinatura: "Duende Pipoca", cargo: "Chefe da Oficina" }
      ]
    };
  }

  function montarCertificadoTurma(aluno, turma) {
    aluno = aluno || {};
    turma = turma || {};
    var nome = normalizarNome(aluno.nome) || "Aluno";
    var prof = limpar(turma.prof);
    var nomeTurma = limpar(turma.turma);
    var cidade = normalizarNome(turma.cidade);
    return {
      tipo: "certificado",
      topo: "Certificado",
      titulo: "Ajudante Oficial do Papai Noel",
      subtitulo: "Natal " + ANO,
      abertura: "Certificamos que",
      nome: nome,
      texto:
        (nomeTurma ? "da turma " + nomeTurma + ", " : "") +
        "foi uma criança gentil, amiga e dedicada em " +
        ANO +
        " e recebe o título de Ajudante Oficial do Papai Noel.",
      extra: limpar(turma.escola),
      local: (cidade || "Polo Norte") + ", dezembro de " + ANO,
      assinaturas: [
        { assinatura: "Papai Noel", cargo: "Polo Norte" },
        { assinatura: prof || " ", cargo: turma.profGenero === "m" ? "Professor" : "Professora" }
      ]
    };
  }

  // ---------- etiquetas de presente / lembrancinha ----------
  function montarEtiqueta(dados) {
    var nome = normalizarNome((dados || {}).nome) || "Criança";
    return { tipo: "etiqueta", linha1: "Para: " + nome, linha2: "De: Papai Noel" };
  }

  function montarEtiquetaTurma(aluno, turma) {
    var nome = normalizarNome((aluno || {}).nome) || "Aluno";
    var prof = limpar((turma || {}).prof);
    return {
      tipo: "etiqueta",
      linha1: "Feliz Natal, " + nome + "!",
      linha2: prof ? "Com carinho, " + prof : "Com carinho, sua turma"
    };
  }

  // ---------- lista da turma ----------
  // Uma linha por aluno. Opcional: "Ana - f", "Pedro (m)", "Sam;n". Sem marcação = neutro ("Olá, Nome!").
  function lerListaTurma(texto, limite) {
    limite = limite || 40;
    var linhas = String(texto == null ? "" : texto).split(/\r?\n/);
    var alunos = [];
    for (var i = 0; i < linhas.length && alunos.length < limite; i++) {
      var l = limpar(linhas[i]);
      if (!l) continue;
      var g = "n";
      var m = l.match(/^(.*?)(?:\s*[-;,]\s*|\s*\(\s*)([mfnMFN])\s*\)?$/);
      if (m && m[1]) {
        l = m[1];
        g = m[2].toLowerCase();
      }
      var nome = normalizarNome(l.replace(/^\d+[\s.)-]+/, ""));
      if (nome) alunos.push({ nome: nome, genero: generoValido(g) });
    }
    return alunos;
  }

  return {
    ANO: ANO,
    normalizarNome: normalizarNome,
    fraseVerbal: fraseVerbal,
    montarCarta: montarCarta,
    montarCartaTurma: montarCartaTurma,
    montarCertificado: montarCertificado,
    montarCertificadoTurma: montarCertificadoTurma,
    montarEtiqueta: montarEtiqueta,
    montarEtiquetaTurma: montarEtiquetaTurma,
    lerListaTurma: lerListaTurma
  };
});
