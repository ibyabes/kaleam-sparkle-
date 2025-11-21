import { useTranslation } from "react-i18next";

export const useDirection = () => {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const dir = isRTL ? "rtl" : "ltr";

  return {
    isRTL,
    dir,
    flipForRTL: (value: string) => (isRTL ? value.replace("left", "right").replace("Left", "Right") : value),
  };
};
