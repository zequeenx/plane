/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// types
import { EProjectIssueFieldType } from "@plane/types";
// components
import { MemberSelect } from "@/components/dropdowns/member/member-select";
// local imports
import type { TProjectFieldEditorProps } from "./types";

export const ProjectFieldMemberSelectEditor = observer(function ProjectFieldMemberSelectEditor(
  props: TProjectFieldEditorProps
) {
  const { disabled = false, field, onChange, projectId, value } = props;
  const isMultiple = field.field_type === EProjectIssueFieldType.MULTI_MEMBER;

  if (isMultiple) {
    const memberIds = Array.isArray(value) ? value : [];

    return (
      <MemberSelect
        value={memberIds}
        onChange={(nextValue) => onChange(field.id, nextValue)}
        disabled={disabled}
        projectId={projectId}
        placeholder={field.name}
        multiple
        variant="select-ghost-md"
        className="group w-full grow"
      />
    );
  }

  const memberId = typeof value === "string" ? value : null;

  return (
    <MemberSelect
      value={memberId}
      onChange={(nextValue) => onChange(field.id, nextValue || null)}
      disabled={disabled}
      projectId={projectId}
      placeholder={field.name}
      multiple={false}
      variant="select-ghost-md"
      clearable
      className="group w-full grow"
    />
  );
});
