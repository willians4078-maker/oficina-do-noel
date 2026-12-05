(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = factory(require("../src/textos.js"), require("./config.js"));
  else factory(root.OficinaTextos, root.OFICINA_CONFIG).iniciar();
})(typeof self !== "undefined" ? self : this, function (T, config) {
  "use strict";
  function slug(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function nomeArquivo(modo, pessoas, turma) {
    if (modo === "turma") return "kit-natal-turma-" + (slug(turma.turma) || "alunos") + ".pdf";
    return pessoas.length > 1 ? "kit-natal-familia.pdf" : "kit-natal-" + (slug(pessoas[0].nome.split(/\s+/)[0]) || "crianca") + ".pdf";
  }
  function planejarPaginas(modo, pessoas, turma, incluir) {
    var paginas = [], etiquetas = [];
    pessoas.forEach(function (p) {
      if (incluir.carta) paginas.push({ tipo:"carta", dados:modo === "turma" ? T.montarCartaTurma(p,turma) : T.montarCarta(p) });
      if (incluir.certificado) paginas.push({ tipo:"certificado", dados:modo === "turma" ? T.montarCertificadoTurma(p,turma) : T.montarCertificado(p) });
      if (incluir.etiquetas) etiquetas.push(modo === "turma" ? T.montarEtiquetaTurma(p,turma) : T.montarEtiqueta(p));
    });
    if(modo === "familia" && etiquetas.length) {
      var base=etiquetas.slice();
      etiquetas=Array.from({length:8},function (_,i) { return base[i%base.length]; });
    }
    for (var i=0;i<etiquetas.length;i+=8) paginas.push({ tipo:"etiquetas", dados:etiquetas.slice(i,i+8) });
    return paginas;
  }
  function iniciar() {
    var R = window.OficinaRender, A = window.OficinaAcesso;
    var $ = function (id) { return document.getElementById(id); };
    var gerador = document.body.dataset.pagina === "gerador";
    var nivel=null, modo="familia", proximoId=0, revisao=0, ocupado=false, assinaturaSolicitada=null;
    var pressionandoDownloads=false, botoesPendentes=null;
    var quadro = function () { return new Promise(function (resolve) { requestAnimationFrame(resolve); }); };
    function texto(el, valor) { el.textContent=valor; }
    document.querySelectorAll("[data-checkout]").forEach(function (link) {
      var alvo = link.dataset.checkout === "turma" ? config.CHECKOUT_TURMA : config.CHECKOUT_FAMILIA;
      link.href = gerador && alvo.charAt(0) === "#" ? "index.html" + alvo : alvo;
    });
    if (config.EMAIL_SUPORTE) document.querySelectorAll("[data-suporte]").forEach(function (el) {
      var a = document.createElement("a"); a.href="mailto:"+config.EMAIL_SUPORTE; texto(a,config.EMAIL_SUPORTE);
      el.append("Suporte: ", a); el.hidden=false;
    });
    function campo(pai, prefixo, nome, rotulo, placeholder, dica, tipo) {
      var label=document.createElement("label"), input=document.createElement("input"), id=prefixo+"-"+nome;
      label.htmlFor=id; texto(label,rotulo); input.id=id; input.name=nome; input.type=tipo||"text";
      input.maxLength=nome === "nome" ? 40 : 120;
      if (nome === "nome") { input.required=true; input.autocomplete="off"; }
      if (nome === "idade") { input.min="1"; input.max="17"; input.inputMode="numeric"; }
      if (placeholder) input.placeholder=placeholder;
      pai.append(label,input);
      if(dica) { var p=document.createElement("p"); p.className="dica"; p.id=id+"-dica"; texto(p,dica); input.setAttribute("aria-describedby",p.id); pai.append(p); }
      return input;
    }
    function selecionar(pai,prefixo,nome,rotulo,opcoes) {
      var label=document.createElement("label"), select=document.createElement("select");
      select.name=nome; select.id=prefixo+"-"+nome; label.htmlFor=select.id; texto(label,rotulo);
      opcoes.forEach(function (opcao) { var o=document.createElement("option"); o.value=opcao[0]; texto(o,opcao[1]); select.append(o); });
      pai.append(label,select);
    }
    function novaCrianca(container, previa) {
      var field=document.createElement("fieldset"), id="crianca-"+(++proximoId);
      field.id=id;
      field.className=previa?"fieldset-livre crianca":"painel crianca";
      var legend=document.createElement("legend"); texto(legend,"Criança "+(container.children.length+1)); field.append(legend);
      campo(field,id,"nome","Nome da criança *","Joaquim");
      selecionar(field,id,"genero","Como o Papai Noel começa a carta",[["n","Olá, nome!"],["m","Querido"],["f","Querida"]]);
      campo(field,id,"idade","Idade (opcional)","",null,"number");
      campo(field,id,"cidade","Cidade (opcional)","","O Papai Noel conta que já marcou a cidade no mapa de entregas.");
      campo(field,id,"conquista","Uma conquista do ano (opcional)","aprendeu a andar de bicicleta","Comece com um verbo, como no exemplo.");
      campo(field,id,"gentileza","Uma gentileza que a criança fez (opcional)","ajudou a cuidar da irmãzinha");
      campo(field,id,"melhorar","Um desafio para o ano que vem (opcional)","comer mais verduras");
      campo(field,id,"pedido","Pedido de presente (opcional)","um patinete azul","Deixe em branco se não quiser que o Papai Noel fale do presente.");
      campo(field,id,"familia","Um abraço para... (opcional)","a vovó Neide e o cachorro Thor");
      selecionar(field,id,"estilo","Estilo da carta",[["classica","Clássica"],["oficina","Oficina dos duendes"],["pequenos","Para os pequenininhos"]]);
      if (!previa && container.children.length) {
        var remover=document.createElement("button"); remover.type="button"; remover.className="remover"; texto(remover,"Remover criança");
        remover.addEventListener("click",function () {
          field.remove(); Array.from(container.children).forEach(function(f,i) { texto(f.querySelector("legend"),"Criança "+(i+1)); });
          $("adicionar").disabled=container.children.length>=config.LIMITE_FAMILIA; agendar(); $("adicionar").focus();
        }); field.append(remover);
      }
      container.append(field); return field;
    }
    function lerCampos(container) {
      var dados={}; container.querySelectorAll("input[name],select[name]").forEach(function (input) { dados[input.name]=input.value.trim(); }); return dados;
    }
    function incluirAtual() {
      var incluir={}; document.querySelectorAll('input[name="incluir"]').forEach(function (input) { incluir[input.value]=input.checked; }); return incluir;
    }
    function assinaturaAtual() {
      if(!gerador) return JSON.stringify(lerCampos($("crianca-previa")));
      return JSON.stringify({nivel:nivel,modo:modo,pessoas:Array.from($("criancas").children).map(lerCampos),
        turma:lerCampos($("campos-turma")),alunos:$("alunos").value,incluir:incluirAtual()});
    }
    function lerCriancaAtual(id) {
      var field=$(id), crianca=field?lerCampos(field):null;
      if(!crianca || !T.normalizarNome(crianca.nome)) {
        if(field) field.querySelector('[name="nome"]').focus();
        throw new Error("Escreva o nome da criança.");
      }
      return crianca;
    }
    function dadosAtuais(validar) {
      var pessoas, turma={};
      if(modo === "familia") {
        pessoas=Array.from($("criancas").children).map(lerCampos);
        if(validar) {
          var indice=pessoas.findIndex(function (p) { return !T.normalizarNome(p.nome); });
          if(indice>=0) { $("criancas").children[indice].querySelector('[name="nome"]').focus(); throw new Error("Escreva o nome da criança."); }
        }
      } else {
        if(nivel !== "turma") throw new Error("Disponível no Kit Turma.");
        turma=lerCampos($("campos-turma"));
        pessoas=T.lerListaTurma($("alunos").value,10000);
        if(validar && !turma.prof) { $("prof").focus(); throw new Error("Escreva o seu nome do jeito que as crianças chamam."); }
        if(validar && !pessoas.length) { $("alunos").focus(); throw new Error("Cole pelo menos um nome na lista de alunos."); }
        if(pessoas.length>config.LIMITE_TURMA) throw new Error("Use até "+config.LIMITE_TURMA+" alunos por vez.");
        if(pessoas.some(function (p) { return p.nome.length>40; })) throw new Error("Use até 40 caracteres em cada nome da lista de alunos.");
      }
      return { pessoas:pessoas, turma:turma, incluir:incluirAtual() };
    }
    async function desenhar(canvas,pagina,amostra) {
      return R["desenhar"+(pagina.tipo==="carta"?"Carta":pagina.tipo==="certificado"?"Certificado":"Etiquetas")](canvas.getContext("2d"),pagina.dados,{amostra:!!amostra});
    }
    function mostrarErro(erro) { texto($("erro-kit"),erro.message||"Não foi possível montar o arquivo. Tente novamente."); $("erro-kit").hidden=false; }
    function baixar(blob,nome) {
      var url=URL.createObjectURL(blob), a=document.createElement("a"); a.href=url; a.download=nome; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); },60000);
    }
    function paraBlob(canvas) {
      return new Promise(function (resolve,reject) { canvas.toBlob(function (blob) { if(blob) resolve(blob); else reject(new Error("Não foi possível criar a imagem. Tente novamente.")); },"image/png"); });
    }
    function nomePNG(p) { return "carta-natal-"+(slug(p.nome)||"crianca")+".png"; }
    function podeCompartilhar(file) {
      try { return !!(navigator.share && navigator.canShare && navigator.canShare({files:[file]})); } catch (_) { return false; }
    }
    function travar(valor) {
      ocupado=valor; $("campos-kit").disabled=valor; $("aba-familia").disabled=valor; $("aba-turma").disabled=valor;
      $("oficina").setAttribute("aria-busy",String(valor));
      $("form-trocar").querySelector("button").disabled=valor;
    }
    async function imagemCrianca(p) {
      var canvas=document.createElement("canvas"); await R.desenharCarta(canvas.getContext("2d"),T.montarCarta(p),{}); return paraBlob(canvas);
    }
    function substituirBotoes(novos,versao) {
      if(versao!==revisao) return;
      if(pressionandoDownloads) { botoesPendentes={novos:novos,versao:versao}; return; }
      $("downloads-png").replaceChildren(novos);
      $("downloads-png").dataset.desatualizados="false";
      botoesPendentes=null;
    }
    function retomarPrevia() {
      travar(false);
      if($("downloads-png").dataset.desatualizados==="true" && $("erro-kit").hidden) atualizar();
    }
    async function montarBotoesPNG(pessoas,versao) {
      var novos=document.createDocumentFragment();
      for(var i=0;modo==="familia" && i<pessoas.length;i++) {
        if(versao!==revisao) return;
        var p=pessoas[i]; if(!T.normalizarNome(p.nome)) continue;
        var fieldId=$("criancas").children[i].id;
        var grupo=document.createElement("div"), titulo=document.createElement("p"), botao=document.createElement("button");
        grupo.className="download-crianca"; texto(titulo,T.normalizarNome(p.nome)); grupo.append(titulo);
        botao.type="button"; botao.className="botao secundario"; texto(botao,"Baixar imagem da carta (PNG)");
        (function (id,btn) { btn.addEventListener("click",async function () {
          if(ocupado || modo!=="familia") return;
          $("erro-kit").hidden=true;
          try {
            // Um botão preservado durante o debounce sempre usa o formulário atual.
            var crianca=lerCriancaAtual(id);
            revisao++; clearTimeout(temporizador); travar(true);
            texto($("progresso"),"Montando página 1 de 1...");
            await quadro(); baixar(await imagemCrianca(crianca),nomePNG(crianca));
            texto($("progresso"),"Pronto! Confira o arquivo na pasta de downloads.");
          }
          catch(erro) { mostrarErro(erro); texto($("progresso"),""); }
          finally { retomarPrevia(); }
        }); })(fieldId,botao);
        grupo.append(botao); novos.append(grupo);
        // O arquivo fica pronto antes do clique para preservar o gesto exigido no iOS.
        if(navigator.canShare && navigator.share && typeof File!=="undefined") {
          var blob=await imagemCrianca(p); if(versao!==revisao) return;
          var file=new File([blob],nomePNG(p),{type:"image/png"});
          if(podeCompartilhar(file)) {
            var share=document.createElement("button"); share.type="button"; share.className="botao secundario"; texto(share,"Enviar pelo WhatsApp");
            (function (arquivo,assinatura,id,btn) { btn.addEventListener("click",async function () {
              if(ocupado || modo!=="familia") return;
              $("erro-kit").hidden=true;
              try {
                var crianca=lerCriancaAtual(id);
                revisao++; clearTimeout(temporizador); travar(true);
                if(JSON.stringify(crianca)!==assinatura) arquivo=new File([await imagemCrianca(crianca)],nomePNG(crianca),{type:"image/png"});
                if(!podeCompartilhar(arquivo)) throw new Error("Compartilhamento de arquivo indisponível.");
                // Sem alteração dos dados, share é chamado antes de qualquer await.
                await navigator.share({files:[arquivo]});
              } catch(erro) {
                if(erro.name!=="AbortError") mostrarErro(new Error("Não foi possível compartilhar a imagem. Baixe o PNG e envie pelo WhatsApp."));
              } finally { retomarPrevia(); }
            }); })(file,JSON.stringify(p),fieldId,share); grupo.append(share);
          }
        }
        await quadro();
      }
      substituirBotoes(novos,versao);
    }
    async function atualizar() {
      if(ocupado) return;
      clearTimeout(temporizador);
      assinaturaSolicitada=assinaturaAtual();
      var versao=++revisao;
      if(!gerador) {
        var dados=lerCampos($("crianca-previa")); if(!T.normalizarNome(dados.nome)) dados.nome="Joaquim";
        var planos=[{tipo:"carta",dados:T.montarCarta(dados)},{tipo:"certificado",dados:T.montarCertificado(dados)},
          {tipo:"etiquetas",dados:Array.from({length:8},function () { return T.montarEtiqueta(dados); })}];
        await R.preparar(); if(versao!==revisao) return;
        try {
          for(var i=0;i<planos.length;i++) { if(versao!==revisao) return; await desenhar($("previa-"+planos[i].tipo),planos[i],true); }
          if(versao!==revisao) return;
          [$("hero-carta"),$("carta-grande")].forEach(function(canvas) { canvas.getContext("2d").drawImage($("previa-carta"),0,0); });
          texto($("status-previa"),"");
        } catch(erro) { texto($("status-previa"),erro.message); }
        return;
      }
      if(!nivel || (modo==="turma" && nivel!=="turma")) return;
      $("erro-kit").hidden=true;
      try {
        var atual=dadosAtuais(false), paginas=planejarPaginas(modo,atual.pessoas,atual.turma,atual.incluir);
        if(!paginas.length || !atual.pessoas.length || !T.normalizarNome(atual.pessoas[0].nome)) {
          var ctx=$("previa-kit").getContext("2d"); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
          texto($("legenda-kit"),"Preencha os dados para ver a prévia.");
        } else {
          await R.preparar(); if(versao!==revisao) return;
          await desenhar($("previa-kit"),paginas[0],false);
          texto($("legenda-kit"),"Prévia da primeira página · "+paginas.length+" páginas no PDF");
        }
        if(versao===revisao) await montarBotoesPNG(atual.pessoas,versao);
      } catch(erro) { if(versao===revisao) mostrarErro(erro); }
    }
    var temporizador;
    function agendar() {
      var assinatura=assinaturaAtual();
      // input e change podem descrever o mesmo valor ao tirar o foco do campo.
      if(assinatura===assinaturaSolicitada) return;
      assinaturaSolicitada=assinatura;
      revisao++; clearTimeout(temporizador);
      if(gerador) { $("downloads-png").dataset.desatualizados="true"; texto($("progresso"),""); }
      temporizador=setTimeout(atualizar,300);
    }
    if(!gerador) {
      novaCrianca($("crianca-previa"),true);
      $("form-previa").addEventListener("submit",function (e) { e.preventDefault(); });
      $("form-previa").addEventListener("input",agendar); $("form-previa").addEventListener("change",agendar);
      var modal=$("modal-carta");
      $("ampliar").addEventListener("click",function () { modal.showModal(); document.body.classList.add("modal-aberto"); });
      $("fechar-modal").addEventListener("click",function () { modal.close(); });
      modal.addEventListener("close",function () { document.body.classList.remove("modal-aberto"); $("ampliar").focus(); });
      modal.addEventListener("click",function (e) { if(e.target===modal) { var rect=modal.getBoundingClientRect(); if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) modal.close(); } });
      atualizar(); return;
    }
    // Se o debounce terminar entre pointerdown e click, a troca também espera
    // o gesto acabar. O botão pressionado permanece no DOM até receber o clique.
    $("downloads-png").addEventListener("pointerdown",function () { pressionandoDownloads=true; });
    ["pointerup","pointercancel"].forEach(function (evento) {
      document.addEventListener(evento,function () {
        if(!pressionandoDownloads) return;
        setTimeout(function () {
          pressionandoDownloads=false;
          var pendentes=botoesPendentes; botoesPendentes=null;
          if(pendentes) substituirBotoes(pendentes.novos,pendentes.versao);
        },0);
      });
    });
    novaCrianca($("criancas"),false);
    $("adicionar").addEventListener("click",function () {
      if($("criancas").children.length>=config.LIMITE_FAMILIA) return;
      novaCrianca($("criancas"),false).querySelector("input").focus();
      $("adicionar").disabled=$("criancas").children.length>=config.LIMITE_FAMILIA; agendar();
    });
    function contar() {
      var total=T.lerListaTurma($("alunos").value,10000).length;
      texto($("contador"),total+" alunos"+(total>config.LIMITE_TURMA?" — limite de "+config.LIMITE_TURMA:""));
    }
    $("alunos").addEventListener("input",contar);
    $("form-kit").addEventListener("input",agendar); $("form-kit").addEventListener("change",agendar);
    function trocarModo(novo) {
      if(ocupado) return;
      modo=novo; revisao++; $("erro-kit").hidden=true; texto($("progresso"),"");
      ["familia","turma"].forEach(function (m) { var ativo=m===modo, aba=$("aba-"+m);
        aba.setAttribute("aria-selected",String(ativo)); aba.tabIndex=ativo?0:-1; $("painel-"+m).hidden=!ativo; });
      var bloqueado=modo==="turma" && nivel!=="turma";
      $("turma-bloqueada").hidden=!bloqueado; $("campos-turma").hidden=bloqueado;
      $("campos-turma").disabled=bloqueado; $("saida-kit").hidden=bloqueado;
      atualizar();
    }
    ["familia","turma"].forEach(function (m) { $("aba-"+m).addEventListener("click",function () { trocarModo(m); }); });
    document.querySelector(".abas").addEventListener("keydown",function (e) {
      if(["ArrowLeft","ArrowRight","Home","End"].indexOf(e.key)<0 || ocupado) return;
      e.preventDefault(); var novo=e.key==="Home"?"familia":e.key==="End"?"turma":modo==="familia"?"turma":"familia";
      trocarModo(novo); $("aba-"+novo).focus();
    });
    function liberar(valor) {
      nivel=valor; A.guardarNivel(nivel); $("bloqueio").hidden=true; $("oficina").hidden=false;
      $("cadeado").hidden=nivel==="turma"; $("codigo").value=""; $("outro-codigo").value=""; trocarModo("familia");
    }
    function conferirFormulario(form,input,erro) {
      form.addEventListener("submit",function (e) {
        e.preventDefault(); if(ocupado) return;
        var liberado=A.conferirCodigo(input.value); erro.hidden=!!liberado;
        if(liberado) { liberar(liberado); $("aba-familia").focus(); } else input.focus();
      });
    }
    conferirFormulario($("form-acesso"),$("codigo"),$("erro-acesso"));
    conferirFormulario($("form-trocar"),$("outro-codigo"),$("erro-trocar"));
    function lerFragmento() {
      var codigo=A.codigoDoFragmento(location.hash);
      if(codigo) {
        var valor=A.conferirCodigo(codigo);
        if(valor) { liberar(valor); try { history.replaceState(null,"",location.pathname+location.search); } catch (_) { /* file:// pode restringir history. */ } }
        else $("erro-acesso").hidden=false;
      }
    }
    var salvo=A.lerNivel(); if(salvo) liberar(salvo);
    lerFragmento(); window.addEventListener("hashchange",lerFragmento);
    $("form-kit").addEventListener("submit",async function (e) {
      e.preventDefault(); if(ocupado || !nivel) return;
      $("erro-kit").hidden=true; texto($("progresso"),"");
      try {
        var atual=dadosAtuais(true), paginas=planejarPaginas(modo,atual.pessoas,atual.turma,atual.incluir);
        if(!paginas.length) throw new Error("Selecione pelo menos um item: Carta, Certificado ou Etiquetas.");
        if(!window.jspdf || !window.jspdf.jsPDF) throw new Error("Não foi possível carregar o gerador de PDF. Confira o arquivo local do jsPDF.");
        revisao++; clearTimeout(temporizador); travar(true);
        var canvas=document.createElement("canvas"), pdf;
        for(var i=0;i<paginas.length;i++) {
          texto($("progresso"),"Montando página "+(i+1)+" de "+paginas.length+"..."); await quadro();
          await desenhar(canvas,paginas[i],false);
          var paisagem=paginas[i].tipo==="certificado", orientacao=paisagem?"landscape":"portrait";
          if(!pdf) pdf=new window.jspdf.jsPDF({orientation:orientacao,unit:"mm",format:"a4",compress:true});
          else pdf.addPage("a4",orientacao);
          pdf.addImage(canvas.toDataURL("image/jpeg",0.86),"JPEG",0,0,paisagem?297:210,paisagem?210:297,undefined,"FAST");
          await quadro();
        }
        baixar(pdf.output("blob"),nomeArquivo(modo,atual.pessoas,atual.turma));
        texto($("progresso"),"Pronto! Confira o arquivo na pasta de downloads.");
      } catch(erro) { mostrarErro(erro); texto($("progresso"),""); }
      finally { retomarPrevia(); }
    });
  }
  return { iniciar:iniciar, slug:slug, planejarPaginas:planejarPaginas, nomeArquivo:nomeArquivo };
});
