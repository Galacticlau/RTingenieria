/* LaTeX → MathML nativo, sin dependencias. Solo el subconjunto usado por E9:
   fracciones, raíz, índices, potencias, operadores y texto. No evalúa expresiones. */
const RT_TEX = String.raw;
const RT_FORMULAS = {
 "CC-01":[RT_TEX`ΔV=m·I·L·(R·FP+X·senφ)`,RT_TEX`ΔV%=\frac{100·ΔV}{V}`],
 "CC-04":[RT_TEX`A_c=Σ(\frac{N·π·d^2}{4})`,RT_TEX`\text{Ocupación}=\frac{100·A_c}{A_{útil}}`,RT_TEX`A_{útil mínima}=\frac{A_c}{\frac{f}{100}}`],
 "CC-05":[RT_TEX`ΔV=m·I·L·(R·FP+X·senφ)`,RT_TEX`ΔV%=\frac{100·ΔV}{V}`],
 "CC-06":[RT_TEX`S=\frac{V·I}{1000}`,RT_TEX`P=S·FP`,RT_TEX`Q=S·\sqrt{1−FP^2}`],
 "CC-07":[RT_TEX`S=\frac{\sqrt{3}·V·I}{1000}`,RT_TEX`P=S·FP`,RT_TEX`Q=S·\sqrt{1−FP^2}`],
 "CC-08":[RT_TEX`I=\frac{1000·P}{m·V·FP}`],
 "CC-09":[RT_TEX`I_c=I_t·f_n·f_t`],
 "CC-10":[RT_TEX`R=\frac{ρ_{20}·[1+α·(T−20)]·L}{S}`],
 "CC-11":[RT_TEX`A(\text{mm}^2)=0,012668·92^{\frac{36−AWG}{19,5}}`,RT_TEX`1\text{ kcmil}≈0,506707\text{ mm}^2`],
 "CC-12":[RT_TEX`R=\frac{ρ(T)·L}{S}`,RT_TEX`\text{Pérdidas}=N·I^2·R`],
 "ME-01":[RT_TEX`I_n=\frac{1000·P_{mec}}{m·V·η·FP}`],
 "ME-02":[RT_TEX`I_{arr}=I_n·K_{arr}`],
 "ME-03":[RT_TEX`P=\frac{m·V·I·FP}{1000}`],
 "ME-04":[RT_TEX`Q=\frac{m·V·I·\sqrt{1−FP^2}}{1000}`],
 "ME-05":[RT_TEX`S=\frac{m·V·I}{1000}`],
 "ME-06":[RT_TEX`FP=\frac{P}{S}`],
 "ME-07":[RT_TEX`n_s=\frac{120·f}{p}`,RT_TEX`n=n_s·(1−\frac{s}{100})`],
 "ME-08":[RT_TEX`n_s=\frac{120·f}{p}`,RT_TEX`s=\frac{n_s−n}{n_s}·100`],
 "ME-09":[RT_TEX`T=\frac{1000·P}{\frac{2π·n}{60}}`],
 "ME-10":[RT_TEX`η=\frac{100·P_{salida}}{P_{entrada}}`],
 "ME-11":[RT_TEX`1\text{ HP}≈0,7457\text{ kW}`,RT_TEX`P_{entrada}=\frac{P_{eje}}{η}`],
 "ME-12":[RT_TEX`Q_c=P·[tan(arccos(FP_i))−tan(arccos(FP_f))]`],
 "ME-13":[RT_TEX`ΔV_{arr}=m·I_{arr}·L·(R·FP+X·senφ)`],
 "ME-14":[RT_TEX`E=P·h·d`,RT_TEX`\text{Costo}=E·\text{tarifa}`],
 "TE-01":[RT_TEX`I=\frac{1000·S}{m·V}`],
 "TE-02":[RT_TEX`I=\frac{1000·S}{m·V}`],
 "TE-03":[RT_TEX`a=\frac{V_1}{V_2}=\frac{N_1}{N_2}`],
 "TE-04":[RT_TEX`N_1=\frac{N_2·V_1}{V_2}`],
 "TE-05":[RT_TEX`N_2=\frac{N_1·V_2}{V_1}`],
 "TE-06":[RT_TEX`P=S·FP`],
 "TE-07":[RT_TEX`Q=S·\sqrt{1−FP^2}`],
 "TE-08":[RT_TEX`S=\frac{m·V·I}{1000}`],
 "TE-09":[RT_TEX`FP=\frac{P}{S}`],
 "TE-10":[RT_TEX`I_n=\frac{1000·S}{m·V}`,RT_TEX`I_{cc}=\frac{I_n·100}{Z%}`],
 "TE-11":[RT_TEX`Z_{base}=\frac{V^2}{1000·S}`,RT_TEX`Z=\frac{Z_{base}·Z%}{100}`],
 "TE-12":[RT_TEX`\text{Regulación}=\frac{V_{vacío}−V_{carga}}{V_{carga}}·100`],
 "TE-13":[RT_TEX`η=\frac{100·P_{out}}{P_{out}+P_0+P_c}`],
 "TE-14":[RT_TEX`P_{cu}≈P_{cu,n}·(\frac{\text{carga}}{100})^2`,RT_TEX`P_{total}≈P_0+P_{cu}`],
 "TE-15":[RT_TEX`\text{Cargabilidad}=\frac{100·S_{carga}}{S_{nom}}`],
 "BA-11":[RT_TEX`P_{fv}=\frac{E_{mensual}}{\text{días}·HSP·PR}`,RT_TEX`N=⌈\frac{1000·P_{fv}}{Wp}⌉`,RT_TEX`E_{bat}=\frac{E_{respaldo}·\text{días de autonomía}}{DoD·η}`],
 "FV-02":[RT_TEX`P_{fv}=\frac{N·Wp}{1000}`,RT_TEX`E_{día}≈P_{fv}·HSP·PR`,RT_TEX`E_{mes}≈E_{día}·\text{días}`],
 "FV-06":[RT_TEX`P_{CC}=\frac{N·Wp}{1000}`,RT_TEX`\text{Relación DC/AC}=\frac{P_{CC}}{P_{CA}}`],
 "FV-08":[RT_TEX`I_{max FV}=1,25·N_p·I_{sc}`,RT_TEX`I_{z mínima}=1,25·I_{max}`,RT_TEX`ΔV=\frac{2ρ(T)·L·I_{max}}{A}`,RT_TEX`ΔV%=\frac{100·ΔV}{V}`],
 "BA-01":[RT_TEX`\text{Capacidad nominal}=\frac{P·t}{DoD·η}`,RT_TEX`\text{Autonomía}=\frac{E_{nominal}·DoD·η}{P}`],
 "BA-04":[RT_TEX`V_{banco}=N_s·V_{módulo}`,RT_TEX`Ah_{banco}=N_p·Ah_{módulo}`,RT_TEX`E_{nominal}=\frac{V_{banco}·Ah_{banco}}{1000}`,RT_TEX`E_{útil CA}=E_{nominal}·DoD·η`],
 "BA-06":[RT_TEX`P_{CC}≈\frac{P_{CA}}{η}`,RT_TEX`I_{CC}≈\frac{1000·P_{CA}}{V_{CC}·η}`],
 "BA-07":[RT_TEX`ΔE=\frac{E_{nominal}·(SOC_{final}−SOC_{inicial})}{100}`,RT_TEX`\text{Tiempo}≈\frac{ΔE}{P_{carga}·η}`],
 "FV-12":[RT_TEX`E_{día}=\frac{Σ(N·P·h)}{1000}`,RT_TEX`E_{mes}=E_{día}·\text{días}`]
};
function rtEscape(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function rtMath(tex,display="block"){
 let i=0;
 const tag=(name,x)=>'<'+name+'>'+x+'</'+name+'>';
 const group=()=>{if(tex[i]==="{"){i++;const value=seq("}");i++;return tag("mrow",value)}return atom()};
 function atom(){
  const c=tex[i++];if(!c)return "";
  if(c==="\\"){
   const cmd=tex.slice(i).match(/^[a-z]+/)?.[0]||"";i+=cmd.length;
   if(cmd==="frac")return tag("mfrac",group()+group());
   if(cmd==="sqrt")return tag("msqrt",group());
   if(cmd==="text"){const end=tex.indexOf("}",++i),value=tex.slice(i,end);i=end+1;return tag("mtext",rtEscape(value))}
  }
  if(c==="{"){const v=seq("}");i++;return tag("mrow",v)}
  if(/\d/.test(c)){const rest=tex.slice(i).match(/^[\d.,]*/)[0];i+=rest.length;return tag("mn",c+rest)}
  return tag(/[=+−×·≈≥≤%(),\[\]⌈⌉]/.test(c)?"mo":c===" "?"mtext":"mi",rtEscape(c));
 }
 function seq(stop){let result="";while(i<tex.length&&tex[i]!==stop){let v=atom();while(tex[i]==="_"||tex[i]==="^"){const op=tex[i++];v=tag(op==="_"?"msub":"msup",v+group())}result+=v}return result}
 return '<math display="'+display+'" aria-label="'+rtEscape(tex)+'"><semantics><mrow>'+seq("")+'</mrow><annotation encoding="application/x-tex">'+rtEscape(tex)+'</annotation></semantics></math>';
}
function rtFormulaData(id,source){
 let formulas=RT_FORMULAS[id];if(!formulas)return {formulas:[],notes:[]};
 if(id==="CC-04"&&source.startsWith("Dnom"))formulas=[RT_TEX`A_{ocup}=N·\text{área tabulada del cable}`,RT_TEX`D_{interior}=\sqrt{\frac{4·A_{ocup}}{π·\frac{f}{100}}}`];
 const notes=[];
 if(id==="CC-01"){notes.push("Sección según capacidad de corriente y mínimo normativo (RIC 04).");if(source.includes("Scc"))formulas=[...formulas,RT_TEX`S_{cc}=\frac{I_{cc}·1000·\sqrt{t}}{k}`],notes.push("Icc en kA.")}
 if(id==="CC-04"&&source.startsWith("Dnom"))notes.push("Diámetro nominal: consulta de tabla por calibre y cantidad.");
 if(id==="CC-08")notes.push("m = √3 en trifásico; 1 en monofásico y CC.");
 if(id==="ME-07")notes.push("Motor síncrono en régimen: s = 0.");
 return {formulas,notes};
}
function rtFormula(id,source){
 const {formulas,notes}=rtFormulaData(id,source);if(!formulas.length)return rtEscape(source);
 return formulas.map(x=>rtMath(x)).join("")+notes.map(x=>'<p class="formula-note">'+rtEscape(x)+'</p>').join("");
}
// Convierte los tramos aritméticos de los pasos del motor a LaTeX.
// Respeta la precedencia y los paréntesis; no evalúa ni cambia los datos.
function rtArithmetic(source){
 const compact=source.replace(/\s+/g,"");
 const tokens=compact.match(/\d+(?:[.,]\d+)*|[π²³()+−×·/]/g)||[];
 if(tokens.join("")!==compact)return null;
 let i=0;
 const node=(tex,inner=null)=>({tex,inner});
 const ungroup=a=>a.inner??a.tex;
 function atom(){
  const token=tokens[i++];
  let a;
  if(token==="("){const value=expression();if(tokens[i++]!==")")throw Error("Grupo");a=node("("+value.tex+")",value.tex)}
  else if(token==="+"||token==="−"){a=node(token+atom().tex)}
  else if(token==="π"||/^\d/.test(token||""))a=node(token);
  else throw Error("Operando");
  while(tokens[i]==="²"||tokens[i]==="³")a=node(a.tex+"^"+(tokens[i++]==="²"?"2":"3"));
  return a;
 }
 function product(){
  let a=atom();
  while(["×","·","/","π","("].includes(tokens[i])){
   const op=tokens[i],implicit=op==="π"||op==="(";
   if(!implicit)i++;
   const b=atom();
   a=node(op==="/"?RT_TEX`\frac{${ungroup(a)}}{${ungroup(b)}}`:a.tex+(implicit?"":op)+b.tex);
  }
  return a;
 }
 function expression(){
  let a=product();
  while(tokens[i]==="+"||tokens[i]==="−"){const op=tokens[i++];a=node(a.tex+op+product().tex)}
  return a;
 }
 try{const result=expression();return i===tokens.length?result.tex:null}catch{return null}
}
function rtStepParts(source){
 return source.split("\n").map(line=>{
  const parts=[];let last=0;
  // Solo tramos aritméticos: las unidades y las explicaciones quedan en texto.
  for(const m of line.matchAll(/[\d.,π²³()+−×·/ \t]+/g)){
   const raw=m[0],start=raw.search(/[\dπ(+−]/);
   if(start<0)continue;
   const clean=raw.slice(start).replace(/[., \t]+$/,"");
   if(!/[×·/−+²³]/.test(clean))continue;
   const tex=rtArithmetic(clean);if(!tex)continue;
   const index=m.index+start;
   parts.push({text:line.slice(last,index)},{tex});
   last=index+clean.length;
  }
  parts.push({text:line.slice(last)});return parts;
 });
}
function rtSteps(source){return rtStepParts(source).map(parts=>'<p class="math-step">'+parts.map(p=>p.tex?rtMath(p.tex,"inline"):rtEscape(p.text)).join("")+'</p>').join("")}
if(typeof module==="object")module.exports={rtMath,rtFormula,rtFormulaData,rtSteps,rtStepParts,RT_FORMULAS};
