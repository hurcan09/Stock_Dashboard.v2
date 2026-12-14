import {DatabaseSync,backup} from 'node:sqlite';
import {existsSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const source=resolve(process.env.EGE_DATA_DIR||'.ege-data-local','accounts.sqlite');
if(!existsSync(source))throw Error('Database not found: '+source);
const dir=resolve(process.env.EGE_BACKUP_DIR||'.ege-data-local/backups');mkdirSync(dir,{recursive:true});
const dest=join(dir,'accounts-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite');
const db=new DatabaseSync(source,{readOnly:true});try{await backup(db,dest);}finally{db.close();}
const copy=new DatabaseSync(dest,{readOnly:true});try{const result=copy.prepare('PRAGMA integrity_check').all();if(result.length!==1||Object.values(result[0])[0]!=='ok')throw Error('Backup integrity check failed');}finally{copy.close();}console.log('Verified SQLite backup: '+dest);
