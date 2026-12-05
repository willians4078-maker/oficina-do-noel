(function (root) {
  "use strict";
  var COR = { papel: "#FBF3E4", vermelho: "#B3262E", verde: "#1F5C45", ouro: "#D9A441", tinta: "#3B2A20", neve: "#CFE3EE" };
  var imagens = {}, preparo;
  function comPrazo(p) {
    return new Promise(function (resolve) {
      var timer = setTimeout(function () { resolve(null); }, 3000);
      Promise.resolve(p).then(function (v) { clearTimeout(timer); resolve(v); }, function () { clearTimeout(timer); resolve(null); });
    });
  }
  function carregarImagem(nome, caminho) {
    return comPrazo(new Promise(function (resolve) {
      var img = new Image();
      img.onload = async function () {
        try {
          if (img.decode) await img.decode();
          // Alguns navegadores restringem exportação de imagens em file://.
          // Só incorpora uma arte se ela mantiver o canvas exportável.
          var prova = document.createElement("canvas"); prova.width = prova.height = 1;
          prova.getContext("2d").drawImage(img, 0, 0, 1, 1); prova.toDataURL();
          resolve(img);
        } catch (_) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = caminho;
    })).then(function (img) { imagens[nome] = img; });
  }
  function preparar(baseAssets) {
    if (!preparo) {
      baseAssets=baseAssets||"assets/";
      var fontes = ['400 34px Nunito','600 34px Nunito','700 34px Nunito','italic 400 26px Nunito',
        '400 32px Fredoka','600 58px Fredoka','700 58px Fredoka','400 60px Caveat','600 80px Caveat','700 80px Caveat'];
      var tarefas = fontes.map(function (fonte) {
        return comPrazo(document.fonts ? document.fonts.load(fonte, "Papai Noel João açúcar") : Promise.resolve());
      });
      tarefas.push(carregarImagem("carta", baseAssets+"fundo-carta.jpg"), carregarImagem("certificado", baseAssets+"fundo-certificado.jpg"));
      ["azevinho","presente","rena","arvore","estrela","selo"].forEach(function (nome) {
        tarefas.push(carregarImagem(nome, baseAssets+"elementos/el_" + nome + ".png"));
      });
      preparo = Promise.all(tarefas);
    }
    return preparo;
  }
  function fonte(ctx, tamanho, familia, peso) { ctx.font = (peso || "400") + " " + tamanho + "px " + familia; }
  function linhas(ctx, texto, largura) {
    var resultado = [], atual = "";
    String(texto || "").split(/\s+/).filter(Boolean).forEach(function (palavra) {
      if (ctx.measureText((atual ? atual + " " : "") + palavra).width <= largura) {
        atual += (atual ? " " : "") + palavra; return;
      }
      if (atual) { resultado.push(atual); atual = ""; }
      for (var letra of palavra) {
        if (atual && ctx.measureText(atual + letra).width > largura) { resultado.push(atual); atual = ""; }
        atual += letra;
      }
    });
    if (atual) resultado.push(atual);
    return resultado;
  }
  function arredondar(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }
  function estrela(ctx, x, y, raio) {
    ctx.save(); ctx.fillStyle = COR.ouro; ctx.beginPath();
    for (var i=0; i<10; i++) { var a = i*Math.PI/5-Math.PI/2, r = i%2 ? raio*0.44 : raio;
      ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function fallback(ctx, w, h) {
    ctx.fillStyle = COR.papel; ctx.fillRect(0,0,w,h);
    var seed = 2026;
    ctx.fillStyle = "rgba(59,42,32,0.035)";
    for (var i=0; i<6500; i++) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; var x=seed%w;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0; ctx.fillRect(x,seed%h,2,2); }
    ctx.strokeStyle=COR.vermelho; ctx.lineWidth=6; arredondar(ctx,45,45,w-90,h-90,30); ctx.stroke();
    ctx.strokeStyle=COR.verde; ctx.lineWidth=2; arredondar(ctx,62,62,w-124,h-124,22); ctx.stroke();
    [[100,110],[w-100,110],[100,h-110],[w-100,h-110],[w/2,110]].forEach(function (p) { estrela(ctx,p[0],p[1],20); });
    ctx.strokeStyle=COR.neve; ctx.lineWidth=3;
    [[105,225],[w-105,225],[105,h-220],[w-105,h-220]].forEach(function (p) {
      ctx.save(); ctx.translate(p[0],p[1]);
      for (var n=0;n<6;n++) { ctx.rotate(Math.PI/3); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,28);
        ctx.moveTo(-7,16); ctx.lineTo(0,22); ctx.lineTo(7,16); ctx.stroke(); } ctx.restore();
    });
  }
  function iniciar(ctx, tipo) {
    var paisagem = tipo === "certificado", w=paisagem?1754:1240, h=paisagem?1240:1754;
    ctx.canvas.width=w; ctx.canvas.height=h; ctx.textBaseline="top"; ctx.fillStyle=COR.tinta;
    var img=imagens[tipo];
    if (img) { var s=Math.max(w/img.width,h/img.height); ctx.drawImage(img,(w-img.width*s)/2,(h-img.height*s)/2,img.width*s,img.height*s); }
    else fallback(ctx,w,h);
    return { w:w,h:h };
  }
  function marca(ctx, opcoes) {
    if (!opcoes || !opcoes.amostra) return;
    ctx.save(); ctx.globalAlpha=0.18; ctx.fillStyle=COR.vermelho; fonte(ctx,43,"Nunito","700");
    ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2); ctx.rotate(-Math.PI/5); ctx.textAlign="center";
    for (var y=-2200;y<2200;y+=230) for(var x=-2200;x<2200;x+=740) ctx.fillText("AMOSTRA · Oficina do Noel",x,y);
    ctx.restore();
  }
  function linhaUnica(ctx, texto, x, y, largura, tamanho, minimo, familia, peso, alinhamento) {
    for (;tamanho>minimo;tamanho--) { fonte(ctx,tamanho,familia,peso); if(ctx.measureText(texto).width<=largura) break; }
    fonte(ctx,tamanho,familia,peso); ctx.textAlign=alinhamento||"left";
    ctx.fillText(texto,x,y,largura); // Condensação horizontal só quando o mínimo ainda não cabe.
    return tamanho;
  }
  function bloco(ctx, texto, x, y, largura, tamanho, entrelinha, alinhamento, familia, peso, maxLinhas, maxAltura) {
    var l;
    do {
      fonte(ctx,tamanho,familia||"Nunito",peso); l=linhas(ctx,texto,largura);
      if ((!maxLinhas || l.length<=maxLinhas) && (!maxAltura || l.length*tamanho*entrelinha<=maxAltura)) break;
      if (tamanho<=12) break;
      tamanho--;
    } while(true);
    ctx.textAlign=alinhamento||"left";
    l.forEach(function (s,i) { ctx.fillText(s,x,y+i*tamanho*entrelinha); });
    return l.length*tamanho*entrelinha;
  }
  function planoCarta(ctx, carta, tamanho, compacto, escala) {
    escala=escala||1;
    var itens=[], y=330, largura=940/escala;
    function adicionar(texto, familia, px, peso, cor, alinhamento, espaco, entrelinha, unica) {
      fonte(ctx,px,familia,peso);
      var l=unica ? [texto] : linhas(ctx,texto,largura);
      itens.push({ texto:l, familia:familia, px:px, peso:peso, cor:cor, alinhamento:alinhamento, y:y, entrelinha:entrelinha||1.25, escala:unica?1:escala });
      y+=l.length*px*(entrelinha||1.25)+(espaco||0);
    }
    adicionar(carta.cabecalho,"Fredoka",compacto?24:26,"400",COR.ouro,"center",compacto?8:16,1.2,true);
    adicionar(carta.saudacao,"Caveat",compacto?40:48,"600",COR.vermelho,"left",compacto?8:16,1.1,true);
    carta.paragrafos.forEach(function (p) { adicionar(p,"Nunito",tamanho,"400",COR.tinta,"left",compacto?4:14,compacto?1.05:1.45); });
    adicionar(carta.despedida,"Nunito",tamanho,"400",COR.tinta,"left",0,compacto?1.15:1.3);
    adicionar(carta.assinatura,"Caveat",compacto?44:55,"600",COR.vermelho,"left",compacto?6:12,1.15,true);
    adicionar(carta.ps,"Nunito",Math.max(22,tamanho-4),"italic 400",COR.tinta,"left",compacto?6:12,compacto?1.2:1.3);
    adicionar(carta.local,"Nunito",20,"400",COR.tinta,"left",0,1.2,true);
    return { itens:itens, fim:y, tamanho:tamanho, compacto:compacto, escala:escala };
  }
  async function desenharCarta(ctx, carta, opcoes) {
    await preparar(); iniciar(ctx,"carta");
    var plano;
    for(var n=42;n>=24;n--) { plano=planoCarta(ctx,carta,n,false); if(plano.fim<=1560) break; }
    if(plano.fim>1560) plano=planoCarta(ctx,carta,24,true);
    // Último recurso para campos de 120 letras muito largas: mantém 24 px
    // na vertical e condensa levemente a escrita, sem perder nenhum trecho.
    for(var escala=0.98;plano.fim>1560 && escala>=0.85;escala-=0.02) plano=planoCarta(ctx,carta,24,true,escala);
    if(plano.fim>1560) throw new Error("O texto ficou longo demais. Encurte os campos opcionais para montar a carta.");
    var deslocamento=(1560-plano.fim)/2;
    plano.itens.forEach(function(item) { item.y+=deslocamento; });
    plano.fim+=deslocamento;
    ctx.save(); ctx.beginPath(); ctx.rect(150,330,940,1230); ctx.clip();
    plano.itens.forEach(function (item) {
      ctx.save(); ctx.scale(item.escala,1);
      fonte(ctx,item.px,item.familia,item.peso); ctx.fillStyle=item.cor; ctx.textAlign=item.alinhamento;
      item.texto.forEach(function (s,i) { ctx.fillText(s,(item.alinhamento==="center"?620:150)/item.escala,item.y+i*item.px*item.entrelinha,940/item.escala); });
      ctx.restore();
    }); ctx.restore(); marca(ctx,opcoes);
    return { tamanhoCorpo:plano.tamanho, inicio:330+deslocamento, fim:plano.fim, compacto:plano.compacto, escalaHorizontal:plano.escala };
  }
  async function desenharCertificado(ctx, cert, opcoes) {
    await preparar(); iniciar(ctx,"certificado");
    ctx.save(); ctx.beginPath(); ctx.rect(200,170,1354,900); ctx.clip();
    ctx.fillStyle=COR.verde;
    // Espaçamento manual para funcionar também em versões antigas do Safari.
    linhaUnica(ctx,cert.topo.toUpperCase().split("").join(" "),877,178,1354,26,22,"Nunito","700","center");
    ctx.fillStyle=COR.vermelho; linhaUnica(ctx,cert.titulo,877,235,1354,64,40,"Fredoka","600","center");
    ctx.fillStyle=COR.ouro; linhaUnica(ctx,cert.subtitulo,877,322,1354,32,24,"Nunito","700","center");
    ctx.fillStyle=COR.tinta; linhaUnica(ctx,cert.abertura,877,385,1354,30,24,"Nunito","400","center");
    ctx.fillStyle=COR.vermelho; linhaUnica(ctx,cert.nome,877,437,1354,112,60,"Caveat","600","center");
    ctx.fillStyle=COR.tinta; bloco(ctx,cert.texto,877,595,1290,34,1.4,"center","Nunito","400",3);
    linhaUnica(ctx,cert.extra,877,755,1354,26,20,"Nunito","600","center");
    linhaUnica(ctx,cert.local,877,817,1354,24,18,"Nunito","400","center");
    cert.assinaturas.slice(0,2).forEach(function (a,i) {
      var x=i?1270:484;
      ctx.fillStyle=COR.vermelho; linhaUnica(ctx,a.assinatura,x,928,550,58,30,"Caveat","400","center");
      ctx.strokeStyle=COR.tinta; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x-260,996); ctx.lineTo(x+260,996); ctx.stroke();
      ctx.fillStyle=COR.tinta; linhaUnica(ctx,a.cargo,x,1015,550,23,18,"Nunito","400","center");
    });
    if(imagens.selo) ctx.drawImage(imagens.selo,777,869,200,200);
    else estrela(ctx,877,962,42);
    ctx.restore(); marca(ctx,opcoes);
  }
  async function desenharEtiquetas(ctx, etiquetas, opcoes) {
    await preparar(); iniciar(ctx,"etiquetas");
    etiquetas.slice(0,8).forEach(function (etiqueta,i) {
      var x=95+(i%2)*540, y=112+Math.floor(i/2)*387, w=510,h=350;
      ctx.save(); ctx.fillStyle=COR.papel; ctx.strokeStyle=COR.vermelho; ctx.lineWidth=2; ctx.setLineDash([10,8]);
      arredondar(ctx,x,y,w,h,22); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      var img=imagens[["azevinho","presente","estrela","arvore","rena"][i%5]];
      if(img) { var s=Math.min(90/img.width,90/img.height); ctx.drawImage(img,x+(w-img.width*s)/2,y+25,img.width*s,img.height*s); }
      else estrela(ctx,x+w/2,y+65,29);
      ctx.fillStyle=COR.vermelho;
      fonte(ctx,46,"Caveat","600"); var l=linhas(ctx,etiqueta.linha1,w-48), tam=46;
      while(l.length>2 && tam>28) { tam--; fonte(ctx,tam,"Caveat","600"); l=linhas(ctx,etiqueta.linha1,w-48); }
      ctx.textAlign="center";
      l.forEach(function(s,j) { ctx.fillText(s,x+w/2,y+133+j*tam*1.15,w-48); });
      ctx.fillStyle=COR.tinta; bloco(ctx,etiqueta.linha2,x+w/2,y+255,w-48,25,1.25,"center","Nunito","400",null,75);
      ctx.restore();
    }); marca(ctx,opcoes);
  }
  root.OficinaRender = { preparar:preparar, desenharCarta:desenharCarta, desenharCertificado:desenharCertificado,
    desenharEtiquetas:desenharEtiquetas };
})(typeof self !== "undefined" ? self : this);
