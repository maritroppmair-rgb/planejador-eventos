/* ============ BRIEFING E DIVULGAÇÃO (seção 04 da Ficha de Evento Feashion) ============
   Roda dentro do script principal (mesmo escopo de events, guests, db, esc, D, iso, $, painelAbrir, painelAtualizar, adiar...).
   Briefing ao Marketing: botão "Briefing ao Marketing" na linha do evento (Base). Eventos preenche só o que não é automático:
     eventos/{id}.briefing = {mensagem, artes:[...], pasta, obs, enviadoEm, enviadoPor, atualizadoEm, atualizadoPor}
     "Enviar briefing" deixa verde o ponto "Briefing ao Marketing" do checklist (e o robô avisa a diretoria do Marketing).
   Divulgação dos eventos (tela do Marketing): o Marketing recebe o briefing completo (o que Eventos escreveu + data, sala,
     convidados, público, objetivo e link de inscrição, que vêm da ficha) e monta o plano:
     mkt_divulgacao/{eventoId} = {canais:[{id, nome, resp}], posts:[{id, canal, mom:'antes'|'durante'|'depois', oque, data, pub}],
                                  bastidores:{quem, linkedin:'sim'|'nao'|'?'}, feita:{em, por, uid}|null}
     "Divulgação feita" (diretoria do Marketing e acesso total): libera com todos os posts de antes publicados e grava também
     eventos/{id}.etapas.divulgacao, que deixa verde o ponto "Divulgação feita" do checklist.
   Autorização de imagem: das respostas do Forms (inscricoes/{id}.respostas[].imagem), lidas ao abrir o evento. */
