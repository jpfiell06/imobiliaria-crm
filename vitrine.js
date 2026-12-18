// Vitrine pública: carrega os imóveis, mostra o carrossel (até 3 fotos),
// filtra e salva o "Tenho interesse".
// Link de exemplo: vitrine.html?i=nome-da-imobiliaria&origem=instagram
// Sem "?i=", abre a imobiliária padrão (por enquanto, só a JS).

(function () {
  "use strict";

  const supa = window.clienteSupabase;
  const SLUG_PADRAO = "imobiliaria-js";

  // ----- Elementos da página -----
  const elTitulo = document.getElementById("nome-imobiliaria");
  const elLista = document.getElementById("lista-imoveis");
  const elEstado = document.getElementById("mensagem-estado");
  const elBusca = document.getElementById("filtro-busca");
  const elTipo = document.getElementById("filtro-tipo");
  const elModal = document.getElementById("modal-interesse");
  const elForm = document.getElementById("form-interesse");
  const elModalTitulo = document.getElementById("modal-imovel-titulo");
  const elImovelId = document.getElementById("interesse-imovel-id");
  const elNome = document.getElementById("interesse-nome");
  const elWhats = document.getElementById("interesse-whatsapp");
  const elConsent = document.getElementById("interesse-consentimento");
  const elMsg = document.getElementById("interesse-mensagem");
  const elCancelar = document.getElementById("interesse-cancelar");

  // ----- Dados do link -----
  const params = new URLSearchParams(window.location.search);
  const slug = (params.get("i") || SLUG_PADRAO).trim().toLowerCase();
  const origem =
    (params.get("origem") || "direto")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 50) || "direto";

  let imobiliaria = null;
  let imoveis = [];

  // ----- Estilo do carrossel (injetado aqui para manter 1 arquivo por vez) -----
  const estilo = document.createElement("style");
  estilo.textContent = `
    .carrossel { position: relative; background: var(--cinza); touch-action: pan-y; }
    .carrossel .cartao-foto { display: none; }
    .carrossel .cartao-foto.ativo { display: block; }
    .sem-foto { height: 200px; display: flex; align-items: center; justify-content: center;
      color: var(--texto-suave); background: var(--cinza); font-size: 0.9rem; }
    .carrossel-btn { position: absolute; top: 50%; transform: translateY(-50%);
      width: 36px; height: 36px; border: none; border-radius: 50%;
      background: rgba(20, 38, 61, 0.7); color: #fff; font-size: 1.3rem;
      line-height: 1; cursor: pointer; }
    .carrossel-btn.anterior { left: 8px; }
    .carrossel-btn.proximo { right: 8px; }
    .carrossel-pontos { position: absolute; bottom: 8px; left: 0; right: 0;
      display: flex; justify-content: center; gap: 6px; pointer-events: none; }
    .ponto { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.7); }
    .ponto.ativo { background: var(--dourado); }
    .cartao-dono { font-size: 0.8rem; color: var(--texto-suave); margin-top: 2px; }
    .cartao-dono strong { color: var(--azul); }
  `;
  document.head.appendChild(estilo);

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

  function normalizar(texto) {
    return String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatarPreco(imovel) {
    const valor = Number(imovel.preco).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    return imovel.tipo_negocio === "aluguel" ? valor + "/mês" : valor;
  }

  function urlSegura(url) {
    return typeof url === "string" && url.startsWith("https://");
  }

  // ----- Carrossel -----
  function montarCarrossel(imovel) {
    const fotos = (imovel.imovel_fotos || [])
      .filter((f) => urlSegura(f.url))
      .sort((a, b) => a.posicao - b.posicao)
      .slice(0, 3);

    if (fotos.length === 0) {
      return '<div class="sem-foto">Sem foto</div>';
    }

    const imagens = fotos
      .map(
        (f, i) =>
          `<img class="cartao-foto${i === 0 ? " ativo" : ""}" src="${escapar(f.url)}" alt="${escapar(imovel.titulo)}" loading="lazy">`
      )
      .join("");

    if (fotos.length === 1) {
      return `<div class="carrossel">${imagens}</div>`;
    }

    const pontos = fotos
      .map((_, i) => `<span class="ponto${i === 0 ? " ativo" : ""}"></span>`)
      .join("");

    return `
      <div class="carrossel" data-carrossel>
        ${imagens}
        <button type="button" class="carrossel-btn anterior" data-acao="anterior" aria-label="Foto anterior">&#8249;</button>
        <button type="button" class="carrossel-btn proximo" data-acao="proximo" aria-label="Próxima foto">&#8250;</button>
        <div class="carrossel-pontos">${pontos}</div>
      </div>`;
  }

  function moverCarrossel(carrossel, passo) {
    const fotos = carrossel.querySelectorAll(".cartao-foto");
    const pontos = carrossel.querySelectorAll(".ponto");
    if (fotos.length < 2) return;
    let atual = 0;
    fotos.forEach((f, i) => {
      if (f.classList.contains("ativo")) atual = i;
    });
    const novo = (atual + passo + fotos.length) % fotos.length;
    fotos[atual].classList.remove("ativo");
    pontos[atual].classList.remove("ativo");
    fotos[novo].classList.add("ativo");
    pontos[novo].classList.add("ativo");
  }

  // Gira as fotos sozinho a cada 4 segundos (exceto para quem prefere menos movimento)
  const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!menosMovimento) {
    setInterval(function () {
      document.querySelectorAll("[data-carrossel]").forEach((c) => {
        if (!c.matches(":hover")) moverCarrossel(c, 1);
      });
    }, 4000);
  }

  // ----- Lista de imóveis -----
  function desenharLista() {
    const busca = normalizar(elBusca.value.trim());
    const tipo = elTipo.value;

    const filtrados = imoveis.filter(function (imovel) {
      if (tipo && imovel.tipo_negocio !== tipo) return false;
      if (!busca) return true;
      const texto = normalizar(
        [imovel.titulo, imovel.bairro, imovel.cidade].join(" ")
      );
      return texto.includes(busca);
    });

    if (imoveis.length === 0) {
      elLista.innerHTML = "";
      mostrarEstado("Nenhum imóvel disponível no momento.");
      return;
    }

    if (filtrados.length === 0) {
      elLista.innerHTML = "";
      mostrarEstado("Nenhum imóvel encontrado com esses filtros.");
      return;
    }

    mostrarEstado("");
    elLista.innerHTML = filtrados
      .map(function (imovel) {
        const local = [imovel.bairro, imovel.cidade].filter(Boolean).join(", ");
        return `
          <article class="cartao-imovel">
            ${montarCarrossel(imovel)}
            <div class="cartao-corpo">
              <span class="etiqueta">${imovel.tipo_negocio === "aluguel" ? "Aluguel" : "Venda"}</span>
              <h3>${escapar(imovel.titulo)}</h3>
              <div class="cartao-dono">Anunciado por <strong>${escapar(imobiliaria.nome)}</strong></div>
              <div class="cartao-preco">${escapar(formatarPreco(imovel))}</div>
              ${local ? `<div class="cartao-local">${escapar(local)}</div>` : ""}
              ${imovel.descricao ? `<p class="cartao-descricao">${escapar(imovel.descricao)}</p>` : ""}
              <button type="button" class="botao botao-principal" data-acao="interesse" data-id="${escapar(imovel.id)}">Tenho interesse</button>
            </div>
          </article>`;
      })
      .join("");
  }

  // ----- Cliques na lista (setas e "Tenho interesse") -----
  elLista.addEventListener("click", function (evento) {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const acao = botao.dataset.acao;

    if (acao === "anterior" || acao === "proximo") {
      moverCarrossel(botao.closest("[data-carrossel]"), acao === "proximo" ? 1 : -1);
    } else if (acao === "interesse") {
      abrirInteresse(botao.dataset.id);
    }
  });

  // Deslizar o dedo no carrossel (celular)
  let toqueX = null;
  let toqueCarrossel = null;
  elLista.addEventListener(
    "touchstart",
    function (e) {
      toqueCarrossel = e.target.closest("[data-carrossel]");
      toqueX = toqueCarrossel ? e.touches[0].clientX : null;
    },
    { passive: true }
  );
  elLista.addEventListener(
    "touchend",
    function (e) {
      if (toqueX === null || !toqueCarrossel) return;
      const dx = e.changedTouches[0].clientX - toqueX;
      if (Math.abs(dx) > 40) moverCarrossel(toqueCarrossel, dx < 0 ? 1 : -1);
      toqueX = null;
      toqueCarrossel = null;
    },
    { passive: true }
  );

  // ----- "Tenho interesse" -----
  function abrirInteresse(idImovel) {
    const imovel = imoveis.find((i) => i.id === idImovel);
    if (!imovel) return;
    elForm.reset();
    elMsg.textContent = "";
    elMsg.className = "modal-mensagem";
    elImovelId.value = imovel.id;
    elModalTitulo.textContent = imovel.titulo;
    elForm.querySelector('[type="submit"]').disabled = false;
    elModal.showModal();
  }

  elCancelar.addEventListener("click", function () {
    elModal.close();
  });

  elForm.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const botaoEnviar = elForm.querySelector('[type="submit"]');
    const nome = elNome.value.trim();
    const whatsapp = elWhats.value.replace(/\D/g, "");

    if (nome.length < 2) {
      elMsg.className = "modal-mensagem erro";
      elMsg.textContent = "Digite seu nome.";
      return;
    }
    if (whatsapp.length < 10 || whatsapp.length > 13) {
      elMsg.className = "modal-mensagem erro";
      elMsg.textContent = "Digite o WhatsApp com DDD. Exemplo: (13) 99999-9999.";
      return;
    }
    if (!elConsent.checked) {
      elMsg.className = "modal-mensagem erro";
      elMsg.textContent = "Marque a autorização para continuar.";
      return;
    }

    botaoEnviar.disabled = true;
    elMsg.className = "modal-mensagem";
    elMsg.textContent = "Enviando...";

    const { error } = await supa.from("contatos").insert({
      imobiliaria_id: imobiliaria.id,
      imovel_id: elImovelId.value,
      nome: nome,
      whatsapp: whatsapp,
      origem: origem,
      consentimento: true,
    });

    if (error) {
      console.error("Erro ao enviar contato:", error);
      elMsg.className = "modal-mensagem erro";
      elMsg.textContent = "Não foi possível enviar agora. Tente de novo em instantes.";
      botaoEnviar.disabled = false;
      return;
    }

    elMsg.className = "modal-mensagem sucesso";
    elMsg.textContent = "Recebemos seu interesse! A imobiliária vai falar com você pelo WhatsApp.";
    setTimeout(function () {
      if (elModal.open) elModal.close();
    }, 2500);
  });

  // ----- Início -----
  async function iniciar() {
    if (!supa) {
      mostrarEstado("Erro ao conectar. Recarregue a página.");
      return;
    }

    const respImob = await supa
      .from("imobiliarias")
      .select("id, nome, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (respImob.error) {
      console.error(respImob.error);
      mostrarEstado("Não foi possível carregar a vitrine agora.");
      return;
    }
    if (!respImob.data) {
      mostrarEstado("Imobiliária não encontrada. Confira o link.");
      return;
    }

    imobiliaria = respImob.data;
    elTitulo.textContent = imobiliaria.nome;
    document.title = imobiliaria.nome + " | Imóveis";

    const respImoveis = await supa
      .from("imoveis")
      .select("id, titulo, tipo_negocio, preco, bairro, cidade, descricao, imovel_fotos(url, posicao)")
      .eq("imobiliaria_id", imobiliaria.id)
      .order("criado_em", { ascending: false });

    if (respImoveis.error) {
      console.error(respImoveis.error);
      mostrarEstado("Não foi possível carregar os imóveis agora.");
      return;
    }

    imoveis = respImoveis.data || [];
    desenharLista();
  }

  elBusca.addEventListener("input", desenharLista);
  elTipo.addEventListener("change", desenharLista);

  iniciar();
})();
