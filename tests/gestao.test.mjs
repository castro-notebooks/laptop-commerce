import test from "node:test"
import assert from "node:assert/strict"
import {readFile} from "node:fs/promises"
import {PGlite} from "@electric-sql/pglite"
import {actorFor,accountBalance,operate,visible,pending,margin,availability,defaults,today,equipmentServiceHistory,dueNotice} from "../src/lib/gestao.ts"
const id=()=>crypto.randomUUID()
const uid=id(),owner=actorFor([],uid,uid)
const seller={id:id(),name:"Vendedor A",role:"Vendedor",grants:defaults.Vendedor}
const clock=new Date("2026-12-23T15:00:00Z")
const day=today(clock)
const empty={version:0,rows:[],history:[]}
const run=(s,action,f,a=owner)=>operate(s,a,action,f,id(),clock)
const bank={account:"Banco",method:"PIX",paid:"on"}
const buy={name:"Notebook",group:"Notebook",status:"Disponível",sku:"produto",cost:"2000",price:"3000",person:"Fornecedor",serial:"A1",...bank}
const one=(s,type)=>s.rows.find(r=>r.type===type)
const sale=(s,amount="3000")=>({person:"Cliente",["line-"+one(s,"Estoque").id]:"1",method0:"PIX",account0:"Banco",pay0:amount})
const balance=(s)=>accountBalance(s.rows,"",day)
const base=run(empty,"compra",buy)
const item=one(base,"Estoque")
test("pendências mostram vencimentos próximos e ignoram títulos liquidados e garantias canceladas", () => {
 const from = "2026-12-25", to = "2027-01-01"
 const payment = {type:"Lançamento", direction:-1, status:"Aberto", amount:1000, due:to}
 assert.equal(dueNotice(payment,from,to),"Pagamento próximo")
 assert.equal(dueNotice({...payment,direction:1,due:from},from,to),"Recebimento próximo")
 assert.equal(dueNotice({...payment,due:"2026-12-24"},from,to),"Título vencido")
 assert.equal(dueNotice({...payment,status:"Pago"},from,to),undefined)
 const warranty = {type:"Venda",status:"Concluída",warrantyUntil:to}
 assert.equal(dueNotice(warranty,from,to),"Garantia perto do vencimento")
 assert.equal(dueNotice({...warranty,status:"Devolvido"},from,to),undefined)
 assert.equal(dueNotice({...warranty,warrantyUntil:"2027-01-02"},from,to),undefined)
})
test("garantia registra vencimento explícito e histórico distingue clientes com o mesmo número de série", () => {
 const end = "2027-03-23"
 assert.throws(() => run(base,"venda",{...sale(base), warrantyUntil:"2026-12-22"}), /vencimento da garantia/)
 let state = run(base,"venda",{...sale(base), warrantyUntil:end})
 assert.equal(one(state,"Venda").warrantyUntil,end)
 const order = {name:"Notebook", person:"Cliente", serial:" a1 ", note:"Falha na tela", warrantyUntil:end}
 state = run(state,"ordem",order)
 const customerOrder = one(state,"Ordem")
 assert.equal(customerOrder.warrantyUntil,end)
 state = run(state,"etapa",{id:customerOrder.id,status:"Em diagnóstico",warrantyUntil:"2027-03-24"})
 assert.equal(one(state,"Ordem").warrantyUntil,"2027-03-24")
 state = run(state,"ordem",{...order, person:"Outro cliente"})
 assert.deepEqual(equipmentServiceHistory(state.rows,one(state,"Estoque")).map(row=>row.id),[customerOrder.id])
 assert.deepEqual(equipmentServiceHistory(state.rows,customerOrder),[])
})
test("só o proprietário aplica desconto no PDV, inclusive com permissões antigas", () => {
 const discounted = {...sale(base, "2900"), discount: "100"}
 const manager = {id:id(), name:"Gerente", role:"Gerente", grants:[...defaults.Gerente, "desconto"]}
 for (const actor of [manager, seller]) {
  assert.throws(() => run(base, "venda", discounted, actor), /Só o proprietário/)
  assert.throws(() => run(base, "orcamento", discounted, actor), /Só o proprietário/)
 }
 const completed = run(base, "venda", discounted)
 assert.equal(one(completed, "Venda").discount, 10000)
 assert.equal(completed.history[0].actor, owner.id)
})
test("maquininha aplica taxa por parcela e registra repasse no financeiro",()=>{
 const inventory=run(empty,"compra",{...buy,price:"970"})
 const configured=run(inventory,"config",{group:"Taxa",name:"Crédito",terminal:"Máquina A",installments:"2",rate:"3"})
 const form={...sale(configured,"970"),method0:"Crédito",parts0:"2",terminal0:"Máquina A"}
 const absorbed=one(run(configured,"venda",form),"Venda")
 assert.equal(absorbed.amount-absorbed.fee,94090)
 const passed=run(configured,"venda",{...form,pass0:"on"})
 const v=one(passed,"Venda")
 assert.equal(v.amount,100000)
 assert.equal(v.fee,3000)
 assert.equal(v.amount-v.fee,97000)
 assert.deepEqual(v.payments.map(p=>p.amount),[50000,50000])
 assert.equal(passed.rows.filter(r=>r.group==="Taxas").reduce((total,r)=>total+r.amount,0),3000)
 assert.throws(()=>run(configured,"venda",{...form,parts0:"3"}))
})
test("reparo após venda preserva o custo original, ajusta o resultado e aceita estorno",()=>{
  const stock=run(empty,"compra",{...buy,cost:"2100",price:"2700"})
  const sold=run(stock,"venda",sale(stock,"2700"))
  const data={id:one(stock,"Estoque").id,name:"Tela",amount:"200",...bank}
  assert.throws(()=>run(sold,"custo",data,seller))
  assert.throws(()=>run(sold,"custo",{...data,date:"2026-12-20"}))
  const updated=run(sold,"custo",data)
  const unit=one(updated,"Estoque"),v=one(updated,"Venda")
  assert.equal(unit.original,210000)
  assert.equal(unit.cost,230000)
  assert.equal(unit.qty,0)
  assert.equal(v.lines[0].cost,210000)
  assert.equal(margin(v),40000)
  assert.equal(balance(updated),40000)
  assert.equal(one(updated,"Custo").saleId,v.id)
  assert.equal(one(visible(updated,seller),"Custo"),undefined)
  const reversed=run(updated,"cancelar",{id:one(updated,"Custo").id,reason:"Lançado por engano"})
  assert.equal(balance(reversed),60000)
  assert.equal(margin(one(reversed,"Venda")),60000)
  assert.equal(one(reversed,"Estoque").cost,210000)
  const returned=run(updated,"cancelar",{id:v.id,return:"on",reason:"Cliente devolveu"})
  assert.equal(one(returned,"Estoque").qty,1)
  assert.equal(one(returned,"Estoque").cost,230000)
  assert.equal(balance(returned),-230000)
})
const listing={name:"Notebook",brand:"Marca",sku:"produto",price:300000,group:"Notebook"}
const importStock=(state,entries,a=owner)=>operate(state,a,"importar",{},id(),clock,entries)
test("catálogo: uma unidade por anúncio, sem despesas, sem reentrada após venda",()=>{
  assert.throws(()=>importStock(empty,[listing],seller))
  const s=importStock(empty,[listing,listing,{...listing,sku:"monitor",group:"Monitor"}])
  assert.equal(s.rows.filter(r=>r.type==="Estoque").length,2)
  assert.equal(one(s,"Lançamento"),undefined)
  assert.equal(one(s,"Estoque").original,undefined)
  assert.throws(()=>importStock(s,[listing]))
  const sold=run(s,"venda",sale(s))
  assert.equal(availability(sold.rows).produto,false)
  assert.equal(availability(sold.rows).monitor,true)
  assert.throws(()=>importStock(sold,[listing]))
  const restocked=run(sold,"compra",buy)
  assert.equal(availability(restocked.rows).produto,true)
  const two=run(s,"compra",buy)
  assert.equal(availability(run(two,"venda",sale(two)).rows).produto,true)
})
test("custo inicial após venda preserva peças e caixa e corrige a margem apenas uma vez",()=>{
  const s=importStock(empty,[listing])
  const unit=one(s,"Estoque")
  const withPart=run(s,"custo",{id:unit.id,name:"SSD",amount:"150",...bank})
  const sold=run(withPart,"venda",sale(withPart))
  assert.equal(one(sold,"Venda").missingCost,true)
  const data={id:unit.id,cost:"2000"}
  assert.throws(()=>run(sold,"aquisicao",data,seller))
  const fixed=run(sold,"aquisicao",data)
  assert.equal(one(fixed,"Estoque").original,200000)
  assert.equal(one(fixed,"Venda").missingCost,false)
  assert.equal(one(fixed,"Venda").lines[0].cost,215000)
  assert.equal(margin(one(fixed,"Venda")),85000)
  assert.equal(balance(fixed),balance(sold))
  assert.throws(()=>run(fixed,"aquisicao",data))
})
test("custos vinculados, taxa e motoboy",()=>{
 let s=base
 for(const amount of ["150","100"])s=run(s,"custo",{id:item.id,name:"Peça",amount,...bank})
 assert.equal(balance(s),-225000)
 assert.equal(one(s,"Estoque").original,200000)
 assert.equal(one(s,"Estoque").cost,225000)
 s=run(s,"config",{name:"Crédito",rate:"3",group:"Taxa"})
 s=run(s,"venda",{...sale(s),method0:"Crédito",driver:"Motoboy",courier:"25",address:"Entrega"})
 const result=one(s,"Venda")
 assert.equal(margin(result),63500)
 assert.equal((margin(result)/result.amount*100).toFixed(2),"21.17")
 assert.equal(one(s,"Entrega").amount,2500)
 assert.equal(availability(s.rows).produto,false)
 assert.throws(()=>run(s,"venda",sale(s)))
})
test("troca, pagamento combinado e devolução integral",()=>{
 const s=run(base,"venda",{...sale(base,"1500"),trade:"on",tradeName:"Usado",credit:"1000",pay1:"500",account1:"Caixa físico",method1:"Dinheiro"},seller)
 const v=one(s,"Venda"),t=s.rows.find(x=>x.id===v.trade)
 assert.equal(v.amount,300000)
 assert.equal(balance(s)-balance(base),200000)
 assert.equal(t.original,100000);assert.equal(t.status,"Em avaliação")
 const reversed=run(s,"cancelar",{id:v.id,reason:"Devolução",return:"on"})
 assert.equal(balance(reversed),balance(base));assert.equal(availability(reversed.rows).produto,true)
 assert.throws(()=>run(reversed,"cancelar",{id:v.id,reason:"Duplicado"}))
})
test("não duplica custos de peça em estoque e permite estornar",()=>{
 const first=run(base,"compra",{...buy,serial:"",sku:"",name:"Memória",group:"Peça",qty:"2",cost:"150"})
 const part=first.rows.find(x=>x.type==="Estoque"&&x.group==="Peça")
 const s=run(first,"custo",{id:item.id,name:"Upgrade",part:part.id})
 assert.equal(balance(s),balance(first));assert.equal(one(s,"Estoque").cost,215000)
 assert.equal(s.rows.find(x=>x.id===part.id).qty,1)
 const undo=run(s,"cancelar",{id:one(s,"Custo").id,reason:"Remoção"})
 assert.equal(one(undo,"Estoque").cost,200000);assert.equal(undo.rows.find(x=>x.id===part.id).qty,2)
})
test("vendedor não recebe financeiro, custo, histórico ou vendas de terceiros",()=>{
 const s=run(base,"venda",sale(base),seller)
 const filtered=visible(s,seller)
 assert.equal(filtered.history.length,0);assert.equal(one(filtered,"Lançamento"),undefined)
 assert.equal(one(filtered,"Venda").lines[0].cost,undefined)
 assert.equal(one(filtered,"Estoque").original,undefined)
 assert.equal(one(visible(s,{...seller,id:id()}),"Venda"),undefined)
 assert.throws(()=>run(base,"compra",buy,seller))
 assert.throws(()=>run(base,"venda",{...sale(base,"2999"),discount:"1"},seller))
 assert.equal(actorFor([],seller.id,uid),null)
})
test("parcelas somam o valor exato, sem antecipar o saldo",()=>{
 const s=run(base,"venda",{...sale(base),parts0:"7",due0:"2027-01-31"})
 const ledger=s.rows.filter(r=>r.type==="Lançamento"&&r.direction===1)
 assert.equal(ledger.length,7);assert.equal(ledger[1].due,"2027-02-28")
 assert.equal(ledger.reduce((n,r)=>n+pending(r),0),300000);assert.equal(balance(s),balance(base))
})
test("competência, recorrência, baixa parcial, diferença, transferência e fechamento",()=>{
 let s=run(empty,"lancamento",{direction:"Saída",name:"Aluguel",group:"Aluguel",amount:"100",account:"Banco",method:"PIX",repeat:"3"})
 assert.equal(s.rows.length,3)
 const id=one(s,"Lançamento").id
 s=run(s,"baixar",{id,amount:"40",...bank})
 assert.equal(pending(one(s,"Lançamento")),6000);assert.equal(balance(s),-4000)
 s=run(s,"baixar",{id,amount:"50",finish:"on",...bank})
 assert.equal(pending(one(s,"Lançamento")),0);assert.equal(balance(s),-9000)
 s=run(s,"transferir",{account:"Banco",destination:"Caixa físico",amount:"100"})
 assert.equal(balance(s),-9000)
 s=run(s,"fechar",{account:"Caixa físico",actual:"100"})
 assert.throws(()=>run(s,"transferir",{account:"Banco",destination:"Caixa físico",amount:"1"}))
})
test("OS interna bloqueia venda e exige testes",()=>{
 let s=run(base,"ordem",{unit:item.id,note:"Falha"})
 const id=one(s,"Ordem").id
 assert.equal(availability(s.rows).produto,false)
 assert.throws(()=>run(s,"etapa",{id,status:"Entregue"}))
 s=run(s,"etapa",{id,status:"Entregue",tested:"on"})
 assert.equal(availability(s.rows).produto,true)
})
test("OS de cliente gera recebível apenas uma vez e não cria estoque",()=>{
 let s=run(empty,"ordem",{name:"Acer",person:"Cliente",note:"Falha",labor:"100"})
 const id=one(s,"Ordem").id
 s=run(s,"etapa",{id,status:"Entregue",approval:"Sim",labor:"100"})
 s=run(s,"etapa",{id,status:"Retorno em garantia"})
 s=run(s,"etapa",{id,status:"Entregue"})
 assert.equal(s.rows.filter(x=>x.type==="Lançamento").length,1);assert.equal(one(s,"Estoque"),undefined)
})
test("PostgreSQL: migração repetível, concorrência, idempotência, rollback e acesso",async()=>{
 const db=new PGlite()
 try{
 await db.exec("create role anon; create role authenticated; create role service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);")
 const sql=await readFile("supabase/migrations/202612230001_gestao.sql","utf8")
 await db.exec(sql);await db.exec(sql)
 const apply=async(v,event)=>(await db.query("select public.gestao_salvar($1,$2::jsonb) r",[v,JSON.stringify(event)])).rows[0].r
 await db.exec("set role service_role")
 assert.equal(await apply(0,base.history[0]),"ok")
 const s=run(base,"venda",sale(base))
 assert.equal(await apply(1,s.history[0]),"ok")
 assert.equal(await apply(1,s.history[0]),"ok")
 assert.equal(await apply(1,run(base,"venda",sale(base)).history[0]),"conflito")
 assert.equal((await db.query("select gestao_saldos() s")).rows[0].s.produto,false)
 const bad={...base.history[0],id:id(),actor:"invalido"}
 await assert.rejects(()=>apply(2,bad))
 const current=(await db.query("select gestao_ler() s")).rows[0].s
 assert.equal(current.version,2);assert.equal(one(current,"Estoque").status,"Vendido")
 await db.exec("reset role")
 const auditSql=await readFile("supabase/migrations/202612250001_gestao_auditoria.sql","utf8")
 await db.exec(auditSql);await db.exec(auditSql)
 await db.query(`insert into castro.historico (versao,pedido,autor,evento)
   select n, gen_random_uuid(), $1, jsonb_build_object('n', n)
   from generate_series(3,160) n`,[uid])
 await db.exec("set role service_role")
 const firstOlder=(await db.query("select versao::int from gestao_auditoria_anterior(61)")).rows
 assert.deepEqual(firstOlder.map(row=>row.versao),Array.from({length:50},(_,i)=>60-i))
 const remaining=(await db.query("select versao::int from gestao_auditoria_anterior(11)")).rows
 assert.deepEqual(remaining.map(row=>row.versao),Array.from({length:10},(_,i)=>10-i))
 await db.exec("reset role; create table storage.objects(bucket_id text, metadata jsonb);")
 const operationsSql=await readFile("supabase/migrations/202612250002_gestao_operacao.sql","utf8")
 await db.exec(operationsSql);await db.exec(operationsSql)
 await db.exec(`insert into castro.registros(id,tipo,dados)
   select id, 'Pessoa', jsonb_build_object('id',id,'type','Pessoa') from
   (select gen_random_uuid() id from generate_series(1,215)) fixture;`)
 await db.exec(`insert into storage.objects values ('gestao','{"size":200}'), ('gestao','{"size":500}'), ('catalog-photos','{"size":300}');`)
 await db.exec("set role service_role")
 const usage=(await db.query("select gestao_consumo() u")).rows[0].u
 assert.deepEqual(usage.storage,{gestao:700,"catalog-photos":300})
 assert(usage.databaseBytes>0)
 const header=(await db.query("select gestao_cabecalho() h")).rows[0].h
 assert.equal(header.version,160)
 const first=(await db.query("select gestao_registros_pagina(160) p")).rows[0].p
 const rest=(await db.query("select gestao_registros_pagina(160,$1) p",[first.at(-1).id])).rows[0].p
 assert.equal(first.length,200)
 assert.equal(new Set([...first,...rest].map(row=>row.id)).size,current.rows.length+215)
 assert.equal((await db.query("select gestao_registros_pagina(159) p")).rows[0].p,null)
 await db.exec("reset role;set role authenticated")
 await assert.rejects(()=>db.query("select gestao_ler()"))
 await assert.rejects(()=>db.query("select gestao_auditoria_anterior(61)"))
 await assert.rejects(()=>db.query("select gestao_registros_pagina(160)"))
 await assert.rejects(()=>db.query("select * from gestao_push"))
 }finally{await db.close()}
})
