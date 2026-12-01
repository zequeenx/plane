/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import {
  AssigneeOutline,
  DueDateOutline,
  PriorityOutline,
  StartDateOutline,
  StateOutline,
  SubWorkItemsOutline,
  CompletedAtOutline,
  CreatedAtOutline,
  CyclesOutline,
  EstimateOutline,
  LabelsOutline,
  ModuleOutline,
  ParentOutline,
  UpdatedAtOutline,
  UserOutline,
} from "@makeplane/propel/icons";
import { useTranslation } from "@plane/i18n";
import {
  calculateTimeAgo,
  cn,
  getDate,
  getIssueDueDateClassName,
  renderFormattedDate,
  renderFormattedPayloadDate,
} from "@plane/utils";
import { DateSelect } from "@plane/blocks/property-select";
import { MemberSelect } from "@/components/dropdowns/member/member-select";
import { PrioritySelect } from "@/components/dropdowns/priority/priority-select";
import { StateSelect } from "@/components/dropdowns/state/state-select";
import { useProjectState } from "@/hooks/store/use-project-state";
import { useUserProfile } from "@/hooks/store/user";
// components
import { SidebarPropertyListItem } from "@/components/common/layout/sidebar/property-list-item";
import { EstimateSelect } from "@/components/dropdowns/estimate/estimate-select";
import { IssueParentSelectRoot } from "@/components/issues/parent-select-root";
// hooks
import { useProjectEstimates } from "@/hooks/store/estimates";
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import { useMember } from "@/hooks/store/use-member";
import { useProject } from "@/hooks/store/use-project";
// local imports
import { IssueCycleSelect } from "./cycle-select";
import { IssueLabel } from "./label";
import { WorkItemModuleFields } from "../module-fields/detail-sections";
import { WorkItemAdditionalSidebarProperties } from "../issue-details/additional-properties";
import { SubStateDropdown } from "@/components/dropdowns/sub-state";
import { IssueModuleSelect } from "./module-select";
import type { TIssueOperations } from "./root";
import { IssueDetailSidebarGroup } from "./sidebar-group";

type Props = {
  workspaceSlug: string;
  projectId: string;
  issueId: string;
  issueOperations: TIssueOperations;
  disabled: boolean;
  /** Show "Updated <time ago>" beside the Properties title (detail page). */
  showUpdatedMeta?: boolean;
};

const AUDIT_DATE_FORMAT = "yyyy.M.d h:mma";

const formatAuditDate = (date: string | null | undefined) =>
  date ? renderFormattedDate(new Date(date), AUDIT_DATE_FORMAT) : undefined;

/**
 * Work item properties shared by the detail page sidebar and the peek overview: grouped into
 * collapsible "Details" and "Project structure" sections, followed by created/updated metadata.
 */
