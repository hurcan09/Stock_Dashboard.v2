import {useState,useEffect} from 'react';
import {accountStorage} from './utils/accountStorage';

export function usePreference<T>(key:string,fallback:T){
 const [value,setValue]=useState<T>(()=>{
  try{
   const raw=accountStorage.getItem(key);
   return raw===null?fallback:JSON.parse(raw);
  }catch{return fallback;}
 });
 useEffect(()=>{
  try{accountStorage.setItem(key,JSON.stringify(value));}catch{}
 },[key,value]);
 return [value,setValue] as const;
}
