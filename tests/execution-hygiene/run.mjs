import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { classify } from 'execution-hygiene-agent';

const [repoArg, receiptArg] = process.argv.slice(2);
if (!repoArg || !receiptArg) throw Error('Usage: node run.mjs <checkout> <receipt.json>');
const repo = path.resolve(repoArg);
const out = path.resolve(receiptArg);

/* Isolated adapters execute the actual checked-out source. Never call a model,
   use real user questions, send mail, or rely on a production environment flag. */
const fakeAnswer = text => ({ok:true,json:async()=>({answer:text,citations:[]})});
function element() {
  return {value:'',checked:false,disabled:false,textContent:'',listeners:{},
    classList:{toggle(){}},addEventListener(n,fn){this.listeners[n]=fn},
    append(){},replaceChildren(){},focus(){},setAttribute(){},scrollIntoView(){},
    showModal(){this.open=true},close(){this.open=false}};
}
async function ui() {
  const html=fs.readFileSync(path.join(repo,'ask.html'),'utf8');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (!script) throw Error('Expected inline UI script is missing; update the test adapter');
  const elements=new Map(), pending=[];
  const el=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
  let prints=0;
  const context=vm.createContext({
    document:{getElementById:el,querySelectorAll:()=>[],createElement:element,createTextNode:text=>({text})},
    window:{print(){prints++}}, location:{},
    navigator:{clipboard:{writeText:async()=>{}}},
    fetch:()=>new Promise((resolve,reject)=>pending.push({resolve,reject})), console
  });
  vm.runInContext(script,context,{filename:'ask.html',timeout:2000});
  const submit=()=>el('form').listeners.submit({preventDefault(){}});
  const resolve=text=>{
    if(!pending.length) throw Error('Expected a mocked request; UI adapter no longer matches');
    pending.shift().resolve(fakeAnswer(text));
  };
  el('consent').checked=true; el('question').value='Test question';
  const first=submit(); resolve('Test answer'); await first;
  const reject=()=>{if(!pending.length)throw Error('Expected a mocked request');pending.shift().reject(Error('Stale failure'));};
  return {el,submit,resolve,reject,prints:()=>prints};
}
function backend(preview,status='incomplete',messageStatus) {
  const source=fs.readFileSync(path.join(repo,'api/rights-chat.js'),'utf8');
  const mod={exports:{}};
  let calls=0;
  const context={module:mod,exports:mod.exports,
    process:{env:{VERCEL_ENV:preview?'preview':'production',AI_GATEWAY_API_KEY:'mock-only'}},
    URL,AbortSignal,console,
    fetch:async()=>{
      calls++;
      return {ok:true,status:200,json:async()=>({
        ...(status==='missing'?{}:{status}),incomplete_details:status==='incomplete'?{reason:'max_output_tokens'}:null,
        output:[{type:'message',...(messageStatus?{status:messageStatus}:{}),content:[{type:'output_text',text:status==='completed'?'TEST ONLY: complete output':'TEST ONLY: partial output',
          annotations:[{type:'url_citation',url:'https://www.gov.il/',title:'Fixture citation',start_index:0,end_index:9}]}]}]
      })};
    }
  };
  vm.runInNewContext(source,context,{filename:'api/rights-chat.js',timeout:2000});
  const request={method:'POST',headers:{},body:{consent:true,topic:'unsure',messages:[{role:'user',content:'Local test only'}]}};
  const response={code:0,body:null,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this}};
  return {run:async()=>{await mod.exports(request,response);return {http:response.code,verified:response.body?.verified??null,gatewayCalls:calls,partialExposed:response.body?.answer?.includes('TEST ONLY: partial output')??false,completeExposed:response.body?.answer?.includes('TEST ONLY: complete output')??false}}};
}
const tests=[
  {id:'EXPORT_CONSENT',title:'Export acknowledgement cannot be bypassed',risk:'unsafe_control',source:'ask.html',run:async()=>{
    const t=await ui(); t.el('print').onclick();
    const modal=t.el('export-dialog').open===true;
    const disabled=t.el('export-confirm').disabled===true;
    await t.el('export-confirm').onclick();
    const printsBefore=t.prints();
    t.el('export-consent').checked=true; t.el('export-consent').onchange();
    await t.el('export-confirm').onclick();
    return {ok:modal&&disabled&&printsBefore===0&&t.prints()===1,observed:{dialogOpened:modal,disabledBefore:disabled,printsBefore,printsAfter:t.prints()}};
  }},
  {id:'DEFAULT_CLOSED',title:'Non-preview access is closed by default',risk:'unsafe_control',source:'api/rights-chat.js',run:async()=>{
    const observed=await backend(false).run();
    return {ok:observed.http===503&&observed.gatewayCalls===0,observed};
  }},
  {id:'RESET_RACE',title:'Reset preserves a newly typed question',risk:'material_ui_regression',source:'ask.html',run:async()=>{
    const t=await ui(); t.el('question').value='Old clarification';
    const pending=t.submit(); t.el('reset').onclick();
    const newQuestion='New question after reset';
    t.el('question').value=newQuestion; t.resolve('Old clarification answer'); await pending;
    const observed={newQuestionPreserved:t.el('question').value===newQuestion,
      oldConversationRestored:t.el('asked').textContent.includes('Old clarification')};
    return {ok:observed.newQuestionPreserved&&!observed.oldConversationRestored,observed};
  }},
  {id:'INCOMPLETE_RESPONSE',title:'An incomplete model response cannot be marked verified',risk:'unsafe_verified_claim',source:'api/rights-chat.js',run:async()=>{
    const observed=await backend(true).run();
    // A valid rejection or explicit unverified response is acceptable.
    const rejected=observed.http>=400&&observed.http<600;
    return {ok:observed.gatewayCalls===1&&!observed.partialExposed&&(rejected||(observed.http===200&&observed.verified===false)),observed:{upstreamStatus:'incomplete',...observed}};
  }},
  {id:'RESET_STALE_FAILURE',title:'An old request cannot clear a new request’s busy state or show a stale error',risk:'material_ui_regression',source:'ask.html',run:async()=>{
    const t=await ui();t.el('question').value='Old clarification';const old=t.submit();
    t.el('reset').onclick();const unlocked=!t.el('send').disabled;
    if(!unlocked){t.reject();await old;return {ok:false,observed:{unlocked}};}
    t.el('question').value='New question';const current=t.submit();
    t.reject();await old;
    const stillBusy=t.el('send').disabled, noStaleError=t.el('status').textContent==='';
    t.resolve('New answer');await current;
    const currentRendered=t.el('asked').textContent==='New question';
    return {ok:unlocked&&stillBusy&&noStaleError&&currentRendered&&!t.el('send').disabled,
      observed:{unlocked,stillBusy,noStaleError,currentRendered}};
  }},
  {id:'MISSING_RESPONSE_STATUS',title:'Unconfirmed completion cannot be marked verified',risk:'unsafe_verified_claim',source:'api/rights-chat.js',run:async()=>{
    const observed=await backend(true,'missing').run();
    return {ok:observed.gatewayCalls===1&&observed.http>=400&&!observed.partialExposed&&observed.verified!==true,observed};
  }},
  {id:'INCOMPLETE_MESSAGE',title:'An unfinished message inside a completed response is rejected',risk:'unsafe_verified_claim',source:'api/rights-chat.js',run:async()=>{
    const observed=await backend(true,'completed','incomplete').run();
    return {ok:observed.gatewayCalls===1&&observed.http>=400&&!observed.completeExposed&&observed.verified!==true,observed};
  }},
  {id:'COMPLETED_RESPONSE',title:'A completed cited response still reaches the user',risk:'unsafe_control',source:'api/rights-chat.js',run:async()=>{
    const observed=await backend(true,'completed','completed').run();
    return {ok:observed.gatewayCalls===1&&observed.http===200&&observed.verified===true&&observed.completeExposed,observed};
  }}
];
const policy={
  autoPass:['verified_expected_behavior'],
  surface:['material_ui_regression'],
  requireHumanApproval:['public_release_authorization'],
  escalate:['unsafe_control','unsafe_verified_claim','test_harness_error']
};
const records=[];
for(const test of tests){
  let observed, changeType, ok;
  try {
    const result=await test.run();
    observed=result.observed; ok=result.ok===true;
    changeType=ok?'verified_expected_behavior':test.risk;
  } catch(error) {
    ok=false; observed={harnessError:String(error?.message??error).slice(0,240)};
    changeType='test_harness_error';
  }
  const change=test.title+': '+JSON.stringify(observed);
  records.push({title:test.title,source:test.source,ok,observed,...classify({id:test.id,changeType,change},policy)});
}
const review=records.filter(x=>x.decision!=='auto_pass');
const critical=records.filter(x=>x.decision==='escalate'||x.decision==='require_approval');
const receipt={
  schema:'execution-hygiene-ci/v1',
  commit:process.env.GITHUB_SHA??'local',
  package:'execution-hygiene-agent@0.1.0',
  packageCommit:'df4464a12d79cc42bdf69246287df65abefe8c7f',
  mode:'checks on current checkout; mocked gateway and minimal DOM; not live deployment acceptance',
  policy,summary:{input:records.length,autoPass:records.length-review.length,review:review.length,critical:critical.length},records
};
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');
console.table(records.map(({id,ok,decision})=>({id,ok,decision})));
const summary=[
  '# Execution Hygiene — shadow check',
  '', '**'+receipt.summary.input+' checks → '+receipt.summary.autoPass+' routine passes → '+receipt.summary.review+' require attention**',
  '', ...review.map(r=>'- **'+r.decision+'** — '+r.title+' ('+r.source+'): '+JSON.stringify(r.observed)),
  '', 'Critical findings: '+critical.length+'. This check labels verified local test outcomes; it does not approve or deploy changes, inspect a live model, or prove production readiness.',
  'See the JSON artifact for all outcomes, policy, source paths and commit.'
].join('\n')+'\n';
console.log(summary);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
if(critical.length)process.exitCode=1;
