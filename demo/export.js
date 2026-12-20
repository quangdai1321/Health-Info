"use strict";

// HL7 FHIR R4 Observation collection for a synthetic, reviewed visit.
// LOINC mappings require a confirmed specimen and exact reporting unit.
// Unmapped tests keep a local code. Never guess a specimen from the unit.
const LabExport = (() => {
  const plasma = {
    GLU: {"mmol/L":"14749-6","mg/dL":"2345-7"},
    CREA: {"µmol/L":"14682-9","mg/dL":"2160-0"},
    NA: {"mmol/L":"2951-2"}, K: {"mmol/L":"2823-3"}, CL: {"mmol/L":"2075-0"},
    ALT: {"U/L":"1742-6"}, AST: {"U/L":"1920-8"},
    TP: {"g/dL":"2885-2"}, ALB: {"g/dL":"1751-7"},
    TBIL: {"mg/dL":"1975-2"}, CA: {"mg/dL":"17861-6"}
  };
  function loincFor(item,specimen) {
    if (specimen === "blood" && item.code === "HBA1C" && item.dv === "%") return "4548-4";
    if (specimen === "plasma") return plasma[item.code]?.[item.dv];
  }
  function bundle(visit,specimen) {
    if (!Clinic.printable(visit)) throw new Error("Chỉ xuất bản đã duyệt mô phỏng.");
    return {resourceType:"Bundle",type:"collection",entry:visit.items.map(item => {
      const id = crypto.randomUUID();
      const mapped = loincFor(item,specimen);
      const coding = [{system:"https://health-info-demo.vercel.app/CodeSystem/lab",code:item.code}];
      if (mapped) coding.push({system:"http://loinc.org",code:mapped});
      const quantity = value => item.dv ? {value,unit:item.dv} : {value};
      const result = {
        resourceType:"Observation",id,status:"preliminary",
        category:[{coding:[{system:"http://terminology.hl7.org/CodeSystem/observation-category",code:"laboratory"}]}],
        code:{coding,text:item.ten},effectiveDateTime:visit.date,
        note:[{text:"HealthInfo DEMO · Dữ liệu mô phỏng. Không dùng cho khám chữa bệnh."}]
      };
      if (item.qual) result.valueString = item.qual;
      else result.valueQuantity = quantity(item.gt);
      if (item.ref?.op) result.referenceRange = [{text:item.ref.text + (item.dv ? " "+item.dv : "")}];
      else if (Number.isFinite(item.thap) && Number.isFinite(item.cao)) {
        result.referenceRange = [{low:quantity(item.thap),high:quantity(item.cao)}];
      }
      return {fullUrl:"urn:uuid:" + id,resource:result};
    })};
  }
  function download(visit,specimen) {
    const data = bundle(visit,specimen);
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/fhir+json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "healthinfo-demo-" + visit.date + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),30000);
    return data.entry.filter(e => e.resource.code.coding.length > 1).length;
  }
  return {bundle,loincFor,download};
})();
