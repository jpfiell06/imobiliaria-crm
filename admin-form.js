(function () {
  "use strict";
  var adm = window.adm;
  if (!adm) return;

  function campo(rotulo, el, ajuda) {
    var c = adm.criar("div", "adm-campo", "");
    c.appendChild(adm.criar("label", "", rotulo));
    c.appendChild(el);
    if (ajuda) c.appendChild(adm.criar("div", "adm-ajuda", ajuda));
    return c;
  }

  function entrada(valor) {
    var el = document.createElement("input");
    el.type = "text";
    el.value = valor == null ? "" : valor;
    return el;
  }

  function lista(opcoes, valor) {
    var el = document.createElement("select");
    opcoes.forEach(function (o) { el.appendChild(new Option(o[1], o[0])); });
    el.value = valor;
    return el;
  }

  adm.abrirFormulario = function (im) {
    var editar = !!im;
    var imobs = adm.dados.imobiliarias;
    adm.alvo.replaceChildren();
    if (!imobs.length) {
      adm.alvo.appendChild(adm.criar("div", "adm-erro", "Nenhuma imobiliária cadastrada."));
      adm.alvo.appendChild(adm.botao("Voltar", "secundario", adm.desenhar));
      return;
    }
    adm.alvo.appendChild(adm.criar("h3", "", editar ? "Editar imóvel" : "Novo imóvel"));
    var msg = adm.criar("div", "", "");
    var form = adm.criar("div", "adm-form", "");

    var selImob = document.createElement("select");
    imobs.forEach(function (i) { selImob.appendChild(new Option(i.nome, i.id)); });
    var inicial = editar ? im.imobiliaria_id : (adm.filtro !== "todas" ? adm.filtro : imobs[0].id);
    selImob.value = inicial;
    selImob.disabled = editar;

    var fTitulo = entrada(editar ? im.titulo : "");
    var fNegocio = lista([["venda", "Venda"], ["aluguel", "Aluguel"]], editar ? im.tipo_negocio : "venda");
    var fPreco = entrada(editar ? String(Math.round(Number(im.preco))) : "");
    fPreco.inputMode = "numeric";
    var fBairro = entrada(editar ? im.bairro : "");
    var fCidade = entrada(editar ? im.cidade : "");
    var fDesc = document.createElement("textarea");
    fDesc.value = editar && im.descricao ? im.descricao : "";
    var fStatus = lista([["disponivel", "Disponível"], ["vendido", "Vendido"], ["oculto", "Oculto"]], editar ? im.status : "disponivel");

    form.appendChild(campo("Imobiliária", selImob, editar ? "Não dá para trocar a imobiliária de um imóvel." : ""));
    form.appendChild(campo("Título", fTitulo));
    form.appendChild(campo("Tipo de negócio", fNegocio));
    form.appendChild(campo("Preço (R$)", fPreco, "Só números, sem pontos nem vírgulas. Ex.: 850000"));
    form.appendChild(campo("Bairro", fBairro));
    form.appendChild(campo("Cidade", fCidade));
    form.appendChild(campo("Descrição", fDesc));
    form.appendChild(campo("Status", fStatus));

    function mostrar(texto) {
      msg.className = "adm-msg ruim";
      msg.textContent = texto;
    }

    var salvar = adm.botao("Salvar", "", async function () {
      var titulo = fTitulo.value.trim();
      var precoTxt = fPreco.value.trim();
      if (!titulo) return mostrar("Escreva o título do imóvel.");
      if (!/^\d+$/.test(precoTxt) || Number(precoTxt) <= 0) {
        return mostrar("Preço inválido. Use só números, ex.: 850000.");
      }
      var dados = {
        titulo: titulo,
        tipo_negocio: fNegocio.value,
        preco: Number(precoTxt),
        bairro: fBairro.value.trim() || null,
        cidade: fCidade.value.trim() || null,
        descricao: fDesc.value.trim() || null,
        status: fStatus.value
      };
      if (!editar) dados.imobiliaria_id = selImob.value;
      salvar.disabled = true;
      msg.textContent = "";
      msg.className = "";
      try {
        var tabela = adm.db().from("imoveis");
        var q = editar ? tabela.update(dados).eq("id", im.id) : tabela.insert(dados);
        var r = await q.select("id");
        if (r.error) throw r.error;
        if (!r.data || !r.data.length) throw new Error("Nada foi gravado. Confira as permissões.");
        adm.aviso = editar ? "Imóvel atualizado." : "Imóvel cadastrado.";
        adm.carregar();
      } catch (e) {
        mostrar("Erro ao salvar: " + (e.message || e));
        salvar.disabled = false;
      }
    });
    var botoes = adm.criar("div", "adm-botoes", "");
    botoes.appendChild(salvar);
    botoes.appendChild(adm.botao("Cancelar", "secundario", adm.desenhar));
    form.appendChild(msg);
    form.appendChild(botoes);
    adm.alvo.appendChild(form);
  };
})();
