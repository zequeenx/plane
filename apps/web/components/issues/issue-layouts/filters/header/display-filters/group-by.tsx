/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import {
  MenuRadioGroup,
  MenuRadioItem,
  MenuSubmenu,
  MenuSubmenuContent,
  MenuSubmenuTrigger,
} from "@makeplane/propel/components/menu";
import { useTranslation } from "@plane/i18n";
import type { IIssueDisplayFilterOptions, TIssueGroupByOptions } from "@plane/types";
// helpers
import { useGroupByOptions } from "../../../utils";
// local imports
import { DisplayFilterCurrentValue } from "./current-value";
import { buildCustomFieldGroupOptions } from "@/components/issues/issue-layouts/custom-field-grouping";
import { useCustomFieldGrouping } from "@/hooks/use-custom-field-grouping";

type Props = {
  displayFilters: IIssueDisplayFilterOptions | undefined;
  groupByOptions: TIssueGroupByOptions[];
  handleUpdate: (val: TIssueGroupByOptions) => void;
  ignoreGroupedFilters: Partial<TIssueGroupByOptions>[];
  sourceModuleId?: string | null;
};

export const FilterGroupBy = observer(function FilterGroupBy(props: Props) {
  const { displayFilters, groupByOptions, handleUpdate, ignoreGroupedFilters, sourceModuleId } = props;
  // hooks
  const { t } = useTranslation();
  const { moduleFields, moduleName, projectFields } = useCustomFieldGrouping(sourceModuleId);

  const selectedGroupBy = displayFilters?.group_by ?? null;
  const selectedSubGroupBy = displayFilters?.sub_group_by ?? null;

  const customOptions = buildCustomFieldGroupOptions({
    moduleFields,
    moduleLabel: t("common.module"),
    moduleName,
    projectFields,
    projectLabel: t("common.project"),
  });
  const options: { key: TIssueGroupByOptions; title: string }[] = [
    ...useGroupByOptions(groupByOptions).map((option) => ({
      key: option.key,
      title: t(option.titleTranslationKey),
    })),
    ...customOptions,
  ].filter(
    (option) =>
      !ignoreGroupedFilters.some((key) => key === option.key) &&
      !(displayFilters?.layout === "kanban" && selectedSubGroupBy !== null && option.key === selectedSubGroupBy)
  );
  const selectedOption = options.find((option) => option.key === selectedGroupBy);

  return (
    <MenuSubmenu>
      <MenuSubmenuTrigger
        label={t("common.group_by")}
        trailing={selectedOption && <DisplayFilterCurrentValue>{selectedOption.title}</DisplayFilterCurrentValue>}
      />
      <MenuSubmenuContent>
        <MenuRadioGroup value={selectedGroupBy} onValueChange={(value: TIssueGroupByOptions) => handleUpdate(value)}>
          {options.map((groupBy) => (
            <MenuRadioItem key={groupBy.key ?? "none"} value={groupBy.key} label={groupBy.title} />
          ))}
        </MenuRadioGroup>
      </MenuSubmenuContent>
    </MenuSubmenu>
  );
});
