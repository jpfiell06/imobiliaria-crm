// Painel do corretor: exige login, mostra só os contatos da imobiliária dele,
// permite mudar a etapa e abrir o WhatsApp.

(function () {
  "use strict";

  const supa = window.clienteSupabase;
  const auth = window.autenticacao;

  // ----- Elementos da página -----
  const elTitulo = document.getElementById("painel-imobiliaria");
  const elUsuario = document.getElementById("painel-usuario");
  const elSair = document.getElementById("botao-sair");
  const elLink = document.getElementById("link-vitrine");
  const elCopiar = document.getElementById("botao-copiar");
  const elFiltroEtapa = document.getElementById("filtro-etapa");
  const elFiltroOrigem = document.getElementById("filtro-origem");
  const elEstado = document.getElementById("painel-mensagem");
  const elLista = document.getElementById("lista-contatos");

  const ETAPAS = {
    novo: "Novo",
    visita_marcada: "Visita marcada",
    negociacao: "Negociação",
    venda: "Venda",
  };

  let contatos = [];

  // ----- Aviso rápido (aparece e some sozinho) -----
  const estilo = document.createElement("style");
  estilo.textContent = `
    .aviso-flutuante { position: fixed; left: 16px; right: 16px; bottom: 16px;
      max-width: 420px; margin: 0 auto; padding: 12px 16px; border-radius: 8px;
      background: #b3261e; color: #fff; font-size: 0.9rem; text-align: center;
      z-index: 50; box-shadow: 0 4px 16px rgba(0,0,0,0.25); }
    .contato-topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .contato-data { font-size: 0.8rem; color: var(--texto-suave); white-space: nowrap; }
  `;
  document.head.appendChild(estilo);

  function avisar(texto) {
    const aviso = document.createElement("div");
    aviso.className = "aviso-flutuante";
    aviso.textContent = texto;
    document.body.appendChild(aviso);
    setTimeout(function () {
      aviso.remove();
    }, 4000);
  }

  // ----- Funções de apoio -----
  function mostrarEstado(texto) {
    elEstado.textContent = texto;
    elEstado.hidden = !texto;
  }

  function escapar(texto) {
    const div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  }

  function semPais(numero) {
    const n = String(numero || "").replace(/\D/g, "");
    return n.length >= 12 && n.startsWith("55") ? n.slice(2) : n;
  }

  function formatarWhatsapp(numero) {
    const n = semPais(numero);
    if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
    if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    return n;
  }

  function linkWhatsapp(numero, nome, imovel) {
    const texto = `Olá, ${nome}! Aqui é da imobiliária. Vi seu interesse em "${imovel}". Posso ajudar?`;
    return "https://wa.me/55" + semPais(numero) + "?text=" + encodeURIComponent(texto);
  }

  function formatarData(iso) {
    return new Date(iso).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  // ----- Resumo e filtros -----
  function atualizarResumo() {
    document.getElementById("resumo-total").textContent = contatos.length;
    Object.keys(ETAPAS).forEach(function (etapa) {
      const el = document.getElementById("resumo-" + etapa);
      if (el) el.textContent = contatos.filter((c) => c.etapa === etapa).length;
    });
  }

  function atualizarOrigens() {
    const selecionada = elFiltroOrigem.value;
    const origens = Array.from(new Set(contatos.map((c) => c.origem))).sort();
    elFiltroOrigem.innerHTML =
      '<option value="">Todas as origens</option>' +
      origens
        .map((o) => `<option value="${escapar(o)}">${escapar(o)}</option>`)
        .join("");
    if (origens.includes(selecionada)) elFiltroOrigem.value = selecionada;
  }

  // ----- Lista de contatos -----
  function desenharLista() {
    const etapa = elFiltroEtapa.value;
    const origem = elFiltroOrigem.value;

    const filtrados = contatos.filter(function (c) {
      if (etapa && c.etapa !== etapa) return false;
      if (origem && c.origem !== origem) return false;
      return true;
    });

    if (contatos.length === 0) {
      elLista.innerHTML = "";
      mostrarEstado("Ainda não há contatos. Divulgue o link da vitrine para receber os primeiros.");
      return;
    }
    if (filtrados.length === 0) {
      elLista.innerHTML = "";
      mostrarEstado("Nenhum contato com esses filtros.");
      return;
    }

    mostrarEstado("");
    elLista.innerHTML = filtrados
      .map(function (c) {
        const imovel = c.imoveis && c.imoveis.titulo ? c.imoveis.titulo : "Imóvel";
        const opcoes = Object.keys(ETAPAS)
          .map(
            (e) =>
              `<option value="${e}"${e === c.etapa ? " selected" : ""}>${ETAPAS[e]}</option>`
          )
          .join("");
        return `
          <article class="contato">
            <div class="contato-topo">
              <h3>${escapar(c.nome)}</h3>
              <span class="contato-data">${escapar(formatarData(c.criado_em))}</span>
            </div>
            <div class="contato-info">${escapar(formatarWhatsapp(c.whatsapp))}</div>
            <div class="contato-info">Imóvel: ${escapar(imovel)}</div>
            <div class="contato-info">Origem: ${escapar(c.origem)}</div>
            <div class="contato-acoes">
              <select data-id="${escapar(c.id)}" aria-label="Etapa do contato">${opcoes}</select>
              <a class="botao botao-principal" href="${escapar(linkWhatsapp(c.whatsapp, c.nome, imovel))}" target="_blank" rel="noopener">WhatsApp</a>
            </div>
          </article>`;
      })
      .join("");
  }

  // ----- Mudar a etapa -----
  elLista.addEventListener("change", async function (evento) {
    const seletor = evento.target.closest("select[data-id]");
    if (!seletor) return;

    const contato = contatos.find((c) => c.id === seletor.dataset.id);
    if (!contato) return;

    const anterior = contato.etapa;
    const nova = seletor.value;
    seletor.disabled = true;

    const { data, error } = await supa
      .from("contatos")
      .update({ etapa: nova })
      .eq("id", contato.id)
      .select("id");

    seletor.disabled = false;

    if (error || !data || data.length === 0) {
      console.error("Erro ao mudar etapa:", error);
      seletor.value = anterior;
      avisar("Não foi possível mudar a etapa. Tente de novo.");
      return;
    }

    contato.etapa = nova;
    atualizarResumo();
  });

  elFiltroEtapa.addEventListener("change", desenharLista);
  elFiltroOrigem.addEventListener("change", desenharLista);

  // ----- Link da vitrine -----
  elCopiar.addEventListener("click", async function () {
    try {
      await navigator.clipboard.writeText(elLink.value);
    } catch (e) {
      elLink.select();
      document.execCommand("copy");
    }
    const textoOriginal = elCopiar.textContent;
    elCopiar.textContent = "Copiado!";
    setTimeout(function () {
      elCopiar.textContent = textoOriginal;
    }, 2000);
  });

  elSair.addEventListener("click", function () {
    auth.sair();
  });

  // ----- Carregar contatos -----
  async function carregarContatos() {
    const resp = await supa
      .from("contatos")
      .select("id, nome, whatsapp, origem, etapa, criado_em, imoveis(titulo)")
      .order("criado_em", { ascending: false });

    if (resp.error) {
      console.error(resp.error);
      mostrarEstado("Não foi possível carregar os contatos agora.");
      return;
    }

    contatos = resp.data || [];
    atualizarResumo();
    atualizarOrigens();
    desenharLista();
  }

  // ----- Início -----
  async function iniciar() {
    if (!supa || !auth) {
      mostrarEstado("Erro ao conectar. Recarregue a página.");
      return;
    }

    const sessao = await auth.exigirLogin();
    if (!sessao) return;

    const respPerfil = await supa
      .from("perfis")
      .select("nome, imobiliaria_id, imobiliarias(nome, slug)")
      .eq("id", sessao.user.id)
      .maybeSingle();

    if (respPerfil.error) {
      console.error(respPerfil.error);
      mostrarEstado("Não foi possível carregar o painel agora.");
      return;
    }

    if (!respPerfil.data) {
      elUsuario.textContent = sessao.user.email;
      mostrarEstado("Esta conta não está ligada a uma imobiliária. Entre com a conta de um corretor.");
      return;
    }

    const perfil = respPerfil.data;
    const imob = Array.isArray(perfil.imobiliarias) ? perfil.imobiliarias[0] : perfil.imobiliarias;

    elTitulo.textContent = imob ? imob.nome : "Painel";
    elUsuario.textContent = perfil.nome;
    document.title = (imob ? imob.nome : "Painel") + " | Painel";

    if (imob) {
      const base = new URL("vitrine.html", window.location.href).href;
      elLink.value = base + "?i=" + imob.slug;
    }

    await carregarContatos();

    // Atualiza a lista quando o corretor volta para esta aba
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) carregarContatos();
    });
  }

  iniciar();
})();
