// MDGC 3.0.15 isolated administrative data validation; no network or game-rule changes.
export const OPTIONAL_STATES = Object.freeze(['unknown', 'absent', 'present']);
export const FIELDS = Object.freeze(['name','hp','type1','type2','smallDamage','bigDamage','bigCost','optionalDamage','optionalCost','smallMove','bigMove','optionalMove','smallType','bigType','optionalType','optionalState']);
export const normalized = value => String(value ?? '').normalize('NFKC').trim();
export const exactId = value => normalized(value); // preserve zeros, underscores and suffixes; no lossy alias folding
export const moveName = value => normalized(value).replace(/[*＊]/g,'').trim();
export const blank = value => value == null || normalized(value)==='';
const integer = (v,min,max) => !blank(v) && /^\d+$/.test(normalized(v)) && Number.isSafeInteger(Number(normalized(v))) && Number(normalized(v))>=min && Number(normalized(v))<=max;
const validName = value => !blank(value) && normalized(value) !== '待補全' && !/^[=+@<>]/.test(normalized(value));
const damage = v => integer(v,0,9999);
const cost = v => integer(v,1,100);
const types = (v, allowed) => !blank(v) && normalized(v)!=='無' && allowed.has(normalized(v));
const optionalEvidence = record => !blank(record.optionalMove) || !blank(record.optionalType) || [record.optionalDamage,record.optionalCost].some(v=>!blank(v) && (!integer(v,0,9999)||Number(normalized(v))>0));
export function potentialState(record){
  if(record.optionalState==='absent') return optionalEvidence(record)?'conflict':'absent';
  if(record.optionalState==='present'||optionalEvidence(record)) return 'present';
  return 'unknown'; // legacy blanks/zero cannot prove an optional move is absent
}
export function inspectRecord(record, {allowedTypes, dictionary}={}) {
  const allowed = new Set(allowedTypes || []), dict = dictionary instanceof Map ? dictionary : new Map(Object.entries(dictionary || {}));
  const issues = {};
  const check = (field, valid) => { if(!valid) issues[field] = blank(record[field])?'missing':'invalid'; };
  check('id', typeof record.id==='string' && /^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(exactId(record.id)) && exactId(record.id)===record.id && !(record.id in Object.prototype));
  check('name',validName(record.name)); check('hp',integer(record.hp,1,9999)); check('type1',types(record.type1,allowed));
  if(!blank(record.type2)&&normalized(record.type2)!=='無')check('type2',types(record.type2,allowed));
  check('smallDamage',damage(record.smallDamage)); check('bigDamage',damage(record.bigDamage)); check('bigCost',cost(record.bigCost));
  const checkMove = (prefix) => {
    const name=moveName(record[prefix+'Move']), expected=dict.get(name);
    check(prefix+'Move',!!name && dict.has(name));
    check(prefix+'Type',types(record[prefix+'Type'],allowed) && !!expected && expected===normalized(record[prefix+'Type']));
  };
  checkMove('small'); checkMove('big');
  const potential=potentialState(record);
  if(potential==='present'){check('optionalDamage',damage(record.optionalDamage)); check('optionalCost',cost(record.optionalCost)); checkMove('optional');}
  else if(potential!=='absent')issues.optionalState=potential;
  return {complete:Object.keys(issues).length===0,issues,potential,hasCardImage:record.cardImageStatus==='unique' && !blank(record.cardImageId),eligibleForReview:record.cardImageStatus==='unique' && !blank(record.cardImageId) && Object.keys(issues).length>0};
}
// Suggestions never infer type from creature attributes, clear data, or replace populated fields silently.
export function makePatch(original,suggestions,{mode='missing',confirmChanged=[]}={}) {
 const approved=new Set(confirmChanged), patch={}, conflicts=[];
 for(const field of FIELDS){
   const next=suggestions[field]; if(blank(next))continue;
   const old=original[field]; const value=field.endsWith('Move')?moveName(next):normalized(next);
   if(blank(value)||normalized(old)===value)continue;
   const populated=!blank(old) && !(field==='optionalState'&&old==='unknown') && !(field==='name'&&normalized(old)==='待補全');
   if(populated&&!approved.has(field)){conflicts.push(field);continue;}
   if(field==='optionalState'&&!OPTIONAL_STATES.includes(value))continue;
   patch[field]=value;
 }
 return {patch,conflicts,mode};
}
