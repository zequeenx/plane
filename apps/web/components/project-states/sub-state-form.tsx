/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useId, useState } from "react";
import { Button } from "@makeplane/propel/components/button";
import type { ISubState } from "@plane/types";
import { InputField } from "@makeplane/propel/components/input-field";

type TSubStateFormProps = {
  data: Partial<ISubState>;
  onSubmit: (formData: Partial<ISubState>) => Promise<void>;
  onCancel: () => void;
  buttonDisabled: boolean;
  buttonTitle: string;
};

const DEFAULT_SUB_STATE_COLOR = "#60646C";
const DEFAULT_SUB_STATE_SEQUENCE = 65535;

function ColorSwatch({ color }: { color?: string | null }) {
  return (
    <div
      className="group inline-flex h-5 w-5 items-center rounded-sm text-14 font-medium transition-all focus:outline-none"
      style={{
        backgroundColor: color ?? DEFAULT_SUB_STATE_COLOR,
      }}
    />
  );
}

export function SubStateForm(props: TSubStateFormProps) {
  const { data, onSubmit, onCancel, buttonDisabled, buttonTitle } = props;
  const formId = useId();
  // states
  const [formData, setFormData] = useState<Partial<ISubState> | undefined>(undefined);
  const [errors, setErrors] = useState<Partial<Record<keyof ISubState, string>> | undefined>(undefined);

  useEffect(() => {
    if (data && !formData) setFormData(data);
  }, [data, formData]);

  const handleFormData = <T extends keyof ISubState>(key: T, value: ISubState[T]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const formSubmit = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.preventDefault();

    const name = formData?.name?.trim() || undefined;
    if (!formData || !name) {
      setErrors({ name: "Name is required" });
      return;
    }

    const sequence = Number(formData.sequence ?? DEFAULT_SUB_STATE_SEQUENCE);

    try {
      await onSubmit({
        name,
        color: formData.color ?? DEFAULT_SUB_STATE_COLOR,
        icon: formData.icon ?? "",
        sequence: Number.isFinite(sequence) ? sequence : DEFAULT_SUB_STATE_SEQUENCE,
      });
    } catch (error) {
      console.error("error", error);
    }
  };

  return (
    <div className="relative flex space-x-2 rounded-sm bg-surface-1 p-3">
      <div className="mt-2 h-full flex-shrink-0">
        <input
          type="color"
          aria-label="Color"
          value={formData?.color ?? DEFAULT_SUB_STATE_COLOR}
          onChange={(event) => handleFormData("color", event.target.value)}
        />
      </div>

      <div className="w-full space-y-2">
        <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_5.5rem] gap-2">
          <InputField
            size="lg"
            orientation="vertical"
            id={`${formId}-sub-state-name`}
            type="text"
            name="name"
            placeholder="Name"
            value={formData?.name}
            onChange={(e) => handleFormData("name", e.target.value)}
            aria-invalid={(errors && Boolean(errors.name)) || false}
            maxLength={100}
          />
          <InputField
            size="lg"
            orientation="vertical"
            id={`${formId}-sub-state-icon`}
            type="text"
            name="icon"
            placeholder="Icon"
            value={formData?.icon ?? ""}
            onChange={(e) => handleFormData("icon", e.target.value)}
            maxLength={16}
          />
          <InputField
            size="lg"
            orientation="vertical"
            id={`${formId}-sub-state-sequence`}
            type="number"
            name="sequence"
            placeholder="Order"
            value={formData?.sequence}
            onChange={(e) => handleFormData("sequence", Number(e.target.value))}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Button
            stretch="auto"
            onClick={formSubmit}
            variant="primary"
            size="lg"
            disabled={buttonDisabled}
            label={buttonTitle}
          />
          <Button
            stretch="auto"
            type="button"
            variant="secondary"
            size="lg"
            disabled={buttonDisabled}
            onClick={onCancel}
            label="Cancel"
          />
        </div>
      </div>
    </div>
  );
}