(function(){
"use strict";
var ARTES=['Post no feed','Story','Banner','E-mail','Outro'];
var CANAIS=['Instagram','LinkedIn','TikTok','E-mail/grupos'];
var MOM=[['antes','Antes'],['durante','Durante'],['depois','Depois']];
var LKD=[['?','A confirmar'],['sim','Sim'],['nao','Não']];
var PRAZO=10; /* "Divulgação feita" vence 10 dias antes do evento (o mesmo do checklist) */
var div={};          /* mkt_divulgacao por evento */
function P(){return window.__perm&&__perm.carregado()?__perm:null;}
function pode(a,k){var p=P();return !!p&&!!p.podeEm(a)[k];}
function podeFeita(){var p=P();if(!p)return false;var c=p.cargoEm('Marketing');return !!(p.dev()||p.geral()||c==='Diretor(a)'||c==='Coordenador(a)');}
function hoje(){return iso(new Date());}
function ddmm(s){return s?s.slice(8,10)+'/'+s.slice(5,7):'';}
function prim(n){return String(n||'').split(' ')[0];}
function blk(t,h){return '<div class="tp-blk">'+(t?'<h4>'+t+'</h4>':'')+h+'</div>';}
function quem(){return {em:new Date().toISOString(),por:String(window.__meuNome||'').slice(0,80),uid:window.__euId||''};}
function nid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function evDe(id){return events.filter(function(x){return x.id===id;})[0]||null;}
function dataLonga(e){return e.data?D(e.data).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'sem data';}
function somaDias(dt,n){var d=D(dt);d.setDate(d.getDate()+n);return iso(d);}
function membrosDe(a){return (window.__membros||[]).filter(function(m){return !a||(m.areas&&Object.prototype.hasOwnProperty.call(m.areas,a));});}
function nomeMembro(id){var m=(window.__membros||[]).filter(function(x){return x.id===id;})[0];return m?m.nome:'';}
function opsMembros(l,sel,vazio){return '<option value="">'+vazio+'</option>'+l.map(function(m){return '<option value="'+esc(m.id)+'"'+(m.id===sel?' selected':'')+'>'+esc(m.nome)+'</option>';}).join('')+(sel&&!l.some(function(m){return m.id===sel;})?'<option value="'+esc(sel)+'" selected>'+esc(nomeMembro(sel)||'membro')+'</option>':'');}

/* ================= BRIEFING (Eventos, na linha do evento) ================= */
function brOk(e){var b=e.briefing;return !!(b&&b.enviadoEm);}
window.__briefingEnviado=brOk;
var RB={};
function rasc(e){var m0='';if(RB[e.id]&&!RB[e.id].sujo){m0=RB[e.id].msg;delete RB[e.id];}if(!RB[e.id]){var b=e.briefing||{};RB[e.id]={mensagem:b.mensagem||'',artes:(b.artes||[]).slice(),pasta:b.pasta||'',obs:b.obs||'',sujo:false,msg:m0};}return RB[e.id];}
function convidadosTxt(e){var ids=e.convidadoIds&&e.convidadoIds.length?e.convidadoIds:e.convidadoId?[e.convidadoId]:[];
  var l=ids.map(function(i){var g=guests.filter(function(x){return x.id===i;})[0];return g?g.nome+([g.cargo,g.empresa].filter(Boolean).length?' ('+[g.cargo,g.empresa].filter(Boolean).join(', ')+')':''):'';}).filter(Boolean);
  if(!l.length&&e.convidado)l=[e.convidado];return l.length?l.join('; '):(e.ficha&&e.ficha.semConvidado?'sem convidado':'a definir');}
function linkInsc(e){var u=e.inscricao&&e.inscricao.url||e.ficha&&e.ficha.linkExterno||'';return safeUrl(u);}
/* o que vem sozinho da ficha */
function automaticos(e){var f=e.ficha||{},u=linkInsc(e);
  return [['Quando',dataLonga(e)+(e.hora?', às '+esc(e.hora):'')],['Onde',esc(e.sala||'a definir')],['Convidados',esc(convidadosTxt(e))],
    ['Público-alvo',esc((f.publico||[]).join(', ')||'a definir')],['Objetivo',esc(f.objetivo||'a definir')],
    ['Inscrição',u?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(u.replace(/^https:\/\//,''))+' ↗</a>':'ainda sem link'],['Responsável',esc(e.responsavel||'—')]];}
function tabela(l){return '<dl class="br-dl">'+l.map(function(r){return '<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>';}).join('')+'</dl>';}
function manuais(e){var b=e.briefing||{},p=safeUrl(b.pasta);
  return [['Mensagem principal',esc(b.mensagem||'—').replace(/\n/g,'<br>')],['Precisa de arte',esc((b.artes||[]).join(', ')||'—')],
    ['Pasta de materiais',p?'<a href="'+esc(p)+'" target="_blank" rel="noopener">Abrir ↗</a>':'—'],['Observações',esc(b.obs||'—').replace(/\n/g,'<br>')]];}
/* ficha completa do briefing (o que o Marketing recebe) */
function briefCompleto(e){if(!brOk(e))return '<p class="note" style="margin:0">A área de Eventos ainda não enviou o briefing deste evento. O prazo é '+ddmm(e.data?somaDias(e.data,-30):'')+' (30 dias antes).</p>';
  var b=e.briefing,at=b.atualizadoEm&&b.atualizadoEm>b.enviadoEm?'<p class="chip warn br-at">Briefing atualizado em '+ddmm(b.atualizadoEm)+(b.atualizadoPor?' por '+esc(prim(b.atualizadoPor)):'')+'</p>':'';
  return at+'<p class="note" style="margin:0 0 8px">Enviado em '+ddmm(b.enviadoEm)+(b.enviadoPor?' por '+esc(b.enviadoPor):'')+'.</p>'+tabela(manuais(e))+'<h5 class="br-h5">Da ficha do evento</h5>'+tabela(automaticos(e));}
function montarBrief(id){var e=evDe(id);if(!e)return null;var ed=pode('Eventos','editar')&&e.status!=='realizado',b=e.briefing||{},r=rasc(e);
  var sub=dataLonga(e)+(e.sala?' · '+esc(e.sala):'')+' '+(brOk(e)?'<span class="chip ok">Enviado em '+ddmm(b.enviadoEm)+'</span>':'<span class="chip warn">Não enviado</span>');
  if(!ed)return {titulo:'Briefing · '+(e.nome||'Evento'),sub:sub,corpo:blk('',briefCompleto(e))};
  var c='<p class="note" style="margin:0 0 10px">Preencha só o que é do briefing. O Marketing recebe junto, sem precisar escrever de novo: data e horário, sala, convidados, público-alvo, objetivo, link de inscrição e responsável, tudo da ficha do evento.</p>'+
    '<div class="field"><label for="br-msg">Mensagem principal <span class="rq">obrigatório</span></label><textarea id="br-msg" data-br="mensagem" rows="3" maxlength="600" placeholder="O que queremos comunicar com este evento?">'+esc(r.mensagem)+'</textarea></div>'+
    '<div class="field"><label>O que precisa de arte</label><div class="br-artes">'+ARTES.map(function(a){return '<label class="check"><input type="checkbox" data-br-arte="'+esc(a)+'"'+(r.artes.indexOf(a)>=0?' checked':'')+'>'+a+'</label>';}).join('')+'</div></div>'+
    '<div class="field"><label for="br-pasta">Pasta de materiais <span class="rq opt">opcional · fotos do convidado, logos</span></label><input id="br-pasta" data-br="pasta" type="url" placeholder="https://drive.google.com/..." value="'+esc(r.pasta)+'"></div>'+
    '<div class="field"><label for="br-obs">Observações <span class="rq opt">opcional</span></label><textarea id="br-obs" data-br="obs" rows="2" maxlength="600">'+esc(r.obs)+'</textarea></div>';
  var rod='<div class="btns"><button type="button" class="btn" id="br-enviar"'+(r.sujo||!brOk(e)?'':' disabled')+'>'+(brOk(e)?'Atualizar briefing':'Enviar briefing')+'</button><span class="msg" id="br-m" role="status">'+esc(r.msg||(r.sujo?'Alterações não enviadas.':brOk(e)?'Enviado em '+ddmm(b.enviadoEm)+(b.enviadoPor?' por '+prim(b.enviadoPor):'')+'.':''))+'</span></div>';
  return {titulo:'Briefing · '+(e.nome||'Evento'),sub:sub,corpo:blk('Briefing ao Marketing',c),rodape:rod};}
function redesenhaBr(){var a=document.activeElement;if(a&&a.blur&&a.closest&&a.closest('#view-base .tpanel'))a.blur();painelAtualizar('view-base');}
function enviarBrief(id){var e=evDe(id);if(!e||!db)return;var r=rasc(e),q=quem(),b=e.briefing||{};
  if(!r.mensagem.trim()){r.msg='Escreva a mensagem principal.';redesenhaBr();return;}
  if(r.pasta.trim()&&!safeUrl(r.pasta.trim())){r.msg='O link da pasta precisa começar com https://';redesenhaBr();return;}
  var nb={mensagem:r.mensagem.trim().slice(0,600),artes:r.artes.slice(),pasta:r.pasta.trim(),obs:r.obs.trim().slice(0,600),
    enviadoEm:b.enviadoEm||q.em,enviadoPor:b.enviadoPor||q.por,atualizadoEm:b.enviadoEm?q.em:null,atualizadoPor:b.enviadoEm?q.por:null};
  r.msg='Enviando…';redesenhaBr();
  db.doc('eventos/'+id).update({briefing:nb}).then(function(){r.sujo=false;r.msg=b.enviadoEm?'Briefing atualizado: o Marketing vê o aviso.':'Briefing enviado ao Marketing.';redesenhaBr();})
    .catch(function(){r.msg='Não foi possível enviar o briefing.';redesenhaBr();});}
var brLig=false;
window.__abrirBrief=function(id){if(!$('view-base')||$('view-base').hidden){var b=document.querySelector('.side .sitem[data-alvo="base"]');if(b)b.click();}
  painelAbrir({sec:'view-base',chave:'brief:'+id,montar:function(){return montarBrief(id);},foco:'#br-msg',depois:function(dr){dr._brId=id;if(dr._brLig)return;dr._brLig=1;
    function mexeu(){var r=RB[dr._brId];if(!r)return;r.sujo=true;r.msg='';var s=dr.querySelector('#br-enviar');if(s)s.disabled=false;var m=dr.querySelector('#br-m');if(m)m.textContent='Alterações não enviadas.';}
    dr.addEventListener('input',function(ev){var t=ev.target,r=RB[dr._brId];if(!r||!t.dataset||!t.dataset.br)return;r[t.dataset.br]=t.value;mexeu();});
    dr.addEventListener('change',function(ev){var t=ev.target,r=RB[dr._brId];if(!r||!t.dataset||t.dataset.brArte==null)return;var a=t.dataset.brArte;r.artes=r.artes.filter(function(x){return x!==a;});if(t.checked)r.artes.push(a);r.artes.sort(function(x,y){return ARTES.indexOf(x)-ARTES.indexOf(y);});mexeu();});
    dr.addEventListener('click',function(ev){if(ev.target.closest('#br-enviar')&&dr._brId&&RB[dr._brId])enviarBrief(dr._brId);});}});};

/* ================= DIVULGAÇÃO DOS EVENTOS (tela do Marketing) ================= */
function planoDe(id){var d=div[id];if(d)return d;return {canais:CANAIS.map(function(n,i){return {id:'c'+i,nome:n,resp:''};}),posts:[],bastidores:{quem:'',linkedin:'?'},feita:null,_novo:true};}
function feitaDe(id){var d=div[id];return d&&d.feita&&d.feita.em?d.feita:null;}
function antes(d){return (d.posts||[]).filter(function(p){return p.mom==='antes';});}
function situDiv(e){var d=div[e.id];if(feitaDe(e.id))return ['Divulgação feita','ok'];if(!brOk(e))return ['Sem briefing','warn'];
  if(!d||!(d.posts||[]).length)return ['Briefing recebido','neutral'];var a=antes(d),n=a.filter(function(p){return p.pub;}).length;return [n+' de '+a.length+' posts de antes publicados','neutral'];}
function salvarPlano(id,d){var o=JSON.parse(JSON.stringify(d));delete o._novo;delete o.id;o.nome=(evDe(id)||{}).nome||'';o.em=new Date().toISOString();
  div[id]=Object.assign({},o);return db.doc('mkt_divulgacao/'+id).set(o).catch(function(){alertMsg('Não foi possível salvar a divulgação.');});}
var AUT={};
function carregarAut(id){if(AUT[id]||!db)return;AUT[id]={carregando:true};
  db.doc('inscricoes/'+id).get().then(function(s){var r=s.exists?(s.data().respostas||[]):[];AUT[id]={l:r};painelAtualizar('view-mkt-div');},function(){AUT[id]={erro:true};painelAtualizar('view-mkt-div');});}
function autBlk(e){var a=AUT[e.id];if(!(e.inscricao&&e.inscricao.formId))return '<p class="note" style="margin:0">Este evento não tem o Forms do app, então a autorização de imagem não chega aqui.</p>';
  if(!a||a.carregando)return '<p class="note" style="margin:0">Carregando as respostas…</p>';if(a.erro)return '<p class="note" style="margin:0">Não foi possível ler as respostas.</p>';
  var sim=a.l.filter(function(r){return r.imagem===true;}),nao=a.l.filter(function(r){return r.imagem===false;}),sr=a.l.length-sim.length-nao.length;
  if(!a.l.length)return '<p class="note" style="margin:0">Ninguém se inscreveu ainda.</p>';
  return '<div class="br-aut"><span class="chip ok">'+sim.length+' autorizaram</span><span class="chip '+(nao.length?'bad':'neutral')+'">'+nao.length+' não autorizaram</span>'+(sr?'<span class="chip neutral">'+sr+' sem resposta</span>':'')+'</div>'+
    (nao.length?'<p class="note" style="margin:8px 0 4px">Cuidado nas fotos com:</p><ul class="br-nao">'+nao.map(function(r){return '<li>'+esc(r.nome||r.email||'sem nome')+'</li>';}).join('')+'</ul>':'');}
function planoBlk(e,ed){var d=planoDe(e.id),mk=membrosDe('Marketing');
  return d.canais.map(function(c){var ps=d.posts.filter(function(p){return p.canal===c.id;}).sort(function(a,b){var o=['antes','durante','depois'];return o.indexOf(a.mom)-o.indexOf(b.mom)||String(a.data||'').localeCompare(String(b.data||''));});
    var cab=ed?'<div class="dv-cab"><input class="dv-nome" data-dc="'+esc(c.id)+'" data-df="nome" value="'+esc(c.nome)+'" maxlength="40" aria-label="Canal"><label class="dv-resp"><span>Responsável</span><select data-dc="'+esc(c.id)+'" data-df="resp">'+opsMembros(mk,c.resp,'— escolher —')+'</select></label><button type="button" class="cf-x" data-dcx="'+esc(c.id)+'" aria-label="Tirar o canal '+esc(c.nome)+'" title="Tirar canal">&times;</button></div>'
      :'<div class="dv-cab"><b>'+esc(c.nome)+'</b><span class="note">'+(c.resp?'resp. '+esc(nomeMembro(c.resp)||'—'):'sem responsável')+'</span></div>';
    var lis=ps.map(function(p){var a='data-dp="'+esc(p.id)+'" data-df=';
      return ed?'<li class="dv-p'+(p.pub?' pub':'')+'"><select '+a+'"mom" aria-label="Quando">'+MOM.map(function(m){return '<option value="'+m[0]+'"'+(m[0]===p.mom?' selected':'')+'>'+m[1]+'</option>';}).join('')+'</select>'+
        '<input '+a+'"oque" maxlength="100" placeholder="O que vai ser postado (ex.: post de anúncio)" value="'+esc(p.oque||'')+'" aria-label="O que sai">'+
        '<input '+a+'"data" type="date" value="'+esc(p.data||'')+'" aria-label="Data prevista">'+
        (iEt(etapaDe(p))>=3?'<label class="check dv-pub"><input type="checkbox" '+a+'"pub"'+(p.pub?' checked':'')+'>Publicado</label>':'<span class="chip '+ET_CHIP[etapaDe(p)]+' dv-pub" title="Publicar depois da aprovação, na tela Posts">'+rotEt(etapaDe(p))+'</span>')+
        '<button type="button" class="cf-x" data-dpx="'+esc(p.id)+'" aria-label="Tirar o post" title="Tirar post">&times;</button></li>'
        :'<li class="dv-p'+(p.pub?' pub':'')+'"><span class="chip neutral">'+(MOM.filter(function(m){return m[0]===p.mom;})[0]||['',''])[1]+'</span><span>'+esc(p.oque||'—')+'</span><span class="note">'+(p.data?ddmm(p.data):'')+'</span><span class="chip '+ET_CHIP[etapaDe(p)]+'">'+rotEt(etapaDe(p))+'</span></li>';}).join('');
    return '<div class="dv-canal">'+cab+(lis?'<ul class="dv-l">'+lis+'</ul>':'<p class="note" style="margin:4px 0 0">Nada planejado neste canal.</p>')+(ed?'<button type="button" class="btn small ghost" data-dpadd="'+esc(c.id)+'">+ Post</button>':'')+'</div>';}).join('')+
    (ed?'<button type="button" class="btn small ghost" data-dcadd>+ Adicionar canal</button>':'');}
function bastBlk(e,ed){var b=planoDe(e.id).bastidores||{};
  return ed?'<div class="fin-grid"><div class="field"><label for="dv-quem">Quem grava os bastidores</label><select id="dv-quem" data-db="quem">'+opsMembros(membrosDe(''),b.quem,'— escolher —')+'</select></div>'+
    '<div class="field"><label for="dv-lk">O convidado vai postar no LinkedIn?</label><select id="dv-lk" data-db="linkedin">'+LKD.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===(b.linkedin||'?')?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></div></div>'
    :tabela([['Quem grava',esc(nomeMembro(b.quem)||'a definir')],['Convidado posta no LinkedIn',(LKD.filter(function(x){return x[0]===(b.linkedin||'?');})[0]||LKD[0])[1]]]);}
var DM={};
function rodDiv(e){var d=planoDe(e.id),f=feitaDe(e.id),a=antes(d),falta=!a.length||a.some(function(p){return !p.pub;});
  if(!podeFeita()||(window.__travado&&__travado(e)))return f?'<p class="note" style="margin:0">Divulgação feita, marcada por '+esc(prim(f.por))+' em '+ddmm(f.em)+'.</p>':'';
  var bt=f?'<button type="button" class="btn ghost" id="dv-desf">Desfazer “Divulgação feita”</button>':'<button type="button" class="btn" id="dv-feita"'+(falta?' disabled':'')+'>Divulgação feita</button>';
  var dica=DM[e.id]||(f?'Marcada por '+prim(f.por)+' em '+ddmm(f.em)+'.':!brOk(e)?'Aguardando o briefing de Eventos.':!a.length?'Planeje ao menos um post de antes do evento.':falta?'Libera quando todos os posts de antes estiverem publicados.':'');
  return '<div class="btns">'+bt+'<span class="msg" id="dv-m" role="status">'+esc(dica)+'</span></div>';}
function montarDiv(id){var e=evDe(id);if(!e)return null;carregarAut(id);var ed=pode('Marketing','editar')&&!feitaDe(id)&&!(window.__travado&&__travado(e)),s=situDiv(e);
  var sub=dataLonga(e)+(e.sala?' · '+esc(e.sala):'')+' <span class="chip '+s[1]+'">'+esc(s[0])+'</span>';
  var corpo=blk('Briefing',briefCompleto(e))+blk('Plano de divulgação',(pode('Marketing','editar')&&feitaDe(id)?'<p class="note" style="margin:0 0 8px">Com a divulgação feita, o plano fica fechado. Para mudar, a diretoria desfaz o “Divulgação feita”.</p>':'')+planoBlk(e,ed))+blk('Bastidores',bastBlk(e,ed))+blk('Autorização de imagem',autBlk(e));
  return {titulo:e.nome||'Evento',sub:sub,corpo:corpo,rodape:rodDiv(e)};}
function marcarFeita(id,on){var q=quem(),d=planoDe(id);DM[id]='Salvando…';painelAtualizar('view-mkt-div');
  d.feita=on?{em:q.em,por:q.por,uid:q.uid}:null;
  Promise.all([salvarPlano(id,d),db.doc('eventos/'+id).update({'etapas.divulgacao':on?{s:'ok',em:q.em,por:q.por,uid:q.uid}:null})])
    .then(function(){DM[id]=on?'Divulgação feita: o ponto do checklist ficou verde.':'Desfeito.';painelAtualizar('view-mkt-div');})
    .catch(function(){DM[id]='Não foi possível salvar. Confira se seu cargo permite.';painelAtualizar('view-mkt-div');});}
var aberto=null;
function forcar(dr){var a=document.activeElement;if(a&&a.blur&&dr.contains(a))a.blur();painelAtualizar('view-mkt-div');}
function abrirDiv(id){aberto=id;delete DM[id];
  painelAbrir({sec:'view-mkt-div',chave:id,montar:function(){return montarDiv(id);},aoFechar:function(){aberto=null;},depois:function(dr){dr._dvId=id;if(dr._dvLig)return;dr._dvLig=1;
    function cur(){var i=dr._dvId;return i&&!feitaDe(i)&&pode('Marketing','editar')?{id:i,d:JSON.parse(JSON.stringify(planoDe(i)))}:null;}
    dr.addEventListener('change',function(ev){var t=ev.target,c=cur();if(!c||!t.dataset)return;
      if(t.dataset.dc){var k=c.d.canais.filter(function(x){return x.id===t.dataset.dc;})[0];if(k)k[t.dataset.df]=t.dataset.df==='nome'?(t.value.trim().slice(0,40)||k.nome):t.value;}
      else if(t.dataset.dp){var p=c.d.posts.filter(function(x){return x.id===t.dataset.dp;})[0];if(!p)return;p[t.dataset.df]=t.type==='checkbox'?t.checked:t.value.slice(0,100);if(t.dataset.df==='pub')p.etapa=t.checked?'publicado':'agendado';if(t.type==='checkbox'){var li=t.closest('.dv-p');if(li)li.classList.toggle('pub',t.checked);}}
      else if(t.dataset.db){c.d.bastidores=c.d.bastidores||{};c.d.bastidores[t.dataset.db]=t.value;}
      else return;
      delete DM[c.id];salvarPlano(c.id,c.d).then(function(){if(t.dataset.df==='pub'||t.dataset.df==='mom')forcar(dr);});});
    dr.addEventListener('click',function(ev){var b=ev.target.closest('[data-dpadd],[data-dpx],[data-dcadd],[data-dcx],#dv-feita,#dv-desf');if(!b)return;var i=dr._dvId;
      if(b.id==='dv-feita'){marcarFeita(i,true);return;}if(b.id==='dv-desf'){marcarFeita(i,false);return;}
      var c=cur();if(!c)return;
      if(b.dataset.dpadd){c.d.posts.push({id:nid(),canal:b.dataset.dpadd,mom:'antes',oque:'',data:'',pub:false,etapa:'ideia'});}
      else if(b.dataset.dpx){c.d.posts=c.d.posts.filter(function(x){return x.id!==b.dataset.dpx;});}
      else if(b.hasAttribute('data-dcadd')){c.d.canais.push({id:nid(),nome:'Outro canal',resp:''});}
      else if(b.dataset.dcx){if(!b.dataset.sure&&c.d.posts.some(function(x){return x.canal===b.dataset.dcx;})){b.dataset.sure='1';b.textContent='Tirar?';setTimeout(function(){delete b.dataset.sure;b.innerHTML='&times;';},4000);return;}
        c.d.canais=c.d.canais.filter(function(x){return x.id!==b.dataset.dcx;});c.d.posts=c.d.posts.filter(function(x){return x.canal!==b.dataset.dcx;});}
      salvarPlano(c.id,c.d);forcar(dr);
      if(b.dataset.dpadd){var l=dr.querySelectorAll('[data-dp][data-df="oque"]');for(var k=0;k<l.length;k++)if(!l[k].value){l[k].focus();break;}}});}});}
window.__abrirDiv=function(id){if(window.__irArea)__irArea('Marketing','mkt-div');setTimeout(function(){abrirDiv(id);},60);};

/* ================= POSTS (tela do Marketing) =================
   Os mesmos posts do plano de divulgação de cada evento (mkt_divulgacao/{eventoId}.posts), com mais campos:
   {formato, legenda, arte, resp, etapa:'ideia'|'producao'|'aprovacao'|'agendado'|'publicado', aprovado:{em,por,uid}|null}.
   O "oque" do plano é o tema; "canal" é a rede. pub = (etapa publicado), para o "Divulgação feita" continuar igual.
   Aprovação (passar de "Aprovação" para "Agendado"): a diretoria do Marketing, a diretoria de Eventos e o DEV.
   Mexer no tema, legenda, arte ou formato de um post já aprovado volta ele para "Aprovação". */
var ETAPAS=[['ideia','Ideia'],['producao','Produção'],['aprovacao','Aprovação'],['agendado','Agendado'],['publicado','Publicado']];
var FORMATOS=[['feed','Feed'],['story','Story'],['reels','Reels'],['outro','Outro']];
var ET_CHIP={ideia:'neutral',producao:'neutral',aprovacao:'warn',agendado:'wine',publicado:'ok'};
function etapaDe(p){return ETAPAS.some(function(x){return x[0]===p.etapa;})?p.etapa:(p.pub?'publicado':'ideia');}
function iEt(k){for(var i=0;i<ETAPAS.length;i++)if(ETAPAS[i][0]===k)return i;return 0;}
function rotEt(k){return ETAPAS[iEt(k)][1];}
function rotFmt(k){return (FORMATOS.filter(function(x){return x[0]===k;})[0]||['',''])[1];}
function podeAprovar(){var p=P();return !!p&&(p.dev()||p.cargoEm('Marketing')==='Diretor(a)'||p.cargoEm('Eventos')==='Diretor(a)');}
function edPosts(e){return !!e&&pode('Marketing','editar')&&!feitaDe(e.id)&&!(window.__travado&&__travado(e));}
function canalNome(d,id){var c=(d.canais||[]).filter(function(x){return x.id===id;})[0];return c?c.nome:'—';}
/* todos os posts de todos os eventos (os dos eventos passados só com "mostrar passados") */
function todosPosts(){var t=hoje(),ps=$('ps-pass')&&$('ps-pass').checked,fe=$('ps-ev')?$('ps-ev').value:'',out=[];
  events.forEach(function(e){var d=div[e.id];if(!d||!(d.posts||[]).length)return;if(fe&&e.id!==fe)return;
    if(/\[teste\]/i.test(e.nome||'')&&$('b-teste')&&!$('b-teste').checked)return;
    if(!fe&&!ps&&e.data&&(e.data<t||e.status==='realizado'))return;
    d.posts.forEach(function(p){out.push({e:e,d:d,p:p,et:etapaDe(p)});});});
  return out.sort(function(a,b){return String(a.p.data||'9').localeCompare(String(b.p.data||'9'));});}
function cartao(x,comData){var p=x.p;
  return '<button type="button" class="ps-card et-'+x.et+'" data-psopen="'+esc(x.e.id)+'|'+esc(p.id)+'"><b>'+esc(p.oque||'Sem tema')+'</b>'+
    '<span class="note">'+esc(x.e.nome||'Evento')+'</span><span class="ps-meta">'+esc(canalNome(x.d,p.canal))+(p.formato?' · '+rotFmt(p.formato):'')+(comData&&p.data?' · '+ddmm(p.data):'')+(p.resp?' · '+esc(prim(nomeMembro(p.resp))):'')+'</span></button>';}
var PS={vista:'cal',mes:hoje().slice(0,7)};
try{var v0=localStorage.getItem('ps-vista');if(v0==='cal'||v0==='kb')PS.vista=v0;}catch(e){}
var MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function calHtml(l){var y=+PS.mes.slice(0,4),m=+PS.mes.slice(5,7)-1,pri=new Date(y,m,1),ini=(pri.getDay()+6)%7,dias=new Date(y,m+1,0).getDate(),t=hoje();
  var por={};l.forEach(function(x){if(x.p.data&&x.p.data.slice(0,7)===PS.mes)(por[x.p.data]=por[x.p.data]||[]).push(x);});
  var h='<div class="ps-cal">'+['seg','ter','qua','qui','sex','sáb','dom'].map(function(d){return '<div class="ps-dow">'+d+'</div>';}).join('');
  for(var i=0;i<ini;i++)h+='<div class="ps-dia vazio" aria-hidden="true"></div>';
  for(var dd=1;dd<=dias;dd++){var k=PS.mes+'-'+(dd<10?'0':'')+dd,ev=events.filter(function(e){return e.data===k&&e.status!=='cancelado';});
    h+='<div class="ps-dia'+(k===t?' hoje':'')+'"><span class="ps-n">'+dd+'</span>'+ev.map(function(e){return '<span class="ps-evd" title="Dia do evento">◆ '+esc(e.nome||'Evento')+'</span>';}).join('')+
      (por[k]||[]).map(function(x){return '<button type="button" class="ps-chip et-'+x.et+'" data-psopen="'+esc(x.e.id)+'|'+esc(x.p.id)+'" title="'+esc(rotEt(x.et)+' · '+(x.e.nome||''))+'">'+esc(canalNome(x.d,x.p.canal).slice(0,2))+' · '+esc(x.p.oque||'Sem tema')+'</button>';}).join('')+'</div>';}
  h+='</div>';var sem=l.filter(function(x){return !x.p.data;});
  if(sem.length)h+='<h3 class="ps-h">Sem data</h3><div class="ps-sem">'+sem.map(function(x){return cartao(x,false);}).join('')+'</div>';
  return h;}
function kbHtml(l){return '<div class="ps-kb">'+ETAPAS.map(function(s){var c=l.filter(function(x){return x.et===s[0];});
  return '<div class="ps-col"><h3 class="ps-h">'+s[1]+' <span class="chip '+ET_CHIP[s[0]]+'">'+c.length+'</span></h3>'+(c.length?c.map(function(x){return cartao(x,true);}).join(''):'<p class="note">Nada aqui.</p>')+'</div>';}).join('')+'</div>';}
function renderPosts(){if(!$('ps-corpo'))return;var l=todosPosts();
  var sel=$('ps-ev'),cur=sel.value,t=hoje(),evs=events.filter(function(e){return div[e.id]&&(div[e.id].posts||[]).length||(e.data&&e.data>=t&&e.status!=='realizado'&&e.status!=='cancelado');})
    .sort(function(a,b){return (a.data||'9')<(b.data||'9')?-1:1;});
  sel.innerHTML='<option value="">Todos os eventos</option>'+evs.map(function(e){return '<option value="'+esc(e.id)+'"'+(e.id===cur?' selected':'')+'>'+esc((e.data?ddmm(e.data)+' · ':'')+(e.nome||'Evento'))+'</option>';}).join('');
  $('ps-vcal').setAttribute('aria-pressed',PS.vista==='cal');$('ps-vkb').setAttribute('aria-pressed',PS.vista==='kb');
  $('ps-mesnav').hidden=PS.vista!=='cal';$('ps-mes').textContent=MESES[+PS.mes.slice(5,7)-1]+' de '+PS.mes.slice(0,4);
  $('ps-novo').hidden=!pode('Marketing','editar');
  var apr=l.filter(function(x){return x.et==='aprovacao';}).length;
  $('ps-conta').textContent=l.length+(l.length===1?' post':' posts')+(apr?' · '+apr+' esperando aprovação':'');
  $('ps-corpo').innerHTML=!l.length?'<p class="empty">Nenhum post ainda. Os posts saem do plano de divulgação de cada evento: use “+ Post” ou a tela Divulgação dos eventos.</p>':PS.vista==='cal'?calHtml(l):kbHtml(l);}
/* painel do post */
var PM={};
function achar(eid,pid){var d=div[eid];if(!d)return null;var p=(d.posts||[]).filter(function(x){return x.id===pid;})[0];return p?{e:evDe(eid),d:d,p:p}:null;}
function montarPost(eid,pid){var x=achar(eid,pid);if(!x||!x.e)return null;var e=x.e,p=x.p,d=x.d,ed=edPosts(e),et=etapaDe(p),i=iEt(et),mk=membrosDe('Marketing'),a='data-pf=';
  var sub=esc(e.nome||'Evento')+' · '+dataLonga(e)+' <span class="chip '+ET_CHIP[et]+'">'+rotEt(et)+'</span>';
  var trilha='<ol class="ps-trilha">'+ETAPAS.map(function(s,j){return '<li class="'+(j<i?'feito':j===i?'agora':'')+'">'+s[1]+'</li>';}).join('')+'</ol>'+
    (p.aprovado&&p.aprovado.em&&i>=3?'<p class="note" style="margin:6px 0 0">Aprovado por '+esc(prim(p.aprovado.por))+' em '+ddmm(p.aprovado.em.slice(0,10))+'.</p>':'');
  var campos;
  if(ed){campos='<div class="fin-grid">'+
    '<div class="field"><label for="ps-rede">Rede</label><select id="ps-rede" '+a+'"canal">'+(d.canais||[]).map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===p.canal?' selected':'')+'>'+esc(c.nome)+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label for="ps-fmt">Formato</label><select id="ps-fmt" '+a+'"formato"><option value="">— escolher —</option>'+FORMATOS.map(function(f){return '<option value="'+f[0]+'"'+(f[0]===p.formato?' selected':'')+'>'+f[1]+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label for="ps-data">Data</label><input id="ps-data" type="date" '+a+'"data" value="'+esc(p.data||'')+'"></div>'+
    '<div class="field"><label for="ps-mom">Quando</label><select id="ps-mom" '+a+'"mom">'+MOM.map(function(m){return '<option value="'+m[0]+'"'+(m[0]===p.mom?' selected':'')+'>'+m[1]+' do evento</option>';}).join('')+'</select></div></div>'+
    '<div class="field"><label for="ps-tema">Tema</label><input id="ps-tema" '+a+'"oque" maxlength="100" placeholder="Ex.: anúncio do convidado" value="'+esc(p.oque||'')+'"></div>'+
    '<div class="field"><label for="ps-leg">Legenda</label><textarea id="ps-leg" '+a+'"legenda" rows="5" maxlength="2200">'+esc(p.legenda||'')+'</textarea></div>'+
    '<div class="fin-grid"><div class="field"><label for="ps-arte">Link da arte <span class="rq opt">Drive ou Canva</span></label><input id="ps-arte" type="url" '+a+'"arte" placeholder="https://" value="'+esc(p.arte||'')+'"></div>'+
    '<div class="field"><label for="ps-resp">Responsável</label><select id="ps-resp" '+a+'"resp">'+opsMembros(mk,p.resp,'— escolher —')+'</select></div></div>';}
  else{var ar=safeUrl(p.arte);campos=tabela([['Rede',esc(canalNome(d,p.canal))],['Formato',esc(rotFmt(p.formato)||'—')],['Data',p.data?ddmm(p.data):'—'],['Quando',(MOM.filter(function(m){return m[0]===p.mom;})[0]||['','—'])[1]],
    ['Tema',esc(p.oque||'—')],['Legenda',esc(p.legenda||'—').replace(/\n/g,'<br>')],['Arte',ar?'<a href="'+esc(ar)+'" target="_blank" rel="noopener">Abrir ↗</a>':'—'],['Responsável',esc(nomeMembro(p.resp)||'—')]]);}
  var bt='';
  if(ed){if(i>0)bt+='<button type="button" class="btn ghost" data-psmove="-1">← '+rotEt(ETAPAS[i-1][0])+'</button>';
    if(et==='aprovacao')bt+=podeAprovar()?'<button type="button" class="btn" data-psmove="1">Aprovar</button>':'';
    else if(i<ETAPAS.length-1)bt+='<button type="button" class="btn" data-psmove="1">'+rotEt(ETAPAS[i+1][0])+' →</button>';
    bt+='<button type="button" class="btn ghost danger" data-psx>Excluir post</button>';}
  else if(et==='aprovacao'&&podeAprovar()&&!feitaDe(e.id))bt+='<button type="button" class="btn" data-psmove="1">Aprovar</button>';
  var dica=PM[pid]||(et==='aprovacao'&&!podeAprovar()?'Aguardando a aprovação da diretoria de Marketing ou de Eventos.':feitaDe(e.id)?'A divulgação deste evento já foi marcada como feita: o plano está fechado.':'');
  return {titulo:p.oque||'Post sem tema',sub:sub,corpo:blk('Etapa',trilha)+blk('Post',campos),rodape:'<div class="btns">'+bt+'<span class="msg" id="ps-m" role="status">'+esc(dica)+'</span></div>'};}
function salvarPost(eid,pid,f,msg){var d=JSON.parse(JSON.stringify(planoDe(eid))),p=(d.posts||[]).filter(function(x){return x.id===pid;})[0];if(!p)return;
  f(p,d);p.pub=etapaDe(p)==='publicado';delete PM[pid];if(msg)PM[pid]=msg;
  return salvarPlano(eid,d).then(function(){renderPosts();painelAtualizar('view-mkt-posts');painelAtualizar('view-mkt-div');});}
function abrirPost(eid,pid){painelAbrir({sec:'view-mkt-posts',chave:'post:'+eid+':'+pid,montar:function(){return montarPost(eid,pid);},depois:function(dr){dr._ps=[eid,pid];if(dr._psLig)return;dr._psLig=1;
    dr.addEventListener('change',function(ev){var t=ev.target,k=t.dataset&&t.dataset.pf,c=dr._ps;if(!k||!c)return;var v=t.value;
      if(k==='arte'&&v.trim()&&!safeUrl(v.trim())){var m=dr.querySelector('#ps-m');if(m)m.textContent='O link da arte precisa começar com https://';return;}
      var volta=['oque','legenda','arte','formato'].indexOf(k)>=0;
      salvarPost(c[0],c[1],function(p){p[k]=k==='legenda'?v.slice(0,2200):k==='oque'?v.slice(0,100):v.trim();
        if(volta&&p.aprovado&&iEt(etapaDe(p))>=3&&etapaDe(p)!=='publicado'){p.etapa='aprovacao';p.aprovado=null;PM[p.id]='Mudou depois de aprovado: voltou para Aprovação.';}});});
    dr.addEventListener('click',function(ev){var b=ev.target.closest('[data-psmove],[data-psx]'),c=dr._ps;if(!b||!c)return;
      if(b.hasAttribute('data-psx')){if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Excluir mesmo?';setTimeout(function(){delete b.dataset.sure;b.textContent='Excluir post';},4000);return;}
        var d=JSON.parse(JSON.stringify(planoDe(c[0])));d.posts=d.posts.filter(function(x){return x.id!==c[1];});salvarPlano(c[0],d).then(function(){painelFechar();renderPosts();});return;}
      var dir=+b.dataset.psmove;
      salvarPost(c[0],c[1],function(p){var i=iEt(etapaDe(p)),n=ETAPAS[Math.max(0,Math.min(ETAPAS.length-1,i+dir))][0];
        if(dir>0&&etapaDe(p)==='aprovacao'){if(!podeAprovar())return;var q=quem();p.aprovado={em:q.em,por:q.por,uid:q.uid};}
        if(iEt(n)<3)p.aprovado=null;p.etapa=n;});});}});}
function novoPost(){var t=hoje(),evs=events.filter(function(e){return e.data&&e.data>=t&&e.status!=='realizado'&&e.status!=='cancelado'&&edPosts(e);}).sort(function(a,b){return a.data<b.data?-1:1;});
  painelAbrir({sec:'view-mkt-posts',chave:'novo',foco:'#psn-ev',montar:function(){
    var c=evs.length?'<div class="field"><label for="psn-ev">Evento</label><select id="psn-ev">'+evs.map(function(e){return '<option value="'+esc(e.id)+'"'+(e.id===$('ps-ev').value?' selected':'')+'>'+esc(ddmm(e.data)+' · '+(e.nome||'Evento'))+'</option>';}).join('')+'</select></div>'+
      '<div class="field"><label for="psn-tema">Tema</label><input id="psn-tema" maxlength="100" placeholder="Ex.: anúncio do convidado"></div>'
      :'<p class="note" style="margin:0">Nenhum evento pela frente com o plano de divulgação aberto.</p>';
    return {titulo:'Novo post',sub:'Só posts de eventos. Ele entra no plano de divulgação do evento, na etapa Ideia.',corpo:blk('',c),rodape:evs.length?'<div class="btns"><button type="button" class="btn" id="psn-ok">Criar post</button></div>':''};},
    depois:function(dr){var b=dr.querySelector('#psn-ok');if(!b)return;b.onclick=function(){var eid=dr.querySelector('#psn-ev').value,tema=dr.querySelector('#psn-tema').value.trim().slice(0,100),d=JSON.parse(JSON.stringify(planoDe(eid)));
      if(!d.canais.length)d.canais.push({id:nid(),nome:'Instagram',resp:''});
      var p={id:nid(),canal:d.canais[0].id,mom:'antes',oque:tema,data:'',pub:false,etapa:'ideia',formato:'',legenda:'',arte:'',resp:window.__euId||''};d.posts.push(p);
      b.disabled=true;salvarPlano(eid,d).then(function(){renderPosts();abrirPost(eid,p.id);});};}});}
var secP=document.createElement('section');secP.id='view-mkt-posts';secP.hidden=true;secP.setAttribute('aria-labelledby','mkt-posts-title');
secP.innerHTML='<div class="section-head"><div><h2 id="mkt-posts-title">Posts</h2><p class="note">Os posts dos eventos, da ideia à publicação: ideia, produção, aprovação, agendado e publicado. Quem aprova é a diretoria de Marketing ou de Eventos.</p></div><button type="button" class="btn" id="ps-novo">+ Post</button></div>'+
  '<div class="sbar"><div class="ps-vistas" role="group" aria-label="Ver como"><button type="button" class="btn small ghost" id="ps-vcal" aria-pressed="true">Calendário</button><button type="button" class="btn small ghost" id="ps-vkb" aria-pressed="false">Etapas</button></div>'+
  '<span class="ps-mesnav" id="ps-mesnav"><button type="button" class="btn small ghost" id="ps-ant" aria-label="Mês anterior">‹</button><b id="ps-mes"></b><button type="button" class="btn small ghost" id="ps-prox" aria-label="Próximo mês">›</button></span>'+
  '<select id="ps-ev" aria-label="Evento"></select><label class="check"><input type="checkbox" id="ps-pass"> Mostrar eventos passados</label><span class="note" id="ps-conta" aria-live="polite"></span></div><div id="ps-corpo"></div>';
document.querySelector('main').appendChild(secP);
function vista(v){PS.vista=v;try{localStorage.setItem('ps-vista',v);}catch(e){}renderPosts();}
function mes(n){var y=+PS.mes.slice(0,4),m=+PS.mes.slice(5,7)-1+n,dt=new Date(y,m,1);PS.mes=iso(dt).slice(0,7);renderPosts();}
$('ps-vcal').onclick=function(){vista('cal');};$('ps-vkb').onclick=function(){vista('kb');};
$('ps-ant').onclick=function(){mes(-1);};$('ps-prox').onclick=function(){mes(1);};
$('ps-ev').addEventListener('change',renderPosts);$('ps-pass').addEventListener('change',renderPosts);$('ps-novo').onclick=novoPost;
$('ps-corpo').addEventListener('click',function(ev){var b=ev.target.closest('[data-psopen]');if(!b)return;var k=b.dataset.psopen.split('|');abrirPost(k[0],k[1]);});

/* lista: próximos eventos, com a situação do briefing e da divulgação */
var sec=document.createElement('section');sec.id='view-mkt-div';sec.hidden=true;sec.setAttribute('aria-labelledby','mkt-div-title');
sec.innerHTML='<div class="section-head"><div><h2 id="mkt-div-title">Divulgação dos eventos</h2><p class="note">O briefing que Eventos envia, o plano de divulgação por canal, os bastidores e a autorização de imagem de cada evento. O prazo da divulgação é '+PRAZO+' dias antes do evento.</p></div></div>'+
  '<div class="sbar"><input type="search" id="dv-busca" placeholder="Buscar evento" aria-label="Buscar evento"><label class="check"><input type="checkbox" id="dv-pass"> Mostrar eventos passados</label><span class="note" id="dv-conta" aria-live="polite"></span></div><div class="tablewrap"><table id="dv-tab" class="tlist"></table></div>';
document.querySelector('main').appendChild(sec);
function nrm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
function renderDiv(){var t=hoje(),q=nrm($('dv-busca').value).trim(),ps=$('dv-pass').checked;
  var l=events.filter(function(e){if(/\[teste\]/i.test(e.nome||'')&&$('b-teste')&&!$('b-teste').checked)return false;if(!ps&&(!e.data||e.data<t||e.status==='realizado'))return false;return !q||nrm(e.nome).indexOf(q)>=0;})
    .sort(function(a,b){return ps?((a.data||'')<(b.data||'')?1:-1):((a.data||'9')<(b.data||'9')?-1:1);});
  $('dv-conta').textContent=l.length+(l.length===1?' evento':' eventos');
  var h='<thead><tr><th>Data</th><th>Evento</th><th>Briefing</th><th>Divulgação</th><th>Prazo</th></tr></thead><tbody>';
  if(!l.length)h+='<tr><td colspan="5" class="empty">'+(ps?'Nenhum evento.':'Nenhum evento pela frente. Marque “Mostrar eventos passados” para ver os anteriores.')+'</td></tr>';
  l.forEach(function(e){var s=situDiv(e),pz=e.data?somaDias(e.data,-PRAZO):'',atr=pz&&pz<t&&!feitaDe(e.id)&&e.status!=='realizado',b=e.briefing;
    h+='<tr data-dvopen="'+esc(e.id)+'" tabindex="0"><td class="num"><b>'+(e.data?ddmm(e.data)+'/'+e.data.slice(2,4):'—')+'</b></td><td><span class="tn">'+esc(e.nome||'Sem nome')+'</span><span class="tsub">'+esc([e.tipo,e.sala].filter(Boolean).join(' · '))+'</span></td>'+
      '<td>'+(brOk(e)?'<span class="chip ok">Recebido '+ddmm(b.enviadoEm)+'</span>'+(b.atualizadoEm&&b.atualizadoEm>b.enviadoEm?' <span class="chip warn">atualizado '+ddmm(b.atualizadoEm)+'</span>':''):'<span class="chip warn">Ainda não</span>')+'</td>'+
      '<td><span class="chip '+s[1]+'">'+esc(s[0])+'</span></td><td class="num'+(atr?' dv-atr':'')+'">'+(pz?ddmm(pz)+(atr?' · atrasado':''):'—')+'</td></tr>';});
  $('dv-tab').innerHTML=h+'</tbody>';}
$('dv-busca').addEventListener('input',renderDiv);$('dv-pass').addEventListener('change',renderDiv);
function cliqueDv(ev){var tr=ev.target.closest('[data-dvopen]');if(tr&&(ev.type==='click'||ev.key==='Enter'||ev.key===' ')){if(ev.type==='keydown')ev.preventDefault();abrirDiv(tr.dataset.dvopen);}}
$('dv-tab').addEventListener('click',cliqueDv);$('dv-tab').addEventListener('keydown',cliqueDv);
function tudo(){adiar('view-mkt-div',renderDiv);painelAtualizar('view-mkt-div');adiar('view-mkt-posts',renderPosts);painelAtualizar('view-mkt-posts');}
var _rb=renderBase;renderBase=function(){_rb.apply(this,arguments);tudo();};
var lig=false;
function ligar(){if(lig||!db)return;lig=true;db.collection('mkt_divulgacao').onSnapshot(function(s){var m={};s.docs.forEach(function(x){var o=Object.assign({},x.data());o.id=x.id;m[x.id]=o;});div=m;tudo();},function(){});}
document.addEventListener('permissoes',function(){ligar();tudo();});
document.addEventListener('base-pronta',ligar);
document.addEventListener('membros',function(){painelAtualizar('view-mkt-div');painelAtualizar('view-mkt-posts');});
/* dados do Marketing para o relatório final do evento (pos.js) */
window.__mktRel=function(e){var d=div[e.id]||null,b=e.briefing||null,pl=d||planoDe(e.id),bs=pl.bastidores||{};
  function rot(l,v,pad){return (l.filter(function(x){return x[0]===v;})[0]||pad||['',''])[1];}
  return {briefing:b&&b.enviadoEm?{mensagem:b.mensagem||'',artes:(b.artes||[]).join(', '),pasta:b.pasta||'',obs:b.obs||'',em:b.enviadoEm||'',por:b.enviadoPor||'',atEm:b.atualizadoEm||''}:null,
    feita:feitaDe(e.id),tem:!!d,
    canais:(pl.canais||[]).map(function(c){return {nome:c.nome||'',resp:nomeMembro(c.resp),posts:(pl.posts||[]).filter(function(p){return p.canal===c.id;}).map(function(p){return {mom:rot(MOM,p.mom),oque:p.oque||'',data:p.data||'',pub:!!p.pub};})};}),
    bastidores:{quem:nomeMembro(bs.quem),linkedin:rot(LKD,bs.linkedin||'?',LKD[0])}};};
/* link do e-mail do robô: #divulgacao=ID */
(function(){var m=/^#divulgacao=(.+)$/.exec(location.hash||'');if(!m)return;var id=decodeURIComponent(m[1]),n=0;
  (function tenta(){var p=P();if(p&&evDe(id)){if(p.podeEm('Marketing').ver)window.__abrirDiv(id);return;}if(++n<60)setTimeout(tenta,500);})();})();
renderDiv();renderPosts();
})();
