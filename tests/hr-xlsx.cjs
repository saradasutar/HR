// Generate a synthetic XLSX and validate its real package with Python's standard library.
const {makeWorkbook,MIME}=require("../hr-xlsx.js");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"hr-xlsx-"));
  try{
    const headers=["Sl No.","Employee Code","Subject","Present (local)","Mobile","Remarks","Date"];
    const rows=[[1,"000123","=HYPERLINK(\"https://example.invalid\")",3,"0987654321","Ampersand & <angle> \"quote\"\nSecond line","01 Dec 2026"],[2,"+00456","@SUM(A1:A2)",-1,"0123","Odia ଓଡ଼ିଆ and Hindi हिन्दी",""]];
    const blob=makeWorkbook({headers,rows,numericColumns:[0,3],title:"Synthetic export",basis:"Test only",generated:"01 Dec 2026 IST"});
    assert.equal(blob.type,MIME);
    const file=path.join(dir,"workbook.xlsx");fs.writeFileSync(file,Buffer.from(await blob.arrayBuffer()));
    const validation=spawnSync("python3",["-c",[
      "import sys, zipfile, xml.etree.ElementTree as E",
      "ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}",
      "with zipfile.ZipFile(sys.argv[1]) as z:",
      " assert z.testzip() is None",
      " assert len(z.namelist())==7",
      " for name in z.namelist(): E.fromstring(z.read(name))",
      " w=E.fromstring(z.read('xl/worksheets/sheet1.xml'))",
      " assert w.find('s:autoFilter',ns).get('ref')=='A1:G3'",
      " assert w.find('s:sheetViews/s:sheetView/s:pane',ns).get('state')=='frozen'",
      " assert w.find('s:pageSetup',ns).get('paperSize')=='9'",
      " assert w.find('s:pageSetup',ns).get('orientation')=='landscape'",
      " cells={c.get('r'):c for c in w.findall('.//s:c',ns)}",
      " assert cells['A2'].find('s:v',ns).text=='1'",
      " assert cells['D3'].find('s:v',ns).text=='-1'",
      " assert cells['B2'].find('s:is/s:t',ns).text=='000123'",
      " assert cells['E2'].find('s:is/s:t',ns).text=='0987654321'",
      " assert cells['C2'].find('s:is/s:t',ns).text.startswith('=HYPERLINK')",
      " assert cells['C3'].find('s:is/s:t',ns).text=='@SUM(A1:A2)'",
      " assert cells['F2'].find('s:is/s:t',ns).text=='Ampersand & <angle> \"quote\"\\nSecond line'",
      " assert cells['G2'].find('s:is/s:t',ns).text=='01 Dec 2026'",
      " assert not w.findall('.//s:f',ns)",
      " assert E.fromstring(z.read('xl/workbook.xml')).find('s:sheets/s:sheet[@name=\"Report info\"]',ns) is not None",
      " print('XLSX ZIP, XML, cell types, formatting, filters and print settings verified.')"
    ].join("\n"),file],{encoding:"utf8"});
    assert.equal(validation.status,0,validation.stderr);console.log(validation.stdout);
    assert.throws(()=>makeWorkbook({headers:["A"],rows:[["x".repeat(32768)]]}),/32,767/);
    assert.throws(()=>makeWorkbook({headers:["A"],rows:[["a","b"]]}),/match/);
    console.log("Excel export safety checks passed.");
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
