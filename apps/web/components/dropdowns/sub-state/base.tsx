/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { ISubState } from "@plane/types";
import { useTranslation } from "@plane/i18n";
export type TSubStateDropdownBaseProps = {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  subStates: ISubState[];
  disabled?: boolean;
  tabIndex?: number;
  onClose?: () => void;
};
export function SubStateDropdownBase({
  value,
  onChange,
  subStates,
  disabled,
  tabIndex,
  onClose,
}: TSubStateDropdownBaseProps) {
  const { t } = useTranslation();
  return (
    <select
      className="min-w-0 rounded-md bg-transparent px-1 text-body-xs-regular"
      aria-label={t("common.sub_state")}
      disabled={disabled}
      value={value ?? ""}
      tabIndex={tabIndex}
      onChange={(event) => {
        onChange(event.target.value || null);
        onClose?.();
      }}
    >
      <option value="">{t("common.no_sub_state")}</option>
      {subStates.map((item) => (
        <option key={item.id} value={item.id}>
          {item.icon} {item.name}
        </option>
      ))}
    </select>
  );
}
