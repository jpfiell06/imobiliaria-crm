// admin-administrar.js - seção "Administrar tudo", parte 1 (só listar)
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
    ".adm-selo{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;margin-right:6px;background:#F1F4F8;color:#14263D}" +
    ".adm-selo.ok{background:#e3f4e8;color:#1d6b35}" +
    ".adm-selo.alerta{background:#fff1d6;color:#8a5a00}" +
    ".adm-selo.ruim{background:#fde5e5;color:#9b1c1c}" +
    ".adm-vazio{color:#5b6b7f;padding:12px 0}";

  var alvo = null;
  var dados = { imobiliarias: [], imoveis: [], fotosPorImovel: {} };
  var filtroImobiliaria = "todas";
  var carregando = false;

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

  function cartaoImovel(imovel) {
    var item = criar("div", "adm-item");
    item.appendChild(criar("b", null, imovel.titulo || "(sem título)"));

    var linha1 = criar("div", "adm-linha");
    linha1.textContent =
      rotuloNegocio(imovel.tipo_negocio) + " · " + dinheiro(imovel.preco) +
      " · " + [imovel.bairro, imovel.cidade].filter(Boolean).join(", ");
    item.appendChild(linha1);

    var qtdFotos = dados.fotosPorImovel[imovel.id] || 0;
    var linha2 = criar("div", "adm-linha");
    linha2.appendChild(
      selo(rotuloStatus(imovel.status), imovel.status === "disponivel" ? "ok" : "alerta")
    );
    linha2.appendChild(selo(qtdFotos + " de 3 fotos", qtdFotos > 0 ? "" : "alerta"));
    linha2.appendChild(
      selo(
        imovel.fotos_autorizadas ? "Fotos liberadas" : "Fotos não liberadas",
        imovel.fotos_autorizadas ? "ok" : "ruim"
      )
    );
    var naVitrine = imovel.status === "disponivel" && imovel.fotos_autorizadas;
    linha2.appendChild(selo(naVitrine ? "Na vitrine" : "Fora da vitrine", naVitrine ? "ok" : "ruim"));
    item.appendChild(linha2);
    return item;
  }

  function desenhar() {
    alvo.textContent = "";

    var imobs = dados.imobiliarias;
    var imoveis = dados.imoveis;

    var visiveis = imoveis.filter(function (i) {
      return i.status === "disponivel" && i.fotos_autorizadas;
    }).length;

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

    var atualizar = criar("button", "botao botao-secundario", "Atualizar lista");
    atualizar.type = "button";
    atualizar.addEventListener("click", carregar);
    topo.appendChild(atualizar);
    alvo.appendChild(topo);

    var resumo = criar("div", "adm-resumo");
    resumo.appendChild(caixa(imobs.length, " imobiliárias"));
    resumo.appendChild(caixa(imoveis.length, " imóveis"));
    resumo.appendChild(caixa(visiveis, " na vitrine"));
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
      var titulo = criar("h3", null, im.nome + " ");
      titulo.appendChild(
        criar("small", null, "(" + im.slug + (im.ativo ? "" : " · inativa") + ")")
      );
      grupo.appendChild(titulo);

      var dela = imoveis.filter(function (i) {
        return i.imobiliaria_id === im.id;
      });
      if (!dela.length) {
        grupo.appendChild(criar("p", "adm-vazio", "Nenhum imóvel cadastrado."));
      } else {
        dela.forEach(function (i) {
          grupo.appendChild(cartaoImovel(i));
        });
      }
      alvo.appendChild(grupo);
    });
  }

  async function carregar() {
    if (carregando) return;
    carregando = true;
    alvo.textContent = "Carregando...";
    try {
      var cliente = window.clienteSupabase;
      var respostas = await Promise.all([
        cliente.from("imobiliarias").select("id, nome, slug, ativo").order("nome"),
        cliente
          .from("imoveis")
          .select("id, imobiliaria_id, titulo, tipo_negocio, preco, bairro, cidade, status, fotos_autorizadas, criado_em")
          .order("criado_em", { ascending: false }),
        cliente.from("imovel_fotos").select("imovel_id")
      ]);

      for (var k = 0; k < respostas.length; k++) {
        if (respostas[k].error) throw respostas[k].error;
      }

      dados.imobiliarias = respostas[0].data || [];
      dados.imoveis = respostas[1].data || [];
      dados.fotosPorImovel = {};
      (respostas[2].data || []).forEach(function (f) {
        dados.fotosPorImovel[f.imovel_id] = (dados.fotosPorImovel[f.imovel_id] || 0) + 1;
      });

      desenhar();
    } catch (erro) {
      console.error(erro);
      alvo.textContent = "Não foi possível carregar a lista. Tente atualizar a página.";
    } finally {
      carregando = false;
    }
  }

  document.addEventListener("secao-aberta", function (evento) {
    if (evento.detail !== "administrar") return;
    alvo = document.getElementById("conteudo-administrar");
    if (!alvo) return;
    injetarEstilos();
    carregar();
  });
})();
