import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,join,normalize} from 'node:path';
import {test} from 'node:test';

// O empacotador das Edge Functions do Supabase não encontra módulos importados com
// "?v=..." no endereço. Tudo o que as funções importam precisa usar caminhos simples.
const entries=['advance-fox','fox-voice','fox-speech'].map(name=>`supabase/functions/${name}/index.ts`);
const pattern=/(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]/g;

test('Edge Functions import local modules without query strings',()=>{
  const seen=new Set(),stack=[...entries];
  while(stack.length) {
    const file=stack.pop();
    if(seen.has(file)) continue;
    seen.add(file);
    for(const match of readFileSync(file,'utf8').matchAll(pattern)) {
      const spec=match[1]??match[2];
      assert(!spec.includes('?'),`${file} importa "${spec}" com query string`);
      const target=normalize(join(dirname(file),spec));
      assert(existsSync(target),`${file} importa "${spec}", que não existe`);
      stack.push(target);
    }
  }
  assert(seen.size>3);
});
