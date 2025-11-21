// List of countries with their ISO2 codes for phone input
export const countries = [
  { code: "sa", name: "Saudi Arabia", nameAr: "المملكة العربية السعودية" },
  { code: "ae", name: "United Arab Emirates", nameAr: "الإمارات العربية المتحدة" },
  { code: "eg", name: "Egypt", nameAr: "مصر" },
  { code: "kw", name: "Kuwait", nameAr: "الكويت" },
  { code: "qa", name: "Qatar", nameAr: "قطر" },
  { code: "bh", name: "Bahrain", nameAr: "البحرين" },
  { code: "om", name: "Oman", nameAr: "عُمان" },
  { code: "jo", name: "Jordan", nameAr: "الأردن" },
  { code: "lb", name: "Lebanon", nameAr: "لبنان" },
  { code: "iq", name: "Iraq", nameAr: "العراق" },
  { code: "sy", name: "Syria", nameAr: "سوريا" },
  { code: "ye", name: "Yemen", nameAr: "اليمن" },
  { code: "ps", name: "Palestine", nameAr: "فلسطين" },
  { code: "ma", name: "Morocco", nameAr: "المغرب" },
  { code: "dz", name: "Algeria", nameAr: "الجزائر" },
  { code: "tn", name: "Tunisia", nameAr: "تونس" },
  { code: "ly", name: "Libya", nameAr: "ليبيا" },
  { code: "sd", name: "Sudan", nameAr: "السودان" },
  { code: "so", name: "Somalia", nameAr: "الصومال" },
  { code: "dj", name: "Djibouti", nameAr: "جيبوتي" },
  { code: "km", name: "Comoros", nameAr: "جزر القمر" },
  { code: "mr", name: "Mauritania", nameAr: "موريتانيا" },
  { code: "us", name: "United States", nameAr: "الولايات المتحدة" },
  { code: "gb", name: "United Kingdom", nameAr: "المملكة المتحدة" },
  { code: "ca", name: "Canada", nameAr: "كندا" },
  { code: "au", name: "Australia", nameAr: "أستراليا" },
  { code: "de", name: "Germany", nameAr: "ألمانيا" },
  { code: "fr", name: "France", nameAr: "فرنسا" },
  { code: "es", name: "Spain", nameAr: "إسبانيا" },
  { code: "it", name: "Italy", nameAr: "إيطاليا" },
  { code: "nl", name: "Netherlands", nameAr: "هولندا" },
  { code: "be", name: "Belgium", nameAr: "بلجيكا" },
  { code: "ch", name: "Switzerland", nameAr: "سويسرا" },
  { code: "at", name: "Austria", nameAr: "النمسا" },
  { code: "se", name: "Sweden", nameAr: "السويد" },
  { code: "no", name: "Norway", nameAr: "النرويج" },
  { code: "dk", name: "Denmark", nameAr: "الدنمارك" },
  { code: "fi", name: "Finland", nameAr: "فنلندا" },
  { code: "pl", name: "Poland", nameAr: "بولندا" },
  { code: "cz", name: "Czech Republic", nameAr: "التشيك" },
  { code: "tr", name: "Turkey", nameAr: "تركيا" },
  { code: "pk", name: "Pakistan", nameAr: "باكستان" },
  { code: "in", name: "India", nameAr: "الهند" },
  { code: "bd", name: "Bangladesh", nameAr: "بنغلاديش" },
  { code: "id", name: "Indonesia", nameAr: "إندونيسيا" },
  { code: "my", name: "Malaysia", nameAr: "ماليزيا" },
  { code: "sg", name: "Singapore", nameAr: "سنغافورة" },
  { code: "th", name: "Thailand", nameAr: "تايلاند" },
  { code: "ph", name: "Philippines", nameAr: "الفلبين" },
  { code: "vn", name: "Vietnam", nameAr: "فيتنام" },
  { code: "jp", name: "Japan", nameAr: "اليابان" },
  { code: "kr", name: "South Korea", nameAr: "كوريا الجنوبية" },
  { code: "cn", name: "China", nameAr: "الصين" },
];

export function getCountryByCode(code: string | null) {
  if (!code) return null;
  return countries.find(c => c.code.toLowerCase() === code.toLowerCase());
}

export function getCountryByName(name: string | null) {
  if (!name) return null;
  return countries.find(c => 
    c.name.toLowerCase() === name.toLowerCase() || 
    c.nameAr === name
  );
}

export function getCountryNameByCode(code: string | null, language: string = 'en') {
  const country = getCountryByCode(code);
  if (!country) return null;
  return language === 'ar' ? country.nameAr : country.name;
}

export function getCountryCodeFromValue(value?: string | null): string | null {
  if (!value) return null;
  
  const v = value.trim();
  
  // Check if it's already a valid ISO2 code
  const iso2 = v.length === 2 ? v.toLowerCase() : null;
  if (iso2 && getCountryByCode(iso2)) {
    return iso2;
  }
  
  // Check common shortcuts
  const shortcuts: Record<string, string> = {
    'KSA': 'sa',
    'UAE': 'ae',
    'UK': 'gb',
    'USA': 'us'
  };
  
  if (shortcuts[v.toUpperCase()]) {
    return shortcuts[v.toUpperCase()];
  }
  
  // Try to find by name (English or Arabic)
  const byName = getCountryByName(v);
  return byName ? byName.code : null;
}
