/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  UserOutline as AtSign,
  WorkspaceOutline as Briefcase,
  CalendarOutline as CalendarDays,
  DueDateOutline as CalendarRange,
  ListOutline as ListChecks,
  TextOutline as TextCursorInput,
  UserOutline as User,
  MembersOutline as Users,
} from "@makeplane/propel/icons";
// plane imports

import {
  AtOutline,
  CalendarOutline,
  CyclesOutline,
  DueDateOutline,
  LabelsOutline,
  MembersOutline,
  ModuleOutline,
  PriorityOutline,
  ProjectsOutline,
  StartDateOutline,
  StateOutline,
  UserOutline,
} from "@makeplane/propel/icons";
// plane imports

import { Logo } from "@plane/blocks/emoji-icon-picker";
import { CycleGroupIcon, PriorityIcon, StateGroupIcon } from "@plane/blocks/icons";
import { useTranslation } from "@plane/i18n";
import type {
  ICycle,
  IState,
  ISubState,
  IUserLite,
  TFilterConfig,
  IIssueLabel,
  IModule,
  IProject,
  TWorkItemFilterExpression,
  TWorkItemFilterProperty,
} from "@plane/types";
import { EProjectIssueFieldType } from "@plane/types";
import { Avatar } from "@makeplane/propel/components/avatar";
import {
  getAssigneeFilterConfig,
  getCreatedAtFilterConfig,
  getCreatedByFilterConfig,
  getCustomPropertyFilterConfig,
  getCycleFilterConfig,
  getFileURL,
  getLabelFilterConfig,
  getMentionFilterConfig,
  getModuleFilterConfig,
  getPriorityFilterConfig,
  getProjectFilterConfig,
  getStartDateFilterConfig,
  getStateFilterConfig,
  getStateGroupFilterConfig,
  getSubStateFilterConfig,
  getSubscriberFilterConfig,
  getTargetDateFilterConfig,
  getUpdatedAtFilterConfig,
  isLoaderReady,
} from "@plane/utils";
// store hooks
import { useCycle } from "@/hooks/store/use-cycle";
import { useLabel } from "@/hooks/store/use-label";
import { useMember } from "@/hooks/store/use-member";
import { useModule } from "@/hooks/store/use-module";
import { useModuleIssueFields } from "@/hooks/store/use-module-issue-fields";
import { useProject } from "@/hooks/store/use-project";
import { useProjectIssueFields } from "@/hooks/store/use-project-issue-fields";
import { useProjectState } from "@/hooks/store/use-project-state";
// plane web imports
import { useFiltersOperatorConfigs } from "@/hooks/rich-filters/use-filters-operator-configs";

export type TWorkItemFiltersEntityProps = {
  workspaceSlug: string;
  cycleIds?: string[];
  labelIds?: string[];
  memberIds?: string[];
  moduleIds?: string[];
  projectId?: string;
  projectIds?: string[];
  sourceModuleId?: string | null;
  stateIds?: string[];
};

export type TUseWorkItemFiltersConfigProps = {
  allowedFilters: TWorkItemFilterProperty[];
  richFilters?: TWorkItemFilterExpression;
} & TWorkItemFiltersEntityProps;

export type TWorkItemFiltersConfig = {
  areAllConfigsInitialized: boolean;
  canValidateSubStateFilters: boolean;
  configs: TFilterConfig<TWorkItemFilterProperty>[];
  configMap: {
    [key in TWorkItemFilterProperty]?: TFilterConfig<TWorkItemFilterProperty>;
  };
  isFilterEnabled: (key: TWorkItemFilterProperty) => boolean;
  members: IUserLite[];
  subStateFilterOptionIds: string[];
};

const getFilterValues = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(getFilterValues);
  if (typeof value === "string") return value.split(",").map((item) => item.trim());
  if (typeof value === "number" || typeof value === "boolean") return [String(value)];
  return [];
};

