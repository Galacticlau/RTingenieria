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
 const W=595.28,H=841.89,left=40,right=W-left,body=right-left;
 const navy=".024 .055 .102",dark=".075 .153 .259",muted=".28 .35 .43",gold=".85 .61 .25",cyan=".15 .37 .48",paper=".955 .97 .984",rule=".83 .87 .91",white="1 1 1";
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
 function draw(s,x,yy,size=10,bold=false,color=dark){const hex=[...String(s)].map(c=>h4(glyph(c,bold)[0])).join("");page.push("BT /F"+(bold?2:1)+" "+n(size)+" Tf "+color+" rg 1 0 0 1 "+n(x)+" "+n(yy)+" Tm <"+hex+"> Tj ET")}
 function rect(x,yy,w,h,color){page.push(color+" rg "+[x,yy,w,h].map(n).join(" ")+" re f")}
 function stroke(x1,y1,x2,y2,color=rule,weight=.7){page.push(color+" RG "+weight+" w "+[x1,y1].map(n).join(" ")+" m "+[x2,y2].map(n).join(" ")+" l S")}
 function polygon(points,color){page.push(color+" rg "+points.map((p,i)=>p.map(n).join(" ")+(i?" l":" m")).join(" ")+" h f")}
 function alignRight(s,x,yy,size,bold,color){draw(s,x-width(String(s),size,bold),yy,size,bold,color)}
 function startPage(){
  page=[];rect(0,H-68,W,68,navy);rect(0,H-70,W,2,gold);
  rect(left,H-51,34,34,gold);
  polygon([[left+20,H-20],[left+7,H-36],[left+17,H-36],[left+13,H-48],[left+28,H-31],[left+19,H-31]],navy);
  draw("RT Calculadora",left+46,H-32,19,true,white);
  draw("RT POWER  /  Ingeniería y servicios",left+46,H-47,8,false,".75 .81 .87");
  alignRight("INFORME DE CÁLCULO",right,H-31,9,true,white);
  alignRight(String(report.id)+"  ·  "+report.date,right,H-47,9,false,".75 .81 .87");
  y=H-91;
 }
 function finishPage(){
  stroke(left,58,right,58);
  draw("RT POWER SpA  ·  Herramienta de apoyo a la ingeniería",left,46,8,true,muted);
  alignRight("Página "+(allPages.length+1),right,46,8,false,muted);
  wrap("Predimensionamiento: los resultados no sustituyen la verificación normativa vigente, las condiciones reales de instalación ni el criterio del profesional responsable.",7.5,false).forEach((s,i)=>draw(s,left,34-i*10,7.5,false,muted));
  allPages.push(page.join("\n"));
 }
 function ensure(h){if(y-h<70){finishPage();startPage()}}
 function line(s,{size=10,bold=false,color=dark,indent=0,gap=0}={}){
  const rows=wrap(s,size,bold,body-indent),leading=size*1.38;
  for(const r of rows){ensure(leading);draw(r,left+indent,y-size,size,bold,color);y-=leading}
  y-=gap;
 }
 function heading(s,following=34){ensure(28+following);y-=8;rect(left,y-15,3,15,gold);draw(s,left+10,y-12,12,true,navy);y-=23}
 function tableRow(label,value,index=0){
  const labelWidth=body*.43,vs=wrap(value,10,true,body-labelWidth-20),ls=wrap(label,10,false,labelWidth-18);
  const height=Math.max(vs.length,ls.length)*13+12;
  // Large free-text inputs can span pages without clipping.
  if(height>H-160){line(label,{bold:true,gap:3});line(value,{indent:10,gap:6});return}
  ensure(height);if(index%2===0)rect(left,y-height,body,height,paper);
  ls.forEach((s,i)=>draw(s,left+10,y-14-i*13,10,false,muted));
  vs.forEach((s,i)=>draw(s,left+labelWidth,y-14-i*13,10,true,dark));
  stroke(left,y-height,right,y-height,rule,.4);y-=height;
 }
 // Small vector typesetter for the same LaTeX subset used in the web interface.
 // Each box carries its width and vertical extents relative to the baseline.
 function textBox(s,size){return {w:width(s,size,false),a:size*.82,d:size*.23,paint:(x,b)=>draw(s,x,b,size,false,navy)}}
 function row(boxes){return {w:boxes.reduce((v,b)=>v+b.w,0),a:Math.max(0,...boxes.map(b=>b.a)),d:Math.max(0,...boxes.map(b=>b.d)),paint:(x,b)=>{for(const v of boxes){v.paint(x,b);x+=v.w}}}}
 function fraction(top,bottom,size){
  const w=Math.max(top.w,bottom.w)+size*.45,g=size*.16,up=size*.25+g+top.d,down=size*.25-g-bottom.a;
  return {w,a:up+top.a,d:-down+bottom.d,paint:(x,b)=>{top.paint(x+(w-top.w)/2,b+up);bottom.paint(x+(w-bottom.w)/2,b+down);stroke(x,b+size*.25,x+w,b+size*.25,navy,.65)}};
 }
 function script(base,sub,high,size){
  const shift=high?Math.max(size*.53,base.a*.65):-size*.28;
  return {w:base.w+sub.w,a:Math.max(base.a,shift+sub.a),d:Math.max(base.d,sub.d-shift),paint:(x,b)=>{base.paint(x,b);sub.paint(x+base.w,b+shift)}};
 }
 function mathBox(tex,size){
  let i=0;
  function group(s){if(tex[i]==="{"){i++;const v=seq(s,"}");i++;return v}return atom(s)}
  function atom(s){
   const c=tex[i++]||"";
   if(c==="{"){const v=seq(s,"}");i++;return v}
   if(c==="\\"){
    const cmd=tex.slice(i).match(/^[a-z]+/)?.[0]||"";i+=cmd.length;
    if(cmd==="frac")return fraction(group(s*.85),group(s*.85),s);
    if(cmd==="sqrt"){const v=group(s),r=textBox("√",s);return {w:r.w+v.w+2,a:Math.max(r.a,v.a+2),d:Math.max(r.d,v.d),paint:(x,b)=>{r.paint(x,b);v.paint(x+r.w+1,b);stroke(x+r.w,b+v.a+1,x+r.w+v.w+2,b+v.a+1,navy,.65)}}}
    if(cmd==="text"){const end=tex.indexOf("}",i+1),v=tex.slice(i+1,end);i=end+1;return textBox(v,s)}
    return textBox(cmd,s);
   }
   return textBox(c,s);
  }
  function seq(s,stop){const items=[];while(i<tex.length&&tex[i]!==stop){let v=atom(s);while(tex[i]==="_"||tex[i]==="^"){const high=tex[i++]==="^";v=script(v,group(s*.66),high,s)}items.push(v)}return row(items)}
  return seq(size,"");
 }
 function mathLine(parts,initial=13){
  // Wrap explanatory text on word boundaries; keep each short expression intact.
  const tokens=parts.flatMap(p=>p.tex?[{tex:p.tex}]:String(p.text??"").split(/(\s+)/).filter(Boolean).map(text=>({text})));
  const max=body-28,lines=[];let boxes=[],used=0;
  for(const token of tokens){
   if(!boxes.length&&!token.tex&&/^\s+$/.test(token.text))continue
   let size=initial,b=token.tex?mathBox(token.tex,size):textBox(token.text,size);
   if(b.w>max){size*=max/b.w;b=token.tex?mathBox(token.tex,size):textBox(token.text,size)}
   if(used+b.w>max&&boxes.length){lines.push(row(boxes));boxes=[];used=0;if(!token.tex&&/^\s+$/.test(token.text))continue}
   boxes.push(b);used+=b.w;
  }
  if(boxes.length)lines.push(row(boxes));
  for(const b of lines){const h=b.a+b.d+15;ensure(h);rect(left,y-h,body,h,paper);b.paint(left+14,y-7-b.a);y-=h+3}
 }
 startPage();
 line(report.area,{size:9,bold:true,color:cyan,gap:4});
 line(report.name,{size:23,bold:true,color:navy,gap:9});
 const [primary,...secondary]=report.results;
 if(primary){
  const values=wrap(primary[1],26,true,body-32),labels=wrap(primary[0],10,true,body-32),height=labels.length*14+values.length*32+23;
  ensure(height);rect(left,y-height,body,height,navy);rect(left,y-height,4,height,gold);
  labels.forEach((s,i)=>draw(s,left+16,y-17-i*14,10,true,".81 .87 .92"));
  values.forEach((s,i)=>draw(s,left+16,y-20-labels.length*14-21-i*32,26,true,"1 .81 .44"));
  y-=height+6;
 }
 if(secondary.length){heading("Resultados complementarios");secondary.forEach(([label,value],i)=>tableRow(label,value,i));}
 heading("Datos ingresados");report.inputs.forEach(([label,value],i)=>tableRow(label,value,i));
 heading(report.formulaHeading||"Fórmula utilizada",46);
 if(report.formulaTex?.length){report.formulaTex.forEach(tex=>mathLine([{tex}],14));(report.formulaNotes||[]).forEach(s=>line(s,{size:9,color:muted,gap:3}));}
 else line(report.formula,{size:11,gap:5});
 if(report.steps?.length){heading(report.formulaHeading==="Criterio técnico"?"Aplicación del criterio":"Sustitución de valores y desarrollo",42);report.steps.forEach(parts=>mathLine(parts,11))}
 if(report.notes.length){heading("Interpretación y alcance técnico");report.notes.forEach(s=>line(s,{indent:9,gap:5}));}
 if(report.references.length){heading("Referencias oficiales");report.references.forEach(c=>{ensure(56);line(c.author+" · "+c.title,{bold:true});line(c.detail,{size:9,color:muted});if(c.url)line(c.url,{size:8,color:cyan,gap:8})})}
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
