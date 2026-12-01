/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Controller } from "react-hook-form";
// plane imports
import { useTranslation } from "@plane/i18n";
import type { EViewAccess } from "@plane/types";
// helpers
import { VIEW_ACCESS_SPECIFIERS } from "@/helpers/views.helper";

type Props = {
  control: any;
  disabledAccesses?: EViewAccess[];
};

export function AccessController(props: Props) {
  const { control, disabledAccesses = [] } = props;
  // i18n
  const { t } = useTranslation();

  return (
    <Controller
      control={control}
      name="access"
      render={({ field: { value, onChange } }) => {
        const selectedAccess =
          VIEW_ACCESS_SPECIFIERS.find((option) => option.key === value) ?? VIEW_ACCESS_SPECIFIERS[0];

        return (
          <select
            className="rounded-md border border-subtle bg-layer-1 px-2 py-1 text-13"
            aria-label={t(selectedAccess.i18n_label)}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
          >
            {VIEW_ACCESS_SPECIFIERS.filter((option) => !disabledAccesses.includes(option.key)).map((option) => (
              <option key={option.key} value={option.key}>
                {t(option.i18n_label)}
              </option>
            ))}
          </select>
        );
      }}
    />
  );
}
