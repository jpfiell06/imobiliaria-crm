// admin.js - painel da equipe
(function () {
  "use strict";

  var SECOES = ["administrar", "chat", "resultados"];

  var mensagem = document.getElementById("admin-mensagem");
  var titulo = document.getElementById("admin-boasvindas");
  var cartoes = document.querySelectorAll("[data-secao]");
  var botoesVoltar = document.querySelectorAll("[data-voltar]");
  var menu = cartoes.length ? cartoes[0].parentElement : null;

  function avisar(texto) {
    if (!mensagem) return;
    mensagem.textContent = texto || "";
    mensagem.hidden = !texto;
  }

  function mostrar(el) {
    if (!el) return;
    el.hidden = false;
    el.style.display = "block";
  }

  function esconder(el) {
    if (!el) return;
    el.hidden = true;
    el.style.display = "none";
  }

  function mostrarMenu() {
    SECOES.forEach(function (nome) {
      esconder(document.getElementById("secao-" + nome));
    });
    if (menu) {
      menu.hidden = false;
      menu.style.display = "";
    }
    window.scrollTo(0, 0);
  }

  function abrirSecao(nome) {
    var secao = document.getElementById("secao-" + nome);
    if (!secao) return;
    if (menu) esconder(menu);
    SECOES.forEach(function (outra) {
      if (outra !== nome) esconder(document.getElementById("secao-" + outra));
    });
    mostrar(secao);
    window.scrollTo(0, 0);
    document.dispatchEvent(
      new CustomEvent("secao-aberta", { detail: nome, bubbles: true })
    );
  }

  function saudacaoDoHorario() {
    var hora = new Date().getHours();
    if (hora >= 5 && hora < 12) return "Bom dia";
    if (hora >= 12 && hora < 18) return "Boa tarde";
    return "Boa noite";
  }

  function primeiroNome(nomeCompleto) {
    var texto = String(nomeCompleto || "").trim();
    return texto ? texto.split(/\s+/)[0] : "";
  }

  function mostrarBoasVindas(nomeCompleto) {
    if (!titulo) return;
    var nome = primeiroNome(nomeCompleto);
    titulo.textContent = saudacaoDoHorario() + (nome ? ", " + nome : "");
    titulo.classList.remove("entrou");
    setTimeout(function () {
      titulo.classList.add("entrou");
    }, 80);
  }

  async function sair() {
    try {
      await window.autenticacao.sair();
    } catch (erro) {
      console.error(erro);
    }
    window.location.href = "login.html";
  }

  async function iniciar() {
    try {
      var sessao = await window.autenticacao.exigirLogin();
      if (!sessao) return;
      var usuario = sessao.user ? sessao.user : sessao;

      var resposta = await window.clienteSupabase
        .from("administradores")
        .select("id, nome")
        .eq("id", usuario.id)
        .maybeSingle();

      if (resposta.error || !resposta.data) {
        window.location.href = "login.html";
        return;
      }

      window.adminAtual = { id: resposta.data.id, nome: resposta.data.nome };
      mostrarBoasVindas(resposta.data.nome);
      mostrarMenu();

      cartoes.forEach(function (cartao) {
        cartao.addEventListener("click", function () {
          var nome = cartao.getAttribute("data-secao");
          if (nome === "sair") {
            sair();
          } else {
            abrirSecao(nome);
          }
        });
      });

      botoesVoltar.forEach(function (botao) {
        botao.addEventListener("click", mostrarMenu);
      });
    } catch (erro) {
      console.error(erro);
      avisar("Não foi possível carregar o painel. Tente atualizar a página.");
    }
  }

  iniciar();
})();
