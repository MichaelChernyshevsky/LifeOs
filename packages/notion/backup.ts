import {exportData,importData,clearData} from "./data";
export async function exportPackage(){return {data:await exportData(),settings:null,styles:null};}
export async function importPackage(value:{data:unknown}){await importData(value.data);}
export async function clearPackage(){await clearData();}
export {exportData,importData,clearData};
