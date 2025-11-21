import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CalendarIcon, Loader2, Info, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// Form schema that handles all transaction types
const formSchema = z.object({
  transaction_date: z.date({
    required_error: "Transaction date is required",
  }),
  transaction_type: z.enum(["opening_balance", "transfer", "adjustment"]),
  account_id: z.string().optional(),
  from_account_id: z.string().optional(),
  to_account_id: z.string().optional(),
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  balance_type: z.enum(["debit", "credit"]).optional(),
  description: z.string().min(1, "Description is required"),
  description_ar: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["draft", "approved"]),
}).refine((data) => {
  if (data.transaction_type === "opening_balance") {
    return !!data.account_id;
  }
  return !!data.from_account_id && !!data.to_account_id;
}, {
  message: "Required fields are missing",
  path: ["account_id"],
}).refine((data) => {
  if (data.transaction_type !== "opening_balance") {
    return data.from_account_id !== data.to_account_id;
  }
  return true;
}, {
  message: "From and To accounts must be different",
  path: ["to_account_id"],
});

type FormValues = z.infer<typeof formSchema>;

interface ManualTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Array<{
    id: string;
    account_name: string;
    account_name_ar: string;
    account_code: string;
  }>;
  onSubmit: (data: FormValues) => Promise<void>;
  loading?: boolean;
}

export function ManualTransactionDialog({
  open,
  onOpenChange,
  accounts,
  onSubmit,
  loading = false,
}: ManualTransactionDialogProps) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      transaction_date: new Date(),
      transaction_type: "transfer",
      from_account_id: "",
      to_account_id: "",
      amount: 0,
      description: "",
      description_ar: "",
      notes: "",
      status: "draft",
    } as any,
  });

  const transactionType = form.watch("transaction_type");
  const fromAccountId = form.watch("from_account_id");
  const toAccountId = form.watch("to_account_id");

  const isOpeningBalance = transactionType === "opening_balance";
  const isTransfer = transactionType === "transfer" || transactionType === "adjustment";

  const getAccountName = (accountId: string) => {
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return "";
    return isRTL ? account.account_name_ar : account.account_name;
  };

  const handleSubmit = async (data: FormValues) => {
    await onSubmit(data);
    form.reset();
  };

  const handleTypeChange = (type: string) => {
    if (type === "opening_balance") {
      form.reset({
        transaction_date: new Date(),
        transaction_type: "opening_balance",
        account_id: "",
        amount: 0,
        balance_type: "debit",
        description: "",
        description_ar: "",
        notes: "",
        status: "draft",
      } as any);
    } else {
      form.reset({
        transaction_date: new Date(),
        transaction_type: type as "transfer" | "adjustment",
        from_account_id: "",
        to_account_id: "",
        amount: 0,
        description: "",
        description_ar: "",
        notes: "",
        status: "draft",
      } as any);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("accounting.transactions.dialog.title")}</DialogTitle>
          <DialogDescription>
            {t("accounting.transactions.dialog.description")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Transaction Type */}
            <FormField
              control={form.control}
              name="transaction_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.transactions.transactionType")}</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => handleTypeChange(value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="opening_balance">
                        {t("accounting.transactions.dialog.openingBalance")}
                      </SelectItem>
                      <SelectItem value="transfer">
                        {t("accounting.transactions.dialog.transfer")}
                      </SelectItem>
                      <SelectItem value="adjustment">
                        {t("accounting.transactions.dialog.adjustment")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Transaction Date */}
            <FormField
              control={form.control}
              name="transaction_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>{t("accounting.transactions.transactionDate")}</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>{t("common.selectDate")}</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date > new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Opening Balance Fields */}
            {isOpeningBalance && (
              <>
                <FormField
                  control={form.control}
                  name="account_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("accounting.accounts.account")}</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={t("accounting.accounts.selectAccount")}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.account_code} -{" "}
                              {isRTL ? account.account_name_ar : account.account_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("accounting.transactions.dialog.amount")}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="balance_type"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel>{t("accounting.transactions.dialog.balanceType")}</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="flex gap-4"
                        >
                          <div className="flex items-center space-x-2 space-x-reverse">
                            <RadioGroupItem value="debit" id="debit" />
                            <Label htmlFor="debit" className="cursor-pointer">
                              <div className="flex items-center gap-2">
                                <ArrowUpCircle className="h-4 w-4 text-green-600" />
                                {t("accounting.transactions.dialog.debit")}
                              </div>
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2 space-x-reverse">
                            <RadioGroupItem value="credit" id="credit" />
                            <Label htmlFor="credit" className="cursor-pointer">
                              <div className="flex items-center gap-2">
                                <ArrowDownCircle className="h-4 w-4 text-red-600" />
                                {t("accounting.transactions.dialog.credit")}
                              </div>
                            </Label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {/* Transfer/Adjustment Fields */}
            {isTransfer && (
              <>
                <FormField
                  control={form.control}
                  name="from_account_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <div className="flex items-center gap-2">
                          <ArrowDownCircle className="h-4 w-4 text-red-600" />
                          {t("accounting.transactions.dialog.fromAccount")}
                        </div>
                      </FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={t("accounting.transactions.dialog.selectFromAccount")}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.account_code} -{" "}
                              {isRTL ? account.account_name_ar : account.account_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="to_account_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <div className="flex items-center gap-2">
                          <ArrowUpCircle className="h-4 w-4 text-green-600" />
                          {t("accounting.transactions.dialog.toAccount")}
                        </div>
                      </FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={t("accounting.transactions.dialog.selectToAccount")}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.account_code} -{" "}
                              {isRTL ? account.account_name_ar : account.account_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("accounting.transactions.dialog.amount")}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {fromAccountId && toAccountId && fromAccountId !== toAccountId && (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-1">
                        <p className="font-medium">
                          {t("accounting.transactions.dialog.preview")}
                        </p>
                        <p className="text-sm">{t("accounting.transactions.dialog.willCreate")}</p>
                        <ul className="text-sm space-y-1 mt-2">
                          <li className="flex items-center gap-2">
                            <ArrowDownCircle className="h-3 w-3 text-red-600" />
                            {t("accounting.transactions.dialog.creditFrom")}: {getAccountName(fromAccountId)}
                          </li>
                          <li className="flex items-center gap-2">
                            <ArrowUpCircle className="h-3 w-3 text-green-600" />
                            {t("accounting.transactions.dialog.debitTo")}: {getAccountName(toAccountId)}
                          </li>
                        </ul>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </>
            )}

            {/* Common Fields */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.transactions.description")}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description_ar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.transactions.descriptionAr")}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.transactions.notes")}</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("accounting.transactions.status")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="draft">
                        {t("accounting.transactions.statuses.draft")}
                      </SelectItem>
                      <SelectItem value="approved">
                        {t("accounting.transactions.statuses.approved")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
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
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
