import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useOrganizationStore } from "@/stores/useOrganizationStore";
import { getCurrencyByCountry, defaultCurrency, type CurrencyInfo } from "@/lib/currency";

export function useCurrency() {
  const { organization } = useOrganizationStore();
  const { i18n } = useTranslation();
  const locale = i18n.language;

  const currency = useMemo(() => {
    // First, try to get currency from organization settings
    if (organization?.currency) {
      // Map currency code to CurrencyInfo
      const currencyCode = organization.currency.toUpperCase();
      const allCurrencies: Record<string, CurrencyInfo> = {
        SAR: { code: "SAR", symbol: "ر.س", name: "Saudi Riyal", nameAr: "ريال سعودي" },
        AED: { code: "AED", symbol: "د.إ", name: "UAE Dirham", nameAr: "درهم إماراتي" },
        KWD: { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar", nameAr: "دينار كويتي" },
        QAR: { code: "QAR", symbol: "ر.ق", name: "Qatari Riyal", nameAr: "ريال قطري" },
        BHD: { code: "BHD", symbol: "د.ب", name: "Bahraini Dinar", nameAr: "دينار بحريني" },
        OMR: { code: "OMR", symbol: "ر.ع", name: "Omani Rial", nameAr: "ريال عماني" },
        EGP: { code: "EGP", symbol: "ج.م", name: "Egyptian Pound", nameAr: "جنيه مصري" },
        JOD: { code: "JOD", symbol: "د.أ", name: "Jordanian Dinar", nameAr: "دينار أردني" },
        LBP: { code: "LBP", symbol: "ل.ل", name: "Lebanese Pound", nameAr: "ليرة لبنانية" },
        MAD: { code: "MAD", symbol: "د.م", name: "Moroccan Dirham", nameAr: "درهم مغربي" },
        TND: { code: "TND", symbol: "د.ت", name: "Tunisian Dinar", nameAr: "دينار تونسي" },
        DZD: { code: "DZD", symbol: "د.ج", name: "Algerian Dinar", nameAr: "دينار جزائري" },
        IQD: { code: "IQD", symbol: "د.ع", name: "Iraqi Dinar", nameAr: "دينار عراقي" },
        SYP: { code: "SYP", symbol: "ل.س", name: "Syrian Pound", nameAr: "ليرة سورية" },
        USD: { code: "USD", symbol: "$", name: "US Dollar", nameAr: "دولار أمريكي" },
        GBP: { code: "GBP", symbol: "£", name: "British Pound", nameAr: "جنيه إسترليني" },
        CAD: { code: "CAD", symbol: "C$", name: "Canadian Dollar", nameAr: "دولار كندي" },
        AUD: { code: "AUD", symbol: "A$", name: "Australian Dollar", nameAr: "دولار أسترالي" },
      };

      if (allCurrencies[currencyCode]) {
        return allCurrencies[currencyCode];
      }
    }

    // Fallback to country-based currency
    if (organization?.country) {
      return getCurrencyByCountry(organization.country);
    }

    // Default currency
    return defaultCurrency;
  }, [organization?.currency, organization?.country]);

  const formatCurrency = (amount: number | string | null | undefined): string => {
    const value = Number(amount ?? 0);
    if (isNaN(value)) return `0.00 ${currency.symbol}`;
    return `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency.symbol}`;
  };

  const formatPrice = (amount: number | string | null | undefined): string => {
    if (amount === null || amount === undefined || amount === "") return "-";
    const value = Number(amount ?? 0);
    if (isNaN(value) || value === 0) return "-";
    return formatCurrency(value);
  };

  return {
    currency,
    formatCurrency,
    formatPrice,
    symbol: currency.symbol,
    code: currency.code,
  };
}
