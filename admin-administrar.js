// admin-administrar.js - seção "Administrar tudo", parte 2 (listar + cadastrar + editar imóvel)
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
    ".adm-acoes{margin-top:10px}" +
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

    var acoes = criar("div", "adm-acoes");
    acoes.appendChild(
      botao("Editar", "botao botao-secundario", function () {
        abrirFormulario(imovel);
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

  function campo(rotulo, elemento, ajuda) {
    var div = criar("div", "adm-campo");
    var label = criar("label", null, rotulo);
    var id = "adm-" + Math.random().toString(36).slice(2, 8);
    elemento.id = id;
    label.setAttribute("for", id);
    div.appendChild(label);
    div.appendChild(elemento);
    if (ajuda) div.appendChild(criar("div", "adm-ajuda", ajuda));
    return div;
  }

  function opcoes(select, lista, valorAtual) {
    lista.forEach(function (par) {
      var op = criar("option", null, par[1]);
      op.value = par[0];
      select.appendChild(op);
    });
    if (valorAtual) select.value = valorAtual;
  }

  function abrirFormulario(imovel) {
    var editando = !!imovel;
    alvo.textContent = "";

    if (!dados.imobiliarias.length) {
      alvo.appendChild(criar("p", "adm-vazio", "Cadastre uma imobiliária antes de criar imóveis."));
      alvo.appendChild(botao("Voltar à lista", "botao botao-secundario", desenhar));
      return;
    }

    var form = criar("div", "adm-form");
    form.appendChild(criar("h3", null, editando ? "Editar imóvel" : "Novo imóvel"));

    var selImob = criar("select");
    opcoes(
      selImob,
      dados.imobiliarias.map(function (im) {
        return [im.id, im.nome];
      }),
      editando
        ? imovel.imobiliaria_id
        : filtroImobiliaria !== "todas"
        ? filtroImobiliaria
        : dados.imobiliarias[0].id
    );
    if (editando) selImob.disabled = true;
    form.appendChild(
      campo("Imobiliária", selImob, editando ? "A imobiliária não pode ser trocada depois de criado." : "")
    );

    var inTitulo = criar("input");
    inTitulo.type = "text";
    inTitulo.maxLength = 120;
    inTitulo.value = editando ? imovel.titulo || "" : "";
    form.appendChild(campo("Título", inTitulo));

    var selNegocio = criar("select");
    opcoes(selNegocio, [["venda", "Venda"], ["aluguel", "Aluguel"]], editando ? imovel.tipo_negocio : "venda");
    form.appendChild(campo("Tipo de negócio", selNegocio));

    var inPreco = criar("input");
    inPreco.type = "number";
    inPreco.min = "0";
    inPreco.step = "0.01";
    inPreco.inputMode = "decimal";
    inPreco.value = editando && imovel.preco !== null ? imovel.preco : "";
    form.appendChild(campo("Preço (R$)", inPreco, "Só números. Exemplo: 850000"));

    var inBairro = criar("input");
    inBairro.type = "text";
    inBairro.maxLength = 80;
    inBairro.value = editando ? imovel.bairro || "" : "";
    form.appendChild(campo("Bairro", inBairro));

    var inCidade = criar("input");
    inCidade.type = "text";
    inCidade.maxLength = 80;
    inCidade.value = editando ? imovel.cidade || "" : "";
    form.appendChild(campo("Cidade", inCidade));

    var inDescricao = criar("textarea");
    inDescricao.value = editando ? imovel.descricao || "" : "";
    form.appendChild(campo("Descrição", inDescricao));

    var selStatus = criar("select");
    opcoes(
      selStatus,
      [["disponivel", "Disponível"], ["vendido", "Vendido"], ["oculto", "Oculto"]],
      editando ? imovel.status : "disponivel"
    );
    form.appendChild(
      campo(
        "Status",
        selStatus,
        "Para aparecer na vitrine: status Disponível e fotos liberadas (isso vem na próxima parte)."
      )
    );

    var erro = criar("div", "adm-erro");
    erro.hidden = true;

    var botoes = criar("div", "adm-botoes");
    var salvar = botao("Salvar", "botao botao-principal", function () {
      guardar();
    });
    var cancelar = botao("Cancelar", "botao botao-secundario", desenhar);
    botoes.appendChild(salvar);
    botoes.appendChild(cancelar);
    form.appendChild(botoes);
    form.appendChild(erro);
    alvo.appendChild(form);
    inTitulo.focus();

    function mostrarErro(texto) {
      erro.textContent = texto;
      erro.hidden = false;
    }

    async function guardar() {
      if (salvando) return;
      erro.hidden = true;

      var titulo = inTitulo.value.trim();
      var preco = Number(String(inPreco.value).replace(",", "."));

      if (!titulo) return mostrarErro("Escreva o título do imóvel.");
      if (inPreco.value === "" || isNaN(preco) || preco < 0) {
        return mostrarErro("Escreva um preço válido, só com números.");
      }

      var campos = {
        titulo: titulo,
        tipo_negocio: selNegocio.value,
        preco: preco,
        bairro: inBairro.value.trim() || null,
        cidade: inCidade.value.trim() || null,
        descricao: inDescricao.value.trim() || null,
        status: selStatus.value
      };

      salvando = true;
      salvar.disabled = true;
      salvar.textContent = "Salvando...";
      try {
        var resposta;
        if (editando) {
          resposta = await window.clienteSupabase
            .from("imoveis")
            .update(campos)
            .eq("id", imovel.id)
            .select("id");
        } else {
          campos.imobiliaria_id = selImob.value;
          resposta = await window.clienteSupabase
            .from("imoveis")
            .insert(campos)
            .select("id");
        }
        if (resposta.error) throw resposta.error;
        if (!resposta.data || !resposta.data.length) {
          throw new Error("Nada foi salvo. Confira se você está logado como administrador.");
        }
        avisoLista = editando ? "Imóvel atualizado." : "Imóvel cadastrado.";
        salvando = false;
        await carregar();
      } catch (e) {
        console.error(e);
        salvando = false;
        salvar.disabled = false;
        salvar.textContent = "Salvar";
        mostrarErro("Não foi possível salvar: " + (e.message || "erro desconhecido"));
      }
    }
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
          .select("id, imobiliaria_id, titulo, tipo_negocio, preco, bairro, cidade, descricao, status, fotos_autorizadas, criado_em")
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
