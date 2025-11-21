import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CreditCard, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SubscriptionData {
  id: string;
  tier: string;
  is_active: boolean;
  start_date: string;
  end_date: string | null;
  created_at: string;
}

export default function SubscriptionManagement() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);

  useEffect(() => {
    loadSubscription();
  }, []);

  const loadSubscription = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();

      if (!profile?.organization_id) return;

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      setSubscription(data);
    } catch (error) {
      console.error("Error loading subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t("settings.subscription.title")}</h2>
        <p className="text-muted-foreground">{t("settings.subscription.subtitle")}</p>
      </div>

      {!subscription ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCard className="h-16 w-16 text-muted-foreground opacity-20 mb-4" />
            <p className="text-muted-foreground text-center mb-4">
              {t("settings.subscription.noSubscription")}
            </p>
            <Button>{t("settings.subscription.subscribe")}</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                {t("settings.subscription.currentPlan")}
              </CardTitle>
              <CardDescription>{t("settings.subscription.planDetails")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{t("settings.subscription.tier")}:</span>
                <Badge variant="default" className="text-lg">
                  {subscription.tier.toUpperCase()}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{t("settings.subscription.status")}:</span>
                <div className="flex items-center gap-2">
                  {subscription.is_active ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      <span className="text-green-500 font-medium">{t("settings.subscription.active")}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-destructive" />
                      <span className="text-destructive font-medium">{t("settings.subscription.inactive")}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t("settings.subscription.startDate")}:</span>
                </div>
                <p className="text-sm text-muted-foreground ml-6">
                  {new Date(subscription.start_date).toLocaleDateString()}
                </p>
              </div>

              {subscription.end_date && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{t("settings.subscription.endDate")}:</span>
                  </div>
                  <p className="text-sm text-muted-foreground ml-6">
                    {new Date(subscription.end_date).toLocaleDateString()}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings.subscription.features")}</CardTitle>
              <CardDescription>{t("settings.subscription.featuresDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">{t("settings.subscription.feature1")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">{t("settings.subscription.feature2")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">{t("settings.subscription.feature3")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">{t("settings.subscription.feature4")}</span>
                </li>
              </ul>

              <div className="mt-6 pt-6 border-t space-y-2">
                <Button className="w-full" variant="outline">
                  {t("settings.subscription.upgrade")}
                </Button>
                <Button className="w-full" variant="ghost">
                  {t("settings.subscription.manageBilling")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
