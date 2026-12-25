// Executar isoladamente, sem outro next dev no mesmo diretório.
import {chromium} from "playwright-core"
import {unzipSync,strFromU8} from "fflate"
import {spawn} from "node:child_process"
import {randomBytes} from "node:crypto"
import {mkdtemp,readFile} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import assert from "node:assert/strict"
import {setTimeout as pause} from "node:timers/promises"
const dir=await mkdtemp(join(tmpdir(),"castro-ui-")),password=randomBytes(25).toString("hex")
const port=String(20000+Math.floor(Math.random()*10000))
const base="http://127.0.0.1:"+port
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","-H","127.0.0.1","-p",port],{windowsHide:true,stdio:"inherit",env:{...process.env,CASTRO_LOCAL_DIR:dir,CASTRO_LOCAL_KEY:password,SUPABASE_URL:"",CASTRO_GESTAO:"false",NEXT_TELEMETRY_DISABLED:"1"}})
let browser
try{
 for(let i=0;i<90;i++){try{if((await fetch(base+"/gerenciar")).ok)break}catch{}await pause(350)}
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge",headless:true})
 const p=await browser.newPage({viewport:{width:1440,height:940}})
 p.on("pageerror",e=>console.log(e.message))
 p.setDefaultTimeout(8000)
 const press=async(name,scope=p)=>scope.getByRole("button",{name,exact:true}).first().click()
 const fill=async(name,v)=>p.locator('input[name="'+name+'"],textarea[name="'+name+'"]').first().fill(v)
 const watch=async t=>p.getByText(t,{exact:true}).first().waitFor()
 async function capture(name){await p.screenshot({path:join(dir,name+".png")});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 async function save(name="Salvar"){
 await press(name,p.locator("dialog"))
 await p.locator("dialog").waitFor({state:"detached"})
 await pause(350)
 }
 try{
 await p.goto(base+"/gerenciar");await p.waitForLoadState("networkidle")
 await fill("email","admin@castro.local");await fill("password",password);await press("Entrar")
 await watch("Atividade recente");await capture("dashboard")
 await press("Estoque");await press("Nova entrada")
 await fill("name","Unidade teste");await fill("person","Fornecedor");await fill("cost","2000");await fill("price","3000")
 await p.locator('[name=paid]').check();await save();await watch("Unidade teste")
 await p.getByText("Unidade teste",{exact:true}).first().click()
 await press("Adicionar custo");await fill("name","Memória");await fill("amount","150");await save()
 await press("Vendas");await press("Nova venda")
 await fill("person","Cliente teste");await p.locator(".g-pick button").filter({hasText:"Unidade teste"}).click()
 await p.locator("[name=trade]").check();await fill("tradeName","Retomado");await fill("credit","1000")
 assert.equal(await p.locator("[name=pay0]").inputValue(),"2000.00")
 await capture("pdv")
 await save("Finalizar venda");await watch("Cliente teste")
 await p.locator(".g-row").filter({hasText:"Cliente teste"}).first().click()
 await p.locator(".g-warranty summary").click()
 await fill("doc","ABC & 123")
 await p.locator("[name=test0]").selectOption("sim")
 await p.locator("[name=test1]").selectOption("nao")
 const downloading=p.waitForEvent("download")
 await press("Baixar recibo e garantia (.docx)")
 const doc=await downloading
 const path=join(dir,doc.suggestedFilename())
 await doc.saveAs(path)
 const files=unzipSync(await readFile(path))
 const body=strFromU8(files["word/document.xml"]).replace(/<[^>]+>/g,"").replace(/\s+/g," ")
 const footer=strFromU8(files["word/footer2.xml"]).replace(/<[^>]+>/g,"")
 assert(body.includes("Cliente teste") && body.includes("ABC &amp; 123") && body.includes("Unidade teste"))
 assert(body.includes("PIX R$ 2.000,00 + Troca R$ 1.000,00") && body.includes("Valor R$ 3.000,00"))
 assert(body.includes("Sim (X) Não ( )") && body.includes("Sim ( ) Não (X)") && body.includes("Sim ( ) Não ( )"))
 assert(!body.includes("2.150,00") && !body.includes("{{") && !footer.includes("{{"))
 assert(footer.includes(doc.suggestedFilename().slice(14,24).split("-").reverse().join("/")))
 assert(files["word/media/image1.png"] && files["word/media/image2.png"])
 await p.evaluate(() => {
   const observer = new MutationObserver(() => {
     const frame = document.querySelector('iframe[title="Recibo oficial para impressão"]');
     if (!frame?.contentWindow) return;
     frame.contentWindow.print = () => { frame.dataset.readyToPrint = "true"; };
     observer.disconnect();
   });
   observer.observe(document.body, {childList:true});
 });
 await press("Salvar recibo oficial em PDF");
 const printFrame = p.locator("iframe[data-ready-to-print=true]");
 await printFrame.waitFor({state:"attached"});
 const printHtml = await printFrame.evaluate(frame => frame.contentDocument.documentElement.outerHTML);
 const printPreview = await browser.newPage();
 await printPreview.setContent(printHtml);
 const printedText = await printPreview.locator("body").innerText();
 for (const value of ["Cliente teste", "ABC & 123", "Cliente", "VENDEDOR", "GARANTIA", "PIX"]) {
   assert(printedText.includes(value), `Campo ausente no PDF: ${value}`);
 }
 assert(await printPreview.locator("img").count() >= 2);
 const pdf = await printPreview.pdf({path:join(dir,"recibo-oficial.pdf"),preferCSSPageSize:true,printBackground:true});
 assert(pdf.subarray(0,5).equals(Buffer.from("%PDF-")));
 const box = pdf.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
 assert(box && Math.abs(Number(box[1]) - 595) < 1 && Math.abs(Number(box[2]) - 842) < 1);
 assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,1,
   JSON.stringify(await printPreview.locator("section.docx").evaluateAll(pages => pages.map(page => ({
     height: page.offsetHeight,
     children: [...page.children].map(el => [el.tagName, el.getBoundingClientRect().height]),
   })))));
 await printPreview.close();
 await printFrame.evaluate(frame => frame.contentWindow.dispatchEvent(new Event("afterprint")));
 await press("Fechar",p.locator("dialog"))
 await p.locator("dialog").waitFor({state:"detached"})
 const db=JSON.parse(await readFile(join(dir,"state.json"),"utf8"))
 assert.equal(db.rows.find(r=>r.type==="Venda").cost,215000)
 assert.equal(db.rows.find(r=>r.name==="Retomado").cost,100000)
 await press("Visão geral");await capture("resultados")
 await p.setViewportSize({width:375,height:812})
 await capture("mobile")
 await press("Nova venda");await capture("mobile-pdv");await press("Fechar",p.locator("dialog"))
 await p.locator(".g-bottom").getByText("Estoque").click()
 await capture("mobile-estoque")
 await p.setViewportSize({width:1440,height:940})
 for(const title of ["Assistência","Financeiro","Entregas","Cadastros","Usuários e acessos","Relatórios","Configurações","Auditoria"]){await press(title);await assertPage(title)}
 async function assertPage(title){assert.equal(await p.locator("h1").innerText(),title)}
 await p.getByRole("link",{name:"Loja virtual"}).click()
 await watch("Catálogo de produtos")
 await p.locator(".catalog-cover img").first().evaluate(img=>img.decode())
 await capture("catalogo")
 await p.setViewportSize({width:375,height:812})
 await capture("catalogo-mobile")
 await p.locator('[name=photos]').setInputFiles([
   ...[1, 2, 3, 4].map(index => `public/images/product-gallery/acer-i5-8-128gb-1tb-0${index}.jpg`),
   ...[1, 2].map(index => `public/images/product-gallery/samsung-i3-11-256gb-0${index}.jpg`),
 ])
 for (const [name, value] of Object.entries({
   brand: "Acer",
   name: "Galeria QA",
   price: "1699.99",
   description: "Teste local da galeria",
   processor: "Intel i5",
   ram: "8 GB",
   storage: "SSD 128 GB",
 })) await fill(name, value)
 await p.locator('[name=category][value=estudo]').check()
 await press("Adicionar produto")
 await watch("Galeria QA publicado no catálogo.")
 await press("Mudar posição de Galeria QA")
 await fill("position", "3")
 await press("Mover")
 await watch("Produto movido para a posição 3.")
 const catalog = JSON.parse(await readFile(join(dir, "catalog.json"), "utf8"))
 const gallery = catalog.products.find(product => product.name === "Galeria QA").gallery
 assert.equal(gallery.length, 6)
 assert(gallery.every(photo =>
   photo.src.startsWith("data:image/webp;base64,") && photo.width === 1200 && photo.height === 1600
 ))
 const jpegBytes = await p.evaluate(async () => {
   const paths = [
     ...[1, 2, 3, 4].map(index => `acer-i5-8-128gb-1tb-0${index}.jpg`),
     ...[1, 2].map(index => `samsung-i3-11-256gb-0${index}.jpg`),
   ]
   let bytes = 0
   for (const path of paths) {
     const response = await fetch(`/images/product-gallery/${path}`)
     const bitmap = await createImageBitmap(await response.blob())
     const canvas = document.createElement("canvas")
     canvas.width = Math.round(bitmap.width * 900 / bitmap.height)
     canvas.height = 900
     canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height)
     const jpeg = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.72))
     bytes += jpeg.size
     bitmap.close()
   }
   return bytes
 })
 const webpBytes = gallery.reduce((total, photo) => total + Buffer.from(photo.src.split(",")[1], "base64").length, 0)
 console.log({ jpegBytes, webpBytes })
 const storefront = await browser.newPage({viewport:{width:375,height:812}})
 await storefront.goto(base + "/")
 await storefront.waitForLoadState("networkidle")
 const movedCard = storefront.locator(".product-card-link").nth(2)
 assert.equal(await movedCard.getAttribute("href"), "/produtos/acer-galeria-qa")
 await movedCard.click()
 const thumb = storefront.locator(".product-detail-thumbnail-image").first()
 assert.equal(await thumb.evaluate(async img => {await img.decode();return img.naturalHeight}), 320)
 await storefront.getByRole("button",{name:/Ampliar foto/}).click()
 const expanded = storefront.locator(".gallery-expanded-image")
 assert.equal(await expanded.evaluate(async img => {await img.decode();return img.naturalHeight}), 1600)
 await storefront.close()
 await p.setViewportSize({width:1440,height:940})
 await p.goto(base + "/gerenciar")
 await p.waitForLoadState("networkidle")
 await press("Usuários e acessos")
 await press("Novo usuário")
 const secret=randomBytes(16).toString("hex")
 await fill("name","Vendedor QA");await fill("email","teste@castro.local");await fill("localPassword",secret)
 await save()
 await watch("Vendedor QA")
 assert(!(await readFile(join(dir,"state.json"),"utf8")).includes(secret))
 const seller=await browser.newPage()
 await seller.goto(base+"/gerenciar")
 await seller.waitForLoadState("networkidle")
 await seller.fill("[name=email]","teste@castro.local");await seller.fill("[name=password]",secret)
 await seller.getByRole("button",{name:"Entrar",exact:true}).click()
 await seller.locator(".g-side").waitFor({timeout:8000})
 assert.equal(await seller.getByRole("button",{name:"Financeiro",exact:true}).count(),0)
 await p.getByText("Vendedor QA",{exact:true}).first().click()
 await press("Permissões")
 await p.locator("dialog [name=status]").selectOption("Inativo")
 await save()
 await seller.reload()
 await seller.locator("[name=password]").waitFor({timeout:8000})
 console.log("OK",dir)
 }catch(e){console.error("Falha",dir,(await p.locator("body").innerText()).slice(-480));throw e}
}finally{await browser?.close();server.kill("SIGTERM")}
