import { DashboardLayout } from "@/components/DashboardLayout";
import PageHeader from "@/components/PageHeader";
import { ApproversManagement } from "@/components/ApproversManagement";
import { useTranslation } from "react-i18next";

export default function ExpenseApprovers() {
  const { t } = useTranslation();

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <PageHeader
          title={t('accounting.expenses.approvers.title')}
        />
        <ApproversManagement />
      </div>
    </DashboardLayout>
  );
}
