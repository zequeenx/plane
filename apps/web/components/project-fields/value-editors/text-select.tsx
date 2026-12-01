/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Popover, PopoverTrigger, PopoverContent } from "@makeplane/propel/components/popover";
import { useMemo, useState } from "react";
import {
  CheckDoneOutline as Check,
  ChevronDownOutline as ChevronDown,
  AddOutline as Plus,
  DeleteOutline as Trash2,
  CloseOutline as X,
} from "@makeplane/propel/icons";
import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { Button } from "@makeplane/propel/components/button";
import { setToast } from "@plane/blocks/toast";
import { Tooltip } from "@makeplane/propel/components/tooltip";
import { EProjectIssueFieldType } from "@plane/types";
import { ConfirmDialog } from "@plane/blocks/dialog";
import { cn } from "@plane/utils";
// hooks
import { useProjectIssueFields } from "@/hooks/store/use-project-issue-fields";
// local imports
import type { TProjectFieldEditorProps } from "./types";

export const ProjectFieldTextSelectEditor = observer(function ProjectFieldTextSelectEditor(
  props: TProjectFieldEditorProps
) {
  const { disabled = false, field, onChange, projectId, value, workspaceSlug } = props;
  const { t } = useTranslation();
  const { createOption, deleteOption } = useProjectIssueFields();
  const isMultiple = field.field_type === EProjectIssueFieldType.MULTI_SELECT;
  // states
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [deleteOptionId, setDeleteOptionId] = useState<string | null>(null);
  const selectedOptionIds = useMemo(() => {
    if (isMultiple) return Array.isArray(value) ? value : [];
    return typeof value === "string" ? [value] : [];
  }, [isMultiple, value]);

  const selectedOptions = field.options.filter((option) => selectedOptionIds.includes(option.id));
  const deleteOptionValue = field.options.find((option) => option.id === deleteOptionId)?.value;
  const filteredOptions = field.options.filter((option) => option.value.toLowerCase().includes(query.toLowerCase()));
  const canCreateOption =
    query.trim().length > 0 &&
    !field.options.some((option) => option.value.trim().toLowerCase() === query.trim().toLowerCase());

  const closeDropdown = () => {
    setIsOpen(false);
    setQuery("");
  };

  const handleSelect = (optionId: string) => {
    if (isMultiple) {
      const nextValue = selectedOptionIds.includes(optionId)
        ? selectedOptionIds.filter((currentOptionId) => currentOptionId !== optionId)
        : [...selectedOptionIds, optionId];

      onChange(field.id, nextValue);
      return;
    }

    onChange(field.id, optionId === value ? null : optionId);
    closeDropdown();
  };

  const handleCreateOption = async () => {
    const optionValue = query.trim();
    if (!optionValue) return;

    try {
      setIsUpdating(true);
      const option = await createOption(workspaceSlug, projectId, field.id, optionValue);
      setQuery("");
      if (isMultiple) {
        onChange(field.id, [...selectedOptionIds, option.id]);
      } else {
        onChange(field.id, option.id);
        closeDropdown();
      }
    } catch {
      setToast({
        type: "error",
        title: t("common.error.label"),
        message: t("project_settings.fields.toasts.option_created.error.message"),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteOptionClick = (event: React.MouseEvent<HTMLButtonElement>, optionId: string) => {
    event.stopPropagation();
    event.preventDefault();

    setDeleteOptionId(optionId);
  };

  const handleDeleteOption = async () => {
    if (!deleteOptionId) return;

    try {
      setIsUpdating(true);
      await deleteOption(workspaceSlug, projectId, field.id, deleteOptionId);
      if (selectedOptionIds.includes(deleteOptionId)) {
        const nextValue = selectedOptionIds.filter((currentOptionId) => currentOptionId !== deleteOptionId);
        onChange(field.id, isMultiple ? nextValue : null);
      }
      setDeleteOptionId(null);
    } catch {
      setToast({
        type: "error",
        title: t("common.error.label"),
        message: t("project_settings.fields.toasts.option_deleted.error.message"),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const label =
    selectedOptions.length === 0
      ? field.name
      : isMultiple
        ? selectedOptions.length === 1
          ? selectedOptions[0].value
          : `${selectedOptions.length} selected`
        : (selectedOptions[0]?.value ?? field.name);

  return (
    <>
      <ConfirmDialog
        handleClose={() => setDeleteOptionId(null)}
        handleSubmit={handleDeleteOption}
        isSubmitting={isUpdating}
        isOpen={!!deleteOptionId}
        primaryButtonText={{
          default: t("common.delete"),
          loading: t("common.deleting"),
        }}
        secondaryButtonText={t("common.cancel")}
        title={t("project_settings.fields.options.delete_modal.title")}
        content={
          <>
            {t("project_settings.fields.options.delete_modal.description_prefix")}{" "}
            <span className="font-medium text-primary">{deleteOptionValue}</span>?{" "}
            {t("project_settings.fields.options.delete_modal.description_suffix")}
          </>
        }
      />
      <Popover
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) setQuery("");
        }}
      >
        <PopoverTrigger disabled={disabled || isUpdating}>{label}</PopoverTrigger>
        <PopoverContent variant="rich" side="bottom" align="start">
          <input
            aria-label={field.name}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full border-b border-subtle p-2"
          />
          {selectedOptionIds.length > 0 && (
            <button type="button" className="p-2" onClick={() => onChange(field.id, isMultiple ? [] : null)}>
              {t("common.clear")}
            </button>
          )}
          {filteredOptions.map((option) => (
            <div key={option.id} className="flex items-center gap-1">
              <button
                type="button"
                className="grow px-2 py-1 text-left"
                aria-pressed={selectedOptionIds.includes(option.id)}
                disabled={isUpdating}
                onClick={() => handleSelect(option.id)}
              >
                {selectedOptionIds.includes(option.id) && <Check className="inline size-3" />} {option.value}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                aria-label={t("common.delete") + " " + option.value}
                onClick={(event) => handleDeleteOptionClick(event, option.id)}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {!filteredOptions.length && <p>{t("no_matching_results")}</p>}
          {canCreateOption && (
            <Button
              stretch="auto"
              type="button"
              variant="ghost"
              size="sm"
              icon={<Plus />}
              label={query.trim()}
              disabled={isUpdating}
              onClick={handleCreateOption}
            />
          )}
        </PopoverContent>
      </Popover>
    </>
  );
});
