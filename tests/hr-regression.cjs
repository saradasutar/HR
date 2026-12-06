// Synthetic regression checks. No employee data, credentials, or network requests.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const names=["toIsoDate","toIsoLocal","parseDate","hrProfileDate_","hrProfileMonths_","hrProfileDuration_","hrWorkParse_","hrWorkEncode_","hrWorkLabels_","hrAlertMatches_","hrTrustedApiOrigin_","hrTrustedApiMessage_","hrTrustedBackupUrl_","strengthStatus","hrRecordedStrength_","hrRetirementToday_","isPresentStrengthStatus","hrIntegrityBuild_","csvEscape","hrAdminCsvSafe_","hrAdminReportSpec_","hrAttentionDays_"];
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
