import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Droplets, Sparkles, Zap, Shield, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import carWashLogo from "@/assets/car-wash-logo.png";

const Index = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-primary">
        <div className="text-center text-white">
          <Droplets className="h-12 w-12 mx-auto mb-4 animate-pulse" />
          <p>{t("common.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={carWashLogo} alt="Kaleam Wash" className="h-8 w-auto" />
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button
              variant="outline"
              onClick={() => navigate("/auth")}
              className="rounded-full"
            >
              {t("index.hero.signIn")}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-hero rounded-3xl p-8 md:p-12 text-center space-y-6">
            <div className="text-6xl">👋</div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              {t("index.hero.title")}
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              {t("index.hero.subtitle")}
            </p>
            <Button
              size="lg"
              onClick={() => navigate("/auth")}
              className="bg-primary hover:bg-primary/90 rounded-full px-8 h-12 text-base font-semibold"
            >
              {t("index.hero.getStarted")}
              <Sparkles className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Sparkles,
              title: t("index.features.smartWorkflow"),
              description: t("index.features.smartWorkflowDesc")
            },
            {
              icon: Clock,
              title: t("index.features.realTime"),
              description: t("index.features.realTimeDesc")
            },
            {
              icon: Shield,
              title: t("index.features.secure"),
              description: t("index.features.secureDesc")
            },
            {
              icon: Zap,
              title: t("index.features.fast"),
              description: t("index.features.fastDesc")
            }
          ].map((feature, index) => (
            <div
              key={index}
              className="bg-card p-6 rounded-2xl border hover:shadow-md transition-all"
            >
              <div className="p-3 rounded-xl bg-primary/10 w-fit mb-4">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20">
        <div className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground text-sm">
            © 2024 {t("index.hero.title")}. {t("index.footer")}
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
