// Synthetic regression checks. No employee data, credentials, or network requests.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const names=["toIsoDate","toIsoLocal","parseDate","hrProfileDate_","hrProfileMonths_","hrProfileDuration_","hrWorkParse_","hrWorkEncode_","hrWorkLabels_","hrAlertMatches_","hrTrustedApiOrigin_","hrTrustedApiMessage_","hrTrustedBackupUrl_","strengthStatus","hrRecordedStrength_","hrRetirementToday_","isPresentStrengthStatus","hrIntegrityBuild_","csvEscape","hrAdminCsvSafe_","hrAdminReportSpec_","hrAttentionDays_","formatDate","hrServicePrintData_","hrGlobalNormalize_","hrGlobalScore_"];
const context=vm.createContext({URL,console,STRENGTH_STATUSES:["Present","Relieved","Transferred","Retired","Present Oth Off","Relieved Oth Off","Transferred Oth Off","Retired Oth Off"]});
for(const name of names){
  const match=js.match(new RegExp("^function "+name+"\\([^\\n]*\\) ?\\{[\\s\\S]*?^\\}","m"));
  assert.ok(match,"Missing "+name);
  vm.runInContext(match[0],context);
}
const run=expression=>vm.runInContext(expression,context);
const plain=expression=>JSON.parse(JSON.stringify(run(expression)));
assert.equal(run('hrProfileDate_("2026-02-30")'),null);
for(const [recorded,dor,expected] of [["Present","2026-12-05","Retired"],["Present Oth Off","2026-12-05","Retired Oth Off"],["Present","2026-12-06","Present"],["Present","2026-12-07","Present"],["Transferred","2026-12-05","Transferred"],["Relieved","2026-12-05","Relieved"],["Retired","2026-12-05","Retired"],["Present","","Present"],["Present","2026-02-30","Present"],["Present","05/12/2026","Retired"]]){
  context.employee={"Strength Status":recorded,DoR:dor};context.expected=expected;
  assert.equal(run('strengthStatus(employee,"2026-12-06")'),expected);
  assert.equal(context.employee["Strength Status"],recorded,"Original employee status changed");
}