export const IssueDetailSidebarSections = observer(function IssueDetailSidebarSections(props: Props) {
  const { workspaceSlug, projectId, issueId, issueOperations, disabled, showUpdatedMeta = false } = props;
  // hooks
  const { t } = useTranslation();
  const { getProjectById } = useProject();
  const { areEstimateEnabledByProjectId } = useProjectEstimates();
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { getStateById, getSubStateById } = useProjectState();
  const { data: userProfile } = useUserProfile();
  const { getUserDetails } = useMember();
  // derived values
  const issue = getIssueById(issueId);
  if (!issue) return null;

  const stateDetails = getStateById(issue.state_id);
  const minDate = getDate(issue.start_date) ?? undefined;
  const maxDate = getDate(issue.target_date) ?? undefined;

  const projectDetails = getProjectById(issue.project_id);
  const createdByDetails = getUserDetails(issue.created_by);
  const createdByName = createdByDetails?.display_name?.includes("-intake") ? "Plane" : createdByDetails?.display_name;
  const hasProjectStructureProperties = !!projectDetails?.cycle_view || !!projectDetails?.module_view;

  const auditRows = [
    createdByName ? { key: "created_by", icon: UserOutline, text: `${t("common.created_by")} ${createdByName}` } : null,
    formatAuditDate(issue.created_at)
      ? {
          key: "created_on",
          icon: CreatedAtOutline,
          text: `${t("common.created_on")} ${formatAuditDate(issue.created_at)}`,
        }
      : null,
    formatAuditDate(issue.updated_at)
      ? {
          key: "updated_on",
          icon: UpdatedAtOutline,
          text: `${t("common.updated_on")} ${formatAuditDate(issue.updated_at)}`,
        }
      : null,
    formatAuditDate(issue.completed_at)
      ? {
          key: "completed_on",
          icon: CompletedAtOutline,
          text: `${t("common.completed_on")} ${formatAuditDate(issue.completed_at)}`,
        }
      : null,
  ].filter((row) => row !== null);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex w-full items-center justify-between gap-2">
        <h5 className="text-body-sm-semibold text-primary">{t("common.properties")}</h5>
        {showUpdatedMeta && issue.updated_at && (
          <span className="truncate text-caption-sm-regular text-tertiary">
            {t("issue.updated_time_ago", { time: calculateTimeAgo(issue.updated_at) })}
          </span>
        )}
      </div>

      <div className={cn("flex flex-col gap-5", { "opacity-60": disabled })}>
        <IssueDetailSidebarGroup label={t("common.details")}>
          <SidebarPropertyListItem icon={StateOutline} label={t("common.state")}>
            <StateSelect
              testId="work-item-state-select"
              value={issue.state_id}
              onChange={(val) => {
                const current = issue.sub_state_id ? getSubStateById(issue.sub_state_id) : undefined;
                return issueOperations.update(
                  workspaceSlug,
                  projectId,
                  issueId,
                  current && current.state_id !== val ? { state_id: val, sub_state_id: null } : { state_id: val }
                );
              }}
              projectId={projectId}
              disabled={disabled}
              variant="select-ghost-md"
              tooltip
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={SubWorkItemsOutline} label={t("common.sub_state")}>
            <SubStateDropdown
              variant="select-ghost-md"
              stateId={issue.state_id}
              value={issue.sub_state_id}
              disabled={disabled}
              onChange={(id) => issueOperations.update(workspaceSlug, projectId, issueId, { sub_state_id: id })}
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={PriorityOutline} label={t("common.priority")}>
            <PrioritySelect
              testId="work-item-priority-select"
              value={issue.priority}
              onChange={(val) => issueOperations.update(workspaceSlug, projectId, issueId, { priority: val })}
              disabled={disabled}
              className="w-full"
              variant="select-ghost-md"
              tooltip
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={AssigneeOutline} label={t("common.assignees")}>
            <MemberSelect
              testId="work-item-assignee-select"
              value={issue.assignee_ids ?? []}
              onChange={(val) => issueOperations.update(workspaceSlug, projectId, issueId, { assignee_ids: val })}
              disabled={disabled}
              projectId={projectId}
              placeholder={t("issue.add.assignee")}
              multiple
              variant="select-ghost-md"
              multipleLabel={(count) => t("issue.assignee_count", { count })}
              tooltip={{ heading: t("common.assignees") }}
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={StartDateOutline} label={t("common.order_by.start_date")}>
            <DateSelect
              testId="work-item-start-date-select"
              placeholder={t("common.order_by.start_date")}
              value={getDate(issue.start_date) ?? null}
              onChange={(val) =>
                issueOperations.update(workspaceSlug, projectId, issueId, {
                  start_date: val ? renderFormattedPayloadDate(val) : null,
                })
              }
              maxDate={maxDate}
              disabled={disabled}
              clearable
              icon={<StartDateOutline />}
              weekStartsOn={userProfile?.start_of_the_week}
              variant="select-ghost-md"
              showTooltip
              tooltipHeading={t("common.order_by.start_date")}
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={DueDateOutline} label={t("common.order_by.due_date")}>
            <DateSelect
              testId="work-item-due-date-select"
              placeholder={t("common.order_by.due_date")}
              value={getDate(issue.target_date) ?? null}
              onChange={(val) =>
                issueOperations.update(workspaceSlug, projectId, issueId, {
                  target_date: val ? renderFormattedPayloadDate(val) : null,
                })
              }
              minDate={minDate}
              disabled={disabled}
              clearable
              className={getIssueDueDateClassName(issue.target_date, stateDetails?.group)}
              icon={<DueDateOutline />}
              weekStartsOn={userProfile?.start_of_the_week}
              variant="select-ghost-md"
              showTooltip
              tooltipHeading={t("common.order_by.due_date")}
            />
          </SidebarPropertyListItem>
          <SidebarPropertyListItem icon={ParentOutline} label={t("common.parent")}>
            <IssueParentSelectRoot
              className="w-full grow"
              workspaceSlug={workspaceSlug}
              projectId={projectId}
              issueId={issueId}
              issueOperations={issueOperations}
              disabled={disabled}
            />
          </SidebarPropertyListItem>

          <SidebarPropertyListItem icon={LabelsOutline} label={t("common.labels")}>
            <IssueLabel workspaceSlug={workspaceSlug} projectId={projectId} issueId={issueId} disabled={disabled} />
          </SidebarPropertyListItem>

          {projectId && areEstimateEnabledByProjectId(projectId) && (
            <SidebarPropertyListItem icon={EstimateOutline} label={t("common.estimate")}>
              <EstimateSelect
                value={issue.estimate_point ?? undefined}
                onChange={(val: string | null) =>
                  issueOperations.update(workspaceSlug, projectId, issueId, { estimate_point: val })
                }
                projectId={projectId}
                disabled={disabled}
                variant="select-ghost-md"
                className="h-8"
                placeholder={t("common.none")}
                tooltip
              />
            </SidebarPropertyListItem>
          )}
        </IssueDetailSidebarGroup>

        {hasProjectStructureProperties && (
          <>
            <div className="w-full border-t border-subtle" />

            <IssueDetailSidebarGroup label={t("common.project_structure")}>
              {projectDetails?.cycle_view && (
                <SidebarPropertyListItem icon={CyclesOutline} label={t("common.cycle")}>
                  <IssueCycleSelect
                    className="h-8 w-full grow"
                    workspaceSlug={workspaceSlug}
                    projectId={projectId}
                    issueId={issueId}
                    issueOperations={issueOperations}
                    disabled={disabled}
                  />
                </SidebarPropertyListItem>
              )}

              {projectDetails?.module_view && (
                <SidebarPropertyListItem icon={ModuleOutline} label={t("common.modules")}>
                  <IssueModuleSelect
                    className="w-full grow"
                    workspaceSlug={workspaceSlug}
                    projectId={projectId}
                    issueId={issueId}
                    issueOperations={issueOperations}
                    disabled={disabled}
                  />
                </SidebarPropertyListItem>
              )}
            </IssueDetailSidebarGroup>
          </>
        )}
      </div>

      <WorkItemAdditionalSidebarProperties
        workspaceSlug={workspaceSlug}
        projectId={projectId}
        workItemId={issueId}
        workItemTypeId={issue.type_id ?? null}
        isEditable={!disabled}
      />
      <WorkItemModuleFields workspaceSlug={workspaceSlug} projectId={projectId} issueId={issueId} disabled={disabled} />
      {auditRows.length > 0 && (
        <div className={cn("flex flex-col gap-1 py-6", { "opacity-60": disabled })}>
          {auditRows.map((row) => (
            <div key={row.key} className="flex items-center gap-2 rounded-sm py-1">
              <row.icon className="size-3.5 shrink-0 text-placeholder" />
              <span className="text-caption-md-regular text-placeholder">{row.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
