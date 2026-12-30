"use strict";
// Standalone PDF writer. Embedded TrueType fonts and Unicode character maps preserve formulas.
function buildCalculationPdf(report){
 const enc=new TextEncoder(), bytes=s=>enc.encode(s), objects=[null];
 const cat=(...parts)=>{const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length}return a};
 const reserve=()=>{objects.push(null);return objects.length-1};
 const put=(id,s)=>{objects[id]=typeof s==="string"?bytes(s):s;return id};
 const add=s=>put(reserve(),s);
 const stream=(data,extra="")=>cat(bytes("<< /Length "+data.length+" "+extra+" >>\nstream\n"),data,bytes("\nendstream"));
 const ref=id=>id+" 0 R", h4=n=>n.toString(16).padStart(4,"0").toUpperCase();
 const root=reserve(),pagesId=reserve();
 function embed(font){
  const file=Uint8Array.from(atob(font.b64),c=>c.charCodeAt(0)),fileId=add(stream(file,"/Length1 "+file.length));
  const descriptor=add("<< /Type /FontDescriptor /FontName /"+font.name+" /Flags 32 /FontBBox ["+font.bbox.join(" ")+"] /ItalicAngle 0 /Ascent "+font.ascent+" /Descent "+font.descent+" /CapHeight 730 /StemV 80 /FontFile2 "+ref(fileId)+" >>");
  const byGlyph=new Map();
  for(const [cp,[gid,w]] of Object.entries(font.map))if(gid&&!byGlyph.has(gid))byGlyph.set(gid,[Number(cp),w]);
  const sorted=[...byGlyph].sort((a,b)=>a[0]-b[0]);
  const widths=sorted.map(([gid,[cp,w]])=>gid+" ["+w+"]").join(" ");
  const cid=add("<< /Type /Font /Subtype /CIDFontType2 /BaseFont /"+font.name+" /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor "+ref(descriptor)+" /CIDToGIDMap /Identity /DW 1000 /W ["+widths+"] >>");
  let cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /RTUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
  for(let i=0;i<sorted.length;i+=100){const block=sorted.slice(i,i+100);cmap+=block.length+" beginbfchar\n"+block.map(([gid,[cp]])=>"<"+h4(gid)+"> <"+(cp<=65535?h4(cp):h4(0xd800+((cp-65536)>>10))+h4(0xdc00+((cp-65536)&1023)))+">").join("\n")+"\nendbfchar\n"}
  cmap+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
  const unicode=add(stream(bytes(cmap)));
  return add("<< /Type /Font /Subtype /Type0 /BaseFont /"+font.name+" /Encoding /Identity-H /DescendantFonts ["+ref(cid)+"] /ToUnicode "+ref(unicode)+" >>");
 }
 const fonts=[REPORT_FONTS.regular,REPORT_FONTS.bold],fontIds=fonts.map(embed);
 const W=595.28,H=841.89,left=42,right=W-left,body=right-left;
 const navy="0.08 0.14 0.18",muted="0.30 0.38 0.42",dark="0.10 0.16 0.19",teal="0.05 0.35 0.32";
 const n=v=>Number(v.toFixed(2)),glyph=(c,bold)=>fonts[bold?1:0].map[c.codePointAt(0)]||fonts[bold?1:0].map[63];
 const width=(s,size,bold)=>[...s].reduce((w,c)=>w+glyph(c,bold)[1]*size/1000,0);
 function wrap(value,size,bold,max=body){
  const out=[];
  for(const p of String(value??"").replace(/\r/g,"").split("\n")){
   let line="";
   for(const word of p.trim().split(/\s+/)){
    if(!word)continue;
    if(line&&width(line+" "+word,size,bold)<=max){line+=" "+word;continue}
    if(line){out.push(line);line=""}
    for(const c of word){if(line&&width(line+c,size,bold)>max){out.push(line);line=""}line+=c}
   }
   out.push(line);
  }
  return out;
 }
 let page=[],allPages=[],y;
 function draw(s,x,yy,size=10,bold=false,color=dark){const hex=[...String(s)].map(c=>h4(glyph(c,bold)[0])).join("");page.push("BT /F"+(bold?2:1)+" "+size+" Tf "+color+" rg 1 0 0 1 "+n(x)+" "+n(yy)+" Tm <"+hex+"> Tj ET")}
 function rect(x,yy,w,h,color){page.push(color+" rg "+[x,yy,w,h].map(n).join(" ")+" re f")}
 function startPage(){
  page=[];rect(0,H-76,W,76,navy);rect(left,H-56,4,30,"1 0.76 0.09");
  draw("RT POWER",left+14,H-38,17,true,"1 1 1");
  draw("ENGINEERING TOOLS",left+14,H-54,9,false,"0.82 0.87 0.90");
  draw("INFORME DE CÁLCULO",right-width("INFORME DE CÁLCULO",9,true),H-39,9,true,"1 1 1");
  draw(String(report.id),right-width(String(report.id),9,false),H-54,9,false,"0.82 0.87 0.90");
  y=H-106;
 }
 function finishPage(){
  rect(left,48,body,0.6,"0.78 0.82 0.83");
  draw("RT POWER SpA  |  Herramienta de apoyo a la ingeniería",left,32,8,false,muted);
  const num="Página "+(allPages.length+1);draw(num,right-width(num,8,false),32,8,false,muted);
  allPages.push(page.join("\n"));
 }
 function ensure(h){if(y-h<65){finishPage();startPage()}}
 function line(s,{size=10,bold=false,color=dark,indent=0,gap=0}={}){
  const rows=wrap(s,size,bold,body-indent);
  const leading=size*1.38;
  for(const r of rows){ensure(leading);draw(r,left+indent,y,size,bold,color);y-=leading}
  y-=gap;
 }
 function heading(s){ensure(48);y-=9;line(s,{size:12,bold:true,color:navy,gap:4})}
 startPage();
 line(report.name,{size:19,bold:true,gap:3});
 line(report.area+"  |  "+report.date,{size:9,color:muted,gap:10});
 heading("Resultados");
 report.results.forEach(([label,value],i)=>{
  const options=i===0?{size:15,bold:true,color:teal,gap:7}:{size:10,gap:2};
  line(label+": "+value,options);
 });
 heading("Datos ingresados");
 report.inputs.forEach(([label,value])=>line(label+": "+value,{gap:1}));
 heading(report.formulaHeading||"Fórmula utilizada");
 line(report.formula,{size:11,bold:true,gap:4});
 if(report.notes.length){heading("Interpretación y alcance técnico");report.notes.forEach(s=>line(s,{gap:5}));}
 if(report.references.length){heading("Referencias oficiales");report.references.forEach(c=>{ensure(52);line(c.author+" · "+c.title,{bold:true});line(c.detail,{size:9,color:muted});line(c.url,{size:8,color:teal,gap:6})})}
 heading("Alcance del informe");
 line("Herramienta de apoyo al predimensionamiento. Los resultados no sustituyen la verificación normativa vigente, las condiciones reales de instalación ni el criterio del profesional responsable.",{size:9,color:muted});
 finishPage();
 const pageIds=allPages.map(content=>{
  const contents=add(stream(bytes(content)));
  return add("<< /Type /Page /Parent "+ref(pagesId)+" /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 "+ref(fontIds[0])+" /F2 "+ref(fontIds[1])+" >> >> /Contents "+ref(contents)+" >>")
 });
 put(pagesId,"<< /Type /Pages /Kids ["+pageIds.map(ref).join(" ")+"] /Count "+pageIds.length+" >>");
 put(root,"<< /Type /Catalog /Pages "+ref(pagesId)+" >>");
 const chunks=[bytes("%PDF-1.7\n"),new Uint8Array([37,226,227,207,211,10])];
 let offset=chunks.reduce((n,p)=>n+p.length,0);const offsets=[0];
 for(let i=1;i<objects.length;i++){offsets.push(offset);const obj=cat(bytes(i+" 0 obj\n"),objects[i],bytes("\nendobj\n"));chunks.push(obj);offset+=obj.length}
 const xref=offset;
 chunks.push(bytes("xref\n0 "+objects.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objects.length+" /Root "+ref(root)+" >>\nstartxref\n"+xref+"\n%%EOF\n"));
 return cat(...chunks);
}
