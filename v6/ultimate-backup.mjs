import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
const dir=process.env.EGE_DATA_DIR||'.ege-data-local';const source=join(dir,'accounts.sqlite');if(!existsSync(source))throw Error('Database not found');
mkdirSync(join(dir,'backups'),{recursive:true});const target=resolve(dir,'backups',new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite');const db=new DatabaseSync(source);try{db.prepare('VACUUM INTO ?').run(target);console.log(target);}finally{db.close();}
