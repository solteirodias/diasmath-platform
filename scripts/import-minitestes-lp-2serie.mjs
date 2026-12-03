/** Importação idempotente, somente LP 2ª série, 7º e 8º minitestes.
 * Fontes: PDF consolidado-escolas (2)(1).pdf e CSV por escola, enviados em 03/12/2026.
 * Nenhum dado de autenticação é modificado.
 */
import {readFileSync,writeFileSync} from "node:fs";
const root="public/escolas/sap-avaliacoes-2026/";
const rows7=[["22080333",5,118,6.6,101,171,146,97,95,201,51],["22133968",3,91,5.1,63,82,105,47,74,107,29],["22078096",2,64,5.7,46,65,67,46,62,92,21],["22083510",2,42,5.6,33,52,41,30,34,50,19],["22083022",2,62,5.4,37,66,66,36,56,87,21],["22136886",1,18,4.8,13,17,26,5,6,24,4],["22088024",2,45,5.4,24,45,59,34,24,64,19],["22223606",1,22,7.5,21,36,37,22,21,44,0],["22080481",2,40,4.7,27,40,48,17,27,44,5],["22080449",3,65,5.2,36,65,76,35,39,97,20],["22080392",3,52,6.6,41,77,59,35,58,85,21],["22083480",2,50,6.4,39,74,64,37,36,77,27],["22099476",2,35,6.4,23,45,58,26,33,58,4],["22134050",2,43,6.8,38,64,65,40,33,72,11],["22061258",1,25,4.8,16,18,28,16,12,28,13],["22141723",1,19,6.8,13,23,30,15,22,29,10],["22083065",2,49,5.1,38,64,46,15,33,57,24],["22134018",1,10,2.4,1,5,5,2,1,11,1],["22155406",1,28,6.2,19,45,31,19,16,41,20],["22124586",1,13,7.3,12,22,22,11,5,23,10]];
const rows8=[["22080392",45,3,7.17,"Médio"],["22083065",48,2,4.81,"Baixo"],["22080333",117,5,6.06,"Médio"],["22083480",55,2,3.69,"Baixo"],["22088024",42,2,5.54,"Médio"],["22078096",62,2,5.43,"Médio"],["22124586",9,1,4.24,"Baixo"],["22134018",11,1,2.56,""],["22136045",7,1,4.42,"Baixo"],["22155406",13,1,7.41,"Médio"],["22080449",72,3,4.44,"Baixo"],["22136886",17,1,5.37,"Médio"],["22099476",34,2,7.59,""],["22061258",24,1,5.08,""],["22080481",38,2,6.09,"Médio"],["22133968",93,3,4.49,"Baixo"],["22134050",46,2,7,"Médio"],["22083510",42,2,6.99,"Médio"],["22083022",65,2,4.57,"Baixo"],["22223606",26,1,3.9,"Baixo"]];
const html=readFileSync(root+"index.html","utf8");
const match=html.match(/<script id="sapData" type="application\/json">([\s\S]*?)<\/script>/);
if(!match)throw Error("SAP: banco HTML não encontrado");
const embedded=JSON.parse(match[1]);
const db=JSON.parse(readFileSync(root+"dados.json","utf8"));
const id=n=>"Minitestes|"+n+"|2ª Série|Língua Portuguesa";
const old=embedded.groups.find(g=>g.id===id(7));
if(!old||old.schools.length!==20)throw Error("SAP: 7º miniteste anterior ausente");
const g7=structuredClone(old);
const codes=["D12","D13","D09","D10","D06","D11","H16"];
for(const [inep,classes,students,mean,...counts] of rows7){
 const school=g7.schools.find(s=>s.inep===inep);
 if(!school||school.classes!==classes||school.students!==students)throw Error("Dados divergentes: "+inep);
 school.mean=mean;
 for(let i=0;i<codes.length;i++){
  const item=school.skills.find(s=>s.code===codes[i]);
  if(!item||Math.trunc(item.correct)!==counts[i])throw Error("Descritor divergente: "+inep+" "+codes[i]);
  item.description=g7.skills.find(s=>s.code===codes[i])?.description||item.description||"";
 }
}
const avg=g=>Math.round(g.schools.reduce((a,e)=>a+e.students*e.mean,0)/g.students*100)/100;
g7.students=891;
g7.mean=avg(g7);
g7.sources=["MobiCorretor • Consolidado por Escola — 7º MINITESTE - LÍNGUA PORTUGUESA - 2ª SÉRIE (PDF, 03/12/2026)"];
g7.coverage_note="Médias, turmas e alunos conferidos com PDF oficial. Acertos anteriores compatíveis com os valores exibidos.";
const names=new Map([...db.schools,...embedded.schools,...embedded.groups.flatMap(g=>g.schools||[])].map(s=>[String(s.inep),s.school]));
const existing=embedded.groups.find(g=>g.id===id(8));
const g8={id:id(8),instrument:"Minitestes",sequence:8,grade:"2ª Série",discipline:"Língua Portuguesa",sources:["MobiCorretor • 8º MINITESTE - LÍNGUA PORTUGUESA - 2ª SÉRIE-POR ESCOLA-1796296362548.csv"],schools:rows8.map(([inep,students,classes,mean,faixa])=>{
 if(!names.has(inep))throw Error("INEP desconhecido: "+inep);
 return {gre:"08ª GRE - OEIRAS",inep,school:names.get(inep),classes,students,mean,online:0,printed:students,faixa:faixa||null,skills:[],total:{correct:null,expected:null,pct:null}};
}),skills:[],students:rows8.reduce((a,e)=>a+e[1],0),total:{correct:null,expected:null,pct:null},coverage_note:"CSV oficial por escola: médias, alunos e turmas; não informa acertos nem descritores."};
g8.mean=avg(g8);
if(g8.students!==866||g8.schools.length!==20||new Set(g8.schools.map(e=>e.inep)).size!==20)throw Error("8º miniteste inválido");
// Não substituir um futuro relatório completo por um CSV de médias.
const groups=[g7,existing?.skills?.length?existing:g8];
for(const target of [embedded,db]){
 const auth=JSON.stringify(target.auth);
 for(const group of groups){
  const i=target.groups.findIndex(g=>g.id===group.id);
  if(i>=0){if(group.sequence===8&&target.groups[i].skills?.length&&!group.skills.length)continue;target.groups[i]=group;}else target.groups.push(group);
 }
 target.fix_52_minitestes_lp_2serie={date:"2026-12-03",groups:[id(7),id(8)],coverage:"7º: PDF consolidado; 8º: médias e participação do CSV, sem descritores nem acertos."};
 if(JSON.stringify(target.auth)!==auth)throw Error("Autenticação modificada");
}
const serialized=JSON.stringify(embedded).replace(/<\/script/gi,"<\\/script");
const updated=html.slice(0,match.index)+match[0].replace(match[1],()=>serialized)+html.slice(match.index+match[0].length);
JSON.parse(updated.match(/<script id="sapData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
writeFileSync(root+"index.html",updated);
writeFileSync(root+"dados.json",JSON.stringify(db));
console.log("SAP LP 2ª série atualizado",groups.map(g=>({sequence:g.sequence,schools:g.schools.length,students:g.students,mean:g.mean,skills:g.skills.length})));
