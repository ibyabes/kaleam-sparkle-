import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, Building2, CreditCard, Landmark, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import accountsBg from "@/assets/accounts-bg.png";

interface Account {
  id: string;
  account_name: string;
  account_name_ar: string;
  current_balance: number;
  account_type: string;
}

interface DraggableAccountsGridProps {
  accounts: Account[];
  loading: boolean;
  onReorder: (accounts: Account[]) => void;
}

const getAccountIcon = (type: string) => {
  switch (type) {
    case "asset":
      return Wallet;
    case "liability":
      return Building2;
    case "revenue":
      return CreditCard;
    default:
      return Landmark;
  }
};

const SortableAccount = ({ account, currency, language }: any) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: account.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const Icon = getAccountIcon(account.account_type);
  const accountName = language === "ar" ? account.account_name_ar : account.account_name;

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <Card
        className={cn(
          "p-6 bg-card/30 backdrop-blur-md border-border/50 hover:shadow-lg transition-all cursor-move",
          isDragging && "opacity-50 scale-105"
        )}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div {...listeners} className="cursor-grab active:cursor-grabbing">
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
        <h4 className="font-medium mb-2 text-sm line-clamp-1">{accountName}</h4>
        <p className="text-2xl font-bold">{formatCurrency(account.current_balance, currency)}</p>
      </Card>
    </div>
  );
};

export const DraggableAccountsGrid = ({
  accounts: initialAccounts,
  loading,
  onReorder,
}: DraggableAccountsGridProps) => {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const [accounts, setAccounts] = useState(initialAccounts);

  // Update local state when initialAccounts changes
  useEffect(() => {
    setAccounts(initialAccounts);
  }, [initialAccounts]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setAccounts((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);
        onReorder(newOrder);
        return newOrder;
      });
    }
  };

  if (loading) {
    return (
      <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
        <Skeleton className="h-6 w-48 mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <Card 
        className="p-6 backdrop-blur-sm border-border/50 relative overflow-hidden"
        style={{
          backgroundImage: `url(${accountsBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="absolute inset-0 bg-background/70 backdrop-blur-sm -z-10" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">{t("dashboard.accounts.title")}</h3>
            <p className="text-sm text-muted-foreground">{t("dashboard.accounts.dragToReorder")}</p>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={accounts.map((a) => a.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {accounts.map((account) => (
                  <SortableAccount
                    key={account.id}
                    account={account}
                    currency={currency}
                    language={i18n.language}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </Card>
    </motion.div>
  );
};
