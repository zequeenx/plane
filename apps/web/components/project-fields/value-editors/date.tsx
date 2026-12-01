/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// helpers
import { getDate, renderFormattedPayloadDate } from "@plane/utils";
// components
import { DateSelect } from "@plane/blocks/property-select";
// local imports
import type { TProjectFieldEditorProps } from "./types";

export const ProjectFieldDateEditor = observer(function ProjectFieldDateEditor(props: TProjectFieldEditorProps) {
  const { disabled = false, field, onChange, value } = props;
  const dateValue = typeof value === "string" ? value : null;

  return (
    <DateSelect
      value={getDate(dateValue) ?? null}
      onChange={(date) => onChange(field.id, date ? (renderFormattedPayloadDate(date) ?? null) : null)}
      disabled={disabled}
      variant="select-ghost-md"
      clearable
      placeholder={field.name}
      formatToken="yyyy.M.d"
    />
  );
});
