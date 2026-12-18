// Login com o Supabase.
// Administrador vai para admin.html. Corretor vai para painel.html.
// Também guarda funções que as outras páginas usam: exigirLogin e sair.

(function () {
  "use strict";

  const supa = window.clienteSupabase;
  const PAGINA_PAINEL = "painel.html";
  const PAGINA_ADMIN = "admin.html";
  const PAGINA_LOGIN = "login.html";

  async function sessaoAtual() {
    const { data } = await supa.auth.getSession();
    return data.session;
  }

  // As páginas privadas chamam isto: se não houver login, volta para a entrada.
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

  // Descobre para onde a pessoa deve ir: administrador ou corretor.
  async function paginaDoUsuario(sessao) {
    try {
      const resp = await supa
        .from("administradores")
        .select("id")
        .eq("id", sessao.user.id)
        .maybeSingle();
      if (!resp.error && resp.data) return PAGINA_ADMIN;
    } catch (e) {
      console.error(e);
    }
    return PAGINA_PAINEL;
  }

  window.autenticacao = { sessaoAtual, exigirLogin, sair, paginaDoUsuario };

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

  // Se já estiver logado, vai direto para a página certa.
  // Para sair, use o botão "Sair" dentro do painel.
  if (supa) {
    sessaoAtual().then(async function (sessao) {
      if (sessao) {
        window.location.replace(await paginaDoUsuario(sessao));
      }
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

    const { data, error } = await supa.auth.signInWithPassword({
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

    mostrarMensagem("Login feito! Abrindo...", "sucesso");
    window.location.href = await paginaDoUsuario(data.session);
  });
})();
