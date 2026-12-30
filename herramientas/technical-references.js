"use strict";
// References describe the derivation or scope, not an official endorsement.
const sourceRef=(author,title,url,detail,kind="Fundamento")=>({author,title,url,detail,kind});
const secRef=(number,detail,kind="Normativa")=>{
 const doc=RIC_DOCUMENTS.find(d=>d.number===number);
 return sourceRef("Superintendencia de Electricidad y Combustibles (SEC)", "RIC "+String(number).padStart(2,"0")+" · "+doc.title,doc.url,detail,kind);
};
const solarRef=()=>sourceRef("Ministerio de Energía de Chile","Explorador Solar",SOLAR_EXPLORER,"Fuente de consulta de irradiación y recurso solar del emplazamiento. No valida el rendimiento ni la generación estimada.","Datos de entrada");
const rgr2=(detail,kind="Contexto normativo")=>sourceRef("SEC","Instructivo técnico RGR N.º 02/2024 · instalaciones fotovoltaicas (v.11)",RGR02,detail,kind);
const rgr6=(detail,kind="Contexto normativo")=>sourceRef("SEC","Instructivo técnico RGR N.º 06/2024 · sistemas de almacenamiento con baterías (v.4)",RGR06,detail,kind);
// Official regulatory references, resource data and technical fundamentals are identified by type.
// General electrical relations are mathematical models, not attributed to these regulations.
const TECH_CITATIONS={
 "ME-07":[sourceRef("U.S. Department of Energy (DOE)","Improving Motor and Drive System Performance: A Sourcebook for Industry","https://www1.eere.energy.gov/manufacturing/tech_assistance/pdfs/motor.pdf#page=10","Sección 1, p. 6: velocidad síncrona, frecuencia, polos y deslizamiento en motores de inducción.","Fundamento"),sourceRef("U.S. Department of Energy (DOE)","Fundamentals Handbook · Electrical Science, Vol. 4","https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1011-92_VOL4.pdf#page=26","ES-12, p. 6: relación entre velocidad síncrona, velocidad del rotor y deslizamiento porcentual.","Fundamento")],
 "CC-01":[secRef(3,"Numerales 5.1.2–5.1.3: secciones mínimas y límites de caída de tensión."),secRef(4,"Numerales 5.4 y 6.2.2; mínimos por circuito y capacidad de transporte. Tablas 4.4, 4.6 y 4.7: ampacidad y factores de corrección.")],
 "CC-02":[secRef(4,"Tabla 4.2 y numeral 7.9.6: características del conductor y condiciones de utilización.")],
 "CC-03":[secRef(4,"Tablas 4.8 y 4.9: criterios de admisibilidad según canalización y condiciones de instalación.")],
 "CC-04":[secRef(4,"Tablas 4.17–4.21 y 4.29 (tuberías); numerales 7.7.9 y 7.10.19 (molduras y bandejas). Selección según el método indicado.")],
 "CC-05":[secRef(3,"Numeral 5.1.3: límites de caída de tensión.")],
 "CC-09":[secRef(4,"Tablas 4.4, 4.6 y 4.7: ampacidad de referencia y factores por temperatura ambiente y agrupamiento.")],
 "CC-10":[secRef(4,"Tabla 4.1 y numeral 6.1.1: referencia de características del conductor; verificar la resistencia real del cable.","Contexto normativo")],
 "CC-11":[secRef(4,"Tabla 4.1: referencia de las secciones nominales consideradas por el pliego; distinta de una equivalencia geométrica.","Consulta")],
 "BA-11":[solarRef(),rgr2("Marco de diseño y ejecución de instalaciones FV conectadas a red."),rgr6("Marco de diseño y ejecución de almacenamiento BESS.")],
 "FV-02":[solarRef()],
 "FV-06":[rgr2("Contexto de selección e instalación de inversores; la relación DC/AC no es un límite universal.")],
 "FV-08":[rgr2("Secciones 10–11: cableado y criterios eléctricos de instalaciones FV; verificar el alcance del circuito.","Normativa"),rgr6("Criterios de ampacidad y caída de tensión de los circuitos del PCE.","Normativa"),secRef(4,"Capacidad de conducción y condiciones de montaje de los conductores.","Contexto normativo")],
 "BA-01":[rgr6("Criterios de diseño y seguridad de sistemas BESS.")],
 "BA-04":[rgr6("Diseño, configuración y seguridad del almacenamiento.")],
 "BA-06":[rgr6("Requisitos aplicables al sistema de almacenamiento y al PCE.")],
 "BA-07":[rgr6("Contexto de seguridad y diseño del sistema BESS.")]
};
const officialReferences=t=>TECH_CITATIONS[t.id]||[];
