"use strict";

// Local input vocabulary only. No default decision limits or diagnostic rules.
// Each line contains local code | Vietnamese label | units | additional aliases.
// Q = qualitative result, 1 = dimensionless. Keep the V3 CBC table separate.
const Lab = (() => {
  const groups = {
    "cbc": "Công thức máu",
    "hem": "Huyết học mở rộng",
    "sugar": "Đường huyết",
    "liver": "Gan mật",
    "kidney": "Thận và chuyển hóa",
    "lipid": "Mỡ máu",
    "ions": "Điện giải và khoáng chất",
    "urine": "Nước tiểu",
    "thyroid": "Tuyến giáp",
    "coag": "Đông máu",
    "immune": "Viêm và miễn dịch",
    "infection": "Sàng lọc nhiễm trùng",
    "tumor": "Dấu ấn ung thư",
    "vit": "Sắt và vitamin",
    "hormone": "Nội tiết",
    "heart": "Tim mạch",
    "digest": "Tiêu hóa",
    "bloodgas": "Khí máu"
  };
  const rows = `@hem
RDW-SD|Độ rộng phân bố hồng cầu SD|fL|RDWSD
P-LCR|Tỷ lệ tiểu cầu lớn|%|PLCR
P-LCC|Số lượng tiểu cầu lớn|G/L 10^9/L|PLCC
IG_PCT|Tỷ lệ bạch cầu hạt non|%|IG%,Immature granulocytes %
IG_ABS|Số lượng bạch cầu hạt non|G/L 10^9/L|IG#
NRBC_PCT|Tỷ lệ hồng cầu có nhân|% /100WBC|NRBC%
NRBC_ABS|Số lượng hồng cầu có nhân|G/L 10^9/L|NRBC#
RET_PCT|Tỷ lệ hồng cầu lưới|%|RET%,%RET,Reticulocyte %
RET_ABS|Số lượng hồng cầu lưới|G/L 10^9/L|RET#,Reticulocyte count
RET-HE|Hemoglobin hồng cầu lưới|pg|Ret-He
IRF|Tỷ lệ hồng cầu lưới non|%
IPF|Tỷ lệ tiểu cầu non|%
ESR1|Tốc độ lắng máu giờ đầu|mm/h mm|ESR,VS 1h,Máu lắng 1h
ESR2|Tốc độ lắng máu giờ thứ hai|mm|VS 2h,Máu lắng 2h
@sugar
GLU|Glucose máu|mmol/L mg/dL g/L|Glucose,Glucose huyết tương,Đường huyết,Glycemia
HBA1C|Hemoglobin glycat hóa|% mmol/mol|Hb A1c,A1C
INS|Insulin|µIU/mL mIU/L pmol/L µU/mL
C-PEP|C-peptide|ng/mL nmol/L pmol/L|C peptide
FRUC|Fructosamine|µmol/L
GA|Albumin glycat hóa|%|Glycated albumin
@liver
AST|Aspartate aminotransferase|U/L IU/L|GOT,SGOT,AST (GOT),GOT (AST),AST/SGOT
ALT|Alanine aminotransferase|U/L IU/L|GPT,SGPT,ALT (GPT),GPT (ALT),ALT/SGPT
GGT|Gamma glutamyl transferase|U/L IU/L|Gamma GT,γ-GT,Gamma-GT
ALP|Phosphatase kiềm|U/L IU/L|Alkaline phosphatase
TBIL|Bilirubin toàn phần|µmol/L mg/dL|Bilirubin total,Total bilirubin,BIL-T,T-BIL
DBIL|Bilirubin trực tiếp|µmol/L mg/dL|Direct bilirubin,BIL-D,D-BIL
IBIL|Bilirubin gián tiếp|µmol/L mg/dL|Indirect bilirubin,BIL-I,I-BIL
ALB|Albumin|g/L g/dL|Albumin máu
TP|Protein toàn phần|g/L g/dL|Total protein,Protid toàn phần
GLOB|Globulin|g/L g/dL
A/G|Tỷ số albumin globulin|1|A/G ratio
CHE|Cholinesterase|U/L kU/L
NH3|Amoniac|µmol/L µg/dL|Ammonia
TBA|Acid mật toàn phần|µmol/L|Total bile acids
@kidney
URE|Urê máu|mmol/L mg/dL g/L|Urea,Ure máu,Urê
BUN|Nitơ urê máu|mg/dL mmol/L|Blood urea nitrogen
CREA|Creatinin máu|µmol/L mg/dL mg/L|Creatinine,Creatinin,CRE,Creatinine huyết thanh
EGFR|Mức lọc cầu thận ước tính|mL/min/1.73m²|Độ lọc cầu thận ước tính
CYSC|Cystatin C|mg/L
UA|Acid uric|µmol/L mg/dL mg/L|Uric acid,Axit uric,Acid uric máu
OSM|Áp lực thẩm thấu máu|mOsm/kg|Serum osmolality
@lipid
CHOL|Cholesterol toàn phần|mmol/L mg/dL g/L|Cholesterol,Total cholesterol,TC,CHOL-T
TG|Triglycerid|mmol/L mg/dL g/L|Triglyceride,Triglycerides,TRIG
HDL-C|Cholesterol HDL|mmol/L mg/dL g/L|HDL,HDL cholesterol,HDLC,HDL-C (HDL cholesterol)
LDL-C|Cholesterol LDL|mmol/L mg/dL g/L|LDL,LDL cholesterol,LDLC
NON-HDL|Cholesterol không HDL|mmol/L mg/dL|Non-HDL-C,Non HDL
VLDL-C|Cholesterol VLDL|mmol/L mg/dL|VLDL
APOA1|Apolipoprotein A1|g/L mg/dL|Apo A1,Apo A-I
APOB|Apolipoprotein B|g/L mg/dL|Apo B
LP(A)|Lipoprotein (a)|mg/dL nmol/L mg/L|Lipoprotein a
@ions
NA|Natri|mmol/L mEq/L|Na+,Sodium
K|Kali|mmol/L mEq/L|K+,Potassium
CL|Clorua|mmol/L mEq/L|Cl-,Clo,Chloride
CA|Canxi toàn phần|mmol/L mg/dL|Calci,Calcium,Canxi,Calci toàn phần
ICA|Canxi ion hóa|mmol/L mg/dL|Ca++,Ca2+,Ionized calcium,Calci ion hóa
MG|Magiê|mmol/L mg/dL|Magnesium,Magie
PHOS|Phospho vô cơ|mmol/L mg/dL|Phosphorus,Phosphate,Phosphat
TCO2|CO2 toàn phần|mmol/L|Total CO2
ZN|Kẽm|µmol/L µg/dL mg/L|Zinc
CU|Đồng huyết thanh|µmol/L µg/dL|Copper
@urine
U-PH|pH nước tiểu|1|pH niệu,Urine pH
U-SG|Tỷ trọng nước tiểu|1|SG,Specific gravity,Tỷ trọng
U-GLU|Glucose nước tiểu|mmol/L mg/dL g/L Q|Glucose niệu,Đường niệu
U-PRO|Protein nước tiểu|mg/dL g/L mg/L Q|Protein niệu,PRO
U-BLD|Máu trong nước tiểu|Ery/µL Q|BLO,BLD,Blood urine
U-LEU|Bạch cầu nước tiểu|Leu/µL Q|LEU,Leukocyte esterase
U-NIT|Nitrit nước tiểu|Q|NIT,Nitrite
U-KET|Thể ceton niệu|mmol/L mg/dL Q|KET,Ketone
U-BIL|Bilirubin niệu|µmol/L mg/dL Q|BIL niệu
U-URO|Urobilinogen niệu|µmol/L mg/dL EU/dL Q|URO,Urobilinogen
U-RBC|Hồng cầu cặn lắng|/HPF /µL|Hồng cầu niệu,RBC niệu
U-WBC|Bạch cầu cặn lắng|/HPF /µL|WBC niệu
U-ALB|Albumin niệu|mg/L mg/dL|Microalbumin niệu,Microalbuminuria
U-CREA|Creatinin niệu|mmol/L mg/dL µmol/L|Creatinine niệu,Urine creatinine
UACR|Tỷ số albumin creatinin niệu|mg/g mg/mmol|ACR,Albumin/Creatinin niệu
UPCR|Tỷ số protein creatinin niệu|mg/g mg/mmol|Protein/Creatinin niệu
U-NA|Natri niệu|mmol/L
U-K|Kali niệu|mmol/L
U-CA|Canxi niệu|mmol/L mg/dL|Calci niệu
U-OSM|Áp lực thẩm thấu niệu|mOsm/kg|Urine osmolality
U-HCG|hCG nước tiểu|Q|hCG niệu
@thyroid
TSH|Hormone kích thích tuyến giáp|mIU/L µIU/mL|Thyrotropin
FT3|Triiodothyronine tự do|pmol/L pg/mL|Free T3,T3 tự do
FT4|Thyroxine tự do|pmol/L ng/dL|Free T4,T4 tự do
T3|Triiodothyronine toàn phần|nmol/L ng/dL ng/mL|Total T3
T4|Thyroxine toàn phần|nmol/L µg/dL|Total T4
TPOAB|Kháng thể kháng TPO|IU/mL U/mL|Anti-TPO,Anti TPO
TGAB|Kháng thể kháng thyroglobulin|IU/mL U/mL|Anti-Tg
TRAB|Kháng thể thụ thể TSH|IU/L|TSH receptor antibody
THYROGLOB|Thyroglobulin|ng/mL µg/L
@coag
PT|Thời gian prothrombin|s giây|Prothrombin time
PT_PCT|Hoạt tính prothrombin|%|PT%,Quick %
INR|Tỷ số bình thường hóa quốc tế|1|PT-INR
APTT|Thời gian thromboplastin từng phần hoạt hóa|s giây|aPTT
TT|Thời gian thrombin|s giây|Thrombin time
FIB|Fibrinogen|g/L mg/dL
D-DIMER|D-dimer|ng/mLFEU mg/LFEU µg/mLFEU ng/mLDDU mg/LDDU|D Dimer,DDimer
ATIII|Antithrombin III|%|AT III
PROTC|Hoạt tính protein C|%|Protein C activity
PROTS|Hoạt tính protein S|%|Protein S activity
@immune
CRP|Protein phản ứng C|mg/L mg/dL|C-reactive protein
HS-CRP|CRP độ nhạy cao|mg/L mg/dL|hsCRP,CRP-hs
PROCAL|Procalcitonin|ng/mL µg/L
IGA|Immunoglobulin A|g/L mg/dL
IGG|Immunoglobulin G|g/L mg/dL
IGM|Immunoglobulin M|g/L mg/dL
IGE|IgE toàn phần|IU/mL kU/L|Total IgE
C3|Bổ thể C3|g/L mg/dL
C4|Bổ thể C4|g/L mg/dL
RF|Yếu tố dạng thấp|IU/mL Q|Rheumatoid factor
ANTI-CCP|Kháng thể kháng CCP|U/mL IU/mL Q|Anti CCP
ANA|Kháng thể kháng nhân|Q
ASO|Antistreptolysin O|IU/mL|ASLO
@infection
HBSAG|Kháng nguyên bề mặt viêm gan B|Q IU/mL COI S/CO|HBs Ag
ANTI-HBS|Kháng thể bề mặt viêm gan B|mIU/mL IU/L Q|HBsAb,Anti HBs
HBEAG|Kháng nguyên e viêm gan B|Q COI S/CO
ANTI-HBE|Kháng thể e viêm gan B|Q COI S/CO|HBeAb
ANTI-HBC|Anti HBc toàn phần|Q COI S/CO|Anti HBc total
HBC-IGM|Anti HBc IgM|Q COI S/CO|Anti-HBc IgM
ANTI-HCV|Kháng thể viêm gan C|Q COI S/CO|HCV Ab,Anti HCV
HAV-IGM|Kháng thể HAV IgM|Q COI|Anti HAV IgM
HIV-AGAB|Sàng lọc HIV Ag/Ab|Q COI S/CO|HIV Ag/Ab,HIV combo
DENGUE-NS1|Kháng nguyên Dengue NS1|Q|NS1,Dengue NS1
DENGUE-IGM|Kháng thể Dengue IgM|Q|Dengue IgM
DENGUE-IGG|Kháng thể Dengue IgG|Q|Dengue IgG
TPHA|Kháng thể giang mai TPHA|Q
RPR|Phản ứng RPR|Q
HP-AG|Kháng nguyên H. pylori trong phân|Q|H. pylori Ag phân
@tumor
AFP|Alpha fetoprotein|ng/mL IU/mL
CEA|Kháng nguyên ung thư phôi|ng/mL µg/L
PSA|PSA toàn phần|ng/mL|Total PSA,tPSA
FPSA|PSA tự do|ng/mL|Free PSA
CA125|Kháng nguyên CA 125|U/mL|CA 125,CA-125
CA153|Kháng nguyên CA 15-3|U/mL|CA 15-3,CA15-3
CA199|Kháng nguyên CA 19-9|U/mL|CA 19-9,CA19-9
CA724|Kháng nguyên CA 72-4|U/mL|CA 72-4,CA72-4
CYFRA21-1|Cyfra 21-1|ng/mL
NSE|Enolase đặc hiệu neuron|ng/mL
SCC|Kháng nguyên ung thư biểu mô tế bào vảy|ng/mL|SCC Ag
HE4|Protein mào tinh người 4|pmol/L
@vit
FE|Sắt huyết thanh|µmol/L µg/dL|Serum iron,Sắt
FERRITIN|Ferritin huyết thanh|ng/mL µg/L
TRANSFERRIN|Transferrin huyết thanh|g/L mg/dL
TIBC|Khả năng gắn sắt toàn phần|µmol/L µg/dL
UIBC|Khả năng gắn sắt chưa bão hòa|µmol/L µg/dL
TSAT|Độ bão hòa transferrin|%
B12|Vitamin B12|pg/mL pmol/L|Cobalamin
FOLATE|Acid folic|ng/mL nmol/L|Folat
VITD|25-OH Vitamin D|ng/mL nmol/L|Vitamin D 25-OH,25(OH)D,25-OH D
@hormone
FSH|Hormone kích thích nang trứng|IU/L mIU/mL
LH|Hormone hoàng thể hóa|IU/L mIU/mL
E2|Estradiol|pg/mL pmol/L
PRL|Prolactin|ng/mL mIU/L
PROG|Progesterone|ng/mL nmol/L
TESTO|Testosterone toàn phần|nmol/L ng/mL ng/dL|Testosterone
CORT|Cortisol máu|nmol/L µg/dL|Cortisol
BHCG|Beta hCG máu|mIU/mL IU/L|Beta-hCG,β-hCG,Beta hCG
PTH|Hormone tuyến cận giáp|pg/mL pmol/L|iPTH
@heart
CK|Creatine kinase|U/L IU/L|CPK
CK-MB|CK-MB hoạt độ|U/L IU/L|CKMB
CKMB-MASS|CK-MB khối lượng|ng/mL µg/L|CK-MB mass
TNI|Troponin I|ng/mL ng/L|cTnI
TNT|Troponin T|ng/mL ng/L|cTnT
HS-TNI|Troponin I độ nhạy cao|ng/L pg/mL|hs-cTnI,hs Troponin I
HS-TNT|Troponin T độ nhạy cao|ng/L pg/mL|hs-cTnT,hs Troponin T
BNP|Peptid lợi niệu nhóm B|pg/mL ng/L
NT-PROBNP|NT proBNP|pg/mL ng/L|NTproBNP
LDH|Lactate dehydrogenase|U/L IU/L
@digest
AMY|Amylase máu|U/L IU/L|Amylase
LIP|Lipase máu|U/L IU/L|Lipase
FOBT|Máu ẩn trong phân|Q
CALPRO|Calprotectin phân|µg/g mg/kg|Fecal calprotectin
@bloodgas
BG-PH|pH khí máu|1|pH máu
PCO2|Áp suất riêng phần CO2|mmHg kPa
PO2|Áp suất riêng phần O2|mmHg kPa
SO2|Độ bão hòa oxy máu|%
HCO3|Bicarbonat|mmol/L|HCO3-,Bicarbonate
LACTATE|Lactat máu|mmol/L mg/dL|Lactat`;

  const clean = s => chuan(s).replace(/\s+/g," ");
  const label = code => code.replace("_ABS","#").replace("_PCT","%");
  const catalog = CHI_SO.map(k => ({code:k.code, ten:k.ten, group:"cbc",
    units:Object.keys(k.quydoi), aliases:k.alias}));
  let group;
  for (const line of rows.split("\n")) {
    if (line.startsWith("@")) { group = line.slice(1); continue; }
    const [code,ten,units,aliases] = line.split("|");
    catalog.push({code,ten,group,units:units.split(" "),aliases:aliases?.split(",") || []});
  }
  const names = new Map();
  for (const entry of catalog) {
    for (const name of [entry.code, label(entry.code),entry.ten,...entry.aliases]) {
      const key = clean(name);
      if (names.has(key) && names.get(key) !== entry) throw new Error("Trùng bí danh " + name);
      names.set(key,entry);
    }
  }
  const byCode = new Map(catalog.map(k => [k.code,k]));
  const token = s => s.trim().replace(/[μµ]/g,"u").replace(/×|^x(?=10)/g,"")
    .replace(/10⁹/g,"10^9").replace(/10¹²/g,"10^12").replace(/²/g,"2")
    .replace(/\s+/g,"").replace(/1,73/,"1.73").replace(/phút/g,"min").replace(/giây/,"s");
  // Prefix case matters (milli vs mega). Only normalize litre spelling.
  const unitKey = s => token(s).replace(/l(?=$|FEU$|DDU$)/g,"L");
  function unitOf(def, raw) {
    if (!raw && def.units.includes("1")) return "";
    if (!raw) return null;
    const key = unitKey(raw);
    const unit = def.units.find(u => u !== "Q" && u !== "1" && unitKey(u) === key);
    if (!unit) return null;
    return unit === "giây" ? "s" : unit;
  }

  function identify(line) {
    const text = line.trim().replace(/:|(?<![<>])=/g," ").replace(/\s+/g," ");
    const words = text.split(" ");
    for (let i = Math.min(12,words.length); i > 0; i--) {
      const def = names.get(clean(words.slice(0,i).join(" ")));
      if (def) return {def,rest:words.slice(i).join(" ")};
    }
    return {};
  }

  const qualitative = new Map([
    ["am tinh","Âm tính"],["negative","Âm tính"],["neg","Âm tính"],["-","Âm tính"],
    ["duong tinh","Dương tính"],["positive","Dương tính"],["pos","Dương tính"],
    ["khong phan ung","Không phản ứng"],["non-reactive","Không phản ứng"],["reactive","Có phản ứng"],
    ["co phan ung","Có phản ứng"],["trace","Vết"],["vet","Vết"],["khong xac dinh","Không xác định"],
    ["khong phat hien","Không phát hiện"],["phat hien","Phát hiện"]
  ]);
  const scalar = s => Number(s.replace(",","."));
  const valid = n => Number.isFinite(n) && n >= 0;
  function reference(text) {
    const s = text.trim().replace(/[–—]/g,"-").replace("≤","<=").replace("≥",">=");
    const range = s.match(/^(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)$/);
    if (range) {
      const low = scalar(range[1]), high = scalar(range[2]);
      if (valid(low) && valid(high) && low < high) return {low,high,text:low+"–"+high};
    }
    const one = s.match(/^(<=?|>=?)\s*(\d+(?:[.,]\d+)?)$/);
    if (one && valid(scalar(one[2]))) {
      return {op:one[1],limit:scalar(one[2]),text:one[1]+" "+scalar(one[2])};
    }
    throw new Error("Khoảng tham chiếu không hợp lệ.");
  }

  function profileRules(config) {
    if (!config?.rules?.trim()) return [];
    return config.rules.trim().split("\n").filter(l => l.trim()).map((line,i) => {
      const [site,sex,min,max,code,unit,range,...more] = line.split("|").map(s => s.trim());
      const entry = byCode.get(code) || names.get(clean(code));
      const dv = entry && unit && unitOf(entry,unit === "1" ? "" : unit);
      if (more.length || !range || !unit || !entry || dv == null || !/^[A-Z][A-Z0-9_-]{1,19}$/.test(site) ||
          !["M","F","*"].includes(sex) || !/^\d{1,3}$/.test(min) || !/^\d{1,3}$/.test(max) ||
          +max < +min || +max > 130) throw new Error("Kiểm tra dòng cấu hình " + (i+1) + ".");
      return {site,sex,min:+min,max:+max,code:entry.code,dv,ref:reference(range)};
    });
  }

  function parseOne(line, config, rules) {
    const {def,rest} = identify(line);
    if (!def) throw new Error("Chưa nhận diện tên xét nghiệm.");
    const {code,ten,group} = def;
    const q = qualitative.get(clean(rest)) || (/^(?:\+{1,4}|[1-4]\+|\+\/-|±)$/.test(rest) && rest);
    if (q && def.units.includes("Q")) return {code,ten,group,qual:q,gt:null,dv:"",goc:q,
      chieu:"qual",sentence:"Kết quả định tính ghi trên phiếu. Cần người có chuyên môn đối chiếu."};
    const value = rest.match(/^(\d+(?:[.,]\d+)?)(.*)$/);
    if (!value || !valid(scalar(value[1])) || value[1].replace(/[.,]/,"").length > 14) {
      throw new Error("Cần giá trị số chính xác hoặc kết quả định tính được hỗ trợ.");
    }
    if (["GLU","RBC","WBC"].includes(code) && /(?:Ery|Leu)\/|\/HPF/i.test(rest)) {
      throw new Error("Với nước tiểu, chọn mã U- trong danh mục.");
    }
    const gt = scalar(value[1]);
    let suffix = value[2].trim();
    const range = suffix.match(/\[([^\[\]]+)\]$/) ||
      suffix.match(/(?:^|\s)((?:\d+(?:[.,]\d+)?\s*[-–—]\s*|[<>≤≥]=?\s*)\d+(?:[.,]\d+)?)$/);
    if (range) suffix = suffix.slice(0,range.index).trim();
    const dv = unitOf(def,suffix);
    if (dv === null) throw new Error(code === "PCT"
      ? "PCT cần đơn vị %. Với Procalcitonin, dùng mã PROCAL."
      : "Kiểm tra đơn vị. Chấp nhận " + unitLabel(def) + ".");
    let ref = range ? reference(range[1]) : null;
    let origin = ref ? "Phiếu gốc" : "";
    if (!ref && rules.length) {
      const {site,age,sex} = config;
      if (!/^\d{1,3}$/.test(String(age)) || +age > 130 || !site) throw new Error("Cần mã cơ sở và tuổi theo năm để dùng cấu hình.");
      const matches = rules.filter(r => r.site === site && (r.sex === "*" || r.sex === sex) &&
        +age >= r.min && +age <= r.max && r.code === code && r.dv === dv);
      if (matches.length > 1) throw new Error("Có nhiều khoảng cùng khớp trong cấu hình.");
      if (matches.length) {
        ref = matches[0].ref;
        origin = `${site} · ${age} tuổi · ${{M:"nam",F:"nữ"}[sex] || "chung"}`;
      }
    }
    let chieu = "none", sentence = "Chưa có khoảng tham chiếu phù hợp.";
    if (ref && !config?.confirmed) sentence = "Cần xác nhận khoảng tham chiếu trước khi so sánh.";
    if (ref && config?.confirmed) {
      const {op,limit,low,high} = ref;
      const highFlag = op === "<" ? gt >= limit : op === "<=" ? gt > limit : gt > high;
      const lowFlag = op === ">" ? gt <= limit : op === ">=" ? gt < limit : gt < low;
      chieu = highFlag ? "high" : lowFlag ? "low" : "within";
      sentence = status[chieu] + " so với tham chiếu đã xác nhận.";
    }
    return {code,ten,group,gt,dv,goc:value[1]+(dv ? " "+dv : ""),ref,origin,chieu,sentence,
      thap:ref?.low ?? null,cao:ref?.high ?? null};
  }
  const unitLabel = k => k.units.map(u => u === "Q" ? "định tính" : u === "1" ? "không đơn vị" : u).join(" · ");
  const status = {within:"Trong khoảng",high:"Cao",low:"Thấp",qual:"Định tính",none:"Chưa so sánh"};
  function extended(text) {
    return text.split("\n").some(line => {
      const {def,rest} = identify(line);
      return def && (def.group !== "cbc" || /[\[\]<>≤≥]|\d\s*[-–—]\s*\d/.test(rest) ||
        (def.code === "PCT" && !rest.endsWith("%")));
    });
  }
  function parse(text,config = {}) {
    const items = [], errors = [], seen = new Set();
    let rules;
    try { rules = profileRules(config); }
    catch (e) { return {items,errors:[e.message]}; }
    text.split("\n").forEach((line,i) => {
      if (!line.trim()) return;
      try {
        const item = parseOne(line,config,rules);
        if (seen.has(item.code)) throw new Error("Trùng mã " + label(item.code) + ".");
        seen.add(item.code);
        items.push(item);
      } catch (e) { errors.push("Dòng " + (i+1) + " · " + e.message); }
    });
    return {items,errors};
  }
  const lineFor = item => item.code + " " + item.goc + (item.ref ? " [" + item.ref.text + "]" : "");
  function fromOCR(text) {
    const lines = text.split("\n").map(line =>
      line.trim().replace(/^\d+[.)]\s+/,"").replace(/^\d+\s+(?=[A-Za-zÀ-ỹ])/u,"")
    ).filter(Boolean);
    if (!extended(lines.join("\n"))) return null;
    const dong = lines.filter(l => identify(l).def);
    return {dong,ngo:[],omitted:lines.length-dong.length};
  }
  return {groups,catalog,byCode,clean,label,unitLabel,status,extended,parse,lineFor,fromOCR};
})();
