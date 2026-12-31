import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { universalProvidersApi } from "@/lib/api/providers";
import { APP_DISPLAY_NAME } from "@/components/shell/AppGlyph";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { extractErrorMessage } from "@/utils/errorUtils";
import { toast } from "@/lib/toast";

export type SharedAssignmentApp = "claude" | "codex" | "gemini";

export function SharedProviderAssignmentDialog({
  app,
  onClose,
  onOpenProviders,
  onOpenConnection,
}: {
  app: SharedAssignmentApp;
  onClose: () => void;
  onOpenProviders: () => void;
  onOpenConnection: () => void;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [sourceId, setSourceId] = useState("");
  const [model, setModel] = useState("");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["shared-provider-options"],
    queryFn: () => universalProvidersApi.getOptions(),
    retry: false,
  });
  const options = [...(data ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const selection = options.find((option) => option.id === sourceId);
  const assign = useMutation({
    mutationFn: (openConnection: boolean) =>
      universalProvidersApi
        .assign(sourceId, app, model.trim())
        .then(() => openConnection),
    onSuccess: async (openConnection) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["providers", app] }),
        client.invalidateQueries({ queryKey: ["shared-provider-options"] }),
      ]);
      toast.success(t("sharedCatalog.assigned"));
      onClose();
      if (openConnection) onOpenConnection();
    },
  });
  const canSave = Boolean(selection && model.trim()) && !assign.isPending;

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !assign.isPending && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("sharedCatalog.assignTo", { name: APP_DISPLAY_NAME[app] })}
          </DialogTitle>
          <DialogDescription>{t("sharedCatalog.assignHelp")}</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <p role="status">{t("common.loading")}</p>
        ) : isError ? (
          <Button variant="neutral" onClick={() => void refetch()}>
            {t("common.retry")}
          </Button>
        ) : options.length === 0 ? (
          <Button variant="neutral" onClick={onOpenProviders}>
            {t("sharedCatalog.openProviders")}
          </Button>
        ) : (
          <div className="space-y-3">
            <Select
              value={sourceId}
              disabled={assign.isPending}
              onValueChange={(id) => {
                setSourceId(id);
                setModel(
                  options.find((option) => option.id === id)?.models[app]
                    ?.model ?? "",
                );
                assign.reset();
              }}
            >
              <SelectTrigger aria-label={t("nav.sharedProviders")}>
                <SelectValue placeholder={t("sharedCatalog.chooseProvider")} />
              </SelectTrigger>
              <SelectContent>
                {options.map(({ id, name }) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="space-y-1">
              <Label htmlFor="shared-assignment-model">
                {t("sharedCatalog.modelId")}
              </Label>
              <Input
                id="shared-assignment-model"
                value={model}
                disabled={!selection || assign.isPending}
                onChange={(event) => setModel(event.target.value)}
              />
            </div>
          </div>
        )}
        {assign.error && (
          <p role="alert" className="text-danger-text">
            {extractErrorMessage(assign.error)}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="neutral"
            onClick={onClose}
            disabled={assign.isPending}
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="neutral"
            disabled={!canSave}
            onClick={() => assign.mutate(false)}
          >
            {t("common.save")}
          </Button>
          <Button disabled={!canSave} onClick={() => assign.mutate(true)}>
            {t("sharedCatalog.saveAndOpenConnection")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
