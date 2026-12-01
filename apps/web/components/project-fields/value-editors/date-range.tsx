/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// types
import type { TIssueFieldDateRangeValue } from "@plane/types";
// helpers
import { getDate, renderFormattedPayloadDate } from "@plane/utils";
// components
import { DateRangeSelect } from "@plane/blocks/property-select";
// local imports
import type { TProjectFieldEditorProps } from "./types";

const getDateRangeValue = (value: TProjectFieldEditorProps["value"]): TIssueFieldDateRangeValue => {
  if (!value || typeof value === "string" || Array.isArray(value)) return { start: null, end: null };

  return {
    start: value.start ?? null,
    end: value.end ?? null,
  };
};

export const ProjectFieldDateRangeEditor = observer(function ProjectFieldDateRangeEditor(
  props: TProjectFieldEditorProps
) {
  const { disabled = false, field, onChange, value } = props;
  const dateRangeValue = getDateRangeValue(value);

  return (
    <DateRangeSelect
      value={{
        from: getDate(dateRangeValue.start) ?? null,
        to: getDate(dateRangeValue.end) ?? null,
      }}
      onChange={(range) => {
        const nextValue = {
          start: range?.from ? (renderFormattedPayloadDate(range.from) ?? null) : null,
          end: range?.to ? (renderFormattedPayloadDate(range.to) ?? null) : null,
        };

        onChange(field.id, nextValue.start || nextValue.end ? nextValue : null);
      }}
      disabled={disabled}
      variant="select-ghost-md"
      clearable
      placeholder={field.name}
      formatToken="yyyy.M.d"
    />
  );
});
