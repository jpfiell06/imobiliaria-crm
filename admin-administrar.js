// admin-administrar.js - Administrar tudo: lista, novo imóvel e editar (as fotos ficam em admin-fotos.js)
(function () {
  "use strict";

  var CSS =
    ".adm-topo{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:16px}" +
    ".adm-resumo{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px}" +
    ".adm-caixa{background:#F1F4F8;border-radius:10px;padding:10px 14px;color:#14263D;font-size:14px}" +
    ".adm-caixa strong{display:block;font-size:20px}" +
    ".adm-filtro{padding:10px;border:1px solid #c9d2de;border-radius:8px;font-size:15px;max-width:100%}" +
    ".adm-grupo{margin-bottom:22px}" +
    ".adm-grupo h3{margin:0 0 8px;color:#14263D;border-bottom:2px solid #D4A84B;padding-bottom:6px;font-size:17px}" +
    ".adm-grupo small{color:#5b6b7f;font-weight:normal}" +
    ".adm-item{background:#fff;border:1px solid #dfe5ee;border-radius:10px;padding:12px;margin-bottom:8px}" +
    ".adm-item b{color:#14263D}" +
    ".adm-linha{font-size:14px;color:#44546a;margin-top:4px}" +
    ".adm-acoes{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px}" +
    ".adm-selo{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;margin-right:6px;background:#F1F4F8;color:#14263D}" +
    ".adm-selo.ok{background:#e3f4e8;color:#1d6b35}" +
    ".adm-selo.alerta{background:#fff1d6;color:#8a5a00}" +
    ".adm-selo.ruim{background:#fde5e5;color:#9b1c1c}" +
    ".adm-vazio{color:#5b6b7f;padding:12px 0}" +
    ".adm-aviso{background:#e3f4e8;color:#1d6b35;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:14px}" +
    ".adm-erro{background:#fde5e5;color:#9b1c1c;border-radius:8px;padding:10px 12px;margin-top:12px;font-size:14px}" +
    ".adm-form{max-width:560px}" +
    ".adm-form h3{margin:0 0 14px;color:#14263D}" +
    ".adm-campo{margin-bottom:14px}" +
    ".adm-campo label{display:block;font-size:14px;font-weight:600;color:#14263D;margin-bottom:5px}" +
    ".adm-campo input,.adm-campo select,.adm-campo textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #c9d2de;border-radius:8px;font-size:16px;font-family:inherit;background:#fff}" +
    ".adm-campo textarea{min-height:110px;resize:vertical}" +
    ".adm-campo input:disabled,.adm-campo select:disabled{background:#F1F4F8;color:#5b6b7f}" +
    ".adm-ajuda{font-size:12px;color:#5b6b7f;margin-top:4px}" +
    ".adm-botoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}";

  var alvo = null;
  var dados = { imobiliarias: [], imoveis: [], fotosPorImovel: {} };
  var filtroImobiliaria = "todas";
  var carregando = false;
  var salvando = false;
  var avisoLista = "";
  var scriptFotos = null;

  function db() {
    return window.clienteSupabase;
  }

  function injetarEstilos() {
    if (document.getElementById("adm-estilos")) return;
    var estilo = document.createElement("style");
    estilo.id = "adm-estilos";
    estilo.textContent = CSS;
    document.head.appendChild(estilo);
  }

  function criar(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  }

  function dinheiro(valor) {
    var n = Number(valor);
    if (isNaN(n)) return "-";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function rotuloStatus(status) {
    if (status === "disponivel") return "Disponível";
    if (status === "vendido") return "Vendido";
    if (status === "oculto") return "Oculto";
    return status || "-";
  }

  function rotuloNegocio(tipo) {
    return tipo === "aluguel" ? "Aluguel" : "Venda";
  }

  function selo(texto, tipo) {
    return criar("span", "adm-selo" + (tipo ? " " + tipo : ""), texto);
  }

  function caixa(numero, legenda) {
    var c = criar("div", "adm-caixa");
    c.appendChild(criar("strong", null, String(numero)));
    c.appendChild(document.createTextNode(legenda));
    return c;
  }

  function botao(texto, classe, aoClicar) {
    var b = criar("button", classe, texto);
    b.type = "button";
    b.addEventListener("click", aoClicar);
    return b;
  }

  function estaNaVitrine(imovel) {
    return imovel.status === "disponivel" && imovel.fotos_autorizadas === true;
  }

  function selosDoImovel(imovel, qtdFotos) {
    var linha = criar("div", "adm-linha");
    linha.appendChild(
      selo(rotuloStatus(imovel.status), imovel.status === "disponivel" ? "ok" : "alerta")
    );
    linha.appendChild(selo(qtdFotos + " de 3 fotos", qtdFotos > 0 ? "" : "alerta"));
    linha.appendChild(
      selo(
        imovel.fotos_autorizadas ? "Fotos liberadas" : "Fotos não liberadas",
        imovel.fotos_autorizadas ? "ok" : "ruim"
      )
    );
    var visivel = estaNaVitrine(imovel);
    linha.appendChild(selo(visivel ? "Na vitrine" : "Fora da vitrine", visivel ? "ok" : "ruim"));
    return linha;
  }

  // Ferramentas que o arquivo admin-fotos.js usa
  var api = {
    alvo: function () {
      return alvo;
    },
    db: db,
    criar: criar,
    botao: botao,
    selosDoImovel: selosDoImovel,
    rotuloStatus: rotuloStatus,
    estaNaVitrine: estaNaVitrine,
    voltar: function () {
      carregar();
    }
  };

  function carregarFotos(ok, falhou) {
    if (window.admFotos) return ok();
    if (!scriptFotos) {
      scriptFotos = document.createElement("script");
      scriptFotos.src = "admin-fotos.js?v=1";
      document.head.appendChild(scriptFotos);
    }
    scriptFotos.addEventListener("load", function () {
      if (window.admFotos) ok();
      else falhou();
    });
    scriptFotos.addEventListener("error", function () {
      scriptFotos = null;
      falhou();
    });
  }

  function abrirFotos(imovel) {
    alvo.textContent = "Abrindo fotos...";
    carregarFotos(
      function () {
        window.admFotos.abrir(imovel, api);
      },
      function () {
        alvo.textContent = "Não foi possível abrir as fotos. O arquivo admin-fotos.js já foi salvo no GitHub? ";
        alvo.appendChild(botao("Voltar à lista", "botao botao-secundario", carregar));
      }
    );
  }

  function cartaoImovel(imovel) {
    var item = criar("div", "adm-item");
    item.appendChild(criar("b", null, imovel.titulo || "(sem título)"));

    var linha1 = criar("div", "adm-linha");
    linha1.textContent =
      rotuloNegocio(imovel.tipo_negocio) + " · " + dinheiro(imovel.preco) +
      " · " + [imovel.bairro, imovel.cidade].filter(Boolean).join(", ");
    item.appendChild(linha1);

    item.appendChild(selosDoImovel(imovel, dados.fotosPorImovel[imovel.id] || 0));

    var acoes = criar("div", "adm-acoes");
    acoes.appendChild(
      botao("Editar", "botao botao-secundario", function () {
        abrirFormulario(imovel);
      })
    );
    acoes.appendChild(
      botao("Fotos", "botao botao-secundario", function () {
        abrirFotos(imovel);
      })
    );
    item.appendChild(acoes);
    return item;
  }

  function desenhar() {
    alvo.textContent = "";
    var imobs = dados.imobiliarias;
    var imoveis = dados.imoveis;

    if (avisoLista) {
      alvo.appendChild(criar("div", "adm-aviso", avisoLista));
      avisoLista = "";
    }

    var topo = criar("div", "adm-topo");
    var select = criar("select", "adm-filtro");
    var todas = criar("option", null, "Todas as imobiliárias");
    todas.value = "todas";
    select.appendChild(todas);
    imobs.forEach(function (im) {
      var op = criar("option", null, im.nome);
      op.value = im.id;
      select.appendChild(op);
    });
    select.value = filtroImobiliaria;
    select.addEventListener("change", function () {
      filtroImobiliaria = select.value;
      desenhar();
    });
    topo.appendChild(select);

    var lado = criar("div", "adm-botoes");
    lado.appendChild(
      botao("Novo imóvel", "botao botao-principal", function () {
        abrirFormulario(null);
      })
    );
    lado.appendChild(botao("Atualizar lista", "botao botao-secundario", carregar));
    topo.appendChild(lado);
    alvo.appendChild(topo);

    var resumo = criar("div", "adm-resumo");
    resumo.appendChild(caixa(imobs.length, " imobiliárias"));
    resumo.appendChild(caixa(imoveis.length, " imóveis"));
    resumo.appendChild(caixa(imoveis.filter(estaNaVitrine).length, " na vitrine"));
    alvo.appendChild(resumo);

    var lista = imobs.filter(function (im) {
      return filtroImobiliaria === "todas" || im.id === filtroImobiliaria;
    });

    if (!lista.length) {
      alvo.appendChild(criar("p", "adm-vazio", "Nenhuma imobiliária cadastrada."));
      return;
    }

    lista.forEach(function (im) {
      var grupo = criar("div", "adm-grupo");
      var tit
