import {chromium} from 'playwright-core'
import {server} from './server.js'
import {Readable} from 'node:stream'
// Run the project request handler in process when Chrome cannot use loopback.
async function local(route){
 const request=route.request(),url=new URL(request.url())
 if(url.hostname!=='127.0.0.1'||url.port!==String(server.address()?.port))throw Error('Unexpected URL')
 const req=Object.assign(Readable.from([request.postData()||'']),{url:url.pathname+url.search,method:request.method(),headers:{...request.headers(),host:url.host}})
 const result={headers:{},status:200}
 await server.listeners('request')[0](req,{
  setHeader(k,v){result.headers[k]=v},writeHead(status){result.status=status;return this},
  end(body){result.body=body??''}
 })
 return result
}
// For Node tests use the same request listener, including auth, body parsing and errors.
const original=globalThis.fetch
globalThis.fetch=async (input,init)=>{
 const address=server.address()
 if(!address||String(input)!=='http://127.0.0.1:'+address.port+'/api')return original(input,init)
 const request=new Request(input,init),body=await request.text()
 const res=await local({request:()=>({url:()=>request.url,postData:()=>body,method:()=>request.method,headers:()=>Object.fromEntries(request.headers)})})
 return new Response(res.body,{status:res.status,headers:res.headers})
}
const launch=chromium.launch.bind(chromium)
chromium.launch=async options=>{
 const browser=await launch(options),newContext=browser.newContext.bind(browser)
 browser.newContext=async options=>{
  const context=await newContext(options)
  await context.route(/^http:\/\/127\.0\.0\.1:\d+\//,async r=>r.fulfill(await local(r)))
  context.on('page',p=>{
   const add=p.route.bind(p)
   p.route=(url,handler)=>add(url,async r=>{
    const fulfill=r.fulfill.bind(r)
    r.fetch=async()=>{const response=await local(r);return {result:response,text:async()=>response.body.toString()}}
    r.fulfill=({response,...rest})=>fulfill({...response?.result,...rest})
    return handler(r)
   })
  })
  return context
 }
 return browser
}
