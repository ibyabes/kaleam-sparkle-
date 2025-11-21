import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCurrency } from "@/hooks/useCurrency";

interface Approver {
  id: string;
  approval_level: number;
  min_amount: number;
  max_amount: number | null;
  approver_user_id: string;
  approver_name?: string;
  is_active: boolean;
}

interface Profile {
  id: string;
  full_name: string;
}

export const ApproversManagement = () => {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();
  const [approvers, setApprovers] = useState<Approver[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Form state
  const [approvalLevel, setApprovalLevel] = useState("1");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  useEffect(() => {
    loadApprovers();
    loadProfiles();
  }, []);

  const loadApprovers = async () => {
    const { data, error } = await supabase
      .from('expense_approvers')
      .select(`
        *,
        profiles:approver_user_id (full_name)
      `)
      .order('approval_level');

    if (error) {
      console.error('Error loading approvers:', error);
      return;
    }

    const approversWithNames = data.map(approver => ({
      ...approver,
      approver_name: (approver.profiles as any)?.full_name || t('common.unknown'),
    }));

    setApprovers(approversWithNames);
  };

  const loadProfiles = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single();

    if (!profile) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('organization_id', profile.organization_id)
      .order('full_name');

    if (error) {
      console.error('Error loading profiles:', error);
      return;
    }

    setProfiles(data || []);
  };

  const handleAdd = async () => {
    if (!selectedUserId || !minAmount) {
      toast.error(t('common.error'), {
        description: t('accounting.expenses.approvers.fillRequired'),
      });
      return;
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single();

    if (!profile) {
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from('expense_approvers')
      .insert({
        organization_id: profile.organization_id,
        approval_level: parseInt(approvalLevel),
        min_amount: parseFloat(minAmount),
        max_amount: maxAmount ? parseFloat(maxAmount) : null,
        approver_user_id: selectedUserId,
      });

    setLoading(false);

    if (error) {
      toast.error(t('common.error'), {
        description: error.message,
      });
      return;
    }

    toast.success(t('accounting.expenses.approvers.added'));
    resetForm();
    loadApprovers();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('expense_approvers')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error(t('common.error'), {
        description: error.message,
      });
      return;
    }

    toast.success(t('accounting.expenses.approvers.deleted'));
    loadApprovers();
  };

  const resetForm = () => {
    setApprovalLevel("1");
    setMinAmount("");
    setMaxAmount("");
    setSelectedUserId("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('accounting.expenses.approvers.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Add Form */}
          <div className="grid gap-4 md:grid-cols-5">
            <div>
              <Label>{t('accounting.expenses.approvers.level')}</Label>
              <Select value={approvalLevel} onValueChange={setApprovalLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="4">4</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t('accounting.expenses.approvers.minAmount')}</Label>
              <Input
                type="number"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <Label>{t('accounting.expenses.approvers.maxAmount')}</Label>
              <Input
                type="number"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder={t('common.unlimited')}
              />
            </div>
            <div>
              <Label>{t('accounting.expenses.approvers.approver')}</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('common.select')} />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={loading} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                {t('common.add')}
              </Button>
            </div>
          </div>

          {/* Approvers Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('accounting.expenses.approvers.level')}</TableHead>
                <TableHead>{t('accounting.expenses.approvers.approver')}</TableHead>
                <TableHead>{t('accounting.expenses.approvers.minAmount')}</TableHead>
                <TableHead>{t('accounting.expenses.approvers.maxAmount')}</TableHead>
                <TableHead>{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvers.map((approver) => (
                <TableRow key={approver.id}>
                  <TableCell>{approver.approval_level}</TableCell>
                  <TableCell>{approver.approver_name}</TableCell>
                  <TableCell>{formatCurrency(approver.min_amount)}</TableCell>
                  <TableCell>
                    {approver.max_amount ? formatCurrency(approver.max_amount) : t('common.unlimited')}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(approver.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
