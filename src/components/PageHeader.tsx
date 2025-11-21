import { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  actions?: ReactNode;
  className?: string;
}
const PageHeader = ({
  title,
  subtitle,
  showBack = false,
  actions,
  className
}: PageHeaderProps) => {
  const navigate = useNavigate();
  
  return (
    <div className={cn("mb-4 sm:mb-6", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          {showBack && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate(-1)} 
              className="rounded-full"
            >
              <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
            </Button>
          )}
          
          {title && (
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl font-bold">{title}</h1>
              {subtitle && (
                <p className="text-sm text-muted-foreground hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
export default PageHeader;