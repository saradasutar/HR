/* HR XLSX writer — native OOXML, no external library/network requests.
   Text is emitted as inline strings, never as formulas. ZIP uses STORE and CRC32. */
(function(root){
  "use strict";
  const encoder=new TextEncoder(), MIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
  const TYPES="http://schemas.openxmlformats.org/package/2006/content-types";
  const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  function crc32(data){let c=0xffffffff;for(const byte of data)c=crcTable[(c^byte)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  function zip(entries){
    const local=[],central=[];let offset=0,centralSize=0;
    for(const [path,source] of entries){
      const name=encoder.encode(path),data=encoder.encode(source),crc=crc32(data);
      const l=new Uint8Array(30+name.length),v=new DataView(l.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);l.set(name,30);
      const c=new Uint8Array(46+name.length),w=new DataView(c.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x0800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);c.set(name,46);
      local.push(l,data);central.push(c);offset+=l.length+data.length;centralSize+=c.length;
      if(offset+centralSize>0xffffffff)throw Error("Workbook exceeds browser ZIP limits.");
    }
    const end=new Uint8Array(22),v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
    return new Blob([...local,...central,end],{type:MIME});
  }
  function text(value){
    const s=String(value??"");
    if(s.length>32767)throw Error("An Excel cell exceeds 32,767 characters. No workbook was created.");
    return s.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,"\uFFFD");
  }
  function esc(value){return text(value).replace(/_x[0-9a-f]{4}_/gi,m=>"_x005F_"+m.slice(1)).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;").replace(/\r/g,"&#13;");}
  function colName(i){let s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
  function cell(value,ref,style,numeric){
    const s=text(value);
    if(numeric&&/^-?(?:0|[1-9]\d{0,14})$/.test(s)&&Number.isSafeInteger(Number(s)))return '<c r="'+ref+'" s="'+style+'"><v>'+s+'</v></c>';
    return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+esc(s)+'</t></is></c>';
  }
  function worksheet(headers,rows,numeric=[],wide=false){
    const n=headers.length;if(!n||n>16384||rows.length>100000||n*(rows.length+1)>2000000)throw Error("Too many cells for a browser Excel export. Narrow the filters and try again.");
    if(rows.some(row=>!Array.isArray(row)||row.length!==n))throw Error("Export columns and records do not match.");
    const nums=new Set(numeric),all=[headers,...rows];
    const widths=headers.map((h,i)=>{
      let max=String(h??"").length;
      for(const row of rows){const s=text(row[i]);for(const line of s.split(/\r?\n/))max=Math.max(max,line.length);if(max>=60)break;}
      return Math.max(10,Math.min(wide&&i===1?75:60,max+3));
    });
    const last=colName(n-1),bottom=all.length,range="A1:"+last+bottom;
    const rowXml=all.map((row,i)=>{
      const lines=Math.max(...row.map((v,c)=>text(v).split(/\r?\n/).reduce((sum,l)=>sum+Math.max(1,Math.ceil(l.length/Math.max(8,widths[c]-2))),0)));
      const height=Math.min(409,Math.max(i===0?28:21,15*lines+6));
      return '<row r="'+(i+1)+'" ht="'+height+'" customHeight="1">'+row.map((v,c)=>cell(v,colName(c)+(i+1),i===0?1:i%2?2:3,i>0&&nums.has(c))).join("")+'</row>';
    }).join("");
    return XML+'<worksheet xmlns="'+NS+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="'+range+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="21"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+rowXml+'</sheetData><autoFilter ref="'+range+'"/><printOptions horizontalCentered="1"/><pageMargins left="0.28" right="0.28" top="0.48" bottom="0.48" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="'+(n>6?"landscape":"portrait")+'" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;LInternal HR — Handle securely&amp;RPage &amp;P of &amp;N</oddFooter></headerFooter></worksheet>';
  }
  const styles=XML+'<styleSheet xmlns="'+NS+'"><fonts count="2"><font><sz val="11"/><color rgb="FF18384A"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17566A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFF6F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="hair"><color rgb="FFCBDDE1"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1" applyBorder="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyAlignment="1" applyBorder="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function makeWorkbook({headers,rows,numericColumns=[],title="HR report",basis="",generated="",filters=""}){
    if(!Array.isArray(headers)||!Array.isArray(rows))throw Error("Invalid workbook data.");
    const info=[["Report",title],["Office","O/o ADG(B), CPWD Bengaluru"],["Generated",generated],["Scope / basis",basis],["Filters",filters],["Records",String(rows.length)],["Handling","Contains internal HR information. Store and share only through authorized channels."],["Format","Selected data only. Text fields remain text; numeric count columns use numbers."]];
    return zip([
      ["[Content_Types].xml",XML+'<Types xmlns="'+TYPES+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
      ["_rels/.rels",XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml",XML+'<workbook xmlns="'+NS+'" xmlns:r="'+REL+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Records" sheetId="1" r:id="rId1"/><sheet name="Report info" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">Records!$1:$1</definedName><definedName name="_xlnm.Print_Titles" localSheetId="1">\'Report info\'!$1:$1</definedName></definedNames></workbook>'],
      ["xl/_rels/workbook.xml.rels",XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+REL+'/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="'+REL+'/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml",styles],
      ["xl/worksheets/sheet1.xml",worksheet(headers,rows,numericColumns)],
      ["xl/worksheets/sheet2.xml",worksheet(["Field","Details"],info,[],true)]
    ]);
  }
  const api=Object.freeze({makeWorkbook,MIME});
  if(typeof module==="object"&&module.exports)module.exports=api;else root.HrXlsx=api;
})(typeof globalThis!=="undefined"?globalThis:this);
