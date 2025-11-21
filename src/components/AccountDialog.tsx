import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { accountsApi } from "@/api/accountsApi";
import { useAccounts, useCreateAccount, useUpdateAccount } from "@/hooks/useAccounts";
import { Account, AccountType } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

interface AccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: Account | null;
  onSuccess: () => void;
  organizationId: string;
}

const accountTypes = ["asset", "liability", "equity", "income", "expense"] as const;

export function AccountDialog({
  open,
  onOpenChange,
  account,
  onSuccess,
  organizationId,
}: AccountDialogProps) {
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(false);

  const formSchema = z.object({
    code: z.string().min(1, t("accounting.accounts.validation.codeRequired")),
    name: z.string().min(1, t("accounting.accounts.validation.nameRequired")),
    nameAr: z.string().nullable().optional(),
    type: z.enum(accountTypes, {
      required_error: t("accounting.accounts.validation.typeRequired"),
    }),
    parentId: z.string().nullable().optional(),
    isActive: z.boolean(),
  });

  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
      name: "",
      nameAr: null,
      type: "asset",
      parentId: null,
      isActive: true,
    },
  });

  const { data: allAccounts = [] } = useAccounts();
  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();

  useEffect(() => {
    if (account) {
      form.reset({
        code: account.code,
        name: account.name,
        nameAr: account.nameAr || null,
        type: account.type,
        parentId: account.parentId || null,
        isActive: account.isActive,
      });
    } else {
      form.reset();
    }
  }, [account, form]);


  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      if (account) {
        // Update existing account
        await updateMutation.mutateAsync({
          id: account.id,
          data: {
            code: data.code,
            name: data.name,
            nameAr: data.nameAr || null,
            type: data.type,
            parentId: data.parentId || undefined,
            isActive: data.isActive,
          },
        });
        toast.success(t("accounting.accounts.success.updated"));
      } else {
        // Create new account
        await createMutation.mutateAsync({
          code: data.code,
          name: data.name,
          nameAr: data.nameAr || null,
          type: data.type,
          parentId: data.parentId || undefined,
        });
        toast.success(t("accounting.accounts.success.created"));
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving account:", error);
      toast.error(
        error?.response?.data?.message || error?.message || (
          account
            ? t("accounting.accounts.error.update")
            : t("accounting.accounts.error.create")
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredParentAccounts = allAccounts.filter(
    (pa) =>
      pa.type === form.watch("type") &&
      (!account || pa.id !== account.id)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {account ? t("accounting.accounts.edit") : t("accounting.accounts.add")}
          </DialogTitle>
          <DialogDescription>
            {t("accounting.accounts.formDescription") || "Create or edit an account in your chart of accounts"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("accounting.accounts.accountCode")}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("accounting.accounts.accountType")}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={loading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {accountTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {t(`accounting.accounts.types.${type}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.accounts.accountName")} ({t("common.english")})</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nameAr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.accounts.accountName")} ({t("common.arabic")}) ({t("common.optional")})</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      value={field.value || ""}
                      onChange={(e) => field.onChange(e.target.value || null)}
                      disabled={loading} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.accounts.parentAccount")} ({t("common.optional")})</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value === "null" ? null : value)}
                    value={field.value || "null"}
                    disabled={loading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("common.notSpecified")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="null">{t("common.notSpecified")}</SelectItem>
                      {filteredParentAccounts.map((pa) => {
                        const isRTL = i18n.language === 'ar';
                        const displayName = isRTL && pa.nameAr ? pa.nameAr : pa.name;
                        return (
                          <SelectItem key={pa.id} value={pa.id}>
                            {pa.code} - {displayName}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel>{t("accounting.accounts.status")}</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      {field.value ? t("accounting.accounts.active") : t("accounting.accounts.inactive")}
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={loading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={loading || createMutation.isPending || updateMutation.isPending}>
                {(loading || createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {account ? t("common.save") : t("common.create")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
