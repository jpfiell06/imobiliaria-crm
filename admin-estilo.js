(function () {
  "use strict";
  if (document.getElementById("adm-estilos")) return;
  var css = [
    ".adm-topo{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}",
    ".adm-resumo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}",
    ".adm-caixa{background:#F1F4F8;border-radius:10px;padding:10px;text-align:center;color:#14263D;font-size:13px}",
    ".adm-caixa strong{display:block;font-size:22px}",
    ".adm-filtro{flex:1;min-width:160px;padding:10px;border:1px solid #cdd5df;border-radius:8px;font-size:16px;background:#fff;color:#14263D}",
    ".adm-grupo{margin-bottom:18px}",
    ".adm-grupo h3{margin:0 0 8px;color:#14263D;border-left:4px solid #D4A84B;padding-left:8px;font-size:16px}",
    ".adm-item{background:#fff;border:1px solid #dde3ea;border-radius:12px;padding:12px;margin-bottom:8px}",
    ".adm-item h4{margin:0 0 4px;color:#14263D;font-size:16px}",
    ".adm-linha{color:#4a5a6e;font-size:14px;margin:4px 0}",
    ".adm-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}",
    ".adm-selo{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:600;background:#e4e9f0;color:#14263D;margin:2px 4px 2px 0}",
    ".adm-selo.ok{background:#dff3e4;color:#1d6b34}",
    ".adm-selo.alerta{background:#fdf0cc;color:#8a6410}",
    ".adm-selo.ruim{background:#fbdcdc;color:#a12a2a}",
    ".adm-vazio{padding:18px;text-align:center;color:#6b7a8c;background:#F1F4F8;border-radius:10px}",
    ".adm-aviso{padding:10px 12px;margin-bottom:12px;border-radius:8px;background:#dff3e4;color:#1d6b34;font-size:14px}",
    ".adm-erro{padding:10px 12px;margin-bottom:12px;border-radius:8px;background:#fbdcdc;color:#a12a2a;font-size:14px}",
    ".adm-form{display:grid;gap:12px;max-width:520px}",
    ".adm-campo label{display:block;font-weight:600;margin-bottom:4px;color:#14263D;font-size:14px}",
    ".adm-campo input,.adm-campo select,.adm-campo textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #cdd5df;border-radius:8px;font-size:16px;font-family:inherit}",
    ".adm-campo textarea{min-height:90px}",
    ".adm-campo input:disabled,.adm-campo select:disabled{background:#eef1f5;color:#6b7a8c}",
    ".adm-ajuda{font-size:12px;color:#6b7a8c;margin-top:3px}",
    ".adm-botoes{display:flex;gap:8px;flex-wrap:wrap}",
    ".adm-fotos{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}",
    ".adm-slot{background:#fff;border:1px solid #dde3ea;border-radius:12px;padding:10px}",
    ".adm-slot-titulo{font-weight:700;color:#14263D;margin-bottom:8px}",
    ".adm-miniatura{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;display:block}",
    ".adm-sem-foto{aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:#F1F4F8;color:#6b7a8c;border-radius:8px;font-size:13px}",
    ".adm-liberar{background:#fff8e6;border:1px solid #D4A84B;border-radius:12px;padding:12px;margin-top:12px}",
    ".adm-check{display:flex;gap:8px;align-items:flex-start;margin:10px 0;font-size:14px;color:#14263D}",
    ".adm-check input{width:20px;height:20px;margin-top:2px;flex:none}",
    ".adm-msg{padding:10px 12px;margin:10px 0;border-radius:8px;font-size:14px}",
    ".adm-msg.ok{background:#dff3e4;color:#1d6b34}",
    ".adm-msg.ruim{background:#fbdcdc;color:#a12a2a}",
    "#conteudo-administrar button{padding:10px 14px;border:0;border-radius:8px;background:#14263D;color:#fff;font-size:15px;font-weight:600;cursor:pointer}",
    "#conteudo-administrar button:disabled{opacity:.5;cursor:default}",
    "#conteudo-administrar button.secundario{background:#F1F4F8;color:#14263D;border:1px solid #cdd5df}",
    "#conteudo-administrar button.perigo{background:#a12a2a}",
    "@media(max-width:420px){.adm-resumo{grid-template-columns:1fr}}"
  ].join("\n");
  var tag = document.createElement("style");
  tag.id = "adm-estilos";
  tag.textContent = css;
  document.head.appendChild(tag);
})();
