"use strict";
// Enlaces del catálogo SEC "PLIEGOS RIC / Reglamento de Seguridad ... Decreto 08",
// consultado el 28-12-2026. RIC 15: versión 2024.
const SEC_RIC_INDEX="https://www.sec.cl/reglamento-de-seguridad-de-las-instalaciones-de-consumo-de-energia-electrica-decreto-08/";
const BASE_SEC="https://www.sec.cl/sitio-web/wp-content/uploads/";
const RIC_DOCUMENTS=[
[1,"Empalmes","2021/01/RIC-N01-Empalmes.pdf"],
[2,"Tableros eléctricos","2021/06/RIC-N02-Tableros-Electricos-170621-2.pdf"],
[3,"Alimentadores y demanda","2021/03/RIC-N03-Alimentadores-y-demanda-de-una-instalacion-V1.1-1.pdf"],
[4,"Conductores, materiales y sistemas de canalización","2021/01/RIC-N04-Conductores-y-Canalizaciones.pdf"],
[5,"Protección contra tensiones peligrosas y descargas eléctricas","2021/01/RIC-N05-Medidas-de-Proteccion-Contra-Tensiones-Peligrosas.pdf"],
[6,"Puesta a tierra y enlace equipotencial","2021/01/RIC-N06-Puesta-a-Tierra.pdf"],
[7,"Instalaciones de equipos","2021/03/RIC-N07-Instalaciones-de-Equipos-V1.1-1.pdf"],
[8,"Sistemas de emergencia","2021/01/RIC-N08-Sistemas-de-Emergencia.pdf"],
[9,"Sistemas de autogeneración","2021/01/RIC-N09-Sistemas-de-autogeneracion.pdf"],
[10,"Instalaciones de uso general","2021/01/RIC-N10-Instalaciones-de-uso-general.pdf"],
[11,"Instalaciones especiales","2021/01/RIC-N11-Instalaciones-Especiales.pdf"],
[12,"Instalaciones en ambientes explosivos","2021/01/RIC-N12-Instalaciones-en-Ambientes-Explosivos.pdf"],
[13,"Subestaciones y salas eléctricas","2021/01/RIC-N13-Subestaciones-y-Salas-Electricas.pdf"],
[14,"Eficiencia energética de edificios","2021/01/RIC-N14-Exigencias-de-eficiencia-energetica-para-edificios.pdf"],
[15,"Infraestructura para recarga de vehículos eléctricos · versión 2024","2024/03/RIC-N15-Version-2024.pdf"],
[16,"Subsistemas de distribución","2021/01/RIC-N16-Subsistemas-de-Distribución.pdf"],
[17,"Operación y mantenimiento","2021/01/RIC-N17-Operacion-y-Mantenimiento.pdf"],
[18,"Presentación de proyectos","2021/01/RIC-N18-Presentacion-de-Proyectos.pdf"],
[19,"Puesta en servicio","2021/06/RIC-N19-Puesta-en-Servicio-080621.pdf"]
].map(([number,title,path])=>({number,title,url:BASE_SEC+encodeURI(path)}));
if(typeof module!=="undefined")module.exports={RIC_DOCUMENTS,SEC_RIC_INDEX};
