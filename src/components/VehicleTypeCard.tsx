import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface VehicleTypeCardProps {
  icon: LucideIcon;
  label: string;
  price?: string;
  isSelected: boolean;
  onClick: () => void;
}

const VehicleTypeCard = ({
  icon: Icon,
  label,
  price,
  isSelected,
  onClick,
}: VehicleTypeCardProps) => {
  return (
    <Card
      className={cn(
        "p-4 cursor-pointer transition-all hover:shadow-md",
        isSelected
          ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2"
          : "hover:border-primary/50"
      )}
      onClick={onClick}
    >
      <div className="flex flex-col items-center text-center space-y-2">
        <div
          className={cn(
            "p-3 rounded-full transition-all",
            isSelected ? "bg-primary-foreground/20" : "bg-primary/10"
          )}
        >
          <Icon className={cn("h-6 w-6", isSelected ? "" : "text-primary")} />
        </div>
        <p className="font-semibold text-sm">{label}</p>
        {price && (
          <p className={cn(
            "text-xs font-bold",
            isSelected ? "text-primary-foreground" : "text-primary"
          )}>
            {price}
          </p>
        )}
      </div>
    </Card>
  );
};

export default VehicleTypeCard;
