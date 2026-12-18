// admin-administrar.js - base de "Administrar tudo": ferramentas comuns + carregador dos outros arquivos
(function () {
  "use strict";

  var ARQUIVOS = [
    "admin-estilo.js",
    "admin-lista.js",
    "admin-form.js",
    "admin-fotos.js",
    "admin-fotos-acoes.js"
  ];
  var VERSAO = "1";

  var adm = (window.adm = {
    alvo: null,
    dados: { imobiliarias: [], imoveis: [], fotosPorImovel: {} },
    filtro: "todas",
    aviso: "",
    faltando: []
  });

  adm.db = function () {
    return window.clienteSupabase;
  };

  adm.criar = function (tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  };

  adm.botao = function (texto, classe, aoClicar) {
    var b = adm.criar("button", classe, texto);
    b.type = "button";
    b.addEventListener("click", aoClicar);
    return b;
  };

  adm.dinheiro = function (valor) {
    var n = Number(valor);
    if (isNaN(n)) return "-";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  adm.rotuloStatus = function (status) {
    var nomes = { disponivel: "Disponível", vendido: "Vendido", oculto: "Oculto" };
    return nomes[status] || status || "-";
  };

  adm.rotuloNegocio = function (tipo) {
    return tipo === "aluguel" ? "Aluguel" : "Venda";
  };

  adm.estaNaVitrine = function (imovel) {
    return imovel.status === "disponivel" && imovel.fotos_autorizadas === true;
  };

  adm.selo = function (texto, tipo) {
    return adm.criar("span", "adm-selo" + (tipo ? " " + tipo : ""), texto);
  };

  adm.selosDoImovel = function (imovel, qtdFotos) {
    var linha = adm.criar("div", "adm-linha");
    var liberadas = imovel.fotos_autorizadas;
    var visivel = adm.estaNaVitrine(imovel);
    linha.appendChild(adm.selo(adm.rotuloStatus(imovel.status), imovel.status === "disponivel" ? "ok" : "alerta"));
    linha.appendChild(adm.selo(qtdFotos + " de 3 fotos", qtdFotos > 0 ? "" : "alerta"));
    linha.appendChild(adm.selo(liberadas ? "Fotos liberadas" : "Fotos não liberadas", liberadas ? "ok" : "ruim"));
    linha.appendChild(adm.selo(visivel ? "Na vitrine" : "Fora da vitrine", visivel ? "ok" : "ruim"));
    return linha;
  };

  // Chama uma função de outro arquivo; avisa se o arquivo ainda não foi salvo
  adm.chamar = function (nome, argumento) {
    if (typeof adm[nome] === "function") return adm[nome](argumento);
    adm.alvo.textContent =
      "Esta parte ainda não está disponível. Arquivos que faltam: " + (adm.faltando.join(", ") || "nenhum") + ".";
  };

  function carregarArquivo(nome) {
    return new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = nome + "?v=" + VERSAO;
      s.onload = function () { ok(true); };
      s.onerror = function () { ok(false); };
      document.head.appendChild(s);
    });
  }

  var pronto = null;
  function carregarTudo() {
    if (!pronto) {
      pronto = (async function () {
        for (var i = 0; i < ARQUIVOS.length; i++) {
          var deu = await carregarArquivo(ARQUIVOS[i]);
          if (!deu) adm.faltando.push(ARQUIVOS[i]);
        }
      })();
    }
    return pronto;
  }

  document.addEventListener("secao-aberta", async function (evento) {
    if (evento.detail !== "administrar") return;
    adm.alvo = document.getElementById("conteudo-administrar");
    if (!adm.alvo) return;
    adm.alvo.textContent = "Carregando...";
    await carregarTudo();
    adm.chamar("carregar");
  });
})();
