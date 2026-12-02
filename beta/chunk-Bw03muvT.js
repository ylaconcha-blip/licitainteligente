import{$ as Qp,B as Ht,Ft as k,K as ML,Kt as wh,ft as Yp,kt as g$1,rt as Sp,z as Ge}from"./main-KKG5PRXU.js";var g=class extends Error{constructor(){super(`Ingresa tu API key de Anthropic en Ajustes.`)}};var u=class n{http=g$1(Qp);config=g$1(Sp);settings=g$1(Yp);async completar(e,r=380){let o=this.settings.anthropicKey();if(!o)throw new g;let a=new Ge({"x-api-key":o,"anthropic-version":`2023-06-01`,"anthropic-dangerous-direct-browser-access":`true`}),s={model:this.config.anthropicModel,max_tokens:r,messages:[{role:`user`,content:e}]};return(await wh(this.http.post(this.config.anthropicUrl,s,{headers:a}))).content?.[0]?.text??``}static ɵfac=function(r){return new(r||n)};static ɵprov=k({token:n,factory:n.ɵfac,providedIn:`root`})};var y=class n{client=g$1(u);cargando=Ht(!1);texto=Ht(``);error=Ht(``);async ejecutar(e,r){this.cargando.set(!0),this.error.set(``),this.texto.set(``);try{let o=await this.client.completar(e,r);return this.texto.set(o),o}catch(o){return this.error.set(ML(o)),``}finally{this.cargando.set(!1)}}limpiar(){this.texto.set(``),this.error.set(``)}static ɵfac=function(r){return new(r||n)};static ɵprov=k({token:n,factory:n.ɵfac})};var h=n=>(n/1e6).toFixed(1);var C=class{static prediccionLicitacion(e,r){let o=e.detalle,a=o?.items.slice(0,4).map(c=>c.producto).filter(Boolean).join(`,`),s=e.riesgo.senales.length?`|riesgo_analizado:${e.riesgo.score}/100(${e.riesgo.senales.join(`,`)})`:``;return`[DATOS REALES API] Licitaci\xF3n Chile:"${e.nombre}"|org:"${e.organismo}"|id:${e.codigo}|tipo:${e.tipo}|$${h(e.montoEstimado)}M ${e.moneda}|${e.diasCierre}d cierre|reclamos:${e.reclamos}|${e.convocatoria===0?`cerrada`:`abierta`}|contralor\xEDa:${e.tomaRazon===1?`sí`:`no`}|pago:${o?.modalidadPago||`?`}|dur:${o?.duracion||`?`}|subcontr:${o?.subcontratacion===1?`sí`:`no`}${a?`|items:[${a}]`:``}${s}
[AN\xC1LISIS APP] Score empresa:${e.score}%
[EMPRESA] ${r.nombre}(${r.experienciaAnios}a,${r.rubro},subrubros:[${r.subrubros.join(`,`)}])
[PREDICCI\xD3N SOLICITADA] 4 puntos breves:
1)Competencia esperada en Chile para este tipo de licitaci\xF3n
2)Requisitos t\xE9cnicos y habilitantes probables
3)Estrategia de precio y t\xE1ctica concreta
4)Probabilidad de ganar (%) y factor m\xE1s cr\xEDtico`}static keywordsEmpresa(e,r){return`Empresa chilena:"${e}". Rubro:${r}. Genera 15-20 keywords cortas para encontrar licitaciones en Mercado P\xFAblico Chile. Responde SOLO con keywords separadas por coma.`}static riesgoManual(e,r,o,a){return`[DATOS REALES] ${e}
[AN\xC1LISIS APP] Score duros:${r}/100(${o.join(`,`)})
${a?`[BASES] `+a:``}
[PREDICCI\xD3N] INDICE:[0-100] NIVEL:[Bajo/Moderado/Alto/Cr\xEDtico] SENALES:[lista] RECOMENDACION:[postular/analizar/evitar]`}static aprendizaje(e,r){let o=r.slice(0,8).map(a=>`${a.nombre.substring(0,40)}:${a.resultado}${a.puntaje?` pts`+a.puntaje:``}${a.notas?` `+a.notas.substring(0,50):``}`).join(`
`);return`[AN\xC1LISIS+PREDICCI\xD3N] Historial ${e.nombre} Chile:
${o}
Breve:1)Patrones \xE9xito/fracaso 2)D\xF3nde van mejor 3)Errores 4)Recomendaciones 5)Pr\xF3ximo paso`}static bases(e,r){return`[DATOS REALES \u2014 texto extra\xEDdo del PDF de bases]
Empresa:${e.nombre}(${e.rubro},subrubros:[${e.subrubros.join(`,`)}])
[AN\xC1LISIS+PREDICCI\xD3N] Analiza breve:
1)Criterios evaluaci\xF3n+ponderaciones exactas
2)Requisitos m\xEDnimos habilitantes
3)Plazos cr\xEDticos del proceso
4)Garant\xEDas requeridas
5)Experiencia m\xEDnima
6)\u{1F7E1} Se\xF1ales de riesgo (bases a medida, marcas espec\xEDficas, ponderaciones inusuales)
7)\u{1F535} Veredicto: \xBFconviene postular? Factor m\xE1s importante para ganar.
BASES:
${r}`}static mercadoCompraAgil(e,r,o,a,s){let c=s.slice(0,8).map(t=>`${t.nombre}:${t.adjudicaciones}adj/$${Math.round(t.montoTotal/1e3)}K`).join(` | `);return`[DATOS REALES API Compra \xC1gil Chile] Keyword:"${e}" | ${o} adjudicaciones | monto ganador promedio $${Math.round(a/1e3)}K | ganadores: ${c||`sin datos`} | Empresa: ${r.nombre} (${r.rubro})
[PREDICCI\xD3N] 1) \xBFQui\xE9n domina? 2) \xBFEs competible? 3) Precio sugerido para ganar 4) Estrategia concreta.`}static mercadoOcds(e,r,o){let a=/* @__PURE__ */ new Map;for(let t of o.filter(i=>i.ganador)){let i=a.get(t.ganador)??{n:0,m:0,orgs:/* @__PURE__ */ new Set};i.n++,i.m+=t.monto,i.orgs.add(t.organismo),a.set(t.ganador,i)}return`[DATOS REALES OCDS ChileCompra] Adjudicaciones "${e}" en Mercado P\xFAblico Chile:
Proveedores: ${[...a.entries()].sort((t,i)=>i[1].n-t[1].n).slice(0,8).map(([t,i])=>`${t}:${i.n}adj/$${h(i.m)}M/${i.orgs.size}orgs`).join(` | `)}
Precios unitarios: ${o.flatMap(t=>t.items).filter(t=>t.precioUnitario>0).slice(0,10).map(t=>`${t.descripcion.substring(0,40)}:$${t.precioUnitario.toLocaleString(`es-CL`)}`).join(` · `)||`no disponibles`}
Empresa analizada: ${r.nombre}(${r.experienciaAnios}a,${r.rubro})

[PREDICCI\xD3N] Analiza:
1)Qui\xE9nes dominan este mercado y por qu\xE9
2)Concentraci\xF3n: \xBFmercado abierto o capturado por pocos?
3)Rango de precios t\xEDpico para presupuestar
4)\xBFPuede competir ${r.nombre}? Ventajas y brechas
5)Estrategia concreta para entrar o crecer en este mercado`}};export{y as n,C as t};