// Browser smoke test. All remote requests are intercepted; no real HR data is read or written.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const http=require("node:http");
const path=require("node:path");
const root=process.cwd();
const mime={".html":"text/html",".js":"application/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".png":"image/png",".ico":"image/x-icon"};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/^\/$/,"/index.html"));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
  res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});fs.createReadStream(file).pipe(res);
});
const day=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
const columns=["Sl No.","Employee Name","Employee Code","Designation","Grp","DoB","DoR","Cat","DoJ Govt","DoJ in Current Office","Present/Permanent Address","Mob","Email","AGE","Strength Status","Relieving Date","Post Sensitivity","REMARK ADMN","Pending Work","Completed Work History"];
const employee={"Sl No.":"1","Employee Name":"Synthetic Employee","Employee Code":"TEST-001","Designation":"Test Officer","Grp":"B","DoB":"1966-12-05","DoR":day(0),"Cat":"UR","DoJ Govt":"1990-01-01","DoJ in Current Office":"2024-01-01","AGE":"60","Strength Status":"Present","Post Sensitivity":"Non-Sensitive","Pending Work":"Synthetic deadline [HRW1;P=H;S=I;D="+day(-1)+"]","Completed Work History":"Completed sample"};
const bootstrap={version:"1.6.8",employees:[employee],columns,customColumns:[{key:"Pending Work",label:"Pending Work"},{key:"Completed Work History",label:"Completed Work History"}],columnLabels:{},sessionTimeoutMinutes:30};
async function mock(page,port,role){
  let layout={revision:"default",nav:["hrAttentionButton","hrWorkButton","workDiaryButton","hrServiceButton","reportsButton","stickyNotesButton","fileRegisterButton","fr56Open","hrCustomButton","hrHealthButton"],pinned:5,cards:["total","present","present-sensitive","present-nonsensitive","retiring-24","group-B"],showAlerts:true,showQuickDiary:true};
  const authorizedBootstrap={...bootstrap,...(role==="admin"?{noticeboardOffice:{revision:"default",config:null}}:{}),adminReminderAvailable:role==="admin",adminReminderEnabled:false,postingModuleAvailable:role==="admin",postingModuleEnabled:false,workspaceLayout:layout,workspaceLayoutAvailable:role==="admin",customRegistersAvailable:role==="admin",sanctionedModuleAvailable:role==="admin",sanctionedModuleEnabled:false,personnelReviewAvailable:role==="admin",personnelReviewSettings:{macp:false,apar:false}};
  let reminderEnabled=false,reminders=[],reminderRevisions=[];let postingEnabled=false,postings=[],postingRevisions=[];let definitions=[],records=[],sanctioned=false,review={macp:false,apar:false},viewer=false,storage="",timeout=30;const writes=[];
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.hostname==="127.0.0.1"&&url.port===String(port))return route.continue();
    if(url.hostname!=="script.google.com"||route.request().method()!=="POST")return route.abort();
    let request;
    try{request=JSON.parse(new URLSearchParams(route.request().postData()||"").get("payload"));}catch{return route.abort();}
    if(!request||!request.requestId)return route.abort();
    let errorCode="";
    let data=({login:{token:"synthetic-session",role,username:"synthetic",displayName:"Synthetic Tester",version:"1.6.8",sessionTimeoutMinutes:30,bootstrap:authorizedBootstrap},getEmployees:authorizedBootstrap,getVersion:{version:"1.6.8",sessionTimeoutMinutes:30},getStickyNotes:{notes:[]},getDiaryEntries:{entries:[]},getFileRecords:{records:[]},getFilterViews:{views:[]},getHRModulePermissions:{viewerFileRegister:false},getSecuritySettings:{sessionTimeoutMinutes:30},getFileRegisterSettings:{spreadsheetId:""},ping:{sessionTimeoutMinutes:30},logout:{}})[request.action]||{};
    if(role==="admin"){
      const input=request.data||{};
      if(/^(saveSecuritySettings|saveHRModulePermissions|saveFileRegisterSettings|setSanctionedModule|setPersonnelReviewModule)$/.test(request.action))writes.push(request.action);
      if(request.action==="saveHRNoticeboard"){if(input.revision!==authorizedBootstrap.noticeboardOffice.revision)errorCode="NOTICE_CONFLICT";else{authorizedBootstrap.noticeboardOffice={revision:"notice-"+String(Date.now()),config:input.config};data={saved:true,noticeboardOffice:authorizedBootstrap.noticeboardOffice};}}
      if(request.action==="getAdminReminderModule")data={enabled:reminderEnabled};
      if(request.action==="setAdminReminderModule"){reminderEnabled=input.enabled;authorizedBootstrap.adminReminderEnabled=reminderEnabled;data={enabled:reminderEnabled};}
      if(request.action==="getAdminReminders")data={records:reminders};
      if(request.action==="saveAdminReminder"){let saved=input.operation==="complete"?{...reminders[0],lastCompletedDue:reminders[0].due,due:"2027-02-28"}:{...input,name:"Synthetic Employee",status:"Open",lastCompletedDue:""};saved={...saved,revision:"reminder-"+(reminderRevisions.length+1),updatedAt:"2026-12-07 00:00:00",updatedBy:"synthetic"};reminderRevisions.unshift(saved);reminders=[saved];data={records:reminders};}
      if(request.action==="getAdminReminderHistory")data={records:reminderRevisions};
      if(request.action==="getPostingModule")data={enabled:postingEnabled};
      if(request.action==="setPostingModule"){postingEnabled=input.enabled;authorizedBootstrap.postingModuleEnabled=postingEnabled;data={enabled:postingEnabled};}
      if(request.action==="getPostingRecords")data={records:postings};
      if(request.action==="savePostingRecord"){if(input.reference==="Synthetic rejected order"){await new Promise(resolve=>setTimeout(resolve,500));errorCode="REVISION_CONFLICT";}else{const saved={...input,name:"Synthetic Employee",revision:"revision-"+(postingRevisions.length+1),updatedAt:"2026-12-06 16:00:00",updatedBy:"synthetic"};postingRevisions.unshift(saved);postings=[saved,...postings.filter(r=>r.id!==saved.id)];data={records:postings};}}
      if(request.action==="getPostingHistory")data={records:postingRevisions.filter(r=>r.id===input.id)};
      if(request.action==="getWorkspaceLayout")data={layout};
      if(request.action==="saveWorkspaceLayout"){layout={...input,revision:"saved-layout"};authorizedBootstrap.workspaceLayout=layout;data={saved:true,layout};}
      if(request.action==="getSanctionedModule")data={enabled:sanctioned,available:true};
      if(request.action==="setSanctionedModule"){sanctioned=input.enabled;data={enabled:sanctioned,available:true};}
      if(request.action==="getPersonnelReviewSettings")data={...review};
      if(request.action==="setPersonnelReviewModule"){review[input.kind]=input.enabled;data={...review};}
      if(request.action==="getHRModulePermissions")data={viewerFileRegister:viewer};
      if(request.action==="saveHRModulePermissions"){viewer=input.viewerFileRegister;data={saved:true,permissions:{viewerFileRegister:viewer}};}
      if(request.action==="getFileRegisterSettings")data={spreadsheetId:storage};
      if(request.action==="saveFileRegisterSettings"){storage=input.spreadsheetUrl?input.spreadsheetUrl.split("/")[5]:"";data={saved:true,settings:{spreadsheetId:storage}};}
      if(request.action==="getSecuritySettings")data={sessionTimeoutMinutes:timeout};
      if(request.action==="saveSecuritySettings"){timeout=input.sessionTimeoutMinutes;data={saved:true,sessionTimeoutMinutes:timeout};}
      if(request.action==="getCustomRegisters")data={registers:definitions};
      if(request.action==="createCustomRegister"){definitions=[{id:"synthetic-register",revision:"d1",name:input.name,description:input.description,active:false,fields:input.fields.map((f,i)=>({...f,key:"f"+(i+1)}))}];data={registers:definitions};}
      if(request.action==="setCustomRegister"){definitions[0]={...definitions[0],active:input.active,revision:"d"+Number(definitions[0].revision.slice(1)+1)};data={registers:definitions};}
      if(request.action==="getCustomRegisterRecords")data={definition:definitions[0],records};
      if(request.action==="saveCustomRegisterRecord"){const saved={id:"synthetic-record",revision:"r1",status:input.status,values:input.values,updatedAt:"2026-12-06 16:00:00",updatedBy:"synthetic"};records=[saved];data={definition:definitions[0],records};}
      if(request.action==="getCustomRegisterHistory")data={records};
    }
    const message=JSON.stringify({channel:"ADG_HR_API_V1",requestId:request.requestId,ok:!errorCode,data,code:errorCode,message:errorCode?"Synthetic unconfirmed write":""}).replace(/</g,"\\u003c");
    await route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><script>window.top.postMessage("+message+",'http://127.0.0.1:"+port+"');</script>"});
  });
  return writes;
}
async function visible(page,selector){await page.locator(selector).waitFor({state:"visible",timeout:12000});}
async function close(page,id){await page.locator("#"+id+" [data-close-dialog='"+id+"']").first().click();await page.locator("#"+id).waitFor({state:"hidden"});}
async function verifyXlsxDownload(page,selector){
  const download=page.waitForEvent("download");
  await page.locator(selector).click();
  const file=await download;
  assert.match(file.suggestedFilename(),/\.xlsx$/);
  const bytes=fs.readFileSync(await file.path());
  assert.equal(bytes.readUInt32LE(0),0x04034b50);
  assert.ok(bytes.includes(Buffer.from("xl/worksheets/sheet1.xml")));
  assert.ok(bytes.includes(Buffer.from("Report info")));
}
async function run(browser,port,role,viewport){
  const context=await browser.newContext({viewport,timezoneId:"Asia/Kolkata",acceptDownloads:true});
  const page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const writes=await mock(page,port,role);
  await page.goto("http://127.0.0.1:"+port+"/",{waitUntil:"domcontentloaded"});
  await visible(page,"#loginView");
  await page.locator("#username").fill("synthetic");
  await page.locator("#password").fill("synthetic-test-only");
  await page.locator("#loginButton").click();
  await visible(page,"#dashboardView");
  if(viewport.width<900){
    await page.locator("#hrMobileCards").getByText("Synthetic Employee",{exact:true}).waitFor({timeout:12000});
    assert.equal(await page.locator("#employeeTableWrap").isVisible(),false);
    assert.equal(await page.locator("[data-mobile-edit]").count(),role==="admin"?1:0);
    assert.equal(await page.locator(".hr-mobile-shortcuts button").count(),5);
    assert.equal(await page.locator(".hr-mobile-shortcuts").evaluate(el=>getComputedStyle(el).position),"fixed");
    await page.locator("[data-mobile-profile]").first().click();await visible(page,"#employeeDetailsDialog");await close(page,"employeeDetailsDialog");
    await page.locator("[data-mobile-view=table]").click();await visible(page,"#employeeTableWrap");
    await page.locator("[data-mobile-view=cards]").click();await visible(page,"#hrMobileDirectory");
    await page.locator("[data-mobile-view=table]").click();
    await page.locator("#hrMobileMenuButton").click();
    assert.equal(await page.locator("#dashboardSidebar").evaluate(el=>el.classList.contains("mobile-open")),true);
    await page.locator("#sidebarBackdrop").click();
  }
  await page.locator("#tableBody").getByText("Synthetic Employee",{exact:true}).waitFor({timeout:12000});
  await page.locator("#hrDirectoryTools > summary").click();
  await verifyXlsxDownload(page,"#hrDirectoryXlsx");
  await page.locator("#tableBody").getByText("Synthetic Employee",{exact:true}).click();await visible(page,"#employeeDetailsDialog");
  const sections=page.locator("#employeeDetailsContent .hr-profile-section");
  assert.ok(await sections.count()>=4);
  const identity=page.locator('#employeeDetailsContent [data-hr-profile-section="identity"]');
  assert.ok(await identity.evaluate(el=>el.clientHeight>=el.scrollHeight-2&&el.clientHeight>50),"Profile sections must not collapse to blank horizontal lines");
  await identity.locator('[data-field="Employee Name"] dd').getByText("Synthetic Employee",{exact:true}).waitFor({state:"visible"});
  for(const section of await sections.all()){
    assert.ok(await section.evaluate(el=>el.clientHeight>=el.scrollHeight-2&&el.clientHeight>25),"Every profile section must display its intrinsic content height");
  }
  await page.locator('[data-hr-profile-tab="service"]').click();
  assert.equal(await identity.isVisible(),false);
  assert.equal(await page.locator('#employeeDetailsContent [data-hr-profile-section="service"].hr-profile-section').isVisible(),true);
  await page.locator('[data-hr-profile-tab="all"]').click();
  assert.equal(await identity.isVisible(),true);
  await page.evaluate(()=>{window.print=()=>{window.__hrPrintInvoked=true;};});
  await page.locator("#hrPrintServiceProfile").click();
  assert.equal(await page.evaluate(()=>window.__hrPrintInvoked),true);
  const profile=page.locator("#hrServicePrintArea");
  assert.match(await profile.textContent(),/Employee service profile/);
  assert.match(await profile.textContent(),/Synthetic Employee/);
  assert.match(await profile.textContent(),/TEST-001/);
  assert.ok(!(await profile.textContent()).includes("Synthetic deadline"));
  assert.equal(await profile.isVisible(),false);
  await page.emulateMedia({media:"print"});
  await visible(page,"#hrServicePrintArea");
  assert.equal(await page.locator("#dashboardView").isVisible(),false);
  assert.equal(await page.locator("#employeeDetailsDialog").isVisible(),false);
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:false});
  assert.ok(pdf.subarray(0,4).toString()==="%PDF","Service profile PDF generated");
  const pageCount=(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
  assert.equal(pageCount,1,"Synthetic service profile fits a single A4 page");
  await page.emulateMedia({media:"screen"});
  await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
  assert.equal(await profile.textContent(),"");
  assert.equal(await profile.isVisible(),false);
  await close(page,"employeeDetailsDialog");
  await page.keyboard.press("Control+k");await visible(page,"#hrGlobalSearchDialog");
  const global=page.locator("#hrGlobalSearchDialog");
  await global.locator("[data-global-query]").fill("TEST-001");
  await global.locator("[data-global-results]").getByText("Synthetic Employee",{exact:true}).waitFor();
  await global.locator("[data-global-query]").press("Enter");
  await visible(page,"#employeeDetailsDialog");await close(page,"employeeDetailsDialog");
  await page.locator("#hrGlobalSearchButton").click();await visible(page,"#hrGlobalSearchDialog");
  await global.locator("[data-global-query]").fill("administration centre");
  assert.equal(await global.locator("[data-global-results]").getByText("Administration Centre",{exact:true}).count(),role==="admin"?1:0);
  await global.locator("[data-global-query]").fill("MACP monitoring");
  assert.equal(await global.locator("[data-global-results]").getByText("MACP monitoring",{exact:true}).count(),0);
  await global.locator("[data-global-category]").selectOption("registers");
  await global.locator("[data-global-query]").fill("Retirement register");
  await global.locator("[data-global-results]").getByText("Retirement register",{exact:true}).click();
  await visible(page,"#hrServiceDialog");
  assert.equal(await page.locator('[data-service-mode="retirement"]').getAttribute("aria-pressed"),"true");
  await close(page,"hrServiceDialog");
  await page.locator("#hrGlobalSearchButton").click();
  await global.locator("[data-global-query]").fill("Group & designation-wise working strength");
  await global.locator("[data-global-results]").getByText("Group & designation-wise working strength",{exact:true}).click();
  await visible(page,"#reportDialog");assert.equal(await page.locator("#reportType").inputValue(),"admin-strength");
  assert.equal(await page.locator("#reportExportButton").isDisabled(),true);
  await close(page,"reportDialog");
  await page.keyboard.press("Control+Shift+k");assert.equal(await page.locator("#globalSearch").evaluate(e=>document.activeElement===e),true);
  if(viewport.width>=900){
    const layout=page.locator("#hrDirectoryLayoutChoice");
    await layout.selectOption("fit");
    assert.equal(await page.locator("#dashboardView").getAttribute("data-directory-fit"),"true");
    assert.equal(await page.locator("#employeeTableWrap").evaluate(el=>getComputedStyle(el).maxHeight),"none");
    assert.equal(await page.locator(".directory-scroll-controls").isVisible(),false);
    await layout.selectOption("wide");assert.equal(await page.locator("#dashboardView").getAttribute("data-directory-fit"),"false");
    await layout.selectOption("auto");
  }
  await visible(page,"#hrAlertStrip");
  await page.waitForFunction(()=>document.querySelector('[data-alert-filter="overdue"] [data-alert-count]')?.textContent==="1");
  await page.locator('[data-alert-filter="overdue"]').click();
  await visible(page,"#hrAttentionDialog");
  await page.locator("#hrAttentionDialog [data-attention-results]").getByText(/Synthetic deadline/).waitFor({timeout:12000});
  await close(page,"hrAttentionDialog");
  // Exercise the actual visible mobile navigation or desktop sidebar.
  async function launch(id){
    if(viewport.width<900){
      const shortcut=page.locator('.hr-mobile-shortcuts [data-hr-shortcut="'+id+'"]');
      if(await shortcut.count()){await shortcut.click();return;}
      if(!await page.locator("#dashboardSidebar").evaluate(el=>el.classList.contains("mobile-open")))await page.locator("#sidebarToggle").click();
    }
    const target=page.locator("#"+id);
    if(await target.evaluate(el=>Boolean(el.closest("#hrSecondaryNav:not([open])"))))await page.locator("#hrSecondaryNav > summary").click();
    await target.click();
  }
  await visible(page,"#hrNoticeboard");
  assert.equal(await page.locator("#hrNoticeboard .hr-notice-row").count(),2);
  await launch("hrNoticeSettingsButton");await visible(page,"#hrNoticeDialog");
  const notice=page.locator("#hrNoticeDialog");
  assert.equal(await notice.locator("[data-source]").first().locator('option[value="subjects"]').count(),role==="admin"?1:0);
  await notice.locator("[data-source]").first().selectOption("manual");
  await notice.locator("[data-manual]").first().fill("Synthetic notice one\nSynthetic notice two");
  await notice.locator("[data-notice-preview]").getByText(/Synthetic notice one.*Synthetic notice two/).waitFor();
  await notice.locator('button[type="submit"]').click();
  await page.locator("#hrNoticeboard").getByText(/Synthetic notice one.*Synthetic notice two/).first().waitFor();
  const pause1=page.locator("[data-notice-pause=\"0\"]"),pause2=page.locator("[data-notice-pause=\"1\"]");
  assert.equal(await pause1.textContent(),"Ⅱ");assert.equal(await pause2.textContent(),"Ⅱ");
  await pause1.click();assert.equal(await pause1.getAttribute("aria-pressed"),"true");assert.equal(await pause1.textContent(),"▶");assert.equal(await pause2.textContent(),"Ⅱ");assert.equal(await pause2.getAttribute("aria-pressed"),"false");
  await pause2.click();assert.equal(await pause1.getAttribute("aria-pressed"),"true");assert.equal(await pause2.getAttribute("aria-pressed"),"true");
  await pause1.click();assert.equal(await pause1.getAttribute("aria-pressed"),"false");assert.equal(await pause2.getAttribute("aria-pressed"),"true");await pause2.click();
  await launch("hrNoticeSettingsButton");
  if(role==="admin")assert.equal(await notice.locator("button[type=submit]").textContent(),"Publish office-wide");
  await notice.locator("[data-notice-reset]").click();
  await notice.locator('button[type="submit"]').click();
  await page.locator("#hrNoticeboard").getByText(/Open work:/).first().waitFor();
  await launch("hrWorkButton");await visible(page,"#hrWorkDialog");
  await page.locator("#hrWorkDialog [data-work-results]").getByText("Synthetic deadline",{exact:true}).waitFor();
  assert.equal(await page.locator("#hrWorkDialog [data-work-add]").isVisible(),role==="admin");
  await verifyXlsxDownload(page,"[data-work-xlsx]");
  await close(page,"hrWorkDialog");
  await launch("hrServiceButton");await visible(page,"#hrServiceDialog");
  await page.locator('#hrServiceDialog [data-service-mode="strength"]').click();
  await page.locator("#hrServiceDialog [data-service-results]").getByText("Test Officer",{exact:true}).waitFor();
  await verifyXlsxDownload(page,"[data-service-xlsx]");
  await close(page,"hrServiceDialog");
  await launch("reportsButton");await visible(page,"#reportDialog");
  await page.locator("#reportType").selectOption("admin-work");
  assert.equal(await page.locator("#reportPrintButton").isDisabled(),true);
  await page.locator('#reportForm button[type="submit"]').click();
  await page.locator("#reportTableBody").getByText("Synthetic deadline",{exact:true}).waitFor();
  assert.equal(await page.locator("#reportExportButton").isEnabled(),true);
  const download=page.waitForEvent("download");await page.locator("#reportExportButton").click();
  assert.match((await download).suggestedFilename(),/admin_work/);
  await verifyXlsxDownload(page,"#hrReportXlsx");
  await page.locator("#reportType").selectOption("admin-strength");
  assert.equal(await page.locator("#reportExportButton").isDisabled(),true);
  assert.equal(await page.locator("#hrReportXlsx").isDisabled(),true);
  await close(page,"reportDialog");
  if(role==="admin"){await launch("hrHealthButton");await visible(page,"#hrHealthDialog");await close(page,"hrHealthDialog");}
  else assert.equal(await page.locator("#hrHealthButton").isVisible(),false);
  if(role==="admin"){
    await launch("hrCustomButton");await visible(page,"#hrCustomDialog");
    const d=page.locator("#hrCustomDialog");
    await d.getByText("No configurable registers have been created.",{exact:true}).waitFor();
    await d.locator("[data-custom-new]").click();
    await d.locator('[name="registerName"]').fill("Synthetic training register");
    page.once("dialog",dialog=>dialog.accept());
    await d.locator("[data-custom-create-form] button[type=submit]").click();
    await d.getByText(/Inactive · 4 fields/).waitFor();
    page.once("dialog",dialog=>dialog.accept());
    await d.locator("[data-custom-toggle]").click();
    await d.locator("[data-custom-open]").click();
    await d.getByText("No matching records.",{exact:true}).waitFor();
    await d.locator("[data-custom-add-record]").click();
    await d.locator('[name="f1"]').fill("Synthetic training");
    await d.locator("[data-custom-record-form] button[type=submit]").click();
    await d.locator("[data-custom-results]").getByText("Synthetic training",{exact:true}).waitFor();
    await verifyXlsxDownload(page,"[data-custom-xlsx]");
    await d.locator("[data-custom-revisions]").click();
    await d.getByText("Record revision history",{exact:true}).waitFor();
    await d.locator("[data-custom-back]").click();
    await d.locator("[data-custom-toggle]").waitFor();
    page.once("dialog",dialog=>dialog.accept());
    await d.locator("[data-custom-toggle]").click();
    await d.getByText(/Inactive · 4 fields/).waitFor();
    assert.equal(await d.locator("[data-custom-open]").count(),0);
    await close(page,"hrCustomDialog");
  }else assert.equal(await page.locator("#hrCustomButton").isVisible(),false);
  if(role==="admin"){
    await launch("administrationButton");await visible(page,"#administrationDialog");
    const admin=page.locator("#administrationDialog"),ready=admin.locator("[data-admin-refresh]");
    await ready.waitFor({state:"visible"});await page.waitForFunction(()=>!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("[data-admin-tab=modules]").getAttribute("aria-pressed"),"true");
    assert.equal(await admin.locator("#hrSanctionSetting input").isChecked(),false);
    await admin.locator("#hrSanctionSetting input").check();page.once("dialog",d=>d.accept());await admin.locator("#hrSanctionSetting button").click();
    await page.waitForFunction(()=>document.querySelector("[data-sanction-setting-status]").textContent==="Enabled"&&!document.querySelector("[data-admin-refresh]").disabled);
    await admin.locator("[data-review-setting=macp] input").check();page.once("dialog",d=>d.accept());await admin.locator("[data-review-setting=macp] button").click();
    await page.waitForFunction(()=>document.querySelector("[data-review-setting=macp] [role=status]").textContent==="Enabled"&&!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("[data-review-setting=apar] input").isChecked(),false);
    await admin.locator("#viewerFileRegisterEnabled").check();page.once("dialog",d=>d.accept());await admin.locator("[data-admin-save-viewer]").click();
    await page.waitForFunction(()=>!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("#viewerFileRegisterEnabled").isChecked(),true);
    await admin.locator("[data-admin-tab=security]").click();await admin.locator("#sessionTimeoutMinutes").selectOption("15");await admin.locator("#saveSecuritySettingsButton").click();
    await page.waitForFunction(()=>document.querySelector("#currentSessionTimeout").textContent==="15 minutes"&&!document.querySelector("[data-admin-refresh]").disabled);
    await admin.locator("[data-admin-tab=storage]").click();await admin.locator("#fileRegisterSpreadsheetUrl").fill("https://docs.google.com/spreadsheets/d/SYNTHETIC_FILE_ID/edit");
    page.once("dialog",d=>d.accept());await admin.locator("[data-admin-save-file]").click();await page.waitForFunction(()=>!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("#fileRegisterSpreadsheetUrl").inputValue(),"https://docs.google.com/spreadsheets/d/SYNTHETIC_FILE_ID/edit");
    assert.deepEqual(writes,["setSanctionedModule","setPersonnelReviewModule","saveHRModulePermissions","saveSecuritySettings","saveFileRegisterSettings"]);
    await admin.locator("[data-admin-tab=layout]").click();
    await admin.locator("[data-layout-pinned]").selectOption("2");
    await admin.locator("[data-layout-move=\"1\"][data-direction=\"-1\"]").click();
    await admin.locator("[data-layout-alerts]").uncheck();
    page.once("dialog",d=>d.accept());await admin.locator("[data-layout-save]").click();
    await page.waitForFunction(()=>document.querySelector("#dashboardView").dataset.officeAlerts==="false"&&!document.querySelector("[data-admin-refresh]").disabled);
    assert.deepEqual(await page.locator("#hrPrimaryNav > button").evaluateAll(els=>els.map(e=>e.id)),["hrWorkButton","hrAttentionButton"]);
    assert.equal(await page.locator("#hrSecondaryNav #reportsButton").count(),1);
    assert.equal(await page.locator("#hrAlertStrip").isVisible(),false);
    await admin.locator("[data-admin-tab=modules]").click();
    assert.equal(await admin.locator("#hrPostingSetting input").isChecked(),false);
    await admin.locator("#hrPostingSetting input").check();page.once("dialog",d=>d.accept());await admin.locator("#hrPostingSetting button").click();
    await page.waitForFunction(()=>document.querySelector("#hrPostingSetting [role=status]").textContent==="Enabled"&&!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("#hrReminderSetting input").isChecked(),false);
    await admin.locator("#hrReminderSetting input").check();page.once("dialog",d=>d.accept());await admin.locator("#hrReminderSetting button").click();
    await page.waitForFunction(()=>document.querySelector("#hrReminderSetting [role=status]").textContent==="Enabled"&&!document.querySelector("[data-admin-refresh]").disabled);
    assert.equal(await admin.locator("[data-admin-summary]").textContent(),"4 of 5 supported optional monitoring modules enabled");
    await close(page,"administrationDialog");
    await launch("stickyNotesButton");await visible(page,"#stickyNotesDialog");
    await page.locator("#hrAdminReminderButton").click();await visible(page,"#hrAdminReminderDialog");
    const reminders=page.locator("#hrAdminReminderDialog");
    await reminders.locator("[data-reminder-add]").click();
    await reminders.locator('[name="title"]').fill("Synthetic monthly reminder");
    await reminders.locator('[name="code"]').selectOption("TEST-001");
    await reminders.locator('[name="due"]').fill("2027-01-31");
    await reminders.locator('[name="repeat"]').selectOption("Monthly");
    await reminders.locator('button[type="submit"]').click();
    await reminders.getByText("Synthetic monthly reminder",{exact:true}).waitFor();
    await verifyXlsxDownload(page,"[data-reminder-export]");
    page.once("dialog",d=>d.accept());await reminders.locator("[data-reminder-complete]").click();
    await reminders.getByText(/Last completed occurrence/).waitFor();
    await reminders.locator("[data-reminder-revisions]").click();
    await reminders.locator("[data-reminder-history] h3").waitFor();
    assert.equal(await reminders.locator("[data-reminder-history] p").count(),2);
    await close(page,"hrAdminReminderDialog");
    await launch("hrServiceButton");await visible(page,"#hrServiceDialog");
    const service=page.locator("#hrServiceDialog");
    await service.locator('[data-service-mode="posting-history"]').click();
    await service.getByText("No matching posting records.",{exact:true}).waitFor();
    await service.locator("[data-posting-add]").click();
    await service.locator('[data-posting-form] [name="code"]').selectOption("TEST-001");
    await service.locator('[data-posting-form] [name="office"]').fill("Synthetic posted office");
    await service.locator('[data-posting-form] [name="reference"]').fill("Synthetic order");
    await service.locator('[data-posting-form] [name="joined"]').fill("2024-01-01");
    await service.locator('[data-posting-form] button[type=submit]').click();
    await service.locator("[data-service-results]").getByText("Synthetic posted office",{exact:true}).waitFor();
    await verifyXlsxDownload(page,"[data-service-xlsx]");
    await service.locator("[data-posting-edit]").click();
    await service.locator('[data-posting-form] [name="relieved"]').fill("2025-01-01");
    await service.locator('[data-posting-form] button[type=submit]').click();
    await service.locator("[data-service-results]").getByText("Relieved",{exact:true}).waitFor();
    await service.locator("[data-posting-revisions]").click();
    await service.locator("[data-posting-history]").getByText("Revision history",{exact:true}).waitFor();
    assert.equal(await service.locator(".hr-posting-revision").count(),2);
    await service.locator("[data-posting-edit]").click();
    await service.locator('[data-posting-form] [name="reference"]').fill("Synthetic rejected order");
    await service.locator('[data-posting-form] button[type=submit]').click();
    assert.equal(await service.locator("[data-close-dialog=hrServiceDialog]").first().isDisabled(),true);
    await page.keyboard.press("Escape");assert.equal(await service.isVisible(),true);
    await service.getByText(/Register not loaded; use Refresh/).waitFor();
    assert.equal(await service.locator("[data-service-xlsx]").isDisabled(),true);
    assert.equal(await service.locator("[data-service-export]").isDisabled(),true);
    await service.locator("[data-posting-refresh]").click();
    await service.locator("[data-service-results]").getByText("Relieved",{exact:true}).waitFor();
    await close(page,"hrServiceDialog");
  }
  await page.locator("#logoutButton").click();await visible(page,"#loginView");
  assert.equal(await page.locator("#tableBody").textContent(),"");
  assert.equal(await page.locator("#hrMobileCards").textContent(),"");
  assert.equal(await page.locator("[data-reminder-results]").textContent(),"");
  assert.equal(await page.locator("#reportTableBody").textContent(),"");
  assert.equal(await page.locator("#hrAlertStrip").isVisible(),false);
  assert.deepEqual(errors,[],"Unexpected browser JavaScript errors");
  await context.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const port=server.address().port;
  let browser;
  try{browser=await chromium.launch({headless:true});await run(browser,port,"admin",{width:1440,height:950});await run(browser,port,"viewer",{width:390,height:844});console.log("Desktop admin and mobile viewer browser checks passed with mocked Apps Script responses.");}
  finally{if(browser)await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
