import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface UpgradePromptProps {
  feature: string;
  featureName?: string;
  description?: string;
}

export function UpgradePrompt({ feature, featureName, description }: UpgradePromptProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="container max-w-2xl py-10">
      <Card className="border-primary/20">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">
            {featureName || t("upgrade.required")}
          </CardTitle>
          <CardDescription className="text-base">
            {description || t("upgrade.description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              {t("upgrade.benefits")}
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {t("upgrade.benefit1")}
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {t("upgrade.benefit2")}
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {t("upgrade.benefit3")}
              </li>
            </ul>
          </div>
          <div className="flex gap-3 pt-2">
            <Button 
              onClick={() => navigate("/settings?tab=subscription")}
              className="flex-1"
            >
              <Crown className="w-4 h-4 mr-2" />
              {t("upgrade.button")}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => navigate("/dashboard")}
              className="flex-1"
            >
              {t("common.back")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
