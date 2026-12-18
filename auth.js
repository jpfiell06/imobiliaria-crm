// Login do corretor com o Supabase.
// Também guarda duas funções que o painel usa: exigirLogin e sair.

(function () {
  "use strict";

  const supa = window.clienteSupabase;
  const PAGINA_PAINEL = "painel.html";
  const PAGINA_LOGIN = "login.html";

  async function sessaoAtual() {
    const { data } = await supa.auth.getSession();
    return data.session;
  }

  // O painel chama isto: se não houver login, volta para a tela de entrada.
  async function exigirLogin() {
    const sessao = await sessaoAtual();
    if (!sessao) {
      window.location.replace(PAGINA_LOGIN);
      return null;
    }
    return sessao;
  }

  async function sair() {
    await supa.auth.signOut();
    window.location.replace(PAGINA_LOGIN);
  }

  window.autenticacao = { sessaoAtual, exigirLogin, sair };

  // ----- Tela de login (só roda na página login.html) -----
  const form = document.getElementById("form-login");
  if (!form) return;

  const elEmail = document.getElementById("login-email");
  const elSenha = document.getElementById("login-senha");
  const elBotao = document.getElementById("login-botao");
  const elMsg = document.getElementById("login-mensagem");

  function mostrarMensagem(texto, tipo) {
    elMsg.textContent = texto;
    elMsg.className = "modal-mensagem" + (tipo ? " " + tipo : "");
  }

  // Se já estiver logado, vai direto para o painel.
  // Para sair, use o botão "Sair" dentro do painel.
  if (supa) {
    sessaoAtual().then(function (sessao) {
      if (sessao) window.location.replace(PAGINA_PAINEL);
    });
  }

  form.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    if (!supa) {
      mostrarMensagem("Erro ao conectar. Recarregue a página.", "erro");
      return;
    }

    const email = elEmail.value.trim();
    const senha = elSenha.value;

    elBotao.disabled = true;
    mostrarMensagem("Entrando...", "");

    const { error } = await supa.auth.signInWithPassword({
      email: email,
      password: senha,
    });

    if (error) {
      console.error("Erro no login:", error);
      if (error.status === 400) {
        mostrarMensagem("E-mail ou senha incorretos.", "erro");
      } else {
        mostrarMensagem("Não foi possível entrar agora. Tente de novo em instantes.", "erro");
      }
      elBotao.disabled = false;
      return;
    }

    mostrarMensagem("Login feito! Abrindo o painel...", "sucesso");
    window.location.href = PAGINA_PAINEL;
  });
})();
