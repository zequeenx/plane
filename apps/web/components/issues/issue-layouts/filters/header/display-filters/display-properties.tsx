/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { MenuGroup, MenuLabel } from "@makeplane/propel/components/menu";
import { Toggle, ToggleLabel } from "@makeplane/propel/elements/toggle";
import { useEffect } from "react";
import { useParams } from "next/navigation";
// plane constants
import { ISSUE_DISPLAY_PROPERTIES } from "@plane/constants";
// plane i18n
import { useTranslation } from "@plane/i18n";
// types
import { EIssueLayoutTypes, type IIssueDisplayFilterOptions, type IIssueDisplayProperties } from "@plane/types";
// plane ui
import { SortableColumns as Sortable } from "@plane/blocks/common";
// plane utils
import { hasSpreadsheetColumnOrderChanged, moveSpreadsheetColumn, resolveSpreadsheetColumnOrder } from "@plane/utils";
// components
import { useModuleIssueFields } from "@/hooks/store/use-module-issue-fields";
import { useProject } from "@/hooks/store/use-project";
import { useProjectIssueFields } from "@/hooks/store/use-project-issue-fields";
import { getAvailableSpreadsheetColumns, getIsSpreadsheetEstimateEnabled } from "../../../spreadsheet/column-order";
import { DisplayPropertyChip } from "./display-property-chip";

type TDisplayPropertyOption = {
  key: keyof IIssueDisplayProperties;
  label: string;
  isEnabled: boolean;
};

const SPREADSHEET_ONLY_DISPLAY_PROPERTIES: typeof ISSUE_DISPLAY_PROPERTIES = [
  { key: "created_on", titleTranslationKey: "common.created_on" },
  { key: "updated_on", titleTranslationKey: "common.updated_on" },
];

type Props = {
  displayFilters?: IIssueDisplayFilterOptions;
  displayProperties: IIssueDisplayProperties;
  displayPropertiesToRender: (keyof IIssueDisplayProperties)[];
  handleDisplayFiltersUpdate?: (updatedDisplayFilter: Partial<IIssueDisplayFilterOptions>) => void;
  handleUpdate: (updatedDisplayProperties: Partial<IIssueDisplayProperties>) => void;
  cycleViewDisabled?: boolean;
  moduleViewDisabled?: boolean;
  sourceModuleId?: string | null;
  isEpic?: boolean;
};

