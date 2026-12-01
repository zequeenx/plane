/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { SubWorkItemsOutline } from "@makeplane/propel/icons";
import { Select, type SelectVariant } from "@plane/blocks/select";
import { useTranslation } from "@plane/i18n";
import type { ISubState } from "@plane/types";

type Option = Pick<ISubState, "id" | "name" | "icon"> & { color?: string };
const NO_SUB_STATE = "none";

export type TSubStateDropdownBaseProps = {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  subStates: ISubState[];
  disabled?: boolean;
  tabIndex?: number;
  onClose?: () => void;
  variant?: SelectVariant;
  className?: string;
  tooltip?: boolean;
};

function optionIcon(option: Option) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1" aria-hidden="true">
      <SubWorkItemsOutline className="size-3.5" style={{ color: option.color }} />
      {option.icon && <span>{option.icon}</span>}
    </span>
  );
}

export function SubStateDropdownBase({
  value,
  onChange,
  subStates,
  disabled,
  tabIndex,
  onClose,
  className,
  variant = "pill-md",
  tooltip = true,
}: TSubStateDropdownBaseProps) {
  const { t } = useTranslation();
  const heading = t("common.sub_state");
  const empty = { id: NO_SUB_STATE, name: t("common.no_sub_state"), icon: null };
  const selected = subStates.find((state) => state.id === value) ?? empty;
  return (
    <Select<Option>
      getValues={() => [empty, ...subStates]}
      value={selected}
      onChange={(id) => onChange(id === NO_SUB_STATE ? null : id)}
      getOptionValue={(option) => option.id}
      getOptionLabel={(option) => option.name}
      getOptionIcon={optionIcon}
      disabled={disabled}
      placeholder={heading}
      searchPlaceholder={t("common.search.label")}
      onClose={onClose}
      pinSelected={false}
    >
      <Select.Trigger<Option>
        variant={variant}
        className={className}
        disabled={disabled}
        tabIndex={tabIndex}
        prependIcon={() => optionIcon(selected)}
        label={() => selected.name}
        tooltip={tooltip && { heading }}
      >
        <span className="min-w-0 truncate">{selected.name}</span>
      </Select.Trigger>
    </Select>
  );
}
