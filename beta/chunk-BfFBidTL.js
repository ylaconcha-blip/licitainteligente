import{Bt as xp,Ct as k,L as Kp,Pt as qe,Q as Th,V as N0,ct as Zp,pt as be,vt as g}from"./main-ICNO3PWP.js";var c=class extends Error{constructor(){super(`Ingresa tu API key de Anthropic en Ajustes.`)}};var i=class r{http=g(Zp);config=g(xp);settings=g(Kp);async completar(e,t=380){let o=this.settings.anthropicKey();if(!o)throw new c;let h=new qe({"x-api-key":o,"anthropic-version":`2023-06-01`,"anthropic-dangerous-direct-browser-access":`true`}),x={model:this.config.anthropicModel,max_tokens:t,messages:[{role:`user`,content:e}]};return(await Th(this.http.post(this.config.anthropicUrl,x,{headers:h}))).content?.[0]?.text??``}static ɵfac=function(t){return new(t||r)};static ɵprov=k({token:r,factory:r.ɵfac,providedIn:`root`})};var f=class r{client=g(i);cargando=be(!1);texto=be(``);error=be(``);async ejecutar(e,t){this.cargando.set(!0),this.error.set(``),this.texto.set(``);try{let o=await this.client.completar(e,t);return this.texto.set(o),o}catch(o){return this.error.set(N0(o)),``}finally{this.cargando.set(!1)}}limpiar(){this.texto.set(``),this.error.set(``)}static ɵfac=function(t){return new(t||r)};static ɵprov=k({token:r,factory:r.ɵfac})};var y=class{static keywordsEmpresa(e,t){return`Empresa chilena:"${e}". Rubro:${t}. Genera 15-20 keywords cortas para encontrar licitaciones en Mercado P\xFAblico Chile. Responde SOLO con keywords separadas por coma.`}static bases(e,t,o){return`[DATOS REALES \u2014 texto extra\xEDdo del PDF de bases; ${o}]
Empresa:${e.nombre}(${e.rubro},subrubros:[${e.subrubros.join(`,`)}])
[AN\xC1LISIS] Extrae solo lo que est\xE9 escrito en el texto. Si algo no aparece, responde "no aparece en el texto le\xEDdo":
1)Criterios de evaluaci\xF3n y ponderaciones exactas
2)Requisitos m\xEDnimos habilitantes
3)Plazos cr\xEDticos del proceso
4)Garant\xEDas requeridas
5)Experiencia m\xEDnima exigida
6)Se\xF1ales de bases a medida (marcas espec\xEDficas, requisitos excluyentes, ponderaciones inusuales), citando el texto
BASES:
${t}`}};export{y as n,f as t};