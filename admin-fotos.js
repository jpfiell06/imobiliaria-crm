(function () {
  "use strict";
  var adm = window.adm;
  if (!adm) return;

  function acao(nome) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof adm[nome] !== "function") {
      adm.painel.msg = { texto: "Falta o arquivo admin-fotos-acoes.js.", tipo: "ruim" };
      return adm.desenharFotos();
    }
    adm[nome].apply(adm, args);
  }

  adm.abrirFotos = async function (imovel) {
    adm.painel = { imovel: imovel, fotos: [], msg: null, ocupado: false, confirmando: null, confirmou: false };
    adm.alvo.replaceChildren(adm.criar("p", "adm-vazio", "Carregando..."));
    try {
      var r = await adm.db().from("imovel_fotos").select("id, imovel_id, url, posicao").eq("imovel_id", imovel.id).order("posicao");
      if (r.error) throw r.error;
      adm.painel.fotos = r.data || [];
      adm.desenharFotos();
    } catch (e) {
      adm.alvo.replaceChildren(adm.criar("div", "adm-erro", "Erro ao carregar fotos: " + (e.message || e)));
      adm.alvo.appendChild(adm.botao("Voltar", "secundario", adm.carregar));
    }
  };

  function vaga(pos) {
    var p = adm.painel;
    var foto = p.fotos.find(function (f) { return f.posicao === pos; }) || null;
    var s = adm.criar("div", "adm-slot", "");
    s.appendChild(adm.criar("div", "adm-slot-titulo", "Foto " + pos));
    if (foto) {
      var img = document.createElement("img");
      img.className = "adm-miniatura";
      img.alt = "Foto " + pos;
      img.src = foto.url;
      s.appendChild(img);
    } else {
      s.appendChild(adm.criar("div", "adm-sem-foto", "Sem foto"));
    }
    var arquivo = document.createElement("input");
    arquivo.type = "file";
    arquivo.accept = "image/*";
    arquivo.style.display = "none";
    arquivo.addEventListener("change", function () {
      var f = arquivo.files && arquivo.files[0];
      if (f) acao("enviarFoto", pos, f, foto);
    });
    s.appendChild(arquivo);
    var acoes = adm.criar("div", "adm-acoes", "");
    var enviar = adm.botao(foto ? "Trocar foto" : "Enviar foto", "", function () { arquivo.click(); });
    enviar.disabled = p.ocupado;
    acoes.appendChild(enviar);
    if (foto) {
      var pede = p.confirmando === foto.id;
      var remover = adm.botao(pede ? "Toque de novo para remover" : "Remover", "perigo", function () {
        if (p.confirmando === foto.id) {
          p.confirmando = null;
          acao("removerFoto", foto);
        } else {
          p.confirmando = foto.id;
          adm.desenharFotos();
        }
      });
      remover.disabled = p.ocupado;
      acoes.appendChild(remover);
    }
    s.appendChild(acoes);
    return s;
  }

  function blocoVitrine() {
    var p = adm.painel;
    var b = adm.criar("div", "adm-liberar", "");
    b.appendChild(adm.criar("h4", "", "Vitrine pública"));
    if (adm.estaNaVitrine(p.imovel)) {
      b.appendChild(adm.criar("div", "adm-linha", "Este imóvel está visível na vitrine."));
      var ocultar = adm.botao("Ocultar da vitrine", "secundario", function () { acao("alterarLiberacao", false); });
      ocultar.disabled = p.ocupado;
      b.appendChild(ocultar);
      return b;
    }
    if (!p.fotos.length) b.appendChild(adm.criar("div", "adm-ajuda", "Envie pelo menos 1 foto para poder liberar."));
    var rotulo = adm.criar("label", "adm-check", "");
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = p.confirmou;
    rotulo.appendChild(cb);
    rotulo.appendChild(adm.criar("span", "", "Confirmo que a imobiliária autorizou o uso destas fotos na vitrine"));
    b.appendChild(rotulo);
    var liberar = adm.botao("Liberar na vitrine", "", function () { acao("alterarLiberacao", true); });
    function conferir() { liberar.disabled = p.ocupado || !p.fotos.length || !p.confirmou; }
    cb.addEventListener("change", function () { p.confirmou = cb.checked; conferir(); });
    conferir();
    b.appendChild(liberar);
    return b;
  }

  adm.desenharFotos = function () {
    var p = adm.painel;
    var im = p.imovel;
    adm.alvo.replaceChildren();
    adm.alvo.appendChild(adm.botao("← Voltar", "secundario", adm.carregar));
    adm.alvo.appendChild(adm.criar("h3", "", "Fotos: " + im.titulo));
    var selos = adm.criar("div", "adm-linha", "");
    var lista = adm.selosDoImovel(im, p.fotos.length);
    [].concat(lista || []).forEach(function (s) { selos.appendChild(s); });
    adm.alvo.appendChild(selos);
    if (p.ocupado) adm.alvo.appendChild(adm.criar("div", "adm-msg", "Aguarde..."));
    if (p.msg) adm.alvo.appendChild(adm.criar("div", "adm-msg " + p.msg.tipo, p.msg.texto));
    var grade = adm.criar("div", "adm-fotos", "");
    [1, 2, 3].forEach(function (pos) { grade.appendChild(vaga(pos)); });
    adm.alvo.appendChild(grade);
    adm.alvo.appendChild(blocoVitrine());
  };
})();
