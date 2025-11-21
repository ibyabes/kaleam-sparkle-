import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface HeroCardProps {
  emoji?: string;
  title: string;
  subtitle?: string;
  buttonText: string;
  onButtonClick: () => void;
  className?: string;
  children?: ReactNode;
}

const HeroCard = ({
  emoji = "👋",
  title,
  subtitle,
  buttonText,
  onButtonClick,
  className,
  children,
}: HeroCardProps) => {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl p-8 bg-gradient-hero",
        className
      )}
    >
      <div className="relative z-10 flex flex-col items-center text-center space-y-4">
        <div className="text-5xl">{emoji}</div>
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          {title}
        </h2>
        {subtitle && (
          <p className="text-base text-muted-foreground max-w-md">
            {subtitle}
          </p>
        )}
        <Button
          size="lg"
          onClick={onButtonClick}
          className="bg-foreground text-background hover:bg-foreground/90 rounded-full px-8 h-12 font-semibold"
        >
          {buttonText}
          <ArrowRight className="h-5 w-5 rtl:rotate-180" />
        </Button>
        {children}
      </div>
    </div>
  );
};

export default HeroCard;
