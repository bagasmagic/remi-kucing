import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {sites} from './public/geography.js'

const source=readFileSync('./public/world.js','utf8')
const controls=source.slice(source.indexOf('const destinations='),source.indexOf('const release=e=>'))
for(const [x,open,expected] of [[196,true,7],[93,true,20],[196,false,20],[185,true,7]]){
 const context={sites,x,y:548,banks:[],harvest:[],keys:[],people:[{x,z:548}],
  visible:()=>true,isShopOpen:()=>open,document:{querySelector:()=>null},go:id=>context.target=id}
 runInNewContext(controls+";input({key:'e',code:'KeyE'})",context)
 assert.equal(context.target,expected)
}
console.log('Cafe doorway passed')
