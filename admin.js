// Painel da equipe: exige login, confere se a conta é de administrador,
// mostra a boas-vindas pelo nome e controla o menu.
// As seções (administrar, chat e resultados) serão preenchidas em arquivos próprios.

(function () {
  "use strict";

  const supa = window.clienteSupabase;
  const auth = window.autenticacao;

  const elBoasVindas = document.getElementById("admin-boasvindas");
  const elMenu = document.getElementById("admin-menu");
  const elMensagem = document.getElementById("admin-mensagem");

  const SECOES = ["administrar", "chat", "resultados"];

  // Dados do administrador logado (outras partes do painel vão usar)
  window.adminAtual = null;

  function mostrarMensagem(texto) {
    elMensagem.textContent = texto;
    elMensagem.hidden = !texto;
  }

  function mostrarMenu() {
    SECOES.forEach(function (s) {
      document.getElementById("secao-" + s).hidden = true;
    });
    elMenu.hidden = false;
    window.scrollTo(0, 0);
  }

  function abrirSecao(nome) {
    elMenu.hidden = true;
    SECOES.forEach(function (s) {
      document.getElementById("secao-" + s).hidden = s !== nome;
    });
    window.scrollTo(0, 0);
    // Avisa a seção que ela foi aberta (os próximos arquivos escutam isto)
    document.dispatchEvent(new CustomEvent("secao-aberta", { detail: nome }));
  }

  // Cliques no menu
  elMenu.addEventListener("click", function (evento) {
    const botao = evento.target.closest("[data-secao]");
    if (!botao) return;
    const secao = botao.dataset.secao;
    if (secao === "sair") {
      auth.sair();
    } else {
      abrirSecao(secao);
    }
  });

  // Botões "Voltar ao menu"
  document.querySelectorAll("[data-voltar]").forEach(function (botao) {
    botao.addEventListener("click", mostrarMenu);
  });

  async function iniciar() {
    if (!supa || !auth) {
      elBoasVindas.textContent = "Erro ao conectar";
      mostrarMensagem("Recarregue a página.");
      return;
    }

    const sessao = await auth.exigirLogin();
    if (!sessao) return;

    // Confere se a conta é de administrador (o banco só devolve a própria linha de quem é admin)
    const resp = await supa
      .from("administradores")
      .select("id, nome")
      .eq("id", sessao.user.id)
      .maybeSingle();

    if (resp.error) {
      console.error(resp.error);
      elBoasVindas.textContent = "Erro ao carregar";
      mostrarMensagem("Não foi possível carregar o painel agora.");
      elMenu.hidden = true;
      return;
    }

    if (!resp.data) {
      // Não é administrador: volta para o login
      window.location.replace("login.html");
      return;
    }

    window.adminAtual = resp.data;
    elBoasVindas.textContent = "Bem-vindo, " + resp.data.nome;
    document.title = "Equipe | " + resp.data.nome;
  }

  iniciar();
})();
