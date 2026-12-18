(function () {
  "use strict";
  var adm = window.adm;
  if (!adm) return;

  function juntar(pai, filho) {
    if (Array.isArray(filho)) {
      filho.forEach(function (f) { pai.appendChild(f); });
    } else if (filho) {
      pai.appendChild(filho);
    }
  }

  adm.carregar = async function () {
    adm.alvo.replaceChildren(adm.criar("p", "adm-vazio", "Carregando..."));
    try {
      var db = adm.db();
      var r = await Promise.all([
        db.from("imobiliarias").select("id, nome, slug, ativo").order("nome"),
        db.from("imoveis").select("id, imobiliaria_id, titulo, tipo_negocio, preco, bairro, cidade, descricao, status, fotos_autorizadas, criado_em").order("criado_em", { ascending: false }),
        db.from("imovel_fotos").select("imovel_id")
      ]);
      for (var i = 0; i < r.length; i++) {
        if (r[i].error) throw r[i].error;
      }
      var contagem = {};
      (r[2].data || []).forEach(function (f) {
        contagem[f.imovel_id] = (contagem[f.imovel_id] || 0) + 1;
      });
      adm.dados = {
        imobiliarias: r[0].data || [],
        imoveis: r[1].data || [],
        fotosPorImovel: contagem
      };
      adm.desenhar();
    } catch (e) {
      var erro = adm.criar("div", "adm-erro", "Erro ao carregar: " + (e.message || e));
      adm.alvo.replaceChildren(erro);
      adm.alvo.appendChild(adm.botao("Tentar de novo", "", adm.carregar));
    }
  };

  function caixa(numero, texto) {
    var c = adm.criar("div", "adm-caixa", "");
    c.appendChild(adm.criar("strong", "", String(numero)));
    c.appendChild(document.createTextNode(texto));
    return c;
  }

  function cartao(im) {
    var qtd = adm.dados.fotosPorImovel[im.id] || 0;
    var c = adm.criar("div", "adm-item", "");
    c.appendChild(adm.criar("h4", "", im.titulo));
    var info = [adm.rotuloNegocio(im.tipo_negocio), adm.dinheiro(im.preco)];
    var local = [im.bairro, im.cidade].filter(Boolean).join(", ");
    if (local) info.push(local);
    c.appendChild(adm.criar("div", "adm-linha", info.join(" · ")));
    var selos = adm.criar("div", "adm-linha", "");
    juntar(selos, adm.selosDoImovel(im, qtd));
    c.appendChild(selos);
    var acoes = adm.criar("div", "adm-acoes", "");
    acoes.appendChild(adm.botao("Editar", "secundario", function () {
      adm.chamar("abrirFormulario", im);
    }));
    acoes.appendChild(adm.botao("Fotos", "secundario", function () {
      adm.chamar("abrirFotos", im);
    }));
    c.appendChild(acoes);
    return c;
  }

  adm.desenhar = function () {
    var d = adm.dados;
    var alvo = adm.alvo;
    alvo.replaceChildren();
    if (adm.aviso) {
      alvo.appendChild(adm.criar("div", "adm-aviso", adm.aviso));
      adm.aviso = "";
    }
    var topo = adm.criar("div", "adm-topo", "");
    var sel = document.createElement("select");
    sel.className = "adm-filtro";
    var op0 = new Option("Todas as imobiliárias", "todas");
    sel.appendChild(op0);
    d.imobiliarias.forEach(function (i) {
      sel.appendChild(new Option(i.nome, i.id));
    });
    sel.value = adm.filtro;
    sel.addEventListener("change", function () {
      adm.filtro = sel.value;
      adm.desenhar();
    });
    topo.appendChild(sel);
    topo.appendChild(adm.botao("Novo imóvel", "", function () {
      adm.chamar("abrirFormulario", null);
    }));
    topo.appendChild(adm.botao("Atualizar lista", "secundario", adm.carregar));
    alvo.appendChild(topo);

    var visiveis = d.imobiliarias.filter(function (i) {
      return adm.filtro === "todas" || i.id === adm.filtro;
    });
    var ids = visiveis.map(function (i) { return i.id; });
    var imoveis = d.imoveis.filter(function (m) {
      return ids.indexOf(m.imobiliaria_id) !== -1;
    });
    var resumo = adm.criar("div", "adm-resumo", "");
    resumo.appendChild(caixa(visiveis.length, "imobiliárias"));
    resumo.appendChild(caixa(imoveis.length, "imóveis"));
    resumo.appendChild(caixa(imoveis.filter(adm.estaNaVitrine).length, "na vitrine"));
    alvo.appendChild(resumo);

    visiveis.forEach(function (imob) {
      var grupo = adm.criar("div", "adm-grupo", "");
      grupo.appendChild(adm.criar("h3", "", imob.nome));
      var meus = imoveis.filter(function (m) { return m.imobiliaria_id === imob.id; });
      if (!meus.length) {
        grupo.appendChild(adm.criar("div", "adm-vazio", "Nenhum imóvel cadastrado."));
      }
      meus.forEach(function (m) { grupo.appendChild(cartao(m)); });
      alvo.appendChild(grupo);
    });
  };
})();
