export type NotionNodeKind = "page" | "folder";
export type NotionBlockType = "text" | "checkbox" | "bullet" | "dash";
export type NotionBlock = { id: string; type: NotionBlockType; text: string; checked?: boolean };
export type NotionPage = { id:string; parentId:string|null; title:string; icon:string; content:string; blocks?:NotionBlock[]; position:number; createdAt:number; updatedAt:number; favorite:boolean; kind?:NotionNodeKind };
const KEY="lifeos:notion:pages";
let migration:Promise<void>|null=null;
async function migrateLegacyDatabase(){
  if(migration)return migration;
  migration=(async()=>{
    let existing:NotionPage[]=[];try{existing=JSON.parse(localStorage.getItem(KEY)||"[]");if(!Array.isArray(existing))existing=[];}catch{existing=[];}
    try{const {openDB}=await import("idb");const database=await openDB("lifeos-notion",1,{upgrade(db){if(!db.objectStoreNames.contains("pages"))db.createObjectStore("pages",{keyPath:"id"});}});const legacy=await database.getAll("pages") as NotionPage[];database.close();if(legacy.length){const merged=new Map([...legacy,...existing].map(page=>[page.id,page]));localStorage.setItem(KEY,JSON.stringify([...merged.values()]));}}catch{/* A fresh installation has no legacy database. */}
  })();return migration;
}
export async function getPages():Promise<NotionPage[]>{await migrateLegacyDatabase();try{const value=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(value)?value.map((node:NotionPage)=>({...node,kind:node.kind||"page"})):[];}catch{return[];}}
export async function savePage(page:NotionPage){const pages=await getPages();const index=pages.findIndex(item=>item.id===page.id);if(index>=0)pages[index]=page;else pages.push(page);localStorage.setItem(KEY,JSON.stringify(pages));window.dispatchEvent(new Event("lifeos:notion-updated"));}
export async function movePage(id:string,parentId:string|null){const pages=await getPages();const node=pages.find(item=>item.id===id);if(!node)return;if(parentId===id)throw new Error("Нельзя переместить папку внутрь самой себя.");const descendants=new Set<string>();const collect=(parent:string)=>{for(const child of pages.filter(item=>item.parentId===parent)){descendants.add(child.id);collect(child.id);}};if(node.kind==="folder")collect(id);if(parentId&&descendants.has(parentId))throw new Error("Нельзя переместить папку внутрь её дочерней папки.");node.parentId=parentId;node.position=pages.filter(item=>item.parentId===parentId&&item.id!==id).length;node.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(pages));window.dispatchEvent(new Event("lifeos:notion-updated"));}
export async function deletePage(id:string){const pages=await getPages();const remove=new Set<string>([id]);let changed=true;while(changed){changed=false;for(const item of pages){if(item.parentId&&remove.has(item.parentId)&&!remove.has(item.id)){remove.add(item.id);changed=true;}}}localStorage.setItem(KEY,JSON.stringify(pages.filter(page=>!remove.has(page.id))));window.dispatchEvent(new Event("lifeos:notion-updated"));}
export async function exportData(){return {data:{pages:await getPages()},settings:null,styles:null};}
export async function importData(value:unknown){if(!value||typeof value!=="object")throw new Error("Некорректная резервная копия Notion");const envelope=value as {data?:unknown;pages?:unknown};const payload=(envelope.data&&typeof envelope.data==="object"?envelope.data:envelope) as {pages?:unknown};if(!Array.isArray(payload.pages)||payload.pages.some(page=>!page||typeof page!=="object"||typeof (page as NotionPage).id!=="string"))throw new Error("В резервной копии Notion обнаружены некорректные страницы");localStorage.setItem(KEY,JSON.stringify(payload.pages));window.dispatchEvent(new Event("lifeos:notion-updated"));}
export async function clearData(){localStorage.removeItem(KEY);window.dispatchEvent(new Event("lifeos:notion-updated"));}