const getSelectedStateIds = (richFilters: TWorkItemFilterExpression | undefined): string[] => {
  const values: string[] = [];

  const walkExpression = (expression: unknown) => {
    if (!expression || typeof expression !== "object") return;

    const expressionRecord = expression as Record<string, unknown>;
    if (
      expressionRecord.property === "state_id" &&
      (expressionRecord.operator === "in" || expressionRecord.operator === "exact")
    ) {
      values.push(...getFilterValues(expressionRecord.value));
    }

    Object.entries(expressionRecord).forEach(([key, value]) => {
      if (key === "state_id__in" || key === "state_id__exact") {
        values.push(...getFilterValues(value));
        return;
      }

      if (Array.isArray(value)) {
        value.forEach(walkExpression);
        return;
      }

      walkExpression(value);
    });
  };

  walkExpression(richFilters);

  return Array.from(new Set(values.filter(Boolean)));
};

const CUSTOM_PROPERTY_FILTER_PREFIX = "customproperty_";
const MODULE_CUSTOM_PROPERTY_FILTER_PREFIX = "modulecustomproperty_";

export const useWorkItemFiltersConfig = (props: TUseWorkItemFiltersConfigProps): TWorkItemFiltersConfig => {
  const {
    allowedFilters,
    cycleIds,
    labelIds,
    memberIds,
    moduleIds,
    projectId,
    projectIds,
    richFilters,
    sourceModuleId,
    stateIds,
    workspaceSlug,
  } = props;
  // store hooks
  const { loader: projectLoader, getProjectById } = useProject();
  const { getCycleById } = useCycle();
  const { getLabelById } = useLabel();
  const { getModuleById } = useModule();
  const {
    fieldsLoader: moduleIssueFieldsLoader,
    getFields: getModuleIssueFields,
    getFieldsByModuleId,
  } = useModuleIssueFields();
  const { fieldsLoader: projectIssueFieldsLoader, getFields, getFieldsByProjectId } = useProjectIssueFields();
  const { getStateById, getSubStatesByStateId } = useProjectState();
  const { getUserDetails } = useMember();
  // plane hooks
  const { t } = useTranslation();
  // derived values
  const operatorConfigs = useFiltersOperatorConfigs({ workspaceSlug });
  const filtersToShow = useMemo(() => new Set(allowedFilters), [allowedFilters]);
  const project = useMemo(() => getProjectById(projectId), [projectId, getProjectById]);
  const projectIssueFields = projectId ? getFieldsByProjectId(projectId) : undefined;
  const projectIssueFieldsLoadKey = workspaceSlug && projectId ? `${workspaceSlug}:${projectId}` : undefined;
  const moduleIssueFields = sourceModuleId ? getFieldsByModuleId(sourceModuleId) : undefined;
  const moduleIssueFieldsLoadKey =
    workspaceSlug && projectId && sourceModuleId ? `${workspaceSlug}:${projectId}:${sourceModuleId}` : undefined;
  const [failedProjectIssueFieldsKeys, setFailedProjectIssueFieldsKeys] = useState<Set<string>>(() => new Set());
  const [failedModuleIssueFieldsKeys, setFailedModuleIssueFieldsKeys] = useState<Set<string>>(() => new Set());
  const hasProjectIssueFieldsLoadFailed =
    !!projectIssueFieldsLoadKey && failedProjectIssueFieldsKeys.has(projectIssueFieldsLoadKey);
  const hasModuleIssueFieldsLoadFailed =
    !!moduleIssueFieldsLoadKey && failedModuleIssueFieldsKeys.has(moduleIssueFieldsLoadKey);
  const members: IUserLite[] | undefined = useMemo(
    () =>
      memberIds
        ? (memberIds.map((memberId) => getUserDetails(memberId)).filter((member) => member) as IUserLite[])
        : undefined,
    [memberIds, getUserDetails]
  );
  const customPropertyMembers = useMemo(
    () => (memberIds && members?.length === memberIds.length ? members : undefined),
    [memberIds, members]
  );
  const workItemStates: IState[] | undefined = useMemo(
    () =>
      stateIds ? (stateIds.map((stateId) => getStateById(stateId)).filter((state) => state) as IState[]) : undefined,
    [stateIds, getStateById]
  );
  const selectedStateIds = useMemo(() => getSelectedStateIds(richFilters), [richFilters]);
  const selectedStates = useMemo(
    () => selectedStateIds.map((stateId) => getStateById(stateId)),
    [getStateById, selectedStateIds]
  );
  const canValidateSubStateFilters = useMemo(
    () => selectedStateIds.length === 0 || selectedStates.every((state) => !!state),
    [selectedStateIds.length, selectedStates]
  );
  const subStateOptions = useMemo(
    () =>
      selectedStates.flatMap((parentState, index) => {
        if (!parentState) return [];

        const stateId = selectedStateIds[index];
        return getSubStatesByStateId(stateId).map((subState): ISubState & { parentStateName: string } =>
          Object.assign({}, subState, { parentStateName: parentState.name })
        );
      }),
    [getSubStatesByStateId, selectedStateIds, selectedStates]
  );
  const subStateFilterOptionIds = useMemo(() => subStateOptions.map((subState) => subState.id), [subStateOptions]);
  const workItemLabels: IIssueLabel[] | undefined = useMemo(
    () =>
      labelIds
        ? (labelIds.map((labelId) => getLabelById(labelId)).filter((label) => label) as IIssueLabel[])
        : undefined,
    [labelIds, getLabelById]
  );
  const cycles = useMemo(
    () => (cycleIds ? (cycleIds.map((cycleId) => getCycleById(cycleId)).filter((cycle) => cycle) as ICycle[]) : []),
    [cycleIds, getCycleById]
  );
  const modules = useMemo(
    () =>
      moduleIds ? (moduleIds.map((moduleId) => getModuleById(moduleId)).filter((module) => module) as IModule[]) : [],
    [moduleIds, getModuleById]
  );
  const projects = useMemo(
    () =>
      projectIds ? (projectIds.map((id) => getProjectById(id)).filter((projectItem) => projectItem) as IProject[]) : [],
    [projectIds, getProjectById]
  );
  const areAllConfigsInitialized = useMemo(
    () =>
      isLoaderReady(projectLoader) &&
      (!projectId || projectIssueFields !== undefined || hasProjectIssueFieldsLoadFailed) &&
      (!sourceModuleId || moduleIssueFields !== undefined || hasModuleIssueFieldsLoadFailed),
    [
      hasModuleIssueFieldsLoadFailed,
      hasProjectIssueFieldsLoadFailed,
      moduleIssueFields,
      projectId,
      projectIssueFields,
      projectLoader,
      sourceModuleId,
    ]
  );

  useEffect(() => {
    if (
      !workspaceSlug ||
      !projectId ||
      !projectIssueFieldsLoadKey ||
      projectIssueFields !== undefined ||
      projectIssueFieldsLoader[projectId] ||
      hasProjectIssueFieldsLoadFailed
    )
      return;

    getFields(workspaceSlug, projectId).catch((error) => {
      console.error("Failed to load project issue fields:", error);
      setFailedProjectIssueFieldsKeys((currentKeys) => new Set(currentKeys).add(projectIssueFieldsLoadKey));
    });
  }, [
    getFields,
    hasProjectIssueFieldsLoadFailed,
    projectId,
    projectIssueFields,
    projectIssueFieldsLoadKey,
    projectIssueFieldsLoader,
    workspaceSlug,
  ]);

  useEffect(() => {
    if (
      !workspaceSlug ||
      !projectId ||
      !sourceModuleId ||
      !moduleIssueFieldsLoadKey ||
      moduleIssueFields !== undefined ||
      moduleIssueFieldsLoader[sourceModuleId] ||
      hasModuleIssueFieldsLoadFailed
    )
      return;

    getModuleIssueFields(workspaceSlug, projectId, sourceModuleId).catch((error) => {
      console.error("Failed to load module issue fields:", error);
      setFailedModuleIssueFieldsKeys((currentKeys) => new Set(currentKeys).add(moduleIssueFieldsLoadKey));
    });
  }, [
    getModuleIssueFields,
    hasModuleIssueFieldsLoadFailed,
    moduleIssueFields,
    moduleIssueFieldsLoadKey,
    moduleIssueFieldsLoader,
    projectId,
    sourceModuleId,
    workspaceSlug,
  ]);

  // translated filter labels; plain strings, so the configs below only rebuild when the language changes
  const filterLabels = {
    state_group: t("common.state_group"),
    state_id: t("common.state"),
    label_id: t("common.label"),
    cycle_id: t("common.cycle"),
    module_id: t("common.module"),
    assignee_id: t("common.assignees"),
    mention_id: t("mentions"),
    created_by_id: t("common.created_by"),
    subscriber_id: t("rich_filters.properties.subscriber"),
    priority: t("common.priority"),
    start_date: t("start_date"),
    target_date: t("target_date"),
    created_at: t("common.created_at"),
    updated_at: t("common.updated_at"),
    project_id: t("common.projects"),
  };

  /**
   * Checks if a filter is enabled based on the filters to show.
   * @param key - The filter key.
   * @param level - The level of the filter.
   * @returns True if the filter is enabled, false otherwise.
   */
  const isFilterEnabled = useCallback((key: TWorkItemFilterProperty) => filtersToShow.has(key), [filtersToShow]);
  const isCustomPropertyFilterEnabled = useCallback(
    (key: TWorkItemFilterProperty) =>
      allowedFilters.length === 0 || filtersToShow.has(CUSTOM_PROPERTY_FILTER_PREFIX) || filtersToShow.has(key),
    [allowedFilters.length, filtersToShow]
  );
  const isModuleCustomPropertyFilterEnabled = useCallback(
    (key: TWorkItemFilterProperty) =>
      allowedFilters.length === 0 || filtersToShow.has(MODULE_CUSTOM_PROPERTY_FILTER_PREFIX) || filtersToShow.has(key),
    [allowedFilters.length, filtersToShow]
  );

  // state group filter config
  const stateGroupFilterConfig = useMemo(
    () =>
      getStateGroupFilterConfig<TWorkItemFilterProperty>("state_group")({
        label: filterLabels.state_group,
        isEnabled: isFilterEnabled("state_group"),
        filterIcon: StateOutline,
        getOptionIcon: (stateGroupKey) => <StateGroupIcon stateGroup={stateGroupKey} />,
        ...operatorConfigs,
      }),
    [isFilterEnabled, operatorConfigs, filterLabels.state_group]
  );

  // state filter config
  const stateFilterConfig = useMemo(
    () =>
      getStateFilterConfig<TWorkItemFilterProperty>("state_id")({
        label: filterLabels.state_id,
        isEnabled: isFilterEnabled("state_id") && workItemStates !== undefined,
        filterIcon: StateOutline,
        getOptionIcon: (state) => <StateGroupIcon stateGroup={state.group} color={state.color} />,
        states: workItemStates ?? [],
        ...operatorConfigs,
      }),
    [isFilterEnabled, workItemStates, operatorConfigs, filterLabels.state_id]
  );

  // sub-state filter config
  const subStateFilterConfig = useMemo(
    () =>
      getSubStateFilterConfig<TWorkItemFilterProperty>("sub_state_id")({
        isEnabled: isFilterEnabled("sub_state_id") && selectedStateIds.length > 0 && subStateOptions.length > 0,
        filterIcon: StateOutline,
        getOptionIcon: (subState) => (
          <span className="flex size-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: subState.color }} />
        ),
        subStates: subStateOptions,
        ...operatorConfigs,
      }),
    [isFilterEnabled, operatorConfigs, selectedStateIds.length, subStateOptions]
  );

  // label filter config
  const labelFilterConfig = useMemo(
    () =>
      getLabelFilterConfig<TWorkItemFilterProperty>("label_id")({
        label: filterLabels.label_id,
        isEnabled: isFilterEnabled("label_id") && workItemLabels !== undefined,
        filterIcon: LabelsOutline,
        labels: workItemLabels ?? [],
        getOptionIcon: (color) => (
          <span className="flex size-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: color }} />
        ),
        ...operatorConfigs,
      }),
    [isFilterEnabled, workItemLabels, operatorConfigs, filterLabels.label_id]
  );

  // cycle filter config
  const cycleFilterConfig = useMemo(
    () =>
      getCycleFilterConfig<TWorkItemFilterProperty>("cycle_id")({
        label: filterLabels.cycle_id,
        isEnabled: isFilterEnabled("cycle_id") && project?.cycle_view === true && cycles !== undefined,
        filterIcon: CyclesOutline,
        getOptionIcon: (cycleGroup) => <CycleGroupIcon cycleGroup={cycleGroup} className="h-3.5 w-3.5 flex-shrink-0" />,
        cycles: cycles ?? [],
        ...operatorConfigs,
      }),
    [isFilterEnabled, project?.cycle_view, cycles, operatorConfigs, filterLabels.cycle_id]
  );

  // module filter config
  const moduleFilterConfig = useMemo(
    () =>
      getModuleFilterConfig<TWorkItemFilterProperty>("module_id")({
        label: filterLabels.module_id,
        isEnabled: isFilterEnabled("module_id") && project?.module_view === true && modules !== undefined,
        filterIcon: ModuleOutline,
        getOptionIcon: () => <ModuleOutline className="h-3 w-3 flex-shrink-0" />,
        modules: modules ?? [],
        ...operatorConfigs,
      }),
    [isFilterEnabled, project?.module_view, modules, operatorConfigs, filterLabels.module_id]
  );

  // assignee filter config
  const assigneeFilterConfig = useMemo(
    () =>
      getAssigneeFilterConfig<TWorkItemFilterProperty>("assignee_id")({
        label: filterLabels.assignee_id,
        isEnabled: isFilterEnabled("assignee_id") && members !== undefined,
        filterIcon: MembersOutline,
        members: members ?? [],
        getOptionIcon: (memberDetails) => (
          <Avatar
            alt={memberDetails.display_name}
            fallback={memberDetails.display_name?.[0]?.toUpperCase()}
            src={getFileURL(memberDetails.avatar_url)}
            size="2xs"
          />
        ),
        ...operatorConfigs,
      }),
    [isFilterEnabled, members, operatorConfigs, filterLabels.assignee_id]
  );

  // mention filter config
  const mentionFilterConfig = useMemo(
    () =>
      getMentionFilterConfig<TWorkItemFilterProperty>("mention_id")({
        label: filterLabels.mention_id,
        isEnabled: isFilterEnabled("mention_id") && members !== undefined,
        filterIcon: AtOutline,
        members: members ?? [],
        getOptionIcon: (memberDetails) => (
          <Avatar
            alt={memberDetails.display_name}
            fallback={memberDetails.display_name?.[0]?.toUpperCase()}
            src={getFileURL(memberDetails.avatar_url)}
            size="2xs"
          />
        ),
        ...operatorConfigs,
      }),
    [isFilterEnabled, members, operatorConfigs, filterLabels.mention_id]
  );

  // created by filter config
  const createdByFilterConfig = useMemo(
    () =>
      getCreatedByFilterConfig<TWorkItemFilterProperty>("created_by_id")({
        label: filterLabels.created_by_id,
        isEnabled: isFilterEnabled("created_by_id") && members !== undefined,
        filterIcon: UserOutline,
        members: members ?? [],
        getOptionIcon: (memberDetails) => (
          <Avatar
            alt={memberDetails.display_name}
            fallback={memberDetails.display_name?.[0]?.toUpperCase()}
            src={getFileURL(memberDetails.avatar_url)}
            size="2xs"
          />
        ),
        ...operatorConfigs,
      }),
    [isFilterEnabled, members, operatorConfigs, filterLabels.created_by_id]
  );

  // subscriber filter config
  const subscriberFilterConfig = useMemo(
    () =>
      getSubscriberFilterConfig<TWorkItemFilterProperty>("subscriber_id")({
        label: filterLabels.subscriber_id,
        isEnabled: isFilterEnabled("subscriber_id") && members !== undefined,
        filterIcon: MembersOutline,
        members: members ?? [],
        getOptionIcon: (memberDetails) => (
          <Avatar
            alt={memberDetails.display_name}
            fallback={memberDetails.display_name?.[0]?.toUpperCase()}
            src={getFileURL(memberDetails.avatar_url)}
            size="2xs"
          />
        ),
        ...operatorConfigs,
      }),
    [isFilterEnabled, members, operatorConfigs, filterLabels.subscriber_id]
  );

  // priority filter config
  const priorityFilterConfig = useMemo(
    () =>
      getPriorityFilterConfig<TWorkItemFilterProperty>("priority")({
        label: filterLabels.priority,
        isEnabled: isFilterEnabled("priority"),
        filterIcon: PriorityOutline,
        getOptionIcon: (priority) => <PriorityIcon priority={priority} />,
        ...operatorConfigs,
      }),
    [isFilterEnabled, operatorConfigs, filterLabels.priority]
  );

  // start date filter config
  const startDateFilterConfig = useMemo(
    () =>
      getStartDateFilterConfig<TWorkItemFilterProperty>("start_date")({
        label: filterLabels.start_date,
        isEnabled: true,
        filterIcon: StartDateOutline,
        ...operatorConfigs,
      }),
    [operatorConfigs, filterLabels.start_date]
  );

  // target date filter config
  const targetDateFilterConfig = useMemo(
    () =>
      getTargetDateFilterConfig<TWorkItemFilterProperty>("target_date")({
        label: filterLabels.target_date,
        isEnabled: true,
        filterIcon: DueDateOutline,
        ...operatorConfigs,
      }),
    [operatorConfigs, filterLabels.target_date]
  );

  // created at filter config
  const createdAtFilterConfig = useMemo(
    () =>
      getCreatedAtFilterConfig<TWorkItemFilterProperty>("created_at")({
        label: filterLabels.created_at,
        isEnabled: true,
        filterIcon: CalendarOutline,
        ...operatorConfigs,
      }),
    [operatorConfigs, filterLabels.created_at]
  );

  // updated at filter config
  const updatedAtFilterConfig = useMemo(
    () =>
      getUpdatedAtFilterConfig<TWorkItemFilterProperty>("updated_at")({
        label: filterLabels.updated_at,
        isEnabled: true,
        filterIcon: CalendarOutline,
        ...operatorConfigs,
      }),
    [operatorConfigs, filterLabels.updated_at]
  );

  // project filter config
  const projectFilterConfig = useMemo(
    () =>
      getProjectFilterConfig<TWorkItemFilterProperty>("project_id")({
        label: filterLabels.project_id,
        isEnabled: isFilterEnabled("project_id") && projects !== undefined,
        filterIcon: ProjectsOutline,
        projects: projects,
        getOptionIcon: (projectItem) => <Logo logo={projectItem.logo_props} size={12} />,
        ...operatorConfigs,
      }),
    [isFilterEnabled, projects, operatorConfigs, filterLabels.project_id]
  );

  const customPropertyFilterConfigs = useMemo(() => {
    if (!projectIssueFields) return [];

    const fieldIconMap = {
      [EProjectIssueFieldType.SINGLE_SELECT]: ListChecks,
      [EProjectIssueFieldType.MULTI_SELECT]: ListChecks,
      [EProjectIssueFieldType.SINGLE_MEMBER]: User,
      [EProjectIssueFieldType.MULTI_MEMBER]: Users,
      [EProjectIssueFieldType.DATE]: CalendarDays,
      [EProjectIssueFieldType.DATE_RANGE]: CalendarRange,
      [EProjectIssueFieldType.PLAIN_TEXT]: TextCursorInput,
    } as const;

    return projectIssueFields.flatMap((field) => {
      const config = getCustomPropertyFilterConfig(field)({
        isEnabled: isCustomPropertyFilterEnabled(`${CUSTOM_PROPERTY_FILTER_PREFIX}${field.id}`),
        filterIcon: fieldIconMap[field.field_type],
        members: customPropertyMembers,
        getOptionIcon: (value: string | Date | IUserLite) => {
          if (typeof value === "string") {
            return <span className="bg-custom-background-80 flex size-2.5 flex-shrink-0 rounded-full" />;
          }

          if (value && typeof value === "object" && "display_name" in value) {
            return (
              <Avatar
                alt={value.display_name}
                fallback={value.display_name?.slice(0, 1)}
                src={getFileURL(value.avatar_url)}
                size="sm"
              />
            );
          }

          return undefined;
        },
        ...operatorConfigs,
      });

      return config ? [config] : [];
    });
  }, [customPropertyMembers, isCustomPropertyFilterEnabled, operatorConfigs, projectIssueFields]);
  const customPropertyConfigMap = useMemo(
    () =>
      Object.fromEntries(customPropertyFilterConfigs.map((config) => [config.id, config])) as Partial<
        Record<TWorkItemFilterProperty, TFilterConfig<TWorkItemFilterProperty>>
      >,
    [customPropertyFilterConfigs]
  );
  const moduleCustomPropertyFilterConfigs = useMemo(() => {
    if (!sourceModuleId || !moduleIssueFields) return [];

    const fieldIconMap = {
      [EProjectIssueFieldType.SINGLE_SELECT]: ListChecks,
      [EProjectIssueFieldType.MULTI_SELECT]: ListChecks,
      [EProjectIssueFieldType.SINGLE_MEMBER]: User,
      [EProjectIssueFieldType.MULTI_MEMBER]: Users,
      [EProjectIssueFieldType.DATE]: CalendarDays,
      [EProjectIssueFieldType.DATE_RANGE]: CalendarRange,
      [EProjectIssueFieldType.PLAIN_TEXT]: TextCursorInput,
    } as const;

    return moduleIssueFields.flatMap((field) => {
      const config = getCustomPropertyFilterConfig(
        field,
        MODULE_CUSTOM_PROPERTY_FILTER_PREFIX
      )({
        isEnabled: isModuleCustomPropertyFilterEnabled(`${MODULE_CUSTOM_PROPERTY_FILTER_PREFIX}${field.id}`),
        filterIcon: fieldIconMap[field.field_type],
        members: customPropertyMembers,
        getOptionIcon: (value: string | Date | IUserLite) => {
          if (typeof value === "string") {
            return <span className="bg-custom-background-80 flex size-2.5 flex-shrink-0 rounded-full" />;
          }

          if (value && typeof value === "object" && "display_name" in value) {
            return (
              <Avatar
                alt={value.display_name}
                fallback={value.display_name?.slice(0, 1)}
                src={getFileURL(value.avatar_url)}
                size="sm"
              />
            );
          }

          return undefined;
        },
        ...operatorConfigs,
      });

      return config ? [config] : [];
    });
  }, [customPropertyMembers, isModuleCustomPropertyFilterEnabled, moduleIssueFields, operatorConfigs, sourceModuleId]);
  const moduleCustomPropertyConfigMap = useMemo(
    () =>
      Object.fromEntries(moduleCustomPropertyFilterConfigs.map((config) => [config.id, config])) as Partial<
        Record<TWorkItemFilterProperty, TFilterConfig<TWorkItemFilterProperty>>
      >,
    [moduleCustomPropertyFilterConfigs]
  );

  return {
    areAllConfigsInitialized,
    canValidateSubStateFilters,
    configs: [
      stateFilterConfig,
      subStateFilterConfig,
      stateGroupFilterConfig,
      assigneeFilterConfig,
      priorityFilterConfig,
      projectFilterConfig,
      mentionFilterConfig,
      labelFilterConfig,
      cycleFilterConfig,
      moduleFilterConfig,
      startDateFilterConfig,
      targetDateFilterConfig,
      createdAtFilterConfig,
      updatedAtFilterConfig,
      createdByFilterConfig,
      subscriberFilterConfig,
      ...customPropertyFilterConfigs,
      ...moduleCustomPropertyFilterConfigs,
    ],
    configMap: {
      project_id: projectFilterConfig,
      state_group: stateGroupFilterConfig,
      state_id: stateFilterConfig,
      sub_state_id: subStateFilterConfig,
      label_id: labelFilterConfig,
      cycle_id: cycleFilterConfig,
      module_id: moduleFilterConfig,
      assignee_id: assigneeFilterConfig,
      mention_id: mentionFilterConfig,
      created_by_id: createdByFilterConfig,
      subscriber_id: subscriberFilterConfig,
      priority: priorityFilterConfig,
      start_date: startDateFilterConfig,
      target_date: targetDateFilterConfig,
      created_at: createdAtFilterConfig,
      updated_at: updatedAtFilterConfig,
      ...customPropertyConfigMap,
      ...moduleCustomPropertyConfigMap,
    },
    isFilterEnabled,
    members: members ?? [],
    subStateFilterOptionIds,
  };
};
