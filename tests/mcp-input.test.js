const { test } = require("node:test");
const assert = require("node:assert/strict");
const endpoint = require("../api/mcp.js");
const request = (method, params, id = 1) => endpoint.handle({ jsonrpc: "2.0", id, method, params });
const call = (name, args) => request("tools/call", { name, arguments: args });
const marker = "SYNTHETIC-REJECTED-MARKER";
const bad = (result) => {
  assert.ok(result.error || result.result?.isError, JSON.stringify(result));
  assert.ok(!JSON.stringify(result).includes(marker), "Rejected input was reflected");
  assert.ok(!result.result?.structuredContent, "Rejected input returned data");
};
const tools = request("tools/list").result.tools;
const topics = ["eligibility_committee", "missing_documents", "postponement", "appeal", "disabled_child_allowance", "integration"];
const templates = ["request_missing_protocols", "request_postponement", "request_documents_before_committee", "ask_who_handles"];
test("initialize and list: version, fixed enums, exactly three read-only tools", () => {
  assert.equal(request("initialize", {protocolVersion:"2025-06-18"}).result.serverInfo.version,"0.2.1");
  assert.equal(tools.length, 3);
  assert.deepEqual(Object.keys(tools[0].inputSchema.properties), ["topic"]);
  assert.deepEqual(tools[0].inputSchema.properties.topic.enum, topics);
  assert.deepEqual(tools[1].inputSchema.properties.template.enum, templates);
  assert.deepEqual(tools[2].inputSchema.properties, {});
  for (const t of tools) {
    assert.equal(t.inputSchema.additionalProperties,false);
    assert.equal(t.annotations.readOnlyHint,true);
    assert.equal(t.annotations.destructiveHint,false);
    assert.equal(t.annotations.idempotentHint,true);
    assert.equal(t.annotations.openWorldHint,false);
  }
});
for (const topic of topics) test("valid topic: "+topic, () => {
  const r=call("get_official_sources",{topic}).result;
  assert.ok(!r.isError); assert.ok(r.structuredContent.local_office);
  assert.ok(r.structuredContent.verify_in_this_order.every(s=>s.url.startsWith("https://")));
});
for (const template of templates) test("valid template: "+template, () => {
  const r=call("get_message_template",{template}).result;
  assert.ok(!r.isError); assert.match(r.structuredContent.body,/\[/);
});
test("framework accepts omission and empty object", () => {
  for(const a of [undefined,{}]) assert.equal(call("get_action_framework",a).result.structuredContent.sections.length,5);
});
const invalid = [
 ["city", "get_official_sources", {topic:topics[0],city:marker}],
 ["unexpected field","get_official_sources",{topic:topics[0],extra:marker}],
 ["nested free text","get_official_sources",{topic:{value:marker}}],
 ["unsupported enum","get_official_sources",{topic:marker}],
 ["coercion array","get_official_sources",{topic:[topics[0]]}],
 ["prototype topic","get_official_sources",{topic:"__proto__"}],
 ["constructor topic","get_official_sources",{topic:"constructor"}],
 ["toString topic","get_official_sources",{topic:"toString"}],
 ["prototype extra","get_official_sources",JSON.parse('{"topic":"appeal","__proto__":"'+marker+'"}')],
 ["missing topic","get_official_sources",{}],
 ["omitted arguments","get_official_sources",undefined],
 ["null arguments","get_official_sources",null],
 ["array arguments","get_official_sources",[]],
 ["string arguments","get_official_sources",marker],
 ["numeric topic","get_official_sources",{topic:7}],
 ["template extra","get_message_template",{template:templates[0],filled:marker}],
 ["invalid template","get_message_template",{template:marker}],
 ["prototype template","get_message_template",{template:"constructor"}],
 ["template coercion","get_message_template",{template:[templates[0]]}],
 ["missing template","get_message_template",{}],
 ["framework extra","get_action_framework",{data:marker}],
 ["framework null","get_action_framework",null],
 ["framework array","get_action_framework",[]],
 ["framework free text","get_action_framework",marker],
 ["unknown tool",marker,{}],
 ["malformed tool name", [marker],{}],
];
for(const [label, name, args] of invalid) test("reject "+label,()=>bad(call(name,args)));
test("reject malformed call params",()=> { for (const p of [null,[],{name:"get_action_framework", extra:marker}]) bad(request("tools/call",p));});
test("valid MCP protocol metadata permitted without echo",()=>{
 const r=request("tools/call",{name:"get_action_framework",arguments:{},_meta:{test:marker}});
 assert.ok(r.result.structuredContent); assert.ok(!JSON.stringify(r).includes(marker));
});
async function http(method, body) {
 const out={headers:{}}; const res={setHeader:(k,v)=>{out.headers[k]=v},status:(s)=>{out.status=s;return res},json:(v)=>{out.body=v;return res},send:(v)=>{out.body=JSON.parse(v);return res},end:()=>res};
 await endpoint({method,body},res); return out;
}
test("HTTP streamable request/invalid args/no-store",async()=>{
 const r=await http("POST",JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"get_official_sources",arguments:{topic:"appeal",city:marker}}}));
 assert.equal(r.status,200); assert.equal(r.headers["Cache-Control"],"no-store"); bad(r.body);
 const valid=await http("POST",{jsonrpc:"2.0",id:1,method:"tools/list"}); assert.equal(valid.body.result.tools.length,3);
});
test("HTTP options, GET, parse error and initialization notification",async()=>{
 assert.equal((await http("OPTIONS")).status,204);
 assert.equal((await http("GET")).status,405);
 assert.equal((await http("POST","{")).status,400);
 assert.equal((await http("POST",{jsonrpc:"2.0",method:"notifications/initialized"})).status,202);
});