export const FilterDisplayProperties = observer(function FilterDisplayProperties(props: Props) {
  const {
    displayProperties,
    displayPropertiesToRender,
    handleUpdate,
    cycleViewDisabled = false,
    moduleViewDisabled = false,
    sourceModuleId,
    isEpic = false,
  } = props;
  // hooks
  const { t } = useTranslation();
  const { workspaceSlug, projectId, moduleId } = useParams();
  const { currentProjectDetails } = useProject();
  const { fieldsLoader: moduleFieldsLoader, getFields: getModuleFields, getFieldsByModuleId } = useModuleIssueFields();
  const { fieldsLoader, getFields, getFieldsByProjectId } = useProjectIssueFields();
  // states
  // derived values
  const currentProjectId = projectId?.toString();
  const currentSourceModuleId = sourceModuleId ?? moduleId?.toString();
  const isProjectScopedView = !!workspaceSlug && !!currentProjectId;
  const isWorkspaceLevel = !isProjectScopedView;
  const fields = isProjectScopedView ? getFieldsByProjectId(currentProjectId) : undefined;
  const moduleFields = currentSourceModuleId ? getFieldsByModuleId(currentSourceModuleId) : undefined;
  const isSpreadsheetLayout = props.displayFilters?.layout === EIssueLayoutTypes.SPREADSHEET;
  const isEstimateEnabled = getIsSpreadsheetEstimateEnabled(isWorkspaceLevel, currentProjectDetails?.estimate);
  const areCustomDisplayPropertiesReady =
    (!isProjectScopedView || fields !== undefined) && (!currentSourceModuleId || moduleFields !== undefined);
  const areProjectCapabilitiesReady = !isProjectScopedView || currentProjectDetails !== undefined;
  const isColumnOrderingEnabled = isSpreadsheetLayout && areCustomDisplayPropertiesReady && areProjectCapabilitiesReady;

  useEffect(() => {
    if (!isProjectScopedView) return;
    if (fields || fieldsLoader[currentProjectId]) return;

    getFields(workspaceSlug.toString(), currentProjectId).catch((error) => {
      console.error("Failed to load project issue fields:", error);
    });
  }, [currentProjectId, fields, fieldsLoader, getFields, isProjectScopedView, workspaceSlug]);

  useEffect(() => {
    if (!isProjectScopedView || !currentSourceModuleId) return;
    if (moduleFields || moduleFieldsLoader[currentSourceModuleId]) return;

    getModuleFields(workspaceSlug.toString(), currentProjectId, currentSourceModuleId).catch((error) => {
      console.error("Failed to load module issue fields:", error);
    });
  }, [
    currentProjectId,
    currentSourceModuleId,
    getModuleFields,
    isProjectScopedView,
    moduleFields,
    moduleFieldsLoader,
    workspaceSlug,
  ]);

  // Filter out "cycle" and "module" keys if cycleViewDisabled or moduleViewDisabled is true
  // Also filter out display properties that should not be rendered
  const systemDisplayProperties: typeof ISSUE_DISPLAY_PROPERTIES = isSpreadsheetLayout
    ? [...ISSUE_DISPLAY_PROPERTIES, ...SPREADSHEET_ONLY_DISPLAY_PROPERTIES]
    : ISSUE_DISPLAY_PROPERTIES;
  const displayPropertiesToRenderSet = new Set(displayPropertiesToRender);
  const filteredDisplayProperties = systemDisplayProperties.reduce<typeof ISSUE_DISPLAY_PROPERTIES>((acc, property) => {
    if (!displayPropertiesToRenderSet.has(property.key)) return acc;

    let shouldRender = true;

    switch (property.key) {
      case "cycle":
        shouldRender = !cycleViewDisabled;
        break;
      case "modules":
        shouldRender = !moduleViewDisabled;
        break;
      case "estimate":
        shouldRender = !isSpreadsheetLayout || isEstimateEnabled;
        break;
    }

    if (!shouldRender) return acc;

    if (isEpic && property.key === "sub_issue_count") {
      acc.push({
        key: property.key,
        titleTranslationKey: "issue.display.properties.work_item_count",
      });
      return acc;
    }

    acc.push(property);
    return acc;
  }, []);

  const customDisplayProperties =
    fields?.map((field) => ({
      key: `customproperty_${field.id}` as keyof IIssueDisplayProperties,
      title: field.name,
    })) ?? [];
  const moduleCustomDisplayProperties =
    currentSourceModuleId && moduleFields
      ? moduleFields.map((field) => ({
          key: `modulecustomproperty_${field.id}` as keyof IIssueDisplayProperties,
          title: field.name,
        }))
      : [];

  const allDisplayProperties: TDisplayPropertyOption[] = [
    ...filteredDisplayProperties.map((property) => ({
      key: property.key,
      label: t(property.titleTranslationKey),
      isEnabled: !!displayProperties[property.key],
    })),
    ...customDisplayProperties.map((property) => ({
      key: property.key,
      label: property.title,
      isEnabled: !!displayProperties[property.key],
    })),
    ...moduleCustomDisplayProperties.map((property) => ({
      key: property.key,
      label: property.title,
      isEnabled: !!displayProperties[property.key],
    })),
  ];
  const fixedIdProperty = allDisplayProperties.find((property) => property.key === "key");
  const nonIdDisplayProperties = allDisplayProperties.filter((property) => property.key !== "key");
  const optionByKey = new Map(allDisplayProperties.map((property) => [property.key, property]));
  const availableOrder = getAvailableSpreadsheetColumns({
    cycleViewEnabled: isWorkspaceLevel || !!currentProjectDetails?.cycle_view,
    estimateEnabled: isEstimateEnabled,
    moduleViewEnabled: isWorkspaceLevel || !!currentProjectDetails?.module_view,
    projectFieldIds: fields?.map((field) => field.id) ?? [],
    moduleFieldIds: moduleFields?.map((field) => field.id) ?? [],
    workspaceLevel: isWorkspaceLevel,
  }).filter((property) => optionByKey.has(property));
  const resolvedOrder = isColumnOrderingEnabled
    ? resolveSpreadsheetColumnOrder(props.displayFilters?.spreadsheet?.column_order, availableOrder)
    : [];
  const orderedProperties = resolvedOrder.flatMap((property) => {
    const option = optionByKey.get(property);
    return option ? [option] : [];
  });

  const handleColumnOrderChange = (columnOrder: (keyof IIssueDisplayProperties)[]) => {
    if (!isColumnOrderingEnabled) return;

    props.handleDisplayFiltersUpdate?.({
      spreadsheet: {
        ...props.displayFilters?.spreadsheet,
        column_order: columnOrder,
      },
    });
  };
  const handleOrderChange = (properties: TDisplayPropertyOption[]) =>
    handleColumnOrderChange(properties.map((property) => property.key));
  const handleKeyboardMove = (property: keyof IIssueDisplayProperties, offset: -1 | 1) => {
    const movedOrder = moveSpreadsheetColumn(resolvedOrder, property, offset);
    if (!hasSpreadsheetColumnOrderChanged(movedOrder, resolvedOrder)) return;

    handleColumnOrderChange(movedOrder);
  };

  const renderPropertyChip = (
    property: TDisplayPropertyOption,
    dragHandleRef?: React.RefCallback<HTMLButtonElement>,
    isDragging = false
  ) => (
    <DisplayPropertyChip
      key={property.key}
      dragHandleRef={dragHandleRef}
      isDragging={isDragging}
      isEnabled={property.isEnabled}
      isSortable={isColumnOrderingEnabled && property.key !== "key"}
      label={property.label}
      onMove={(offset) => handleKeyboardMove(property.key, offset)}
      onToggle={() => handleUpdate({ [property.key]: !property.isEnabled })}
      reorderLabel={t("common.drag_to_rearrange")}
    />
  );

  return (
    <MenuGroup>
      <MenuLabel>{t("issue.display.properties.label")}</MenuLabel>
      {/* The toggle pills wrap, so this section fixes the menu's width instead of following it. */}
      <div className="flex w-72 flex-wrap items-center gap-2 px-2 pt-0.5 pb-1.5">
        {fixedIdProperty && renderPropertyChip(fixedIdProperty)}
        {isColumnOrderingEnabled ? (
          <Sortable
            data={orderedProperties}
            orientation="horizontal"
            keyExtractor={(property) => property.key}
            onChange={handleOrderChange}
            containerClassName="relative"
            render={(property, _index, { dragHandleRef, isDragging }) =>
              renderPropertyChip(property, dragHandleRef, isDragging)
            }
          />
        ) : (
          nonIdDisplayProperties.map((property) => renderPropertyChip(property))
        )}
      </div>
    </MenuGroup>
  );
});