assert.equal(run('toIsoLocal(hrProfileDate_("29/02/2024"))'),"2024-02-29");
assert.equal(run('hrProfileMonths_(hrProfileDate_("2020-12-06"),hrProfileDate_("2026-12-05"))'),71);
assert.equal(run('hrAttentionDays_("2026-12-05",hrProfileDate_("2026-12-05"))'),0);
assert.equal(run('hrAttentionDays_("2026-12-04",hrProfileDate_("2026-12-05"))'),-1);
assert.deepEqual(plain('hrWorkParse_("Legacy task")'),{subject:"Legacy task",priority:"U",status:"U",due:""});
assert.deepEqual(plain('hrWorkParse_(hrWorkEncode_("Sample case","H","I","2026-12-05"))'),{subject:"Sample case",priority:"H",status:"I",due:"2026-12-05"});
assert.equal(run('hrWorkParse_(hrWorkEncode_("Sample case","H","I","2026-12-05"),true).status'),"C");
assert.throws(()=>run('hrWorkEncode_("Sample case","H","I","2026-02-30")'));
assert.equal(run('hrAlertMatches_({category:"pending",days:-1},"overdue")'),true);
assert.equal(run('hrAlertMatches_({category:"verify",days:-1},"overdue")'),false);
assert.equal(run('hrAlertMatches_({category:"retirement",days:7},"next7")'),true);
assert.equal(run('hrAlertMatches_({category:"pending",priority:"H",days:null},"high")'),true);
assert.equal(run('hrTrustedApiOrigin_("https://script.google.com")'),true);
assert.equal(run('hrTrustedApiOrigin_("https://n-test-script.googleusercontent.com")'),true);
for(const bad of ["null","http://script.google.com","https://script.google.com.evil.test","https://evil.test","https://script.google.com:8443","https://script.google.com@evil.test"]){
  context.bad=bad;assert.equal(run('hrTrustedApiOrigin_(bad)'),false);
}
assert.equal(run('(()=>{const frame={};const child={parent:frame};return hrTrustedApiMessage_({origin:"https://n-test-script.googleusercontent.com",source:child},frame)})()'),true);
assert.equal(run('(()=>{const frame={};const unrelated={};unrelated.parent=unrelated;return hrTrustedApiMessage_({origin:"https://script.google.com",source:unrelated},frame)})()'),false);
assert.equal(run('hrTrustedBackupUrl_("https://drive.google.com/file/d/test/view")'),true);
assert.equal(run('hrTrustedBackupUrl_("https://drive.google.com.evil.test/")'),false);
assert.equal(run('hrAdminCsvSafe_("=1+1")'),"'=1+1");
assert.equal(run('hrAdminCsvSafe_("-3")'),"-3");
assert.equal(run('hrAdminCsvSafe_("Normal, quoted")'),'"Normal, quoted"');
const flags=plain('hrIntegrityBuild_([{"Employee Code":"A1","Employee Name":"Example A",Designation:"Sample","Strength Status":"Present",DoR:"2026-12-04"},{"Employee Code":"a1","Employee Name":"Example B",Designation:"Sample","Strength Status":"Present",DoR:"2026-02-30"}],hrProfileDate_("2026-12-05"))');
assert.equal(flags.filter(row=>row.severity==="Duplicate").length,2);
assert.ok(flags.some(row=>row.issue.includes("retirement date in past")));
assert.ok(flags.some(row=>row.issue.includes("date invalid")));
assert.equal(run('hrAdminReportSpec_("admin-work").headers.length'),7);
assert.equal(run('hrAdminReportSpec_("unknown")'),null);
// Preserve DOM IDs and validate custom module wiring/version alignment.
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,"Duplicate HTML id");
for(const id of ["hrHealthDialog","hrHealthButton","hrWorkDialog","hrWorkButton","hrServiceDialog","hrServiceButton","hrAttentionDialog","hrAttentionButton","hrAlertStrip","reportDialog","employeeDetailsDialog"]){assert.ok(ids.includes(id),"Missing "+id);}
const version=js.match(/FRONTEND_VERSION: "([^"]+)"/)[1];
assert.ok(html.includes('id="dashboardFrontendVersion">v'+version+'</strong>'));
assert.ok(html.includes('id="loginFrontendVersion">v'+version+'</strong>'));
const cachedAssets=[...html.matchAll(/app\.js\?v=([^"]+)/g)].map(m=>m[1]);
assert.equal(cachedAssets.length,2);
assert.equal(cachedAssets[0],cachedAssets[1]);
console.log("HR regression checks passed: dates, work metadata, alerts, trusted message ancestry, backup links, CSV safety, integrity flags, report definitions, HTML IDs and version alignment.");


// Every casing of HR maps to the canonical project entry, preserving query/hash.
// Unknown routes never get silently redirected to the employee dashboard.
const fallback=fs.readFileSync("404.html","utf8");
for(const source of [html,fallback]){
  const script=source.match(/<script>\s*\(function \(\) \{\s*var path = window\.location\.pathname;[\s\S]*?<\/script>/)?.[0];
  assert.ok(script,"Missing HR URL normalizer");
  const code=script.replace(/^<script>/,"").replace(/<\/script>$/,"");
  for(const pathname of ["/hr/","/Hr/","/hR/","/HR","/hr","/Hr/INDEX.HTML","/hR/index.html","/HR/index.html"]){
    let redirect=null;
    vm.runInNewContext(code,{window:{location:{pathname,search:"?test=1",hash:"#section",replace:v=>redirect=v}}});
    assert.equal(redirect,"/HR/?test=1#section",pathname);
  }
  for(const pathname of ["/HR/","/reports/","/HR/missing.js","/hr-other/","/"]){
    let redirect=null;
    vm.runInNewContext(code,{window:{location:{pathname,search:"",hash:"",replace:v=>redirect=v}}});
    assert.equal(redirect,null,pathname+" must not be redirected");
  }
}
assert.equal([...html.matchAll(/id="changePasswordButton"/g)].length,1);
assert.equal([...html.matchAll(/class="hr-mobile-shortcuts"[\s\S]*?<\/nav>/g)][0][0].match(/data-hr-shortcut=/g).length,4);
console.log("Case-insensitive HR entry routing, query/hash preservation, mobile shortcut count and password control verified.");


// Service profile contains only allow-listed service particulars and never copies raw custom data.
context.employee={"Employee Name":"Synthetic Officer","Employee Code":"00001",Designation:"Test Officer",Grp:"B","Strength Status":"Present",DoR:"2026-12-05","DoJ Govt":"1990-01-01","DoJ in Current Office":"2020-01-01","Relieving Date":"","Mob":"PRIVATE_MOBILE","Email":"PRIVATE_EMAIL","Present/Permanent Address":"PRIVATE_ADDRESS","REMARK ADMN":"PRIVATE_REMARK","Pending Work":"PRIVATE_PENDING","DoB":"PRIVATE_BIRTH"};
let profile=plain('hrServicePrintData_(employee,"2026-12-06")');
assert.equal(profile.status,"Retired");
assert.ok(profile.notes.some(note=>note.includes("Automatic retirement display")));
assert.ok(profile.rows.some(row=>row[0]==="Actual recorded relieving date"&&row[1]==="Not recorded"));
assert.ok(!JSON.stringify(profile).includes("PRIVATE_"));
assert.equal(context.employee["Strength Status"],"Present");
context.employee.DoR="2026-02-30";
profile=plain('hrServicePrintData_(employee,"2026-12-06")');
assert.equal(profile.status,"Present");
assert.ok(profile.rows.some(row=>row[1]==="Invalid date — verify"));
context.employee.DoR="2026-12-05";context.employee["Strength Status"]="Transferred";
profile=plain('hrServicePrintData_(employee,"2026-12-06")');
assert.equal(profile.status,"Transferred");
assert.equal(profile.metrics[0][1],"Not available");
console.log("Service profile privacy, retirement boundary, invalid dates and preservation of saved records verified.");


assert.equal(run('hrGlobalNormalize_("  FR 56(j) — RÉSUMÉ ")'),"fr 56 j resume");
assert.ok(run('hrGlobalScore_("Retirement","Retirement","Report")')>run('hrGlobalScore_("Retirement","Upcoming retirement review","Register")'));
assert.ok(run('hrGlobalScore_("TEST-001","Synthetic Employee","TEST-001 · Engineer")')>0);
assert.ok(run('hrGlobalScore_("engineer synthetic","Synthetic Employee","TEST-001 · Engineer")')>0);
assert.equal(run('hrGlobalScore_("unrelated","Employee","Register")'),-1);
console.log("Global command search normalization, ranking and multi-word matching passed.");


// Noticeboard preferences validate input and never authorize work subjects for viewers.
for(const name of ["hrNoticeNormalize_","hrNoticeText_"]){
  const match=js.match(new RegExp("^function "+name+"\\([^\\n]*\\) ?\\{[\\s\\S]*?^\\}","m"));
  assert.ok(match,"Missing "+name);vm.runInContext(match[0],context);
}
assert.equal(run('hrNoticeNormalize_(null,true).lines[1].source'),"subjects");
assert.equal(run('hrNoticeNormalize_({speed:1,lines:[{source:"subjects",fg:"url(evil)",text:"hello\\nworld"}]},false).lines[0].source'),"summary");
assert.equal(run('hrNoticeNormalize_({lines:[{fg:"url(evil)"}]},true).lines[0].fg'),"#173e51");
assert.equal(run('hrNoticeNormalize_({enabled:false},true).enabled'),false);
assert.equal(run('hrNoticeText_({source:"manual",text:"Meeting at 11"},[],{},true)'),"Meeting at 11");
assert.equal(run('hrNoticeText_({source:"subjects"},[{category:"pending",detail:"Confidential"}],{employee:{pendingKey:"Pending Work"}},false)'),"");
assert.equal(run('hrNoticeText_({source:"summary"},[],{employee:{pendingKey:""}},true)'),"Pending Work column is not configured");
assert.equal(run('hrNoticeText_({source:"summary"},[{category:"pending",days:-1,priority:"H"}],{employee:{pendingKey:"Pending Work"}},true)'),"Open work: 1  •  Past due: 1  •  High priority: 1  •  Due today: 0");
for(const id of ["hrNoticeboard","hrNoticeDialog","hrNoticeSettingsButton"])assert.ok(ids.includes(id),"Missing "+id);
console.log("Noticeboard defaults, viewer permissions, safe colors, manual text and live summary validated.");

assert.equal(run('hrNoticeText_({source:"manual",text:"First\\nSecond"},[],{},true)'),"First  •  Second");
assert.ok(/<div class="hr-management-nav"[\s\S]*?id="hrNoticeSettingsButton"[\s\S]*?id="administrationButton"[\s\S]*?<\/div>/.test(html));
assert.ok(!html.match(/<div class="hr-header-menu-body"[\s\S]*?<\/details>/)?.[0].includes('id="hrNoticeSettingsButton"'));
assert.ok(!html.match(/<div class="hr-header-menu-body"[\s\S]*?<\/details>/)?.[0].includes('id="administrationButton"'));
console.log("Separate sidebar management routes, no duplicate settings and multi-notice text verified.");

assert.equal(run('hrNoticeText_({source:"manual",text:"Future",start:"2026-12-08"},[],{},true,"2026-12-07")'),"");
assert.equal(run('hrNoticeText_({source:"manual",text:"Active",start:"2026-12-07",end:"2026-12-07"},[],{},true,"2026-12-07")'),"Active");
assert.equal(run('hrNoticeText_({source:"manual",text:"Expired",end:"2026-12-06"},[],{},true,"2026-12-07")'),"");
assert.equal(run('hrNoticeNormalize_({lines:[{speed:25,start:"2026-02-30"},{speed:70}]},true).lines[0].start'),"");
assert.equal(run('hrNoticeNormalize_({lines:[{speed:25},{speed:70}]},true).lines[1].speed'),70);
console.log("Notice date boundaries, independent speeds and scheduling verified.");

const fitFn=js.match(/^function hrDirectoryFitDecision_\([^\n]*\)\{[\s\S]*?^\}/m);
assert.ok(fitFn);vm.runInContext(fitFn[0],context);
assert.equal(run('hrDirectoryFitDecision_("auto",5,1280)'),true);
assert.equal(run('hrDirectoryFitDecision_("auto",15,1280)'),false);
assert.equal(run('hrDirectoryFitDecision_("wide",5,1280)'),false);
assert.equal(run('hrDirectoryFitDecision_("fit",15,1280)'),true);
assert.equal(run('hrDirectoryFitDecision_("fit",5,390)'),false);
assert.ok(ids.includes("hrDirectoryLayoutChoice"));
console.log("Directory fit and wide mode decisions validated.");
