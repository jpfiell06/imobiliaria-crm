(function () {
  "use strict";
  var adm = window.adm;
  if (!adm) return;
  var BUCKET = "fotos-imoveis";

  function lerImagem(arquivo) {
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(arquivo);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error("Não foi possível ler esta imagem.")); };
      img.src = url;
    });
  }

  async function reduzir(arquivo) {
    var img = await lerImagem(arquivo);
    var maior = Math.max(img.naturalWidth, img.naturalHeight);
    var escala = maior > 1600 ? 1600 / maior : 1;
    var c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * escala);
    c.height = Math.round(img.naturalHeight * escala);
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return new Promise(function (ok, erro) {
      c.toBlob(function (b) { b ? ok(b) : erro(new Error("Falha ao reduzir a foto.")); }, "image/jpeg", 0.85);
    });
  }

  async function apagarArquivo(url) {
    var partes = String(url).split("/" + BUCKET + "/");
    if (partes.length < 2) return;
    var caminho = decodeURIComponent(partes[1].split("?")[0]);
    try { await adm.db().storage.from(BUCKET).remove([caminho]); } catch (e) {}
  }

  function sincronizar() {
    adm.dados.fotosPorImovel[adm.painel.imovel.id] = adm.painel.fotos.length;
  }

  async function gravarImovel(campos) {
    var r = await adm.db().from("imoveis").update(campos).eq("id", adm.painel.imovel.id).select("id");
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) throw new Error("Nada foi alterado. Confira as permissões.");
    Object.assign(adm.painel.imovel, campos);
  }

  async function executar(fazer) {
    var p = adm.painel;
    p.ocupado = true;
    p.msg = null;
    adm.desenharFotos();
    try {
      p.msg = { texto: await fazer(), tipo: "ok" };
    } catch (e) {
      p.msg = { texto: "Erro: " + (e.message || e), tipo: "ruim" };
    }
    p.ocupado = false;
    adm.desenharFotos();
  }

  adm.enviarFoto = function (pos, arquivo, fotoAtual) {
    return executar(async function () {
      var p = adm.painel, db = adm.db();
      var blob = await reduzir(arquivo);
      var caminho = p.imovel.id + "/" + pos + "-" + Date.now() + ".jpg";
      var up = await db.storage.from(BUCKET).upload(caminho, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      var url = db.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
      var linha = { imovel_id: p.imovel.id, url: url, posicao: pos };
      var r = await db.from("imovel_fotos").upsert(linha, { onConflict: "imovel_id,posicao" }).select();
      if (r.error || !r.data || !r.data.length) {
        await db.storage.from(BUCKET).remove([caminho]);
        throw r.error || new Error("A foto não foi gravada. Confira as permissões.");
      }
      if (fotoAtual) await apagarArquivo(fotoAtual.url);
      p.fotos = p.fotos.filter(function (f) { return f.posicao !== pos; }).concat(r.data[0]);
      p.fotos.sort(function (a, b) { return a.posicao - b.posicao; });
      sincronizar();
      return fotoAtual ? "Foto trocada." : "Foto enviada.";
    });
  };

  adm.removerFoto = function (foto) {
    return executar(async function () {
      var p = adm.painel;
      var r = await adm.db().from("imovel_fotos").delete().eq("id", foto.id).select();
      if (r.error) throw r.error;
      if (!r.data || !r.data.length) throw new Error("Nada foi removido. Confira as permissões.");
      await apagarArquivo(foto.url);
      p.fotos = p.fotos.filter(function (f) { return f.id !== foto.id; });
      sincronizar();
      var extra = "";
      if (!p.fotos.length && p.imovel.fotos_autorizadas) {
        await gravarImovel({ fotos_autorizadas: false });
        extra = " Sem fotos, o imóvel saiu da vitrine.";
      }
      return "Foto removida." + extra;
    });
  };

  adm.alterarLiberacao = function (liberar) {
    return executar(async function () {
      var p = adm.painel;
      if (!liberar) {
        await gravarImovel({ fotos_autorizadas: false });
        return "Imóvel ocultado da vitrine.";
      }
      if (!p.fotos.length) throw new Error("Envie pelo menos 1 foto antes de liberar.");
      if (!p.confirmou) throw new Error("Marque a confirmação de autorização das fotos.");
      var campos = { fotos_autorizadas: true };
      if (p.imovel.status === "oculto") campos.status = "disponivel";
      await gravarImovel(campos);
      p.confirmou = false;
      return "Imóvel liberado na vitrine.";
    });
  };
})();
