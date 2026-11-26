/* Fio vivo · dados das peças compartilhados entre o painel, o site e a loja.
   Na prévia, o que a Liz muda no painel fica salvo neste navegador (localStorage).
   Na versão final, isso vem do banco de dados. */
(function(){
  var CHAVE="fiovivo-pecas-v2";
  function ler(){
    var d=null;try{d=JSON.parse(localStorage.getItem(CHAVE)||"null")}catch(e){}
    if(!d){d={novas:[],edits:{},esgot:[],ordem:[]};
      try{var velhas=JSON.parse(localStorage.getItem("fiovivo-novas")||"[]");velhas.forEach(function(p){d.novas.push(p)})}catch(e){}}
    d.novas=d.novas||[];d.edits=d.edits||{};d.esgot=d.esgot||[];d.ordem=d.ordem||[];
    return d;
  }
  function num(t){var v=parseFloat(String(t||"").replace(/[^0-9,]/g,"").replace(",","."));return isNaN(v)?null:v}
  function reais(v){return "R$ "+v.toFixed(2).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))/g,".")}

  /* junta as peças originais com o que foi mudado no painel, já na ordem certa */
  function monta(base){
    var d=ler(),lista=[];
    d.novas.forEach(function(p){lista.push(completa(Object.assign({},p,{nova:true})))});
    base.forEach(function(b){var p=Object.assign({},b),e=d.edits[b.id];if(e)Object.keys(e).forEach(function(k){p[k]=e[k]});lista.push(completa(p))});
    lista.forEach(function(p){p.on=d.esgot.indexOf(p.id)<0});
    if(d.ordem.length){var pos={};d.ordem.forEach(function(id,i){pos[id]=i});
      lista.forEach(function(p,i){p._i=i});
      lista.sort(function(a,b){var x=a.id in pos?pos[a.id]:-1+a._i/1e4,y=b.id in pos?pos[b.id]:-1+b._i/1e4;return x-y});
    }
    return lista;
  }
  function completa(p){
    if(!p.fotos||!p.fotos.length)p.fotos=p.img?[p.img]:[];
    p.img=p.fotos[0]||"";
    p.desconto=+p.desconto||0;
    var v=num(p.preco);p.valor=v;p.valorFinal=v==null?null:Math.round(v*(100-p.desconto))/100;
    p.precoFinal=p.valorFinal==null?"":reais(p.valorFinal);
    p.destaque=!!p.destaque;
    return p;
  }
  /* o painel chama isso pra guardar tudo */
  function salva(itens,base){
    var porId={};base.forEach(function(b){porId[b.id]=b});
    var d={novas:[],edits:{},esgot:[],ordem:[]};
    itens.forEach(function(p){
      d.ordem.push(p.id);if(p.on===false)d.esgot.push(p.id);
      var limpa={id:p.id,cat:p.cat,nome:p.nome,sub:p.sub||"",preco:p.preco||"",desconto:p.desconto||0,fotos:p.fotos||[],destaque:!!p.destaque};
      if(p.nova){d.novas.push(limpa);return}
      var b=porId[p.id],e={};if(!b)return;
      ["cat","nome","sub","preco"].forEach(function(k){if((limpa[k]||"")!==(b[k]||""))e[k]=limpa[k]});
      if(limpa.desconto)e.desconto=limpa.desconto;
      if(limpa.destaque)e.destaque=true;
      if(limpa.fotos.length!==1||limpa.fotos[0]!==b.img)e.fotos=limpa.fotos;
      if(Object.keys(e).length)d.edits[p.id]=e;
    });
    try{localStorage.setItem(CHAVE,JSON.stringify(d));localStorage.removeItem("fiovivo-novas");return true}catch(e){return false}
  }

  /* fotos que passam de lado dentro do card */
  var cssPronto=false;
  function css(){
    if(cssPronto)return;cssPronto=true;
    var s=document.createElement("style");
    s.textContent=".fv-fotos{position:absolute;inset:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.fv-fotos::-webkit-scrollbar{display:none}"+
    ".fv-fotos img{flex:0 0 100%;width:100%;height:100%;object-fit:cover;scroll-snap-align:start}"+
    ".fv-pontos{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;gap:5px;pointer-events:none;z-index:2}"+
    ".fv-pontos i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 1px rgba(0,0,0,.15);transition:background .2s,transform .2s}.fv-pontos i.on{background:#fff;transform:scale(1.25)}"+
    ".fv-seta{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:30px;height:30px;border-radius:50%;border:0;background:rgba(253,251,247,.9);color:#2b2621;font-size:16px;line-height:1;cursor:pointer;opacity:0;transition:opacity .2s;box-shadow:0 2px 8px rgba(0,0,0,.15)}"+
    ".fv-seta.e{left:8px}.fv-seta.d{right:8px}.foto:hover .fv-seta{opacity:1}.fv-seta:focus-visible{opacity:1}"+
    "@media (hover:none){.fv-seta{display:none}}"+
    ".fv-tag{position:absolute;right:8px;top:8px;z-index:2;background:#b3261e;color:#fff;font:500 12px/1 var(--sans);padding:5px 7px;letter-spacing:.04em}"+
    ".fv-esg{position:absolute;inset:0;z-index:1;background:rgba(246,241,233,.6);display:flex;align-items:center;justify-content:center}.fv-esg span{background:#2b2621;color:#fff;font:500 12px/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;padding:7px 10px}"+
    ".preco s{font-weight:400;color:#8d8172;font-size:.85em;margin-right:6px}";
    document.head.appendChild(s);
  }
  function carrossel(foto,p,alt){
    css();
    var velha=foto.querySelector("img");if(velha&&!velha.closest(".fv-fotos"))velha.remove();
    foto.querySelectorAll(".fv-fotos,.fv-pontos,.fv-seta").forEach(function(x){x.remove()});
    var box=document.createElement("div");box.className="fv-fotos";
    (p.fotos.length?p.fotos:["img/logo.webp"]).forEach(function(src,i){var im=document.createElement("img");im.src=src;im.alt=i?alt+", foto "+(i+1):alt;im.loading=i?"lazy":"eager";im.decoding="async";im.draggable=false;box.appendChild(im)});
    foto.insertBefore(box,foto.firstChild);
    if(p.fotos.length>1){
      var pts=document.createElement("div");pts.className="fv-pontos";p.fotos.forEach(function(_,i){var b=document.createElement("i");if(!i)b.className="on";pts.appendChild(b)});foto.appendChild(pts);
      ["e","d"].forEach(function(l){var b=document.createElement("button");b.type="button";b.className="fv-seta "+l;b.textContent=l==="e"?"‹":"›";b.setAttribute("aria-label",l==="e"?"Foto anterior":"Próxima foto");
        b.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();box.scrollBy({left:(l==="e"?-1:1)*box.clientWidth,behavior:"smooth"})});foto.appendChild(b)});
      box.addEventListener("scroll",function(){var i=Math.round(box.scrollLeft/box.clientWidth);[].forEach.call(pts.children,function(x,k){x.className=k===i?"on":""})},{passive:true});
    }
    foto.querySelectorAll(".fv-tag,.fv-esg").forEach(function(x){x.remove()});
    if(p.desconto&&p.valor!=null){var t=document.createElement("span");t.className="fv-tag";t.textContent="−"+p.desconto+"%";foto.appendChild(t)}
    if(p.on===false){var e=document.createElement("div");e.className="fv-esg";e.innerHTML="<span>Esgotada</span>";foto.appendChild(e)}
  }
  function precoHTML(el,p,consultaTxt){
    el.textContent="";
    if(p.valor==null){el.textContent=consultaTxt||"Valor no direct";return}
    if(p.desconto){var s=document.createElement("s");s.textContent=p.preco;el.appendChild(s)}
    el.appendChild(document.createTextNode(p.precoFinal));
  }
  window.FV={ler:ler,monta:monta,salva:salva,carrossel:carrossel,precoHTML:precoHTML,reais:reais,num:num,css:css};
})();
