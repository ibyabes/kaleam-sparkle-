import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { CheckCircle2, XCircle, Clock, User } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

interface ApprovalRecord {
  id: string;
  approval_level: number;
  approver_user_id: string;
  status: string;
  comments: string | null;
  approved_at: string | null;
  approver_name?: string;
}

interface ApprovalWorkflowProps {
  expenseId: string;
  canApprove: boolean;
}

export const ApprovalWorkflow = ({ expenseId, canApprove }: ApprovalWorkflowProps) => {
  const { t } = useTranslation();
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [comments, setComments] = useState('');
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRecord | null>(null);

  useEffect(() => {
    loadApprovals();
  }, [expenseId]);

  const loadApprovals = async () => {
    const { data, error } = await supabase
      .from('expense_approvals')
      .select(`
        *,
        profiles:approver_user_id (full_name)
      `)
      .eq('expense_id', expenseId)
      .order('approval_level');

    if (error) {
      console.error('Error loading approvals:', error);
      return;
    }

    const approvalsWithNames = data.map(approval => ({
      ...approval,
      approver_name: (approval.profiles as any)?.full_name || t('common.unknown'),
    }));

    setApprovals(approvalsWithNames);
  };

  const handleAction = async () => {
    if (!selectedApproval) return;
    
    setLoading(true);
    const { error } = await supabase
      .from('expense_approvals')
      .update({
        status: actionType === 'approve' ? 'approved' : 'rejected',
        comments,
        approved_at: new Date().toISOString(),
      })
      .eq('id', selectedApproval.id);

    setLoading(false);

    if (error) {
      toast.error(t('common.error'), {
        description: error.message,
      });
      return;
    }

    toast.success(
      actionType === 'approve' 
        ? t('accounting.expenses.approval.approved') 
        : t('accounting.expenses.approval.rejected')
    );
    
    setShowDialog(false);
    setComments('');
    setSelectedApproval(null);
    loadApprovals();
  };

  const openDialog = (approval: ApprovalRecord, type: 'approve' | 'reject') => {
    setSelectedApproval(approval);
    setActionType(type);
    setShowDialog(true);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      approved: 'default',
      rejected: 'destructive',
      pending: 'secondary',
    } as const;

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {t(`accounting.expenses.approval.status.${status}`, status)}
      </Badge>
    );
  };

  const canUserApprove = (approval: ApprovalRecord) => {
    return canApprove && approval.status === 'pending';
  };

  if (approvals.length === 0) {
    return null;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('accounting.expenses.approval.workflow')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {approvals.map((approval) => (
              <div
                key={approval.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(approval.status)}
                  <div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{approval.approver_name}</span>
                      {getStatusBadge(approval.status)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t('accounting.expenses.approval.level')} {approval.approval_level}
                    </div>
                    {approval.comments && (
                      <div className="text-sm text-muted-foreground mt-1">
                        {approval.comments}
                      </div>
                    )}
                  </div>
                </div>
                {canUserApprove(approval) && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => openDialog(approval, 'approve')}
                    >
                      {t('accounting.expenses.approval.approve')}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => openDialog(approval, 'reject')}
                    >
                      {t('accounting.expenses.approval.reject')}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve'
                ? t('accounting.expenses.approval.confirmApprove')
                : t('accounting.expenses.approval.confirmReject')}
            </DialogTitle>
            <DialogDescription>
              {t('accounting.expenses.approval.addComments')}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder={t('accounting.expenses.approval.commentsPlaceholder')}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleAction}
              disabled={loading}
              variant={actionType === 'approve' ? 'default' : 'destructive'}
            >
              {loading ? t('common.loading') : t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
