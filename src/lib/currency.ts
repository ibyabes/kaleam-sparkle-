export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  nameAr: string;
}

export const currencyByCountry: Record<string, CurrencyInfo> = {
  // دول الخليج العربي
  "Saudi Arabia": { code: "SAR", symbol: "ر.س", name: "Saudi Riyal", nameAr: "ريال سعودي" },
  "المملكة العربية السعودية": { code: "SAR", symbol: "ر.س", name: "Saudi Riyal", nameAr: "ريال سعودي" },
  "United Arab Emirates": { code: "AED", symbol: "د.إ", name: "UAE Dirham", nameAr: "درهم إماراتي" },
  "الإمارات العربية المتحدة": { code: "AED", symbol: "د.إ", name: "UAE Dirham", nameAr: "درهم إماراتي" },
  "Kuwait": { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar", nameAr: "دينار كويتي" },
  "الكويت": { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar", nameAr: "دينار كويتي" },
  "Qatar": { code: "QAR", symbol: "ر.ق", name: "Qatari Riyal", nameAr: "ريال قطري" },
  "قطر": { code: "QAR", symbol: "ر.ق", name: "Qatari Riyal", nameAr: "ريال قطري" },
  "Bahrain": { code: "BHD", symbol: "د.ب", name: "Bahraini Dinar", nameAr: "دينار بحريني" },
  "البحرين": { code: "BHD", symbol: "د.ب", name: "Bahraini Dinar", nameAr: "دينار بحريني" },
  "Oman": { code: "OMR", symbol: "ر.ع", name: "Omani Rial", nameAr: "ريال عماني" },
  "عمان": { code: "OMR", symbol: "ر.ع", name: "Omani Rial", nameAr: "ريال عماني" },
  
  // دول عربية أخرى
  "Egypt": { code: "EGP", symbol: "ج.م", name: "Egyptian Pound", nameAr: "جنيه مصري" },
  "مصر": { code: "EGP", symbol: "ج.م", name: "Egyptian Pound", nameAr: "جنيه مصري" },
  "Jordan": { code: "JOD", symbol: "د.أ", name: "Jordanian Dinar", nameAr: "دينار أردني" },
  "الأردن": { code: "JOD", symbol: "د.أ", name: "Jordanian Dinar", nameAr: "دينار أردني" },
  "Lebanon": { code: "LBP", symbol: "ل.ل", name: "Lebanese Pound", nameAr: "ليرة لبنانية" },
  "لبنان": { code: "LBP", symbol: "ل.ل", name: "Lebanese Pound", nameAr: "ليرة لبنانية" },
  "Morocco": { code: "MAD", symbol: "د.م", name: "Moroccan Dirham", nameAr: "درهم مغربي" },
  "المغرب": { code: "MAD", symbol: "د.م", name: "Moroccan Dirham", nameAr: "درهم مغربي" },
  "Tunisia": { code: "TND", symbol: "د.ت", name: "Tunisian Dinar", nameAr: "دينار تونسي" },
  "تونس": { code: "TND", symbol: "د.ت", name: "Tunisian Dinar", nameAr: "دينار تونسي" },
  "Algeria": { code: "DZD", symbol: "د.ج", name: "Algerian Dinar", nameAr: "دينار جزائري" },
  "الجزائر": { code: "DZD", symbol: "د.ج", name: "Algerian Dinar", nameAr: "دينار جزائري" },
  "Iraq": { code: "IQD", symbol: "د.ع", name: "Iraqi Dinar", nameAr: "دينار عراقي" },
  "العراق": { code: "IQD", symbol: "د.ع", name: "Iraqi Dinar", nameAr: "دينار عراقي" },
  "Syria": { code: "SYP", symbol: "ل.س", name: "Syrian Pound", nameAr: "ليرة سورية" },
  "سوريا": { code: "SYP", symbol: "ل.س", name: "Syrian Pound", nameAr: "ليرة سورية" },
  
  // عملات عالمية رئيسية
  "United States": { code: "USD", symbol: "$", name: "US Dollar", nameAr: "دولار أمريكي" },
  "الولايات المتحدة": { code: "USD", symbol: "$", name: "US Dollar", nameAr: "دولار أمريكي" },
  "United Kingdom": { code: "GBP", symbol: "£", name: "British Pound", nameAr: "جنيه إسترليني" },
  "المملكة المتحدة": { code: "GBP", symbol: "£", name: "British Pound", nameAr: "جنيه إسترليني" },
  "Canada": { code: "CAD", symbol: "C$", name: "Canadian Dollar", nameAr: "دولار كندي" },
  "كندا": { code: "CAD", symbol: "C$", name: "Canadian Dollar", nameAr: "دولار كندي" },
  "Australia": { code: "AUD", symbol: "A$", name: "Australian Dollar", nameAr: "دولار أسترالي" },
  "أستراليا": { code: "AUD", symbol: "A$", name: "Australian Dollar", nameAr: "دولار أسترالي" },
};

// العملة الافتراضية
export const defaultCurrency: CurrencyInfo = {
  code: "SAR",
  symbol: "ر.س",
  name: "Saudi Riyal",
  nameAr: "ريال سعودي"
};

export function getCurrencyByCountry(country: string | null): CurrencyInfo {
  if (!country) return defaultCurrency;
  return currencyByCountry[country] || defaultCurrency;
}

// Helper to safely convert any value to number
export const safeNumber = (value: any): number => {
  if (typeof value === "number" && !isNaN(value)) {
    return value;
  }
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const num = Number(value);
  return isNaN(num) ? 0 : num;
};

export function formatCurrency(amount: number | string | null | undefined, currencyInfo: CurrencyInfo, locale: string = "ar"): string {
  const value = Number(amount ?? 0);
  if (isNaN(value)) return "0.00 " + currencyInfo.symbol;
  return `${value.toFixed(2)} ${currencyInfo.symbol}`;
}

export function formatPrice(amount: number | string | null | undefined, currencyInfo: CurrencyInfo): string {
  if (amount === null || amount === undefined || amount === "") return "-";
  const value = Number(amount ?? 0);
  if (isNaN(value) || value === 0) return "-";
  return formatCurrency(value, currencyInfo);
}
